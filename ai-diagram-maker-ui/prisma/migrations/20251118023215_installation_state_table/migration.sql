-- CreateTable
CREATE TABLE "public"."installation_states" (
    "state" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT,
    "returnUrl" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "installation_states_pkey" PRIMARY KEY ("state")
);

-- CreateIndex
CREATE INDEX "installation_states_expiresAt_idx" ON "public"."installation_states"("expiresAt");

-- CreateIndex
CREATE INDEX "installation_states_userId_idx" ON "public"."installation_states"("userId");
