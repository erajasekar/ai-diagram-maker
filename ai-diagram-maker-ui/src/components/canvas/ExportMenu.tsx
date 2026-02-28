"use client";

import { Download, ChevronDown, Image as ImageIcon, FileCode, Network } from "lucide-react";
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/diagram-export';
import { isMobileViewport } from '@/lib/breakpoints';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';

interface ExportMenuProps {
  onExportSvg: () => void;
  onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  onExportDrawio?: () => void;
  variant?: "ghost" | "default" | "outline";
  size?: "sm" | "default" | "icon";
}

/**
 * Reusable export menu component for diagram export functionality
 * Provides SVG, PNG, and Draw.io export with multiple aspect ratio options for PNG
 * On mobile, PNG options are shown inline instead of in a submenu for better UX
 */
export const ExportMenu = ({
  onExportSvg,
  onExportPng,
  onExportDrawio,
  variant = "ghost",
  size = "sm"
}: ExportMenuProps) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(isMobileViewport());
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);

    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant={variant}
              size={size}
            >
              <Download className="w-4 h-4 mr-1" />
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom"><p>Export diagram</p></TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-48 md:w-56" sideOffset={5}>
        <DropdownMenuItem onClick={onExportSvg} className="cursor-pointer">
          <FileCode className="w-4 h-4 mr-2" />
          Export as SVG
        </DropdownMenuItem>

        {isMobile ? (
          // Mobile layout: Show PNG options directly in the menu
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
              Export as PNG
            </div>
            {ASPECT_RATIOS.map((ratio) => (
              <DropdownMenuItem
                key={ratio.value}
                onClick={() => onExportPng(ratio.value)}
                className="cursor-pointer pl-6"
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                {ratio.label}
              </DropdownMenuItem>
            ))}
          </>
        ) : (
          // Desktop layout: Use submenu for PNG options
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="cursor-pointer">
              <ImageIcon className="w-4 h-4 mr-2" />
              Export as PNG
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent
              className="max-h-[280px] overflow-y-auto w-56"
            >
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
        )}

        {/* Draw.io export option */}
        {onExportDrawio && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onExportDrawio} className="cursor-pointer">
              <Network className="w-4 h-4 mr-2" />
              Export as Draw.io
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
