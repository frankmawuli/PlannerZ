import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "../lib/password";
import { readFileSync } from "node:fs";
import { TEMPLATE_BY_ID } from "../modules/planner/templates";
import { CATALOGUE } from "../modules/planner/catalogue";
import { availabilityOn, getMockEvents, getVendors } from "../modules/services/vendors";
import { getMockMethods, getMockTransactions } from "../modules/payments/data";

/**
 * Idempotent seed: safe to run repeatedly. Everything is keyed by a stable id/reference/email.
 * Demo users are only created outside production.
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

export const DEMO_PASSWORD = "Password123";
const DEMO_EMAIL = "demo@partyplanner.test";
const ADMIN_EMAIL = "admin@partyplanner.test";

type FixturePlan = {
  id: string; reference: string; name: string; templateId: string; eventType: string; eventOffsetDays: number; checkedOutOffsetDays: number;
  startTime: string; location: string; guests: number; currency: string; chosen: "lean" | "recommended";
  plan: {
    summary: string; total: number; budget: number; variance: number; withinBudget: boolean;
    items: { id: string; quantity: number; unitPrice: number; lineTotal: number; reason: string }[];
    allocations: { category: "venue_setup" | "food_beverage" | "decorations" | "entertainment" | "photography_media" | "logistics_misc"; amount: number }[];
    activities: { title: string; start: string; end: string }[];
  };
};
const fixturePlans = (): FixturePlan[] => JSON.parse(readFileSync(new URL("./fixtures/saved-plans.json", import.meta.url), "utf8"));
const offsetDate = (days: number) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + days));

const toDate = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

async function seedCatalogue() {
  for (const c of CATALOGUE) {
    await prisma.catalogueItem.upsert({
      where: { id: c.id },
      update: { kind: c.kind, name: c.name, category: c.category, unitPrice: c.unitPrice },
      create: { id: c.id, kind: c.kind, name: c.name, category: c.category, unitPrice: c.unitPrice },
    });
  }
  console.log(`catalogue: ${CATALOGUE.length}`);
}

async function seedVendors() {
  const vendors = getVendors();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const v of vendors) {
    const data = {
      name: v.name,
      category: v.category,
      location: v.location,
      rating: v.rating,
      reviewCount: v.reviewCount,
      startingPrice: v.startingPrice,
      priceNote: v.priceNote,
      tagline: v.tagline,
      about: v.about,
      verified: v.verified,
      years: v.years,
      responseTime: v.responseTime,
      capacity: v.capacity ?? null,
      gallery: v.gallery,
    };
    await prisma.vendor.upsert({ where: { id: v.id }, update: data, create: { id: v.id, ...data } });

    // Packages: keep ids stable so requests that reference them survive a reseed.
    for (const [i, p] of v.packages.entries()) {
      const id = `${v.id}:${i}`;
      const pkg = { vendorId: v.id, name: p.name, price: p.price, blurb: p.blurb, includes: p.includes, popular: !!p.popular, sortOrder: i };
      await prisma.vendorPackage.upsert({ where: { id }, update: pkg, create: { id, ...pkg } });
    }

    // Seeded reviews have no userId; real user reviews are left alone.
    await prisma.vendorReview.deleteMany({ where: { vendorId: v.id, userId: null } });
    await prisma.vendorReview.createMany({
      data: v.reviews.map((r, i) => ({
        vendorId: v.id,
        author: r.author,
        rating: r.rating,
        text: r.text,
        createdAt: new Date(Date.now() - (i + 1) * 20 * 86_400_000),
      })),
    });

    // Booked dates for the next 120 days, from the same deterministic rule the mock UI used.
    const dates: { vendorId: string; date: Date }[] = [];
    for (let d = 0; d < 120; d++) {
      const day = new Date(today);
      day.setDate(day.getDate() + d);
      const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      if (availabilityOn(v, iso) === "booked") dates.push({ vendorId: v.id, date: toDate(iso) });
    }
    await prisma.vendorBookedDate.createMany({ data: dates, skipDuplicates: true });
  }
  console.log(`vendors: ${vendors.length}`);
}

async function seedUsers() {
  if (process.env.NODE_ENV === "production") {
    console.log("users: skipped (production)");
    return null;
  }
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const demo = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { passwordHash },
    create: { email: DEMO_EMAIL, name: "Demo User", passwordHash, emailVerified: new Date(), dateOfBirth: new Date("1995-06-15"), role: "user" },
  });
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash },
    create: { email: ADMIN_EMAIL, name: "Admin", passwordHash, emailVerified: new Date(), dateOfBirth: new Date("1990-01-01"), role: "admin" },
  });
  console.log(`users: ${DEMO_EMAIL}, ${ADMIN_EMAIL} (password: ${DEMO_PASSWORD})`);
  return demo;
}

async function seedDemoData(userId: string) {
  // Reset only rows this seed owns.
  await prisma.event.deleteMany({ where: { userId, id: { startsWith: "seed-" } } });

  // Upcoming events without a plan yet (the picker events from the Explore page).
  for (const e of getMockEvents()) {
    await prisma.event.create({
      data: {
        id: `seed-${e.id}`,
        userId,
        name: e.name,
        eventType: e.type,
        location: e.location,
        guestCount: e.guests,
        budget: e.budget,
        eventDate: toDate(e.date),
        durationMin: 240,
        notes: `needs:${e.needs.join(",")}`,
      },
    });
  }

  // Checked-out plans (My Events), from prisma/fixtures/saved-plans.json.
  const known = new Set(CATALOGUE.map((c) => c.id));
  for (const sp of fixturePlans()) {
    const p = sp.plan;
    const eventId = `seed-${sp.id}`;
    const session = await prisma.planningSession.create({ data: { event: { create: {
      id: eventId,
      userId,
      name: sp.name,
      eventType: sp.eventType,
      location: sp.location,
      guestCount: sp.guests,
      budget: p.budget,
      currency: sp.currency,
      theme: TEMPLATE_BY_ID.has(sp.templateId) ? sp.templateId : "custom",
      eventDate: offsetDate(sp.eventOffsetDays),
      startTime: sp.startTime,
      durationMin: 240,
    } } } });
    const run = await prisma.generationRun.create({
      data: { eventId, sessionId: session.id, userId, status: "completed", idempotencyKey: `seed:${sp.id}`, inputSnapshot: { seeded: true }, attempts: 1, model: "seed", startedAt: new Date(), finishedAt: new Date() },
    });
    await prisma.plan.create({
      data: {
        eventId,
        runId: run.id,
        version: 1,
        summary: p.summary,
        estimatedTotal: p.total,
        budgetVariance: p.variance,
        withinBudget: p.withinBudget,
        currency: sp.currency,
        reference: sp.reference,
        checkedOutAt: offsetDate(sp.checkedOutOffsetDays),
        chosen: sp.chosen,
        allocations: { create: p.allocations.map((a) => ({ category: a.category, amount: a.amount, rationale: "Seeded allocation", source: "seed" })) },
        activities: {
          create: p.activities.map((a, i) => ({ sortOrder: i, title: a.title, description: a.title, startTime: a.start, endTime: a.end, durationMin: Math.max(0, minutes(a.end) - minutes(a.start)) })),
        },
        items: { create: p.items.filter((l) => known.has(l.id)).map((l) => ({ catalogueItemId: l.id, quantity: l.quantity, unitPrice: l.unitPrice, lineTotal: l.lineTotal, notes: l.reason })) },
      },
    });
  }

  // Payment methods.
  await prisma.paymentMethod.deleteMany({ where: { userId, id: { startsWith: "seed-" } } });
  for (const m of getMockMethods()) {
    await prisma.paymentMethod.create({
      data: {
        id: `seed-${m.id}`,
        userId,
        kind: m.kind,
        holder: "Demo User",
        isDefault: m.isDefault,
        ...(m.kind === "momo" ? { network: m.network, number: m.number } : { brand: m.brand, last4: m.last4, expiry: m.expiry }),
      },
    });
  }

  // Transactions.
  for (const t of getMockTransactions()) {
    const data = {
      userId,
      vendor: t.vendor,
      eventName: t.event,
      description: t.description,
      amount: t.amount,
      status: t.status,
      method: t.method,
      paidAt: t.status === "pending" ? null : toDate(t.date),
      createdAt: toDate(t.date),
    };
    await prisma.transaction.upsert({ where: { reference: t.reference }, update: data, create: { reference: t.reference, ...data } });
  }

  // Favorites.
  await prisma.favorite.createMany({
    data: ["mama-efuas-kitchen", "dj-kwesi-vibes", "blush-and-bloom", "sugar-cloud-bakery"].map((vendorId) => ({ userId, vendorId })),
    skipDuplicates: true,
  });

  // Notifications.
  await prisma.notification.deleteMany({ where: { userId } });
  await prisma.notification.createMany({
    data: [
      { title: "Payment received", body: "Your deposit to Golden Spoon Catering was confirmed.", read: false },
      { title: "Quote ready", body: "DJ Kwesi Vibes replied to your quote request.", read: false },
      { title: "Event coming up", body: "Baby Nana's shower is in 5 days. Time to confirm your vendors.", read: true },
    ].map((n) => ({ ...n, userId })),
  });
  console.log("demo data: events, plans, payments, favorites, notifications");
}

async function main() {
  await seedCatalogue();
  await seedVendors();
  const demo = await seedUsers();
  if (demo) await seedDemoData(demo.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
