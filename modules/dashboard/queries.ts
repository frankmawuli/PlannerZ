import { prisma } from "@/lib/prisma";

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export async function getDashboardData(userId: string) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const planInclude = {
    plans: {
      orderBy: { version: "desc" },
      take: 1,
      include: {
        allocations: true,
        activities: { orderBy: { sortOrder: "asc" }, take: 6 },
        _count: { select: { items: true, activities: true } },
      },
    },
    runs: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
  } as const;

  const [upcoming, eventCount, planCount, recent] = await Promise.all([
    prisma.event.findFirst({
      where: { userId, eventDate: { gte: startOfToday } },
      orderBy: { eventDate: "asc" },
      include: planInclude,
    }),
    prisma.event.count({ where: { userId } }),
    prisma.plan.count({ where: { event: { userId } } }),
    prisma.event.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        eventType: true,
        eventDate: true,
        runs: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
      },
    }),
  ]);

  // No upcoming event? Fall back to the most recently created one so the page isn't empty.
  const featured =
    upcoming ??
    (await prisma.event.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: planInclude,
    }));

  const plan = featured?.plans[0] ?? null;
  const msPerDay = 86_400_000;

  return {
    eventCount,
    planCount,
    recent: recent.map((e) => ({
      id: e.id,
      name: e.name,
      eventType: e.eventType,
      eventDate: e.eventDate,
      status: e.runs[0]?.status ?? null,
    })),
    featured: featured && {
      id: featured.id,
      name: featured.name,
      eventType: featured.eventType,
      location: featured.location,
      guestCount: featured.guestCount,
      eventDate: featured.eventDate,
      currency: featured.currency,
      budget: Number(featured.budget),
      status: featured.runs[0]?.status ?? null,
      daysLeft: Math.ceil((featured.eventDate.getTime() - startOfToday.getTime()) / msPerDay),
      plan: plan && {
        summary: plan.summary,
        estimatedTotal: Number(plan.estimatedTotal),
        variance: Number(plan.budgetVariance),
        withinBudget: plan.withinBudget,
        itemCount: plan._count.items,
        activityCount: plan._count.activities,
        allocations: plan.allocations
          .map((a) => ({ category: a.category, amount: Number(a.amount) }))
          .sort((a, b) => b.amount - a.amount),
        activities: plan.activities.map((a) => ({
          id: a.id,
          title: a.title,
          startTime: a.startTime,
          endTime: a.endTime,
        })),
      },
    },
  };
}
