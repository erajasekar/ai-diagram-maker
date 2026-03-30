-- CreateTable
CREATE TABLE "public"."UserEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DailyAnalyticsReport" (
    "id" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "reportType" TEXT NOT NULL DEFAULT 'combined',
    "metricsJson" JSONB,
    "analysisJson" JSONB,
    "htmlReport" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "DailyAnalyticsReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserEvent_userId_eventType_createdAt_idx" ON "public"."UserEvent"("userId", "eventType", "createdAt");

-- CreateIndex
CREATE INDEX "UserEvent_eventType_createdAt_idx" ON "public"."UserEvent"("eventType", "createdAt");

-- CreateIndex
CREATE INDEX "DailyAnalyticsReport_reportDate_idx" ON "public"."DailyAnalyticsReport"("reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "DailyAnalyticsReport_reportDate_reportType_key" ON "public"."DailyAnalyticsReport"("reportDate", "reportType");

-- AddForeignKey
ALTER TABLE "public"."UserEvent" ADD CONSTRAINT "UserEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
