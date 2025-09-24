#!/usr/bin/env tsx

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface LemonSqueezyPlan {
  name: string;
  productId: string;
  price: string;
  properties: {
    propertyName: string;
    value: string;
  }[];
}

// Plans based on your LemonSqueezy payloads
const lemonSqueezyPlans: LemonSqueezyPlan[] = [
  {
    name: "AIDiagramMaker-EarlyAccess-Plus-Monthly",
    productId: "644184", // From cancelled subscription payload
    price: "19.99",
    properties: [
      {
        propertyName: "AI_CREDIT_LIMIT",
        value: "1000"
      }
    ]
  },
  {
    name: "AIDiagramMaker-EarlyAccess-Plus-Yearly", 
    productId: "644186", // From active subscription payload
    price: "199.99",
    properties: [
      {
        propertyName: "AI_CREDIT_LIMIT", 
        value: "12000"
      }
    ]
  }
];

async function seedLemonSqueezyPlans() {
  try {
    console.log("🍋 Starting LemonSqueezy plans seeding...");

    // Check if basic plan exists first
    const basicPlan = await prisma.subscriptionPlan.findFirst({
      where: { name: "Basic" }
    });

    if (!basicPlan) {
      console.log("⚠️ Basic plan not found. Please run npm run db:seed-plans first.");
      return;
    }

    // Create LemonSqueezy subscription plans with their properties
    for (const planData of lemonSqueezyPlans) {
      console.log(`🍋 Creating LemonSqueezy plan: ${planData.name}`);
      
      // Check if plan already exists
      const existingPlan = await prisma.subscriptionPlan.findFirst({
        where: { 
          OR: [
            { name: planData.name },
            { productId: planData.productId }
          ]
        }
      });

      if (existingPlan) {
        console.log(`⏭️ Plan already exists, skipping: ${planData.name}`);
        continue;
      }

      const plan = await prisma.subscriptionPlan.create({
        data: {
          name: planData.name,
          productId: planData.productId,
          price: planData.price,
        }
      });

      console.log(`✅ Created LemonSqueezy plan with ID: ${plan.id}`);

      // Create properties for this plan
      for (const propertyData of planData.properties) {
        console.log(`  🔧 Adding property: ${propertyData.propertyName} = ${propertyData.value}`);
        
        await prisma.planProperty.create({
          data: {
            planId: plan.id,
            propertyName: propertyData.propertyName,
            value: propertyData.value,
          }
        });
      }
    }

    console.log("🎉 Successfully seeded LemonSqueezy plans and properties!");
    
    // Display all plans
    console.log("\n📊 All subscription plans:");
    const allPlans = await prisma.subscriptionPlan.findMany({
      include: {
        properties: true
      }
    });

    for (const plan of allPlans) {
      console.log(`\n📦 ${plan.name} (ID: ${plan.id})`);
      console.log(`   Product ID: ${plan.productId}`);
      console.log(`   Price: $${plan.price}`);
      console.log(`   Properties:`);
      for (const prop of plan.properties) {
        console.log(`     - ${prop.propertyName}: ${prop.value}`);
      }
    }

  } catch (error) {
    console.error("❌ Error seeding LemonSqueezy plans:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
if (require.main === module) {
  seedLemonSqueezyPlans()
    .then(() => {
      console.log("✨ LemonSqueezy seeding completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 LemonSqueezy seeding failed:", error);
      process.exit(1);
    });
}

export { seedLemonSqueezyPlans };
