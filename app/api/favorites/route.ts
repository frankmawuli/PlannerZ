import { z } from "zod";
import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { addFavorite, listFavorites, removeFavorite } from "@/modules/vendors/service";

const body = z.object({ vendorId: z.string().min(1) });

export const GET = handle(async () => {
  const user = await requireUser();
  return Response.json({ vendors: await listFavorites(user.id) });
});

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  await addFavorite(user.id, body.parse(await request.json()).vendorId);
  return Response.json({ ok: true }, { status: 201 });
});

export const DELETE = handle(async (request: Request) => {
  const user = await requireUser();
  const vendorId = body.parse({ vendorId: new URL(request.url).searchParams.get("vendorId") ?? (await request.json().catch(() => ({}))).vendorId }).vendorId;
  await removeFavorite(user.id, vendorId);
  return Response.json({ ok: true });
});
