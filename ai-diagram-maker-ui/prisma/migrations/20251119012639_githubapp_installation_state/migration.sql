-- CreateTable
CREATE TABLE "public"."GitHubAppInstallationState" (
    "state" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT,
    "returnUrl" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "GitHubAppInstallationState_pkey" PRIMARY KEY ("state")
);

-- CreateIndex
CREATE INDEX "GitHubAppInstallationState_expiresAt_idx" ON "public"."GitHubAppInstallationState"("expiresAt");

-- CreateIndex
CREATE INDEX "GitHubAppInstallationState_userId_idx" ON "public"."GitHubAppInstallationState"("userId");
