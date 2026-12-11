import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { listMethods } from "@/modules/payments/service";

export const GET = handle(async () => {
  const user = await requireUser();
  return Response.json({ methods: await listMethods(user.id) });
});
