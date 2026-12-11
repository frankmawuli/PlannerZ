import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const items = [
  ["service", "Venue hire (hall, per event)", "venue_setup", 3500],
  ["service", "Stage and sound setup", "venue_setup", 1200],
  ["product", "Chairs (per 10)", "venue_setup", 150],
  ["product", "Banquet tables (each)", "venue_setup", 80],
  ["service", "Catering, buffet (per guest)", "food_beverage", 95],
  ["product", "Soft drinks crate (24)", "food_beverage", 110],
  ["product", "Celebration cake (large)", "food_beverage", 450],
  ["service", "Bartender (per event)", "food_beverage", 600],
  ["product", "Balloon arch kit", "decorations", 220],
  ["product", "Table centrepieces (each)", "decorations", 45],
  ["service", "Themed backdrop design", "decorations", 900],
  ["product", "Fairy light curtain", "decorations", 70],
  ["service", "DJ (4 hours)", "entertainment", 1500],
  ["service", "MC / host", "entertainment", 800],
  ["service", "Live band (2 hours)", "entertainment", 3200],
  ["service", "Kids entertainer", "entertainment", 700],
  ["service", "Photographer (4 hours)", "photography_media", 1400],
  ["service", "Videographer (4 hours)", "photography_media", 1800],
  ["service", "Photo booth with props", "photography_media", 950],
  ["service", "Event transport / delivery", "logistics_misc", 500],
  ["service", "Security (per guard)", "logistics_misc", 250],
  ["service", "Cleaning crew", "logistics_misc", 400],
] as const;

async function main() {
  await prisma.catalogueItem.deleteMany({ where: { planItems: { none: {} } } });
  await prisma.catalogueItem.createMany({
    data: items.map(([kind, name, category, unitPrice]) => ({ kind, name, category, unitPrice })),
  });
  console.log(`Seeded ${items.length} catalogue items`);
}

main().finally(() => prisma.$disconnect());
