import { z } from "zod";

const userRegistrationRequestSchema = z.object({
  email: z.email({ error: "Invalid email address" }),
  firstName: z
    .string({ error: "First name is required" })
    .min(2, { error: "First name must be at least 2 characters long" }),
  lastName: z
    .string({ error: "Last name is required" })
    .min(2, { error: "Last name must be at least 2 characters long" }),
  password: z
    .string({ error: "Password is required" })
    .min(5, { error: "Password must be at least 5 characters long" }),
});

export default userRegistrationRequestSchema;
