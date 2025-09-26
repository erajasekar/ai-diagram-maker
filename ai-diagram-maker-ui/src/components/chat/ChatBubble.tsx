"use client";

import { cn } from "@/lib/utils";

interface ChatBubbleProps {
  role: "user" | "assistant" | "system";
  children: React.ReactNode;
  className?: string;
}

export const ChatBubble = ({ role, children, className }: ChatBubbleProps) => {
  const isUser = role === "user";
  const isSystem = role === "system";
  
  // Custom rounded corners for user messages (logo-inspired shape)
  // Bottom-left and top-right corners are more rounded
  const userBubbleStyle = {
    borderRadius: "1px 8px 1px 8px" // top-left, top-right, bottom-right, bottom-left
  };
  
  // Standard rounded corners for assistant/system messages
  const assistantBubbleStyle = {
    borderRadius: "12px 1px 12px 1px" // top-left, top-right, bottom-right, bottom-left
  };

  return (
    <div
      className={cn(
        "max-w-[80%] px-4 py-2 shadow-sm",
        isUser
          ? "bg-primary text-primary-foreground"
          : "bg-card text-card-foreground border border-border/50",
        className
      )}
      style={isUser ? userBubbleStyle : assistantBubbleStyle}
    >
      {children}
    </div>
  );
};
