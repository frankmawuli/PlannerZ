import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { plannerGenerateSchema, startPlannerGeneration } from "@/modules/planner/generate";

/** Starts the lean + recommended planning runs for the wizard. Poll GET /api/planner/generate/[eventId]. */
export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const input = plannerGenerateSchema.parse(await request.json());
  const result = await startPlannerGeneration(user.id, input);
  return Response.json(result, { status: result.duplicate ? 200 : 202 });
});
