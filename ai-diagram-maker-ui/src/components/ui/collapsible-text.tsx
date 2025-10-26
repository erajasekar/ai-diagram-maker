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
}

/**
 * A reusable component that automatically collapses text content if it exceeds a specified length.
 * Shows a "Show more/less" button to expand/collapse the content.
 * 
 * @param text - The text content to display
 * @param maxLength - Maximum characters to show when collapsed (default: 200)
 * @param className - Additional CSS classes for the text container
 * @param expandButtonClassName - Additional CSS classes for the expand/collapse button
 * @param variant - Visual variant for styling (default, user, assistant)
 */
export function CollapsibleText({
  text,
  maxLength = 200,
  className,
  expandButtonClassName,
  variant = "default"
}: CollapsibleTextProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // If text is shorter than maxLength, just display it normally
  if (text.length <= maxLength) {
    return <div className={className}>{text}</div>;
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
  const displayText = isExpanded ? text : text.slice(0, breakPoint);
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
        {displayText}
        {!isExpanded && hasMore && "..."}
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
