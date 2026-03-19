"use client";

import { Maximize2 } from "lucide-react";
import type { AspectRatio } from "@/lib/diagram-export";

/**
 * A tiny rectangle whose proportions visually represent an aspect ratio.
 * Uses fixed pixel sizes that fit within a 20×20 icon bounding box.
 */
const RATIO_BOX_SIZES: Record<AspectRatio, { w: number; h: number }> = {
  original: { w: 16, h: 16 },
  "1:1": { w: 14, h: 14 },
  "4:3": { w: 16, h: 12 },
  "16:9": { w: 20, h: 11 },
  "a4-landscape": { w: 20, h: 14 },
  "a4-portrait": { w: 14, h: 20 },
};

export function AspectRatioVisualIcon({ value }: { value: AspectRatio }) {
  if (value === "original") {
    return <Maximize2 className="w-4 h-4" />;
  }
  const { w, h } = RATIO_BOX_SIZES[value];
  return (
    <div
      className="border-[1.5px] border-current rounded-[2px] flex-shrink-0"
      style={{ width: w, height: h }}
      aria-hidden
    />
  );
}
