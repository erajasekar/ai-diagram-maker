-- CreateTable
CREATE TABLE "public"."UserTracking" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "referrer" TEXT,
    "utmSource" VARCHAR(255),
    "utmMedium" VARCHAR(255),
    "utmCampaign" VARCHAR(255),
    "landingPage" TEXT,
    "firstVisitTimestamp" TIMESTAMP(3),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "UserTracking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserTracking_userId_key" ON "public"."UserTracking"("userId");

-- CreateIndex
CREATE INDEX "UserTracking_utmSource_idx" ON "public"."UserTracking"("utmSource");

-- CreateIndex
CREATE INDEX "UserTracking_utmMedium_idx" ON "public"."UserTracking"("utmMedium");

-- CreateIndex
CREATE INDEX "UserTracking_utmCampaign_idx" ON "public"."UserTracking"("utmCampaign");

-- CreateIndex
CREATE INDEX "UserTracking_createdAt_idx" ON "public"."UserTracking"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."UserTracking" ADD CONSTRAINT "UserTracking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
