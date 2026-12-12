import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { enforceSuggestionLimit } from "@/lib/rate-limit";
import { plannerGenerateSchema } from "@/modules/planner/generate";
import { suggestImprovements } from "@/modules/planner/suggest";

const schema = plannerGenerateSchema.pick({ config: true, selected: true });

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const input = schema.parse(await request.json());
  await enforceSuggestionLimit(user.id);
  return Response.json({ suggestions: await suggestImprovements(input) });
});
