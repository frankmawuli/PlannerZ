import { z } from "zod";

export const budgetCategoryEnum = z.enum([
  "venue_setup",
  "food_beverage",
  "decorations",
  "entertainment",
  "photography_media",
  "logistics_misc",
]);

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM");

export const generatedPlanSchema = z.object({
  summary: z.string().trim().min(1).max(4000),
  allocations: z.array(
    z.object({
      category: budgetCategoryEnum,
      amount: z.number().min(0),
      rationale: z.string().trim().min(1).max(1000),
    }),
  ),
  activities: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(255),
        description: z.string().trim().min(1).max(2000),
        start: hhmm,
        end: hhmm,
      }),
    )
    .min(1),
  items: z.array(
    z.object({
      catalogue_item_id: z.string().min(1),
      quantity: z.number().int().min(1),
      notes: z.string().trim().max(1000).optional(),
    }),
  ),
});

export type GeneratedPlan = z.infer<typeof generatedPlanSchema>;
