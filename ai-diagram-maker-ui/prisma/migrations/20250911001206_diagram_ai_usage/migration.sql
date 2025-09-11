-- CreateTable
CREATE TABLE "public"."Workspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Diagram" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Diagram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DiagramRevision" (
    "id" TEXT NOT NULL,
    "diagramId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "diagramCode" TEXT NOT NULL,
    "changeComment" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagramRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DiagramConversation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "diagramId" TEXT,
    "workspaceId" TEXT,
    "prompt" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "costInCredits" DECIMAL(10,4) NOT NULL,
    "costInUsd" DECIMAL(10,6),
    "processingTime" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagramConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AiCreditUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "billingCycleDate" TIMESTAMPTZ(6) NOT NULL,
    "creditsUsed" DECIMAL(10,4) NOT NULL,
    "creditsLimit" DECIMAL(10,4),
    "modelUsed" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "AiCreditUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Workspace_userId_idx" ON "public"."Workspace"("userId");

-- CreateIndex
CREATE INDEX "Workspace_userId_createdAt_idx" ON "public"."Workspace"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Diagram_workspaceId_idx" ON "public"."Diagram"("workspaceId");

-- CreateIndex
CREATE INDEX "Diagram_workspaceId_createdAt_idx" ON "public"."Diagram"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "DiagramRevision_diagramId_version_idx" ON "public"."DiagramRevision"("diagramId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "DiagramRevision_diagramId_version_key" ON "public"."DiagramRevision"("diagramId", "version");

-- CreateIndex
CREATE INDEX "DiagramConversation_userId_createdAt_idx" ON "public"."DiagramConversation"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DiagramConversation_diagramId_idx" ON "public"."DiagramConversation"("diagramId");

-- CreateIndex
CREATE INDEX "DiagramConversation_workspaceId_idx" ON "public"."DiagramConversation"("workspaceId");

-- CreateIndex
CREATE INDEX "AiCreditUsage_userId_billingCycleDate_idx" ON "public"."AiCreditUsage"("userId", "billingCycleDate");

-- CreateIndex
CREATE INDEX "AiCreditUsage_modelUsed_createdAt_idx" ON "public"."AiCreditUsage"("modelUsed", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AiCreditUsage_userId_billingCycleDate_key" ON "public"."AiCreditUsage"("userId", "billingCycleDate");

-- AddForeignKey
ALTER TABLE "public"."Workspace" ADD CONSTRAINT "Workspace_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Diagram" ADD CONSTRAINT "Diagram_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "public"."Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiagramRevision" ADD CONSTRAINT "DiagramRevision_diagramId_fkey" FOREIGN KEY ("diagramId") REFERENCES "public"."Diagram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiagramConversation" ADD CONSTRAINT "DiagramConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiagramConversation" ADD CONSTRAINT "DiagramConversation_diagramId_fkey" FOREIGN KEY ("diagramId") REFERENCES "public"."Diagram"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AiCreditUsage" ADD CONSTRAINT "AiCreditUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
