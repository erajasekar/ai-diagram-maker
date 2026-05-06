"use client";

import { useState, useCallback, useRef } from "react";
import {
  SquareArrowOutUpRight,
  Link2Off,
  Copy,
  Check,
  Loader2,
  Gem,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ASPECT_RATIOS, type AspectRatio } from "@/lib/diagram-export";
import { cn } from "@/lib/utils";
import { AspectRatioVisualIcon } from "./AspectRatioVisualIcon";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface PublishControlProps {
  compiledSvg: string | null;
  isPublished: boolean;
  showRepublish: boolean;
  publishAspectRatio: AspectRatio | null;
  publishedUrl: string | null;
  onPublishAspectRatioChange?: (ratio: AspectRatio) => void;
  onPublish?: () => Promise<void>;
  onUnpublish?: () => Promise<void>;
  buttonClassName?: string;
  iconClassName?: string;
  /** Coach marks: header has two instances; suffixed ids avoid duplicates. */
  onboardingLayout?: "mobile" | "desktop";
  /** Show a disabled publish control with coach-mark id when there is no SVG yet (empty-diagram tour). */
  onboardingPlaceholder?: boolean;
  canPublishImage?: boolean;
  onUpgradeRequired?: (location: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * PublishControl — always-visible dropdown for publishing a diagram as a
 * public image link. Consolidates size selection, publish/unpublish, and
 * copy-link actions into a single coherent control.
 *
 * Feedback is inline: after publish the URL is auto-copied and the copy item
 * briefly shows a check icon. No toast notifications are fired.
 */
export function PublishControl({
  compiledSvg,
  isPublished,
  showRepublish,
  publishAspectRatio,
  publishedUrl,
  onPublishAspectRatioChange,
  onPublish,
  onUnpublish,
  buttonClassName,
  iconClassName,
  onboardingLayout,
  onboardingPlaceholder = false,
  canPublishImage = true,
  onUpgradeRequired,
}: PublishControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showCopiedFeedback = useCallback(() => {
    setIsCopied(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setIsCopied(false), 2000);
  }, []);

  const handlePublish = useCallback(async () => {
    if (!canPublishImage) {
      onUpgradeRequired?.("publish_image");
      return;
    }
    if (!onPublish || isPublishing) return;
    setIsPublishing(true);
    try {
      await onPublish();
      // Parent already copies URL to clipboard; just show feedback here
      showCopiedFeedback();
      setIsOpen(false);
    } finally {
      setIsPublishing(false);
    }
  }, [canPublishImage, onUpgradeRequired, onPublish, isPublishing, showCopiedFeedback]);

  const handleUnpublish = useCallback(async () => {
    if (!onUnpublish || isUnpublishing) return;
    setIsUnpublishing(true);
    try {
      await onUnpublish();
      setIsOpen(false);
    } finally {
      setIsUnpublishing(false);
    }
  }, [onUnpublish, isUnpublishing]);

  const handleCopyUrl = useCallback(async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      showCopiedFeedback();
    } catch {
      // Fallback: nothing — clipboard API may be blocked in some contexts
    }
  }, [publishedUrl, showCopiedFeedback]);

  if (!compiledSvg) {
    if (!onboardingPlaceholder) return null;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled
              id={
                onboardingLayout
                  ? `onboarding-publish-${onboardingLayout}`
                  : undefined
              }
              className={cn(buttonClassName)}
              aria-label="Publish image"
            >
              <SquareArrowOutUpRight
                className={cn(iconClassName ?? "w-4 h-4")}
              />
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Publish after you save and generate a diagram</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  const canPublish = !!onPublish && canPublishImage;
  const publishEnabled = !!publishAspectRatio;
  const publishLabel = isPublished ? "Republish" : "Publish";
  const showPublishAction = canPublish && (!isPublished || showRepublish);
  const showUnpublishAction = isPublished && !!onUnpublish;

  return (
    <DropdownMenu
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen && !canPublishImage) {
          onUpgradeRequired?.("publish_image");
          return;
        }
        setIsOpen(nextOpen);
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              id={
                onboardingLayout
                  ? `onboarding-publish-${onboardingLayout}`
                  : undefined
              }
              className={cn(
                buttonClassName,
                "relative",
                !canPublishImage && "opacity-45",
                isPublished && "text-primary"
              )}
              aria-label="Publish image"
            >
              {isCopied ? (
                <Check className={cn(iconClassName ?? "w-4 h-4", "text-green-600")} />
              ) : (
                <SquareArrowOutUpRight className={cn(iconClassName ?? "w-4 h-4")} />
              )}
              {!canPublishImage && (
                <Gem className="absolute -top-0.5 -right-0.5 w-2 h-2 text-primary" fill="currentColor" />
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>
            {!canPublishImage
              ? "Publish image"
              : isPublished
                ? "Image published"
                : "Publish image"}
          </p>
        </TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="w-52" sideOffset={5}>
        {/* ── Size Selection ── */}
        <div className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Image Size
        </div>
        <div className="px-2 pb-2 flex flex-wrap gap-1.5">
          {ASPECT_RATIOS.map((ratio) => {
            const isSelected = publishAspectRatio === ratio.value;
            return (
              <Tooltip key={ratio.value}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onPublishAspectRatioChange?.(ratio.value)}
                    className={cn(
                      "inline-flex items-center justify-center rounded-md transition-colors",
                      "w-8 h-8 shrink-0",
                      "hover:bg-accent hover:text-accent-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "bg-primary/10 text-primary ring-1 ring-primary/40"
                        : "text-muted-foreground"
                    )}
                    aria-label={ratio.label}
                    aria-pressed={isSelected}
                  >
                    <AspectRatioVisualIcon value={ratio.value} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {ratio.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <DropdownMenuSeparator />

        {/* ── Publish / Republish ── */}
        {showPublishAction && (
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  handlePublish();
                }}
                disabled={!publishEnabled || isPublishing}
                className={cn(
                  "cursor-pointer gap-2",
                  !publishEnabled && "opacity-50 cursor-not-allowed"
                )}
              >
                {isPublishing ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <SquareArrowOutUpRight className="w-4 h-4 shrink-0" />
                )}
                <span>{isPublishing ? "Publishing…" : publishLabel}</span>
              </DropdownMenuItem>
            </TooltipTrigger>
            {!publishEnabled && (
              <TooltipContent side="left" className="text-xs max-w-[160px]">
                Select a size above first
              </TooltipContent>
            )}
          </Tooltip>
        )}

        {/* ── Unpublish ── */}
        {showUnpublishAction && (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              handleUnpublish();
            }}
            disabled={isUnpublishing}
            className="cursor-pointer gap-2 text-destructive focus:text-destructive"
          >
            {isUnpublishing ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Link2Off className="w-4 h-4 shrink-0" />
            )}
            <span>{isUnpublishing ? "Unpublishing…" : "Unpublish"}</span>
          </DropdownMenuItem>
        )}

        {/* ── Copy Link ── */}
        {isPublished && publishedUrl && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                handleCopyUrl();
              }}
              className="cursor-pointer gap-2"
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4 shrink-0 text-green-600" />
                  <span className="text-green-600">URL copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>Copy image link</span>
                </>
              )}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
