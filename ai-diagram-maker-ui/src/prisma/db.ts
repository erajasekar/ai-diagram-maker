import { config } from "@/lib/config";
import type { PrismaClient as PrismaClientType } from "@prisma/client";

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
type PrismaClientConstructor = new (options?: unknown) => PrismaClientType;
type WithAccelerateFunction = () => (client: PrismaClientType) => PrismaClientType;

let PrismaClient: PrismaClientConstructor;
let withAccelerate: WithAccelerateFunction | undefined;

if (useAccelerate) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const edgeClient = require("@prisma/client/edge") as { PrismaClient: PrismaClientConstructor };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const accelerate = require("@prisma/extension-accelerate") as { withAccelerate: WithAccelerateFunction };
  PrismaClient = edgeClient.PrismaClient;
  withAccelerate = accelerate.withAccelerate;
} else {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const standardClient = require("@prisma/client") as { PrismaClient: PrismaClientConstructor };
  PrismaClient = standardClient.PrismaClient;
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
  
  const client = new PrismaClient() as PrismaClientType;

  if (useAccelerate && withAccelerate) {
    console.log('[Prisma Init] ✅ Using Prisma Accelerate (Edge Client)');
    // @ts-expect-error - Prisma Accelerate extension types are complex and don't align perfectly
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

/** Fallback client when the main client does not expose publishedDiagram (e.g. some Accelerate/edge setups). */
let _publishedDiagramClient: PrismaClientType | null = null;

/**
 * Returns a Prisma client that has the publishedDiagram delegate.
 * Use this for publish/unpublish/img routes when prismaClient.publishedDiagram is undefined at runtime.
 */
export function getPrismaClientWithPublishedDiagram(): PrismaClientType {
  if (prismaClient.publishedDiagram) return prismaClient;
  if (_publishedDiagramClient) return _publishedDiagramClient;
  // Use static require so Turbopack can resolve @prisma/client at build time (dynamic paths are not supported).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaClient: StandardPrismaClass } = require("@prisma/client") as {
    PrismaClient: new (options?: unknown) => PrismaClientType;
  };
  _publishedDiagramClient = new StandardPrismaClass() as PrismaClientType;
  return _publishedDiagramClient;
}
