import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { listMyEvents, listMyEventsSchema } from "@/modules/my-events/service";

export const GET = handle(async (request: Request) => {
  const user = await requireUser();
  const input = listMyEventsSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return Response.json(await listMyEvents(user.id, input));
});
