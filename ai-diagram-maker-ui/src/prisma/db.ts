import { config } from "@/lib/config";

// Check if we should use Accelerate based on DATABASE_URL
const databaseUrl = process.env.DATABASE_URL || '';
const useAccelerate = databaseUrl.startsWith('prisma://') || databaseUrl.startsWith('prisma+postgres://');

// Import the appropriate PrismaClient based on the database URL
let PrismaClient: any;
let withAccelerate: any;

if (useAccelerate) {
  // Use edge client with Accelerate for production
  const edgeClient = require("@prisma/client/edge");
  const accelerate = require("@prisma/extension-accelerate");
  PrismaClient = edgeClient.PrismaClient;
  withAccelerate = accelerate.withAccelerate;
} else {
  // Use standard client for local development
  const standardClient = require("@prisma/client");
  PrismaClient = standardClient.PrismaClient;
}

declare global {
  var prisma: any | undefined;
}

const createPrismaClient = () => {
  const client = new PrismaClient();

  if (useAccelerate) {
    console.log('🚀 Using Prisma Accelerate');
    return client.$extends(withAccelerate());
  }

  console.log('🔌 Using direct database connection (no Accelerate)');
  return client;
};

export const prismaClient = globalThis.prisma ?? createPrismaClient();

if (!config.env.isProduction) {
  globalThis.prisma = prismaClient;
}
