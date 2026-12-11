import { z } from "zod";

export const createEventSchema = z.object({
  name: z.string().trim().min(1).max(255),
  eventType: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(255),
  guestCount: z.number().int().min(1).max(100000),
  budget: z.number().positive().max(1_000_000_000),
  currency: z.string().trim().length(3).toUpperCase().default("GHS"),
  theme: z.string().trim().max(255).optional(),
  eventDate: z.string().date(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  durationMin: z.number().int().min(15).max(7 * 24 * 60),
  notes: z.string().trim().max(4000).optional(),
});

export const updateEventSchema = createEventSchema.partial();

export type CreateEventInput = z.infer<typeof createEventSchema>;
