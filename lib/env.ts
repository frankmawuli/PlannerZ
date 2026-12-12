import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  AI_PROVIDER: z.enum(["anthropic", "google", "huggingface", "openrouter"]).default("google"),
  AI_MODEL: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_AI_API_KEY: z.string().optional(),
  HUGGINGFACE_API_KEY: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),
  SMTP_URL: z.string().optional(), // e.g. smtps://user:pass@smtp.example.com:465
  MAIL_FROM: z.string().default("PartyPlanner <no-reply@partyplanner.local>"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  GENERATION_RATE_LIMIT: z.coerce.number().int().positive().default(5),
  GENERATION_RATE_WINDOW_SECONDS: z.coerce.number().int().positive().default(3600),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Parsed lazily so importing a module never throws during build or in tests. */
export function getEnv(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}

export const env = new Proxy({} as Env, {
  get: (_target, key: string) => getEnv()[key as keyof Env],
});
