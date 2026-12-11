import { z } from "zod";
import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { enforceAuthLimit } from "@/lib/rate-limit";

const body = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(200).regex(/[A-Za-z]/, "Must include a letter").regex(/\d/, "Must include a digit"),
});

export const POST = handle(async (request: Request) => {
  const { id } = await requireUser();
  const input = body.parse(await request.json());
  await enforceAuthLimit(`password:${id}`);
  const user = await prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
  if (!user?.passwordHash) throw new HttpError(400, "This account signs in with Google and has no password");
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) throw new HttpError(400, "Current password is incorrect");
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(input.newPassword) } });
  return Response.json({ ok: true });
});
