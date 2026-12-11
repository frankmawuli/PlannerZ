import { z } from "zod";
import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const select = { id: true, name: true, email: true, image: true, role: true, dateOfBirth: true, emailVerified: true } as const;

export const GET = handle(async () => {
  const { id } = await requireUser();
  const user = await prisma.user.findUnique({ where: { id }, select });
  if (!user) throw new HttpError(404, "User not found");
  return Response.json({ user });
});

const patch = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  image: z.string().url().max(500).nullable().optional(),
  dateOfBirth: z.string().date().optional(),
});

export const PATCH = handle(async (request: Request) => {
  const { id } = await requireUser();
  const input = patch.parse(await request.json());
  const user = await prisma.user.update({
    where: { id },
    data: { ...input, dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined },
    select,
  });
  return Response.json({ user });
});
