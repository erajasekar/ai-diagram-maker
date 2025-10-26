"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface CollapsibleTextProps {
  text: string;
  maxLength?: number;
  className?: string;
  expandButtonClassName?: string;
  variant?: "default" | "user" | "assistant";
  children?: React.ReactNode; // For rendering markdown or other React content
  renderContent?: (text: string) => React.ReactNode; // Custom render function
}

/**
 * A reusable component that automatically collapses text content if it exceeds a specified length.
 * Shows a "Show more/less" button to expand/collapse the content.
 * Supports rendering markdown or other React content through children or renderContent prop.
 * 
 * @param text - The raw text content (used to calculate length)
 * @param maxLength - Maximum characters to show when collapsed (default: 100)
 * @param className - Additional CSS classes for the text container
 * @param expandButtonClassName - Additional CSS classes for the expand/collapse button
 * @param variant - Visual variant for styling (default, user, assistant)
 * @param children - React content to render (if provided, used instead of text)
 * @param renderContent - Custom function to render text content
 */
export function CollapsibleText({
  text,
  maxLength = 100,
  className,
  expandButtonClassName,
  variant = "default",
  children,
  renderContent
}: CollapsibleTextProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // If text is shorter than maxLength, just display it normally
  if (text.length <= maxLength) {
    return (
      <div className={className}>
        {children || (renderContent ? renderContent(text) : text)}
      </div>
    );
  }
  
  // Find a good breaking point (end of word or sentence near maxLength)
  const findBreakPoint = (str: string, max: number): number => {
    if (str.length <= max) return str.length;
    
    // Try to break at sentence end (. ! ?)
    const sentenceEnd = str.lastIndexOf('.', max);
    if (sentenceEnd > max * 0.7) return sentenceEnd + 1;
    
    // Try to break at word boundary
    const lastSpace = str.lastIndexOf(' ', max);
    if (lastSpace > max * 0.7) return lastSpace;
    
    // Fallback to hard cut
    return max;
  };
  
  const breakPoint = findBreakPoint(text, maxLength);
  const truncatedText = text.slice(0, breakPoint);
  const hasMore = text.length > breakPoint;
  
  // Determine button styling based on variant
  const getButtonStyles = () => {
    switch (variant) {
      case "user":
        return "text-primary-foreground/70 hover:text-primary-foreground";
      case "assistant":
        return "text-muted-foreground hover:text-foreground";
      default:
        return "text-muted-foreground hover:text-foreground";
    }
  };
  
  return (
    <div className="space-y-1">
      <div className={className}>
        {isExpanded ? (
          // Show full content when expanded
          children || (renderContent ? renderContent(text) : text)
        ) : (
          // Show truncated content when collapsed
          <>
            {renderContent ? renderContent(truncatedText) : truncatedText}
            {hasMore && "..."}
          </>
        )}
      </div>
      
      {hasMore && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "flex items-center gap-1 text-xs font-medium transition-colors",
            getButtonStyles(),
            expandButtonClassName
          )}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? "Show less" : "Show more"}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-3 h-3" />
              Show less
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              Show more
            </>
          )}
        </button>
      )}
    </div>
  );
}
