import { z } from "zod";

export const userTopupSchema = z.object({
    id: z.string().uuid(),
    user_id: z.string(),
    hours_remaining: z.number(),
    source: z.string().nullable(),
    created_at: z
        .string()
        .datetime()
        .default(() => new Date().toISOString()),
});

export type UserTopup = z.infer<typeof userTopupSchema>;

export const insertUserTopupSchema = userTopupSchema.omit({ created_at: true });