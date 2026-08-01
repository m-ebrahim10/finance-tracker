import { PrismaClient } from "@prisma/client";

// Next.js hot-reloads in dev. Without this, you'd open a new DB connection
// on every reload and eventually hit "too many connections".
const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
