#!/usr/bin/env tsx

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface SeedPlan {
  name: string;
  productId: string;
  price: string;
  properties: {
    propertyName: string;
    value: string;
  }[];
}

const seedPlans: SeedPlan[] = [
  {
    name: "Basic",
    productId: "basic-plan",
    price: "0.00",
    properties: [
      {
        propertyName: "AI_CREDIT_LIMIT",
        value: "10"
      },
      {
        propertyName: "DIAGRAM_REVISION_HISTORY",
        value: "0" // Free plan: keep only latest revision
      },
      {
        propertyName: "CAN_EXPORT_PNG",
        value: "false"
      },
      {
        propertyName: "CAN_EXPORT_PDF",
        value: "false"
      },
      {
        propertyName: "CAN_EXPORT_MERMAID",
        value: "false"
      },
      {
        propertyName: "CAN_EXPORT_DRAWIO",
        value: "false"
      },
      {
        propertyName: "CAN_PUBLISH_IMAGE",
        value: "false"
      }
    ]
  },
  {
    name: "BetaUsers",
    productId: "beta-users-plan",
    price: "0.00",
    properties: [
      {
        propertyName: "AI_CREDIT_LIMIT",
        value: "100"
      },
      {
        propertyName: "DIAGRAM_REVISION_HISTORY",
        value: "30" // Paid plan: keep 30 days of revision history
      },
      {
        propertyName: "CAN_EXPORT_PNG",
        value: "true"
      },
      {
        propertyName: "CAN_EXPORT_PDF",
        value: "true"
      },
      {
        propertyName: "CAN_EXPORT_MERMAID",
        value: "true"
      },
      {
        propertyName: "CAN_EXPORT_DRAWIO",
        value: "true"
      },
      {
        propertyName: "CAN_PUBLISH_IMAGE",
        value: "true"
      }
    ]
  }
];

async function seedSubscriptionPlans() {
  try {
    console.log("🌱 Starting subscription plans seeding...");

    // Clear existing data (optional - remove if you want to keep existing data)
    console.log("🧹 Cleaning existing subscription plans and properties...");
    await prisma.planProperty.deleteMany({});
    await prisma.subscriptionPlan.deleteMany({});

    // Create subscription plans with their properties
    for (const planData of seedPlans) {
      console.log(`📦 Creating plan: ${planData.name}`);
      
      const plan = await prisma.subscriptionPlan.create({
        data: {
          name: planData.name,
          productId: planData.productId,
          price: planData.price,
        }
      });

      console.log(`✅ Created plan with ID: ${plan.id}`);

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

    console.log("🎉 Successfully seeded subscription plans and properties!");
    
    // Display created data
    console.log("\n📊 Created plans:");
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
    console.error("❌ Error seeding subscription plans:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
if (require.main === module) {
  seedSubscriptionPlans()
    .then(() => {
      console.log("✨ Seeding completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}

export { seedSubscriptionPlans };
