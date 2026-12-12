import { z } from "zod";
import { searchCatalogue } from "@/modules/recommendations/catalogue";
import { budgetCategoryEnum } from "../schema";
import type { AgentTool } from "./providers";

const searchInput = z
  .object({
    query: z.string().trim().max(120).describe("Keywords for the item name").optional(),
    category: budgetCategoryEnum.optional(),
  })
  .strict();

export const plannerTools: AgentTool[] = [
  {
    name: "search_catalogue",
    description:
      "Search active Party Wagon catalogue products and services with real prices. Call with no arguments to list the whole catalogue (up to 40 items). Use the returned id values only.",
    input_schema: searchInput,
    execute: async (raw) => {
      const { query, category } = searchInput.parse(raw);
      return {
        items: await searchCatalogue(query, category),
        note: "Only matching active records are returned. Never estimate a price for an item that isn't listed.",
      };
    },
  },
];
