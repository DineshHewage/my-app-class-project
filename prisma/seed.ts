import {
  PrismaClient,
  Prisma,
  Role,
  Permission,
} from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

const userData: Prisma.UserCreateInput[] = [
  {
    email: "admin@myapp.com",
    firstName: "Admin",
    lastName: "User",
    password: "$2b$12$9zWQygAULshPB9DXCXNIEe45iHnhDqN8INbBu.J1a80C9kPhnjGyG",
    role: Role.ADMIN,
    permission: [Permission.ALL],
  },
];

// why hardcoded hashcode is given for the password.Because this file will push to the git.

export async function main() {
  for (const u of userData) {
    await prisma.user.create({ data: u });
  }
}

main();
