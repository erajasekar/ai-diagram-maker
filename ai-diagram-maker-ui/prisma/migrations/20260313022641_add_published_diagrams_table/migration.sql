-- CreateTable
CREATE TABLE "public"."PublishedDiagram" (
    "id" TEXT NOT NULL,
    "diagramId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "blobUrl" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "PublishedDiagram_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PublishedDiagram_diagramId_key" ON "public"."PublishedDiagram"("diagramId");

-- CreateIndex
CREATE INDEX "PublishedDiagram_diagramId_idx" ON "public"."PublishedDiagram"("diagramId");

-- CreateIndex
CREATE INDEX "PublishedDiagram_userId_idx" ON "public"."PublishedDiagram"("userId");

-- AddForeignKey
ALTER TABLE "public"."PublishedDiagram" ADD CONSTRAINT "PublishedDiagram_diagramId_fkey" FOREIGN KEY ("diagramId") REFERENCES "public"."Diagram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PublishedDiagram" ADD CONSTRAINT "PublishedDiagram_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
