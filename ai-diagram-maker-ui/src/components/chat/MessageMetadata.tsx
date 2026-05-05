"use client";

import { DollarSign, Timer } from "lucide-react";
import { type CustomUIMessage, hasMessageMetadata } from '@/types/message-metadata';

interface MessageMetadataProps {
  message: CustomUIMessage;
}

import { config } from '@/lib/config';

export const MessageMetadata = ({ message }: MessageMetadataProps) => {
  // Only show metadata in development environment
  if (config.env.isProduction) return null;
  
  if (!hasMessageMetadata(message) || !message.metadata) return null;

  const metadata = message.metadata;
  const hasRelevantMetadata = 
    metadata.totalTokens || 
    metadata.inputTokens ||
    metadata.outputTokens ||
    metadata.cachedInputTokens ||
    metadata.cacheWriteInputTokens ||
    metadata.totalCost || 
    metadata.executionTime || 
    metadata.model;

  if (!hasRelevantMetadata) return null;

  return (
    <div className="mt-2 pt-2 border-t border-border">
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {metadata.totalTokens && (
          <div className="flex items-center space-x-1" title="Token Usage">
            <span className="w-3 h-3 text-center text-xs font-bold">T</span>
            <span>{metadata.totalTokens.toLocaleString()}</span>
          </div>
        )}

        {(metadata.inputTokens || metadata.outputTokens || metadata.cachedInputTokens || metadata.cacheWriteInputTokens) && (
          <div className="flex items-center space-x-1" title="AI token usage breakdown">
            <span className="font-semibold">AI</span>
            <span>
              i:{(metadata.inputTokens ?? 0).toLocaleString()} o:{(metadata.outputTokens ?? 0).toLocaleString()}
              {(metadata.cachedInputTokens ?? 0) > 0 ? ` c:${(metadata.cachedInputTokens ?? 0).toLocaleString()}` : ""}
              {(metadata.cacheWriteInputTokens ?? 0) > 0 ? ` cw:${(metadata.cacheWriteInputTokens ?? 0).toLocaleString()}` : ""}
            </span>
          </div>
        )}
        
        {metadata.totalCost && (
          <div className="flex items-center space-x-1" title="Cost">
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
