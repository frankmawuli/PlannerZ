import Anthropic from "@anthropic-ai/sdk";
import { OpenRouter, stepCountIs, tool as buildOpenRouterTool } from "@openrouter/agent";
import { z } from "zod";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type AIProviderName = "anthropic" | "google" | "huggingface" | "openrouter";
export type AgentTool = {
  name: string;
  description: string;
  input_schema: z.ZodObject<z.ZodRawShape>;
  execute: (input: unknown) => Promise<unknown>;
};
export type ToolCallLog = {
  name: string;
  input: unknown;
  output?: unknown;
  status: "ok" | "error";
  latencyMs: number;
};
export type AgentTurnInput = {
  system: string;
  prompt: string;
  tools: AgentTool[];
  maxToolRounds?: number;
  onToolCall?: (call: ToolCallLog) => Promise<void>;
};
export type ProviderSelection = { provider: AIProviderName; model: string };

export class AIProviderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AIProviderError";
  }
}

const defaultModels: Record<AIProviderName, string> = {
  anthropic: "claude-3-7-sonnet-latest",
  google: "gemini-2.5-flash",
  huggingface: "Qwen/Qwen3-30B-A3B-Instruct-2507",
  openrouter: "anthropic/claude-3.7-sonnet",
};

export function getProviderSelection(): ProviderSelection {
  return {
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL ?? defaultModels[env.AI_PROVIDER],
  };
}

const apiKeyEnvVar: Record<AIProviderName, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_AI_API_KEY",
  huggingface: "HUGGINGFACE_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

function requireApiKey(provider: AIProviderName): string {
  const key =
    provider === "anthropic"
      ? env.ANTHROPIC_API_KEY
      : provider === "google"
        ? env.GOOGLE_AI_API_KEY
        : provider === "huggingface"
          ? env.HUGGINGFACE_API_KEY
          : env.OPENROUTER_API_KEY;
  if (!key) {
    throw new AIProviderError(
      `${apiKeyEnvVar[provider]} is required when AI_PROVIDER=${provider}`,
    );
  }
  return key;
}

const mapTools = (tools: AgentTool[]) =>
  new Map(tools.map((tool) => [tool.name, tool]));

/** JSON Schema for a tool's zod input schema, for providers that take raw JSON Schema (not zod) directly. */
function toJsonInputSchema(schema: z.ZodObject<z.ZodRawShape>): Record<string, unknown> {
  const { $schema: _$schema, ...jsonSchema } = z.toJSONSchema(schema) as Record<string, unknown>;
  return jsonSchema;
}

async function invokeTool(
  tool: AgentTool,
  input: unknown,
  onToolCall?: AgentTurnInput["onToolCall"],
) {
  const startedAt = Date.now();
  try {
    const output = await tool.execute(input);
    await onToolCall?.({
      name: tool.name,
      input,
      output,
      status: "ok",
      latencyMs: Date.now() - startedAt,
    });
    return output;
  } catch (error) {
    await onToolCall?.({
      name: tool.name,
      input,
      output: { error: error instanceof Error ? error.message : "Tool failed" },
      status: "error",
      latencyMs: Date.now() - startedAt,
    });
    throw error;
  }
}

const EPHEMERAL_CACHE = { type: "ephemeral" } as const;

/**
 * Anthropic allows at most 4 cache breakpoints per request. The system block's breakpoint covers
 * tools + system (they render first); one moving breakpoint on the newest tool_result covers the
 * history. Older tool_result breakpoints are removed so they never accumulate across rounds.
 */
function clearMessageCacheBreakpoints(messages: Anthropic.MessageParam[]) {
  for (const message of messages) {
    if (!Array.isArray(message.content)) continue;
    for (const block of message.content) {
      if ("cache_control" in block) delete block.cache_control;
    }
  }
}

async function runAnthropic(
  input: AgentTurnInput,
  model: string,
): Promise<string> {
  const client = new Anthropic({ apiKey: requireApiKey("anthropic") });
  const tools = input.tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: toJsonInputSchema(tool.input_schema) as Anthropic.Tool.InputSchema,
  }));
  const byName = mapTools(input.tools);
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: input.prompt },
  ];
  const maxRounds = input.maxToolRounds ?? 8;

  for (let round = 0; round <= maxRounds; round += 1) {
    const response = await client.messages.create({
      model,
      max_tokens: 8192,
      system: [{ type: "text", text: input.system, cache_control: EPHEMERAL_CACHE }],
      messages,
      tools,
    });
    logger.info(
      {
        round,
        model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        cacheCreationInputTokens: response.usage.cache_creation_input_tokens ?? 0,
        cacheReadInputTokens: response.usage.cache_read_input_tokens ?? 0,
      },
      "Anthropic usage",
    );
    const toolUses = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );
    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();
    if (toolUses.length === 0) return text;
    if (round === maxRounds)
      throw new AIProviderError("Agent exceeded the tool-call round limit");
    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const call of toolUses) {
      const tool = byName.get(call.name);
      if (!tool) {
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          is_error: true,
          content: "Unknown tool",
        });
        continue;
      }
      try {
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: JSON.stringify(
            await invokeTool(tool, call.input, input.onToolCall),
          ),
        });
      } catch (error) {
        results.push({
          type: "tool_result",
          tool_use_id: call.id,
          is_error: true,
          content: error instanceof Error ? error.message : "Tool failed",
        });
      }
    }
    clearMessageCacheBreakpoints(messages);
    const lastResult = results[results.length - 1];
    if (lastResult) lastResult.cache_control = EPHEMERAL_CACHE;
    messages.push({ role: "user", content: results });
  }
  throw new AIProviderError("Agent stopped without a final response");
}

type GeminiPart = {
  text?: string;
  functionCall?: { name: string; args?: unknown };
};

// JSON Schema keywords Gemini's function-declaration Schema message does not
// recognize; it 400s on any unknown field name rather than ignoring it.
const GEMINI_UNSUPPORTED_SCHEMA_KEYS = new Set([
  "additionalProperties",
  "$schema",
  "$ref",
  "$defs",
  "definitions",
  "const",
  "multipleOf",
  "contains",
  "patternProperties",
  "unevaluatedProperties",
  "prefixItems",
  "allOf",
  "oneOf",
  "not",
  "if",
  "then",
  "else",
]);

function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (schema === null || typeof schema !== "object") return schema;
  const input = schema as Record<string, unknown>;
  const entries: Array<[string, unknown]> = [];

  for (const [key, value] of Object.entries(input)) {
    if (GEMINI_UNSUPPORTED_SCHEMA_KEYS.has(key)) continue;
    // Gemini only understands inclusive minimum/maximum; exclusive bounds 400.
    // For integers the inclusive equivalent is exact (x > n <=> x >= n + 1);
    // for other numeric types this is a hint only (real validation happens
    // in the tool's own zod .parse()), so dropping precision here is safe.
    if (key === "exclusiveMinimum" && typeof value === "number") {
      const isInteger = input.type === "integer";
      entries.push(["minimum", isInteger ? value + 1 : value]);
      continue;
    }
    if (key === "exclusiveMaximum" && typeof value === "number") {
      const isInteger = input.type === "integer";
      entries.push(["maximum", isInteger ? value - 1 : value]);
      continue;
    }
    entries.push([key, toGeminiSchema(value)]);
  }

  return Object.fromEntries(entries);
}

async function runGoogle(
  input: AgentTurnInput,
  model: string,
): Promise<string> {
  const key = requireApiKey("google");
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const byName = mapTools(input.tools);
  const contents: Array<{ role: "user" | "model"; parts: unknown[] }> = [
    { role: "user", parts: [{ text: input.prompt }] },
  ];
  const declarations = input.tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: toGeminiSchema(toJsonInputSchema(tool.input_schema)),
  }));
  const maxRounds = input.maxToolRounds ?? 8;

  for (let round = 0; round <= maxRounds; round += 1) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents,
        tools: [{ functionDeclarations: declarations }],
        toolConfig: { functionCallingConfig: { mode: "AUTO" } },
        // Gemini 2.5 "thinking" tokens count toward maxOutputTokens, so a small limit can
        // truncate the final JSON mid-way. Give headroom and cap the thinking budget.
        generationConfig: { maxOutputTokens: 16384, thinkingConfig: { thinkingBudget: 2048 } },
      }),
    });
    const payload = (await response.json()) as {
      error?: { message?: string };
      candidates?: Array<{ content?: { parts?: GeminiPart[] }; finishReason?: string }>;
    };
    if (!response.ok)
      throw new AIProviderError(
        payload.error?.message ?? `Google API returned ${response.status}`,
      );
    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter((part) => part.functionCall?.name);
    const text = parts
      .map((part) => part.text ?? "")
      .join("\n")
      .trim();
    if (calls.length === 0) {
      const finishReason = payload.candidates?.[0]?.finishReason;
      if (finishReason && finishReason !== "STOP")
        logger.warn({ model, finishReason, textLength: text.length }, "Gemini did not finish normally");
      if (finishReason === "MAX_TOKENS")
        throw new AIProviderError("Google response was truncated (MAX_TOKENS); the plan JSON is incomplete");
      return text;
    }
    if (round === maxRounds)
      throw new AIProviderError("Agent exceeded the tool-call round limit");
    contents.push({ role: "model", parts });
    const results = [];
    for (const part of calls) {
      const call = part.functionCall!;
      const tool = byName.get(call.name);
      if (!tool) {
        results.push({
          functionResponse: {
            name: call.name,
            response: { error: "Unknown tool" },
          },
        });
        continue;
      }
      try {
        results.push({
          functionResponse: {
            name: call.name,
            response: {
              result: await invokeTool(tool, call.args ?? {}, input.onToolCall),
            },
          },
        });
      } catch (error) {
        results.push({
          functionResponse: {
            name: call.name,
            response: {
              error: error instanceof Error ? error.message : "Tool failed",
            },
          },
        });
      }
    }
    contents.push({ role: "user", parts: results });
  }
  throw new AIProviderError("Agent stopped without a final response");
}

type OpenAIMessage = {
  role: string;
  content?: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
};

async function runHuggingFace(
  input: AgentTurnInput,
  model: string,
): Promise<string> {
  const key = requireApiKey("huggingface");
  const messages: OpenAIMessage[] = [
    { role: "system", content: input.system },
    { role: "user", content: input.prompt },
  ];
  const tools = input.tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: toJsonInputSchema(tool.input_schema),
    },
  }));
  const byName = mapTools(input.tools);
  const maxRounds = input.maxToolRounds ?? 8;

  for (let round = 0; round <= maxRounds; round += 1) {
    const response = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        signal: AbortSignal.timeout(90_000),
        body: JSON.stringify({
          model,
          messages,
          tools,
          tool_choice: "auto",
          max_tokens: 8192,
        }),
      },
    );
    const payload = (await response.json()) as {
      error?: string | { message?: string };
      choices?: Array<{ message?: OpenAIMessage }>;
    };
    if (!response.ok) {
      const message =
        typeof payload.error === "string"
          ? payload.error
          : payload.error?.message;
      throw new AIProviderError(
        message ?? `Hugging Face API returned ${response.status}`,
      );
    }
    const message = payload.choices?.[0]?.message;
    if (!message)
      throw new AIProviderError("Hugging Face returned an empty completion");
    const calls = message.tool_calls ?? [];
    if (calls.length === 0) return message.content?.trim() ?? "";
    if (round === maxRounds)
      throw new AIProviderError("Agent exceeded the tool-call round limit");
    messages.push(message);
    for (const call of calls) {
      const tool = byName.get(call.function.name);
      if (!tool) {
        messages.push({
          role: "tool",
          content: "Unknown tool",
          tool_call_id: call.id,
        } as OpenAIMessage);
        continue;
      }
      try {
        const args: unknown = JSON.parse(call.function.arguments || "{}");
        messages.push({
          role: "tool",
          content: JSON.stringify(
            await invokeTool(tool, args, input.onToolCall),
          ),
          tool_call_id: call.id,
        } as OpenAIMessage);
      } catch (error) {
        messages.push({
          role: "tool",
          content: error instanceof Error ? error.message : "Tool failed",
          tool_call_id: call.id,
        } as OpenAIMessage);
      }
    }
  }
  throw new AIProviderError("Agent stopped without a final response");
}

async function runOpenRouter(input: AgentTurnInput, model: string): Promise<string> {
  const client = new OpenRouter({ apiKey: requireApiKey("openrouter") });
  const tools = input.tools.map((agentTool) =>
    buildOpenRouterTool({
      name: agentTool.name,
      description: agentTool.description,
      inputSchema: agentTool.input_schema,
      execute: (params: unknown) => invokeTool(agentTool, params, input.onToolCall),
    }),
  );

  const result = client.callModel({
    model,
    instructions: input.system,
    input: input.prompt,
    tools,
    // Bounds tool-call rounds like the other providers; unlike them, OpenRouter's
    // loop forces one final no-tool turn on hitting the cap instead of throwing.
    stopWhen: stepCountIs(input.maxToolRounds ?? 8),
  });

  return await result.getText();
}

export async function runProviderAgent(
  input: AgentTurnInput,
  selection = getProviderSelection(),
): Promise<string> {
  try {
    if (selection.provider === "anthropic")
      return await runAnthropic(input, selection.model);
    if (selection.provider === "google")
      return await runGoogle(input, selection.model);
    if (selection.provider === "huggingface")
      return await runHuggingFace(input, selection.model);
    return await runOpenRouter(input, selection.model);
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    throw new AIProviderError(
      `${selection.provider} request failed: ${error instanceof Error ? error.message : "Unknown provider error"}`,
      { cause: error },
    );
  }
}
