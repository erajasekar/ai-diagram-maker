-- CreateTable
CREATE TABLE "public"."DiagramPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "diagramId" TEXT,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "title" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "DiagramPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiagramPlan_diagramId_key" ON "public"."DiagramPlan"("diagramId");

-- CreateIndex
CREATE INDEX "DiagramPlan_userId_updatedAt_idx" ON "public"."DiagramPlan"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "DiagramPlan_workspaceId_idx" ON "public"."DiagramPlan"("workspaceId");

-- CreateIndex
CREATE INDEX "DiagramPlan_diagramId_idx" ON "public"."DiagramPlan"("diagramId");

-- AddForeignKey
ALTER TABLE "public"."DiagramPlan" ADD CONSTRAINT "DiagramPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiagramPlan" ADD CONSTRAINT "DiagramPlan_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "public"."Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DiagramPlan" ADD CONSTRAINT "DiagramPlan_diagramId_fkey" FOREIGN KEY ("diagramId") REFERENCES "public"."Diagram"("id") ON DELETE SET NULL ON UPDATE CASCADE;
