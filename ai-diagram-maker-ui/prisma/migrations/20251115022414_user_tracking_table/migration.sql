-- CreateTable
CREATE TABLE "public"."user_tracking" (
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

    CONSTRAINT "user_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_tracking_userId_key" ON "public"."user_tracking"("userId");

-- CreateIndex
CREATE INDEX "user_tracking_utmSource_idx" ON "public"."user_tracking"("utmSource");

-- CreateIndex
CREATE INDEX "user_tracking_utmMedium_idx" ON "public"."user_tracking"("utmMedium");

-- CreateIndex
CREATE INDEX "user_tracking_utmCampaign_idx" ON "public"."user_tracking"("utmCampaign");

-- CreateIndex
CREATE INDEX "user_tracking_createdAt_idx" ON "public"."user_tracking"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."user_tracking" ADD CONSTRAINT "user_tracking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
