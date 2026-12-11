import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { createRequest, createRequestSchema, listRequests } from "@/modules/requests/service";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const result = await createRequest(user.id, createRequestSchema.parse(await request.json()));
  return Response.json(result, { status: 201 });
});

export const GET = handle(async () => {
  const user = await requireUser();
  return Response.json({ requests: await listRequests(user.id) });
});
