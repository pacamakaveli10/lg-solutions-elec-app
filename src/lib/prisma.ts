import { PrismaClient } from "@prisma/client";

// Singleton Prisma — évite les connexions multiples en développement.
const globalPourPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalPourPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalPourPrisma.prisma = prisma;
}
