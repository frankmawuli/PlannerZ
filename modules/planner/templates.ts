import type { Category, EssentialKey } from "./types"

export type PartyTemplate = {
  id: string
  name: string
  blurb: string
  eventType: string
  color: string
  guests: number
  durationMin: number
  budget: number
  services: Category[]
  essentials: EssentialKey[]
  extraItemIds?: string[]
}

const ALL: Category[] = ["venue_setup", "food_beverage", "decorations", "entertainment", "photography_media", "logistics_misc"]

export const TEMPLATES: PartyTemplate[] = [
  { id: "birthday", name: "Birthday bash", blurb: "Cake, music and a crowd to sing for you.", eventType: "birthday", color: "#FFD166", guests: 40, durationMin: 240, budget: 15000, services: ["venue_setup", "food_beverage", "decorations", "entertainment", "photography_media"], essentials: ["food", "drinks", "cake", "seating", "cleanup"], extraItemIds: ["photo-booth"] },
  { id: "wedding", name: "Wedding reception", blurb: "The big day, planned down to the minute.", eventType: "wedding", color: "#FF8FA3", guests: 120, durationMin: 480, budget: 60000, services: ALL, essentials: ["food", "drinks", "cake", "seating", "cleanup", "security", "transport"], extraItemIds: ["backdrop", "videographer", "mc"] },
  { id: "baby-shower", name: "Baby shower", blurb: "Soft, sweet and surprisingly easy.", eventType: "baby shower", color: "#06D6A0", guests: 25, durationMin: 180, budget: 12000, services: ["venue_setup", "food_beverage", "decorations", "photography_media"], essentials: ["food", "drinks", "cake", "seating"], extraItemIds: ["centrepieces"] },
  { id: "corporate", name: "Corporate mixer", blurb: "Polished, punctual and on-brand.", eventType: "corporate event", color: "#7B61FF", guests: 80, durationMin: 300, budget: 30000, services: ["venue_setup", "food_beverage", "entertainment", "photography_media", "logistics_misc"], essentials: ["food", "drinks", "seating", "cleanup", "security"], extraItemIds: ["stage-sound", "mc"] },
  { id: "graduation", name: "Graduation party", blurb: "You did it. Now celebrate properly.", eventType: "graduation", color: "#FF4D6D", guests: 60, durationMin: 240, budget: 18000, services: ["venue_setup", "food_beverage", "decorations", "entertainment", "photography_media"], essentials: ["food", "drinks", "cake", "seating", "cleanup"], extraItemIds: ["photo-booth"] },
  { id: "kids", name: "Kids party", blurb: "Games, giggles and sugar highs.", eventType: "kids birthday", color: "#9C8CFF", guests: 30, durationMin: 180, budget: 13000, services: ["venue_setup", "food_beverage", "decorations", "entertainment"], essentials: ["food", "drinks", "cake", "seating"], extraItemIds: ["kids-entertainer", "fairy-lights"] },
  { id: "custom", name: "Start from scratch", blurb: "Build your own party, your own way.", eventType: "party", color: "#FFFFFF", guests: 30, durationMin: 180, budget: 10000, services: ["venue_setup", "food_beverage"], essentials: ["food", "seating"] },
]

export const TEMPLATE_BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]))
