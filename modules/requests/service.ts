import { randomInt } from "node:crypto";
import { z } from "zod";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const createRequestSchema = z.object({
  kind: z.enum(["quote", "booking"]),
  vendorId: z.string().min(1),
  packageId: z.string().min(1).optional(),
  eventId: z.string().min(1).optional(),
  eventDate: z.string().date().optional(),
  guestCount: z.number().int().min(1).max(100000).optional(),
  message: z.string().trim().max(2000).optional(),
});

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function createRequest(userId: string, input: z.infer<typeof createRequestSchema>) {
  const vendor = await prisma.vendor.findUnique({ where: { id: input.vendorId }, select: { id: true, name: true } });
  if (!vendor) throw new HttpError(404, "Vendor not found");
  if (input.packageId) {
    const pkg = await prisma.vendorPackage.findUnique({ where: { id: input.packageId }, select: { vendorId: true } });
    if (pkg?.vendorId !== vendor.id) throw new HttpError(400, "Package does not belong to this vendor");
  }
  let eventDate = input.eventDate ? new Date(`${input.eventDate}T00:00:00.000Z`) : undefined;
  if (input.eventId) {
    const ev = await prisma.event.findUnique({ where: { id: input.eventId }, select: { userId: true, eventDate: true } });
    if (!ev || ev.userId !== userId) throw new HttpError(404, "Event not found");
    eventDate ??= ev.eventDate;
  }
  if (eventDate && input.kind === "booking") {
    const taken = await prisma.vendorBookedDate.findUnique({ where: { vendorId_date: { vendorId: vendor.id, date: eventDate } } });
    if (taken) throw new HttpError(409, "Vendor is already booked on that date");
  }
  const reference = `${input.kind === "booking" ? "BK" : "QT"}-${code(5)}`;
  const request = await prisma.vendorRequest.create({
    data: { reference, kind: input.kind, userId, vendorId: vendor.id, packageId: input.packageId, eventId: input.eventId, eventDate, guestCount: input.guestCount, message: input.message },
  });
  await prisma.notification.create({
    data: { userId, title: input.kind === "booking" ? "Booking request sent" : "Quote requested", body: `${vendor.name} will respond soon. Reference ${reference}.` },
  });
  return { id: request.id, reference, status: request.status };
}

export async function listRequests(userId: string) {
  const rows = await prisma.vendorRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { vendor: { select: { id: true, name: true, category: true } }, package: { select: { name: true, price: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    kind: r.kind,
    status: r.status,
    vendor: r.vendor,
    package: r.package && { name: r.package.name, price: Number(r.package.price) },
    eventId: r.eventId,
    eventDate: r.eventDate,
    guestCount: r.guestCount,
    message: r.message,
    createdAt: r.createdAt,
  }));
}
