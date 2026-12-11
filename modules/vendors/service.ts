import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const VENDOR_CATEGORIES = ["catering", "dj", "decor", "venue", "photography", "cake"] as const;
const SHARE: Record<(typeof VENDOR_CATEGORIES)[number], number> = { catering: 0.3, dj: 0.1, decor: 0.12, venue: 0.3, photography: 0.1, cake: 0.05 };
const LABEL: Record<(typeof VENDOR_CATEGORIES)[number], string> = { catering: "catering", dj: "DJ", decor: "decor", venue: "venue", photography: "photography", cake: "cake" };

export const listVendorsSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(VENDOR_CATEGORIES).optional(),
  location: z.string().trim().max(100).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  freeOn: z.string().date().optional(),
  favorites: z.enum(["1", "true"]).optional(),
  sort: z.enum(["top", "low", "high", "reviews"]).default("top"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
});
export type ListVendorsInput = z.infer<typeof listVendorsSchema>;

const vendorInclude = {
  packages: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.VendorInclude;

type VendorRow = Prisma.VendorGetPayload<{ include: typeof vendorInclude }>;

export function serializeVendor(v: VendorRow, extra?: { favorite?: boolean }) {
  return {
    id: v.id,
    name: v.name,
    category: v.category,
    location: v.location,
    rating: v.rating,
    reviewCount: v.reviewCount,
    startingPrice: Number(v.startingPrice),
    priceNote: v.priceNote,
    tagline: v.tagline,
    about: v.about,
    verified: v.verified,
    years: v.years,
    responseTime: v.responseTime,
    capacity: v.capacity ?? undefined,
    gallery: v.gallery,
    packages: v.packages.map((p) => ({ id: p.id, name: p.name, price: Number(p.price), blurb: p.blurb, includes: p.includes, popular: p.popular })),
    ...(extra?.favorite !== undefined && { favorite: extra.favorite }),
  };
}

const orderBy: Record<ListVendorsInput["sort"], Prisma.VendorOrderByWithRelationInput[]> = {
  top: [{ rating: "desc" }, { reviewCount: "desc" }],
  low: [{ startingPrice: "asc" }],
  high: [{ startingPrice: "desc" }],
  reviews: [{ reviewCount: "desc" }],
};

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

export async function listVendors(input: ListVendorsInput, userId?: string | null) {
  const where: Prisma.VendorWhereInput = {
    ...(input.category && { category: input.category }),
    ...(input.location && input.location !== "all" && { location: input.location }),
    ...(input.minRating && { rating: { gte: input.minRating } }),
    ...((input.minPrice !== undefined || input.maxPrice !== undefined) && {
      startingPrice: { ...(input.minPrice !== undefined && { gte: input.minPrice }), ...(input.maxPrice !== undefined && { lte: input.maxPrice }) },
    }),
    ...(input.q && {
      OR: [
        { name: { contains: input.q, mode: "insensitive" } },
        { tagline: { contains: input.q, mode: "insensitive" } },
        { location: { contains: input.q, mode: "insensitive" } },
        ...VENDOR_CATEGORIES.filter((c) => LABEL[c].includes(input.q!.toLowerCase())).map((category) => ({ category })),
      ],
    }),
    ...(input.freeOn && { bookedDates: { none: { date: day(input.freeOn) } } }),
    ...(input.favorites && userId && { favorites: { some: { userId } } }),
  };

  const [rows, total, favs] = await Promise.all([
    prisma.vendor.findMany({ where, orderBy: orderBy[input.sort], skip: (input.page - 1) * input.limit, take: input.limit, include: vendorInclude }),
    prisma.vendor.count({ where }),
    userId ? prisma.favorite.findMany({ where: { userId }, select: { vendorId: true } }) : Promise.resolve([]),
  ]);
  const favSet = new Set(favs.map((f) => f.vendorId));
  return {
    vendors: rows.map((v) => serializeVendor(v, userId ? { favorite: favSet.has(v.id) } : undefined)),
    total,
    page: input.page,
    pageCount: Math.max(1, Math.ceil(total / input.limit)),
  };
}

export async function getVendorDetail(id: string, userId?: string | null) {
  const v = await prisma.vendor.findUnique({
    where: { id },
    include: { ...vendorInclude, reviews: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!v) throw new HttpError(404, "Vendor not found");
  const hist = await prisma.vendorReview.groupBy({ by: ["rating"], where: { vendorId: id }, _count: { _all: true } });
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: hist.find((h) => h.rating === stars)?._count._all ?? 0 }));
  const favorite = userId ? !!(await prisma.favorite.findUnique({ where: { userId_vendorId: { userId, vendorId: id } } })) : undefined;
  return {
    ...serializeVendor(v, favorite === undefined ? undefined : { favorite }),
    reviews: v.reviews.map((r) => ({ id: r.id, author: r.author, rating: r.rating, text: r.text, createdAt: r.createdAt })),
    distribution,
  };
}

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

/** Per-day status for a month: past | booked | available. */
export async function getAvailability(vendorId: string, month: string) {
  const exists = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true } });
  if (!exists) throw new HttpError(404, "Vendor not found");
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  const booked = await prisma.vendorBookedDate.findMany({ where: { vendorId, date: { gte: start, lt: end } }, select: { date: true } });
  const bookedSet = new Set(booked.map((b) => b.date.toISOString().slice(0, 10)));
  const today = new Date().toISOString().slice(0, 10);
  const days: Record<string, "available" | "booked" | "past"> = {};
  for (let d = start; d < end; d = new Date(d.getTime() + 86_400_000)) {
    const iso = d.toISOString().slice(0, 10);
    days[iso] = iso < today ? "past" : bookedSet.has(iso) ? "booked" : "available";
  }
  return { month, days };
}

export const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), text: z.string().trim().min(3).max(2000) });

export async function addReview(userId: string, vendorId: string, input: z.infer<typeof reviewSchema>) {
  const [vendor, user] = await Promise.all([
    prisma.vendor.findUnique({ where: { id: vendorId }, select: { rating: true, reviewCount: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
  ]);
  if (!vendor) throw new HttpError(404, "Vendor not found");
  const author = user?.name ? `${user.name.split(" ")[0]} ${user.name.split(" ")[1]?.[0] ?? ""}`.trim() : "Guest";
  const review = await prisma.$transaction(async (tx) => {
    const r = await tx.vendorReview.create({ data: { vendorId, userId, author, rating: input.rating, text: input.text } });
    const count = vendor.reviewCount + 1;
    const rating = Math.round(((vendor.rating * vendor.reviewCount + input.rating) / count) * 10) / 10;
    await tx.vendor.update({ where: { id: vendorId }, data: { reviewCount: count, rating } });
    return r;
  });
  return { id: review.id, author: review.author, rating: review.rating, text: review.text, createdAt: review.createdAt };
}

/** Server-side port of the old recommendFor(): scores vendors for one of the user's events. */
export async function recommendForEvent(userId: string, eventId: string, limit = 8) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.userId !== userId) throw new HttpError(404, "Event not found");
  const needs = (event.notes?.startsWith("needs:") ? event.notes.slice(6).split(",") : []) as string[];
  const budget = Number(event.budget);
  const [vendors, booked] = await Promise.all([
    prisma.vendor.findMany({ include: vendorInclude }),
    prisma.vendorBookedDate.findMany({ where: { date: event.eventDate }, select: { vendorId: true } }),
  ]);
  const bookedSet = new Set(booked.map((b) => b.vendorId));
  return vendors
    .map((v) => {
      let score = (v.rating - 4) * 25;
      const reasons: string[] = [];
      if (needs.length === 0 || needs.includes(v.category)) {
        score += 30;
        if (needs.length) reasons.push(`Your event needs ${LABEL[v.category]}`);
      } else score -= 10;
      if (v.location === event.location) { score += 20; reasons.push(`Based in ${v.location}`); }
      if (Number(v.startingPrice) <= budget * SHARE[v.category]) { score += 15; reasons.push("Fits your budget"); }
      if (!bookedSet.has(v.id)) { score += 15; reasons.push("Free on your date"); } else score -= 25;
      return { vendor: serializeVendor(v), score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function listFavorites(userId: string) {
  const rows = await prisma.favorite.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { vendor: { include: vendorInclude } } });
  return rows.map((f) => serializeVendor(f.vendor, { favorite: true }));
}

export async function addFavorite(userId: string, vendorId: string) {
  if (!(await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true } }))) throw new HttpError(404, "Vendor not found");
  await prisma.favorite.upsert({ where: { userId_vendorId: { userId, vendorId } }, update: {}, create: { userId, vendorId } });
}

export async function removeFavorite(userId: string, vendorId: string) {
  await prisma.favorite.deleteMany({ where: { userId, vendorId } });
}
