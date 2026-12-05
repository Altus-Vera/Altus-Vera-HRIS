import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'must not be empty.').max(256),
  password: z.string().min(1, 'must not be empty.').max(256),
});
