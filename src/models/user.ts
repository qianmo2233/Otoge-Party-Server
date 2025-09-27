import z from "zod";

export const UserSchema = z.object({
  user_id: z.string(),
  username: z.string(),
  birthday: z.string().nullable().optional(),
  billing_preference: z.string(),
  openid: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type User = z.infer<typeof UserSchema>;