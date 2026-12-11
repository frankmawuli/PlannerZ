import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/modules/dashboard/queries";

export const GET = handle(async () => {
  const user = await requireUser();
  return Response.json(await getDashboardData(user.id));
});
