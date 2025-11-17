-- AlterTable
ALTER TABLE "public"."UserTracking" ADD COLUMN     "affiliateCode" VARCHAR(255);

-- CreateIndex
CREATE INDEX "UserTracking_affiliateCode_idx" ON "public"."UserTracking"("affiliateCode");
