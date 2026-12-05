import { z } from "zod";

export const createUserInputSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    email: z.string().trim().email().max(320),
  })
  .strict();

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.email(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;
