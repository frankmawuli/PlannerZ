import { handle } from "@/lib/http";
import { TEMPLATES } from "@/modules/planner/templates";

export const GET = handle(async () => Response.json({ templates: TEMPLATES }));
