"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, ChevronDown, FileCode, Network, Gem } from "lucide-react";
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
  canExportPng?: boolean;
  canExportPdf?: boolean;
  canExportMermaid?: boolean;
  canExportDrawio?: boolean;
  onUpgradeRequired?: (location: string) => void;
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
  canExportPng = true,
  canExportPdf = true,
  canExportMermaid = true,
  canExportDrawio = true,
  onUpgradeRequired,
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
    if (!canExportPng) {
      onUpgradeRequired?.("export_png");
      return;
    }
    void onExportPng(ratio);
    setIsOpen(false);
  };

  const handleExportPdf = (orientation: PdfPageOrientation) => {
    if (!canExportPdf) {
      onUpgradeRequired?.("export_pdf");
      return;
    }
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
          <span className="inline-flex items-center gap-1">
            Export as PNG
            {!canExportPng && <Gem className="w-3 h-3 text-primary" fill="currentColor" />}
          </span>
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
                    "text-muted-foreground",
                    !canExportPng && "opacity-45"
                  )}
                  aria-label={ratio.label}
                  aria-disabled={!canExportPng}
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
          <span className="inline-flex items-center gap-1">
            Export as PDF
            {!canExportPdf && <Gem className="w-3 h-3 text-primary" fill="currentColor" />}
          </span>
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
                      "text-muted-foreground",
                      !canExportPdf && "opacity-45"
                    )}
                    aria-label={label}
                    aria-disabled={!canExportPdf}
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
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuItem
                  onClick={() => {
                    if (!canExportMermaid) {
                      onUpgradeRequired?.("export_mermaid");
                      return;
                    }
                    void onExportMermaid();
                  }}
                  className={cn("cursor-pointer", !canExportMermaid && "opacity-45")}
                >
                  <Image
                    src={mermaidIconSrc}
                    alt="Mermaid"
                    width={16}
                    height={16}
                    className="w-4 h-4 mr-2"
                  />
                  Export as Mermaid
                  {!canExportMermaid && <Gem className="w-2.5 h-2.5 ml-auto text-primary" fill="currentColor" />}
                </DropdownMenuItem>
              </TooltipTrigger>
              {!canExportMermaid && (
                <TooltipContent side="left" className="text-xs">
                  Export as Mermaid
                </TooltipContent>
              )}
            </Tooltip>
          </>
        )}

        {/* ── Draw.io ── */}
        {onExportDrawio && (
          <>
            <DropdownMenuSeparator />
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuItem
                  onClick={() => {
                    if (!canExportDrawio) {
                      onUpgradeRequired?.("export_drawio");
                      return;
                    }
                    onExportDrawio();
                  }}
                  className={cn("cursor-pointer", !canExportDrawio && "opacity-45")}
                >
                  <Network className="w-4 h-4 mr-2" />
                  Export as Draw.io
                  {!canExportDrawio && <Gem className="w-2.5 h-2.5 ml-auto text-primary" fill="currentColor" />}
                </DropdownMenuItem>
              </TooltipTrigger>
              {!canExportDrawio && (
                <TooltipContent side="left" className="text-xs">
                  Export as Draw.io
                </TooltipContent>
              )}
            </Tooltip>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
