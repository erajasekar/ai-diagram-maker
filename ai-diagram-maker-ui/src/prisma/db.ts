import { PrismaClient } from "@prisma/client/edge";
import { withAccelerate } from "@prisma/extension-accelerate";
import { config } from "@/lib/config";

declare global {
  var prisma: ReturnType<typeof createPrismaClient> | undefined;
}

const createPrismaClient = () => {
  return new PrismaClient().$extends(withAccelerate());
};

export const prismaClient = globalThis.prisma ?? createPrismaClient();

if (!config.env.isProduction) {
  globalThis.prisma = prismaClient;
}
