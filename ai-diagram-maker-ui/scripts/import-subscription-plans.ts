#!/usr/bin/env tsx
// Use the non-edge Prisma Client for scripts (doesn't require Accelerate)
import { PrismaClient as PrismaClientNode } from "@prisma/client";
import * as fs from 'fs';
import * as path from 'path';

// Set the database URL directly from environment
const databaseUrl = process.env.SUPABASE_DIRECT_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("SUPABASE_DIRECT_URL or DATABASE_URL must be set");
}

const prisma = new PrismaClientNode({
  datasources: {
    db: {
      url: databaseUrl
    }
  }
});

interface SubscriptionPlanRow {
  id: string;
  name: string;
  productId: string;
  price: string;
  createdAt: string;
  updatedAt: string;
}

interface PlanPropertyRow {
  id: string;
  planId: string;
  propertyName: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

function parseCSV<T>(filePath: string): T[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');

  // Parse headers
  const headers = lines[0].split(',').map(h => h.trim());

  // Parse each line
  return lines.slice(1).map(line => {
    // Simple CSV parser that handles basic comma-separated values
    // Note: This assumes no quoted fields with commas inside them
    const values = line.split(',').map(v => v.trim());

    const obj: any = {};
    headers.forEach((header, index) => {
      obj[header] = values[index] || '';
    });
    return obj as T;
  });
}

async function importSubscriptionPlans() {
  try {
    console.log("🌱 Starting subscription plans import from CSV...");

    // Read CSV files
    const plansFile = path.join(process.cwd(), 'scripts', 'SubscriptionPlan_rows_dev_jan_08.csv');
    const propertiesFile = path.join(process.cwd(), 'scripts', 'PlanProperty_rows_dev_jan_8.csv');

    console.log("📖 Reading CSV files...");
    const plans = parseCSV<SubscriptionPlanRow>(plansFile);
    const properties = parseCSV<PlanPropertyRow>(propertiesFile);

    console.log(`Found ${plans.length} plans and ${properties.length} properties`);

    // Clear existing data
    console.log("🧹 Cleaning existing subscription plans and properties...");
    await prisma.planProperty.deleteMany({});
    await prisma.subscriptionPlan.deleteMany({});

    // Import plans
    console.log("\n📦 Importing subscription plans...");
    for (const plan of plans) {
      console.log(`  Creating plan: ${plan.name} (${plan.productId})`);
      await prisma.subscriptionPlan.create({
        data: {
          id: plan.id,
          name: plan.name,
          productId: plan.productId,
          price: plan.price,
          createdAt: new Date(plan.createdAt),
          updatedAt: new Date(plan.updatedAt),
        }
      });
    }

    // Import properties
    console.log("\n🔧 Importing plan properties...");
    for (const property of properties) {
      console.log(`  Creating property: ${property.propertyName} = ${property.value} for plan ${property.planId.substring(0, 8)}...`);
      await prisma.planProperty.create({
        data: {
          id: property.id,
          planId: property.planId,
          propertyName: property.propertyName,
          value: property.value,
          createdAt: new Date(property.createdAt),
          updatedAt: new Date(property.updatedAt),
        }
      });
    }

    // Display imported data
    console.log("\n📊 Imported subscription plans:");
    const allPlans = await prisma.subscriptionPlan.findMany({
      include: {
        properties: true
      }
    });

    for (const plan of allPlans) {
      console.log(`\n📦 ${plan.name} (${plan.productId})`);
      console.log(`   Price: $${plan.price}`);
      console.log(`   Properties:`);
      for (const prop of plan.properties) {
        console.log(`     - ${prop.propertyName}: ${prop.value}`);
      }
    }

    console.log("\n🎉 Successfully imported subscription plans and properties!");

  } catch (error) {
    console.error("❌ Error importing subscription plans:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the import function
if (require.main === module) {
  importSubscriptionPlans()
    .then(() => {
      console.log("✨ Import completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Import failed:", error);
      process.exit(1);
    });
}

export { importSubscriptionPlans };

