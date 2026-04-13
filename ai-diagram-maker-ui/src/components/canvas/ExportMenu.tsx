"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, ChevronDown, FileCode, Network } from "lucide-react";
import {
  ASPECT_RATIOS,
  type AspectRatio,
  type PdfPageOrientation,
} from "@/lib/diagram-export";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AspectRatioVisualIcon } from "./AspectRatioVisualIcon";

interface ExportMenuProps {
  onExportSvg: () => void;
  onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  onExportPdf: (orientation: PdfPageOrientation) => Promise<void>;
  onExportDrawio?: () => void;
  onExportMermaid?: () => void | Promise<void>;
  variant?: "ghost" | "default" | "outline";
  size?: "sm" | "default" | "icon";
  /** Header renders two menus (mobile/desktop); scoped ids avoid duplicate DOM ids. Omit for secondary instances (e.g. fullscreen). */
  onboardingLayout?: "mobile" | "desktop";
  /** Disabled trigger (e.g. product tour on an empty diagram — keep coach-mark target in DOM). */
  triggerDisabled?: boolean;
}

/**
 * Reusable export menu component for diagram export functionality.
 * Provides SVG, PNG, PDF, and Draw.io export with inline size icons for PNG
 * (matching the publish image dropdown UX).
 */
export const ExportMenu = ({
  onExportSvg,
  onExportPng,
  onExportPdf,
  onExportDrawio,
  onExportMermaid,
  variant = "ghost",
  size = "sm",
  onboardingLayout,
  triggerDisabled = false,
}: ExportMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    const compute = () => setIsDarkTheme(root.classList.contains("dark"));
    compute();

    const observer = new MutationObserver(compute);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const mermaidIconSrc = isDarkTheme ? "/mermaid-icon-dark.png" : "/mermaid-icon-white.png";

  const handleExportPng = (ratio: AspectRatio) => {
    void onExportPng(ratio);
    setIsOpen(false);
  };

  const handleExportPdf = (orientation: PdfPageOrientation) => {
    void onExportPdf(orientation);
    setIsOpen(false);
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant={variant}
              size={size}
              disabled={triggerDisabled}
              id={
                onboardingLayout
                  ? `onboarding-export-${onboardingLayout}`
                  : undefined
              }
            >
              <Download className="w-4 h-4 mr-1" />
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Export diagram</p>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-52" sideOffset={5}>
        {/* ── SVG ── */}
        <DropdownMenuItem onClick={onExportSvg} className="cursor-pointer">
          <FileCode className="w-4 h-4 mr-2" />
          Export as SVG
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* ── PNG (inline size icons) ── */}
        <div className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Export as PNG
        </div>
        <div className="px-2 pb-2 flex flex-wrap gap-1.5">
          {ASPECT_RATIOS.map((ratio) => (
            <Tooltip key={ratio.value}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => handleExportPng(ratio.value)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-md transition-colors",
                    "w-8 h-8 shrink-0",
                    "hover:bg-accent hover:text-accent-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "text-muted-foreground"
                  )}
                  aria-label={ratio.label}
                >
                  <AspectRatioVisualIcon value={ratio.value} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {ratio.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <DropdownMenuSeparator />

        {/* ── PDF (icon grid + tooltips, same pattern as PNG) ── */}
        <div className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Export as PDF
        </div>
        <div className="px-2 pb-2 flex flex-wrap gap-1.5">
          {(
            [
              { orientation: "portrait" as const, aspect: "a4-portrait" as const },
              { orientation: "landscape" as const, aspect: "a4-landscape" as const },
            ] as const
          ).map(({ orientation, aspect }) => {
            const label =
              ASPECT_RATIOS.find((r) => r.value === aspect)?.label ?? orientation;
            return (
              <Tooltip key={orientation}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handleExportPdf(orientation)}
                    className={cn(
                      "inline-flex items-center justify-center rounded-md transition-colors",
                      "w-8 h-8 shrink-0",
                      "hover:bg-accent hover:text-accent-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "text-muted-foreground"
                    )}
                    aria-label={label}
                  >
                    <AspectRatioVisualIcon value={aspect} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* ── Mermaid ── */}
        {onExportMermaid && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => void onExportMermaid()}
              className="cursor-pointer"
            >
              <Image
                src={mermaidIconSrc}
                alt="Mermaid"
                width={16}
                height={16}
                className="w-4 h-4 mr-2"
              />
              Export as Mermaid
            </DropdownMenuItem>
          </>
        )}

        {/* ── Draw.io ── */}
        {onExportDrawio && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onExportDrawio}
              className="cursor-pointer"
            >
              <Network className="w-4 h-4 mr-2" />
              Export as Draw.io
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
