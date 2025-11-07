import { config } from "@/lib/config";

// RAJA: Prisma client initialization - this module is loaded once at startup
let initializationCount = 0;
const initializationTime = Date.now();

/**
 * Determine if Prisma Accelerate should be used
 * This check is done ONCE at module load time for optimal performance
 */
const useAccelerate = (() => {
  const shouldUseAccelerate = config.database.usePrismaAccelerate;
  console.log(`RAJA: [Prisma Init] Checking Accelerate configuration at ${new Date(initializationTime).toISOString()}`);
  console.log(`RAJA: [Prisma Init] USE_PRISMA_ACCELERATE: ${shouldUseAccelerate}`);
  console.log(`RAJA: [Prisma Init] DATABASE_URL: ${config.database.url ? '***configured***' : 'not set'}`);
  return shouldUseAccelerate;
})();

/**
 * Import the appropriate PrismaClient based on Accelerate configuration
 * This import is done ONCE at module load time - no runtime overhead
 */
let PrismaClient: any;
let withAccelerate: any;

if (useAccelerate) {
  console.log('RAJA: [Prisma Init] Loading Prisma Edge Client with Accelerate extension');
  const edgeClient = require("@prisma/client/edge");
  const accelerate = require("@prisma/extension-accelerate");
  PrismaClient = edgeClient.PrismaClient;
  withAccelerate = accelerate.withAccelerate;
} else {
  console.log('RAJA: [Prisma Init] Loading standard Prisma Client');
  const standardClient = require("@prisma/client");
  PrismaClient = standardClient.PrismaClient;
}

declare global {
  var prisma: any | undefined;
}

/**
 * Create Prisma client with appropriate configuration
 * This function is called ONCE per process lifecycle
 */
const createPrismaClient = () => {
  initializationCount++;
  console.log(`RAJA: [Prisma Init] Creating Prisma client instance (count: ${initializationCount})`);
  console.log(`RAJA: [Prisma Init] Environment: ${config.env.nodeEnv}`);
  
  const client = new PrismaClient({
    log: config.env.isDevelopment 
      ? ['query', 'error', 'warn'] 
      : ['error'],
  });

  if (useAccelerate) {
    console.log('RAJA: [Prisma Init] ✅ Using Prisma Accelerate (Edge Client)');
    return client.$extends(withAccelerate());
  }

  console.log('RAJA: [Prisma Init] ✅ Using direct database connection (Standard Client)');
  return client;
};

/**
 * Singleton Prisma client instance
 * In development, we use globalThis to prevent multiple instances during hot reload
 * In production, we create a single instance per process
 */
export const prismaClient = globalThis.prisma ?? createPrismaClient();

// Cache client in globalThis for development to survive hot reloads
if (!config.env.isProduction) {
  globalThis.prisma = prismaClient;
  console.log('RAJA: [Prisma Init] Cached Prisma client in globalThis for development');
}

// Log final initialization summary
console.log(`RAJA: [Prisma Init] ====================================`);
console.log(`RAJA: [Prisma Init] Initialization complete`);
console.log(`RAJA: [Prisma Init] Mode: ${useAccelerate ? 'Accelerate (Edge)' : 'Direct Connection'}`);
console.log(`RAJA: [Prisma Init] Environment: ${config.env.nodeEnv}`);
console.log(`RAJA: [Prisma Init] Total initializations: ${initializationCount}`);
console.log(`RAJA: [Prisma Init] ====================================`);
