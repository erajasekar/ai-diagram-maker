-- AlterTable
ALTER TABLE "public"."DiagramConversation" ADD COLUMN     "llmResponse" TEXT;

-- AlterTable
ALTER TABLE "public"."DiagramRevision" ADD COLUMN     "compilationError" TEXT;
