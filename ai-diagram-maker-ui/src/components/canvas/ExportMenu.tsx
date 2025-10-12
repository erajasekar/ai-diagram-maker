"use client";

import { Download, ChevronDown, Image as ImageIcon, FileCode } from "lucide-react";
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/diagram-export';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';

interface ExportMenuProps {
  onExportSvg: () => void;
  onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  variant?: "ghost" | "default" | "outline";
  size?: "sm" | "default" | "icon";
}

/**
 * Reusable export menu component for diagram export functionality
 * Provides SVG export and PNG export with multiple aspect ratio options
 */
export const ExportMenu = ({
  onExportSvg,
  onExportPng,
  variant = "ghost",
  size = "sm"
}: ExportMenuProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          title="Export diagram"
        >
          <Download className="w-4 h-4 mr-1" />
          <ChevronDown className="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={onExportSvg} className="cursor-pointer">
          <FileCode className="w-4 h-4 mr-2" />
          Export as SVG
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="cursor-pointer">
            <ImageIcon className="w-4 h-4 mr-2" />
            Export as PNG
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {ASPECT_RATIOS.map((ratio) => (
              <DropdownMenuItem
                key={ratio.value}
                onClick={() => onExportPng(ratio.value)}
                className="cursor-pointer"
              >
                {ratio.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
