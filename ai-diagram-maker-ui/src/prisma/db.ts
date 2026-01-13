import { config } from "@/lib/config";
import { PrismaClient as PrismaClientType } from "@prisma/client";

let initializationCount = 0;

/**
 * Determine if Prisma Accelerate should be used
 * This check is done ONCE at module load time for optimal performance
 */
const useAccelerate = (() => {
  const shouldUseAccelerate = config.database.usePrismaAccelerate;
  return shouldUseAccelerate;
})();

/**
 * Import the appropriate PrismaClient based on Accelerate configuration
 * This import is done ONCE at module load time - no runtime overhead
 */
type PrismaClientConstructor = new (options?: any) => PrismaClientType;
type WithAccelerateFunction = () => (client: PrismaClientType) => PrismaClientType;

let PrismaClient: PrismaClientConstructor;
let withAccelerate: WithAccelerateFunction | undefined;

if (useAccelerate) {
  // Dynamic imports for Accelerate to avoid loading in non-Node.js environments
  // @ts-ignore - This is a workaround for dynamic imports in TypeScript
  PrismaClient = (await import('@prisma/client/edge')).PrismaClient;
  // @ts-ignore - This is a workaround for dynamic imports in TypeScript
  withAccelerate = (await import('@prisma/extension-accelerate')).withAccelerate;
} else {
  // Standard PrismaClient for direct database connections
  // @ts-ignore - This is a workaround for dynamic imports in TypeScript
  PrismaClient = (await import('@prisma/client')).PrismaClient;
}

declare global {
  var prisma: PrismaClientType | undefined;
}

/**
 * Create Prisma client with appropriate configuration
 * This function is called ONCE per process lifecycle
 */
const createPrismaClient = (): PrismaClientType => {
  initializationCount++;
  console.log(`[Prisma Init] Creating Prisma client instance (count: ${initializationCount})`);
  console.log(`[Prisma Init] Environment: ${config.env.nodeEnv}`);

  // Simple Prisma Client initialization without any URL configuration
  // The URLs will be read from the environment variables directly
  const client = new PrismaClient() as PrismaClientType;

  if (useAccelerate && withAccelerate) {
    console.log('[Prisma Init] ✅ Using Prisma Accelerate (Edge Client)');
    return client.$extends(withAccelerate());
  }

  console.log('[Prisma Init] ✅ Using direct database connection (Standard Client)');
  return client;
};

/**
 * Singleton Prisma client instance
 * In development, we use globalThis to prevent multiple instances during hot reload
 * In production, we create a single instance per process
 */
export const prismaClient = globalThis.prisma || createPrismaClient();

// Cache client in globalThis for development to survive hot reloads
if (!config.env.isProduction) {
  globalThis.prisma = prismaClient;
}
