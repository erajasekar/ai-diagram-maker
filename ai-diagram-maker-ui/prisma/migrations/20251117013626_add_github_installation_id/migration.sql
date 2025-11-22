-- AlterTable
ALTER TABLE "public"."SourceControlConnection" ADD COLUMN     "githubInstallationId" TEXT;

-- CreateIndex
CREATE INDEX "SourceControlConnection_githubInstallationId_idx" ON "public"."SourceControlConnection"("githubInstallationId");
