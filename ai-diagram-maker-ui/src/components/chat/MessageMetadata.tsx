"use client";

import { DollarSign, Timer } from "lucide-react";
import { config } from "@/lib/config";
import {
  calculateAICredits,
  calculateCreditsFromUsdCost,
} from "@/lib/pricing/model-pricing";
import { type CustomUIMessage, hasMessageMetadata } from "@/types/message-metadata";

interface MessageMetadataProps {
  message: CustomUIMessage;
}

export const MessageMetadata = ({ message }: MessageMetadataProps) => {
  // Only show metadata in development environment
  if (config.env.isProduction) return null;
  
  if (!hasMessageMetadata(message) || !message.metadata) return null;

  const metadata = message.metadata;

  let credits: number | null = null;
  if (metadata.totalCost != null && metadata.totalCost > 0) {
    credits = calculateCreditsFromUsdCost(metadata.totalCost);
  } else if (
    metadata.model &&
    (metadata.inputTokens ?? 0) +
      (metadata.outputTokens ?? 0) +
      (metadata.cachedInputTokens ?? 0) +
      (metadata.cacheWriteInputTokens ?? 0) >
      0
  ) {
    credits = calculateAICredits(
      metadata.model,
      metadata.inputTokens ?? 0,
      metadata.outputTokens ?? 0,
      metadata.cachedInputTokens ?? 0,
      metadata.cacheWriteInputTokens ?? 0,
    ).credits;
  }

  const hasRelevantMetadata =
    !!metadata.totalTokens ||
    (credits !== null && credits > 0) ||
    (metadata.totalCost != null && metadata.totalCost > 0) ||
    !!metadata.executionTime;

  if (!hasRelevantMetadata) return null;

  return (
    <div className="mt-2 pt-2 border-t border-border">
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {!!metadata.totalTokens && (
          <div className="flex items-center space-x-1" title="Total tokens">
            <span className="w-3 h-3 text-center text-xs font-bold">T</span>
            <span>{metadata.totalTokens.toLocaleString()}</span>
          </div>
        )}

        {credits !== null && credits > 0 && (
          <div
            className="flex items-center space-x-1"
            title="AI credits (cost-based, same as account billing)"
          >
            <span>
              {credits} {credits === 1 ? "credit" : "credits"}
            </span>
          </div>
        )}

        {metadata.totalCost != null && metadata.totalCost > 0 && (
          <div className="flex items-center space-x-1" title="Cost (USD)">
            <DollarSign className="w-3 h-3" />
            <span>${metadata.totalCost.toFixed(4)}</span>
          </div>
        )}

        {metadata.executionTime && (
          <div className="flex items-center space-x-1" title="Execution Time">
            <Timer className="w-3 h-3" />
            <span>{(metadata.executionTime / 1000).toFixed(1)}s</span>
          </div>
        )}
      </div>
    </div>
  );
};
