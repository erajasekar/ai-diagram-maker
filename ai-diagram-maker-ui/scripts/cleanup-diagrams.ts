#!/usr/bin/env tsx

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function cleanupDiagrams() {
  console.log("🗑️  Starting cleanup of Diagrams and Diagram Conversations...");
  
  try {
    // First, delete all DiagramConversations (they reference diagrams)
    console.log("📝 Deleting Diagram Conversations...");
    const deletedConversations = await prisma.diagramConversation.deleteMany({});
    console.log(`✅ Deleted ${deletedConversations.count} Diagram Conversations`);

    // Then, delete all DiagramRevisions (they reference diagrams)
    console.log("🔄 Deleting Diagram Revisions...");
    const deletedRevisions = await prisma.diagramRevision.deleteMany({});
    console.log(`✅ Deleted ${deletedRevisions.count} Diagram Revisions`);

    // Finally, delete all Diagrams
    console.log("📊 Deleting Diagrams...");
    const deletedDiagrams = await prisma.diagram.deleteMany({});
    console.log(`✅ Deleted ${deletedDiagrams.count} Diagrams`);

    console.log("🎉 Cleanup completed successfully!");
    console.log(`📈 Summary:`);
    console.log(`   - Diagrams: ${deletedDiagrams.count}`);
    console.log(`   - Diagram Revisions: ${deletedRevisions.count}`);
    console.log(`   - Diagram Conversations: ${deletedConversations.count}`);

  } catch (error) {
    console.error("❌ Error during cleanup:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the cleanup
cleanupDiagrams().catch((error) => {
  console.error("❌ Unhandled error:", error);
  process.exit(1);
});
