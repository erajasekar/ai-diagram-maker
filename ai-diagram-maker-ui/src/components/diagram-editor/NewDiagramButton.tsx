"use client";

import { Plus } from "lucide-react";
import { Button } from '@/components/ui/button';

interface NewDiagramButtonProps {
  onClick: () => void;
}

export function NewDiagramButton({ onClick }: NewDiagramButtonProps) {
  return (
    <Button
      onClick={onClick}
      className="w-full justify-start bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700 text-primary-foreground border-0 shadow-sm transition-all duration-200 hover:shadow-md hover:scale-105"
    >
      <div className="flex items-center gap-2">
        <Plus className="w-4 h-4 shrink-0" />
        <span className="font-medium">New Diagram</span>
      </div>
    </Button>
  );
}
