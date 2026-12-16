import { z } from "zod";

const userAuthenticationRequestSchema = z.object({
  email: z.email({ error: "Invalid email address" }),
  password: z
    .string({ error: "Password is required" })
    .min(1, { error: "Password must be at least 1 characters long" }),
});
export default userAuthenticationRequestSchema;
