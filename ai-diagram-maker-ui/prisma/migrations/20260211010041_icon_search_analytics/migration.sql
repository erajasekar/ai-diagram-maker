-- CreateTable
CREATE TABLE "public"."IconSearchLog" (
    "id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "iconUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IconSearchLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MissingIconRequest" (
    "id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "requestCount" INTEGER NOT NULL DEFAULT 1,
    "lastRequestedAt" TIMESTAMPTZ(6) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "resolvedIconUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "MissingIconRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IconSearchLog_query_idx" ON "public"."IconSearchLog"("query");

-- CreateIndex
CREATE INDEX "IconSearchLog_iconUrl_idx" ON "public"."IconSearchLog"("iconUrl");

-- CreateIndex
CREATE INDEX "IconSearchLog_createdAt_idx" ON "public"."IconSearchLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "MissingIconRequest_query_key" ON "public"."MissingIconRequest"("query");

-- CreateIndex
CREATE INDEX "MissingIconRequest_requestCount_idx" ON "public"."MissingIconRequest"("requestCount" DESC);

-- CreateIndex
CREATE INDEX "MissingIconRequest_status_idx" ON "public"."MissingIconRequest"("status");
