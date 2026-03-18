-- Add aspect ratio used for published PNG renders (defaults to original)
ALTER TABLE "public"."PublishedDiagram"
ADD COLUMN "aspectRatio" TEXT NOT NULL DEFAULT 'original';

