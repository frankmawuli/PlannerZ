import type { DashboardData } from "./queries"

const DAY = 86_400_000
const utcDay = (offset: number) => {
  const n = new Date()
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) + offset * DAY)
}

/** DEV MOCK: sample dashboard shown when nobody is signed in (auth guard is off while previewing). */
export function getMockDashboardData(): DashboardData {
  return {
    eventCount: 4,
    planCount: 5,
    recent: [
      { id: "m1", name: "Ama's 30th Birthday", eventType: "birthday", eventDate: utcDay(17), status: "completed" },
      { id: "m2", name: "Baby Nana's shower", eventType: "baby shower", eventDate: utcDay(5), status: "completed" },
      { id: "m3", name: "Kojo & Efua's wedding", eventType: "wedding", eventDate: utcDay(64), status: "generating" },
      { id: "m4", name: "Q3 client mixer", eventType: "corporate event", eventDate: utcDay(-34), status: "completed" },
    ],
    featured: {
      id: "m1",
      name: "Ama's 30th Birthday",
      eventType: "birthday",
      location: "Accra",
      guestCount: 50,
      eventDate: utcDay(17),
      currency: "GHS",
      budget: 15000,
      status: "completed",
      daysLeft: 17,
      plan: {
        summary: "A lively evening with dinner, a cake moment and a DJ.",
        estimatedTotal: 13840,
        variance: 1160,
        withinBudget: true,
        itemCount: 14,
        activityCount: 6,
        allocations: [
          { category: "food_beverage", amount: 5200 },
          { category: "venue_setup", amount: 3600 },
          { category: "decorations", amount: 2100 },
          { category: "entertainment", amount: 1900 },
          { category: "photography_media", amount: 1040 },
        ],
        activities: [
          { id: "a1", title: "Guests arrive & welcome drinks", startTime: "18:00", endTime: "18:45" },
          { id: "a2", title: "Dinner service", startTime: "18:45", endTime: "19:45" },
          { id: "a3", title: "Speeches & toasts", startTime: "19:45", endTime: "20:15" },
          { id: "a4", title: "Cake moment", startTime: "20:15", endTime: "20:30" },
          { id: "a5", title: "DJ & dancing", startTime: "20:30", endTime: "22:00" },
        ],
      },
    },
  } as DashboardData
}
