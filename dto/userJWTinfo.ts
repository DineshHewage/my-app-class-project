import { email, z } from "zod";
import { Role, Permission } from "../app/generated/prisma/client";

const userJWTInfoSchema = z.object({
  id: z.string({ error: "Invalid user id" }),
  email: z.string({ error: "Invalid email addres" }),
  firstName: z.string({ error: "Invalid first name" }),
  lastName: z.string({ error: "Invalid last name" }),
  role: z.enum(Role),
  image: z.string().optional(),
  permission: z.array(z.enum(Permission)),
  exp: z.number({ error: "Invalid expire time" }).optional(),
});

// the TypeScript type is generated from the schema, so there is nothing to keep in sync by hand
export type UserJWTInfo = z.infer<typeof userJWTInfoSchema>;

export default userJWTInfoSchema;
