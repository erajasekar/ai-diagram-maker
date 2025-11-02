-- AlterTable
ALTER TABLE "public"."DiagramConversation" ADD COLUMN     "conversationType" TEXT DEFAULT 'text';

-- AlterTable
ALTER TABLE "public"."DiagramRevision" ADD COLUMN     "sourceControlPath" TEXT,
ADD COLUMN     "sourceControlRef" TEXT,
ADD COLUMN     "storageType" TEXT NOT NULL DEFAULT 'database',
ALTER COLUMN "diagramCode" DROP NOT NULL;

-- CreateTable
CREATE TABLE "public"."SourceControlConnection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMPTZ(6),
    "metadata" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SourceControlConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SourceControlRepository" (
    "id" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "defaultBranch" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL,
    "url" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SourceControlRepository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WorkspaceSourceControlSettings" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "storagePreference" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "destinationPath" TEXT NOT NULL DEFAULT '/diagrams',
    "exportFormats" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "autoCommit" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "WorkspaceSourceControlSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SourceControlConnection_userId_provider_idx" ON "public"."SourceControlConnection"("userId", "provider");

-- CreateIndex
CREATE INDEX "SourceControlConnection_userId_isActive_idx" ON "public"."SourceControlConnection"("userId", "isActive");

-- CreateIndex
CREATE INDEX "SourceControlRepository_connectionId_idx" ON "public"."SourceControlRepository"("connectionId");

-- CreateIndex
CREATE UNIQUE INDEX "SourceControlRepository_connectionId_externalId_key" ON "public"."SourceControlRepository"("connectionId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceSourceControlSettings_workspaceId_key" ON "public"."WorkspaceSourceControlSettings"("workspaceId");

-- CreateIndex
CREATE INDEX "WorkspaceSourceControlSettings_workspaceId_idx" ON "public"."WorkspaceSourceControlSettings"("workspaceId");

-- CreateIndex
CREATE INDEX "WorkspaceSourceControlSettings_repositoryId_idx" ON "public"."WorkspaceSourceControlSettings"("repositoryId");

-- CreateIndex
CREATE INDEX "DiagramConversation_conversationType_createdAt_idx" ON "public"."DiagramConversation"("conversationType", "createdAt");

-- CreateIndex
CREATE INDEX "DiagramRevision_sourceControlRef_idx" ON "public"."DiagramRevision"("sourceControlRef");

-- AddForeignKey
ALTER TABLE "public"."SourceControlConnection" ADD CONSTRAINT "SourceControlConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SourceControlRepository" ADD CONSTRAINT "SourceControlRepository_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "public"."SourceControlConnection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkspaceSourceControlSettings" ADD CONSTRAINT "WorkspaceSourceControlSettings_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "public"."Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkspaceSourceControlSettings" ADD CONSTRAINT "WorkspaceSourceControlSettings_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "public"."SourceControlRepository"("id") ON DELETE CASCADE ON UPDATE CASCADE;
