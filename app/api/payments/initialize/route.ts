import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { initializePayment, initializeSchema } from "@/modules/payments/service";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const input = initializeSchema.parse(await request.json());
  return Response.json(await initializePayment(user.id, user.email, input), { status: 201 });
});
