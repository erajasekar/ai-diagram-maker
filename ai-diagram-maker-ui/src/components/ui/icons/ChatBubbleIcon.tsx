import React from 'react';
import { cn } from '@/lib/utils';

interface ChatBubbleIconProps {
  className?: string;
  size?: number;
}

export const ChatBubbleIcon = ({ className, size = 16 }: ChatBubbleIconProps) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      {/* Logo-style shape: sharp top-left & bottom-right corners, more rounded top-right & bottom-left corners */}
      <path
        d="M2 2 L10 2 Q14 2 14 6 L14 10 L14 14 L6 14 Q2 14 2 10 L2 2 Z"
        fill="currentColor"
      />
    </svg>
  );
};
