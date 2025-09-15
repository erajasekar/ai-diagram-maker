/*
  Warnings:

  - You are about to drop the column `costInCredits` on the `DiagramConversation` table. All the data in the column will be lost.
  - You are about to drop the column `costInUsd` on the `DiagramConversation` table. All the data in the column will be lost.
  - You are about to drop the `AiCreditUsage` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `creditsUsed` to the `DiagramConversation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `modelUsed` to the `DiagramConversation` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."AiCreditUsage" DROP CONSTRAINT "AiCreditUsage_userId_fkey";

-- AlterTable
ALTER TABLE "public"."DiagramConversation" DROP COLUMN "costInCredits",
DROP COLUMN "costInUsd",
ADD COLUMN     "costUsd" DECIMAL(10,6),
ADD COLUMN     "creditsUsed" DECIMAL(10,4) NOT NULL,
ADD COLUMN     "modelUsed" TEXT NOT NULL;

-- DropTable
DROP TABLE "public"."AiCreditUsage";

-- CreateTable
CREATE TABLE "public"."UserCreditHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "billingCycleStartDate" TIMESTAMPTZ(6) NOT NULL,
    "billingCycleEndDate" TIMESTAMPTZ(6) NOT NULL,
    "planCreditsLimit" DECIMAL(10,4) NOT NULL,
    "planCreditsUsed" DECIMAL(10,4) NOT NULL,
    "planCostUsd" DECIMAL(10,6) NOT NULL,
    "topupCreditsAvailable" DECIMAL(10,4) NOT NULL,
    "topupCreditsUsed" DECIMAL(10,4) NOT NULL,
    "topupCostUsd" DECIMAL(10,6) NOT NULL,
    "topupCreditsCarried" DECIMAL(10,4) NOT NULL,
    "totalCreditsLimit" DECIMAL(10,4) NOT NULL,
    "totalCreditsUsed" DECIMAL(10,4) NOT NULL,
    "totalCostUsd" DECIMAL(10,6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserCreditHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CreditTopup" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "creditsAmount" DECIMAL(10,4) NOT NULL,
    "priceUsd" DECIMAL(10,6) NOT NULL,
    "paymentProvider" TEXT NOT NULL,
    "externalOrderId" TEXT,
    "status" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "CreditTopup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserCreditBalance" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "billingCycleStartDate" TIMESTAMPTZ(6) NOT NULL,
    "billingCycleEndDate" TIMESTAMPTZ(6) NOT NULL,
    "planCreditsLimit" DECIMAL(10,4) NOT NULL,
    "planCreditsUsed" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "planCostUsd" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "topupCreditsAvailable" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "topupCreditsUsed" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "topupCostUsd" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "totalCreditsLimit" DECIMAL(10,4) NOT NULL,
    "totalCreditsUsed" DECIMAL(10,4) NOT NULL,
    "totalCostUsd" DECIMAL(10,6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "UserCreditBalance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserCreditHistory_userId_billingCycleStartDate_idx" ON "public"."UserCreditHistory"("userId", "billingCycleStartDate");

-- CreateIndex
CREATE INDEX "UserCreditHistory_billingCycleStartDate_idx" ON "public"."UserCreditHistory"("billingCycleStartDate");

-- CreateIndex
CREATE INDEX "CreditTopup_userId_status_idx" ON "public"."CreditTopup"("userId", "status");

-- CreateIndex
CREATE INDEX "CreditTopup_status_createdAt_idx" ON "public"."CreditTopup"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserCreditBalance_userId_key" ON "public"."UserCreditBalance"("userId");

-- CreateIndex
CREATE INDEX "UserCreditBalance_userId_idx" ON "public"."UserCreditBalance"("userId");

-- CreateIndex
CREATE INDEX "UserCreditBalance_billingCycleEndDate_idx" ON "public"."UserCreditBalance"("billingCycleEndDate");

-- CreateIndex
CREATE INDEX "DiagramConversation_modelUsed_createdAt_idx" ON "public"."DiagramConversation"("modelUsed", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."UserCreditHistory" ADD CONSTRAINT "UserCreditHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CreditTopup" ADD CONSTRAINT "CreditTopup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserCreditBalance" ADD CONSTRAINT "UserCreditBalance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
