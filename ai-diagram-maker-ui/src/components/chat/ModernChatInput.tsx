"use client";

import {
  Send,
  Paperclip,
  X,
  FileImage,
  FileText,
  Code2,
  Zap,
  ImagePlus,
  Workflow,
  Lightbulb,
  Info,
} from "lucide-react";
import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCreditDetails } from "@/hooks/useCredits";
import { cn } from "@/lib/utils";
import { PricingModal } from "@/components/pricing/PricingModal";
import { recordUpgradeClickAction } from "@/app/actions/user-event-actions";
import { ChatCreditDisplay } from "./ChatCreditDisplay";
import { DiagramTypeSelector } from "./DiagramTypeSelector";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { InteractionMode } from "@/lib/diagram-types";

const PLAN_NUDGE_CHAR_THRESHOLD = 150;
const PLAN_MODE_USED_KEY = "adm_plan_mode_used";
const PLAN_NUDGE_SESSION_KEY = "adm_plan_nudge_sessions";
const PLAN_NUDGE_MAX_SESSIONS = 5;

const TOGGLE_CONTAINER_CLASSES =
  "flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border";
const INACTIVE_BUTTON_CLASSES =
  "text-muted-foreground hover:text-foreground hover:bg-background/50";

interface ModernChatInputProps {
  input: string;
  onInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  files: FileList | undefined;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (index: number) => void;
  onTriggerFileInput: () => void;
  onTriggerCodeUpload: () => void;
  showCodeUpload?: boolean;
  iconsEnabled?: boolean;
  onIconsToggle?: (enabled: boolean) => void;
  /** Selected diagram type; "auto" = no enhancement. */
  diagramType?: string;
  onDiagramTypeChange?: (value: string) => void;
  /** Current interaction mode (plan vs generate). */
  interactionMode?: InteractionMode;
  onInteractionModeChange?: (mode: InteractionMode) => void;
}

export const ModernChatInput = ({
  input,
  onInputChange,
  onSubmit,
  isLoading,
  files,
  fileInputRef,
  onFileChange,
  onRemoveFile,
  onTriggerFileInput,
  onTriggerCodeUpload,
  showCodeUpload = true,
  iconsEnabled = false,
  onIconsToggle,
  diagramType = "auto",
  onDiagramTypeChange,
  interactionMode = "generate",
  onInteractionModeChange,
}: ModernChatInputProps) => {
  const {
    hasCredits,
    remainingCredits,
    totalCredits,
    usedCredits,
    isBasicPlanForCreditWarning,
    isLoading: creditsSwrLoading,
    error: creditsError,
  } = useCreditDetails();
  const creditsLoading =
    creditsSwrLoading ||
    (remainingCredits === undefined && !creditsError);

  let showCreditUsageWarning = false;
  let creditUsagePercentUsed: number | undefined;
  if (!creditsError && !creditsLoading) {
    if (
      remainingCredits !== undefined &&
      totalCredits !== undefined &&
      usedCredits !== undefined &&
      isBasicPlanForCreditWarning === true
    ) {
      const total = totalCredits;
      const used = usedCredits;
      const remaining = remainingCredits;
      if (
        Number.isFinite(total) &&
        total > 0 &&
        hasCredits &&
        remaining > 0 &&
        used * 100 >= total * 80
      ) {
        showCreditUsageWarning = true;
        creditUsagePercentUsed = Math.min(100, Math.round((used / total) * 100));
      }
    }
  }

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showPricingModal, setShowPricingModal] = useState(false);

  const openPricingModal = (location: string) => {
    void recordUpgradeClickAction({
      location,
      action: "open_pricing_modal",
    });
    setShowPricingModal(true);
  };
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  // Default true to avoid flash; corrected on mount from localStorage
  const [hasUsedPlanMode, setHasUsedPlanMode] = useState(true);

  useEffect(() => {
    const used = localStorage.getItem(PLAN_MODE_USED_KEY) === "true";
    setHasUsedPlanMode(used);
    if (!used) {
      // Increment session counter for auto-dismiss after max sessions
      const sessions = parseInt(sessionStorage.getItem(PLAN_NUDGE_SESSION_KEY) ?? "0", 10);
      if (sessions >= PLAN_NUDGE_MAX_SESSIONS) {
        localStorage.setItem(PLAN_MODE_USED_KEY, "true");
        setHasUsedPlanMode(true);
      } else {
        sessionStorage.setItem(PLAN_NUDGE_SESSION_KEY, String(sessions + 1));
      }
    }
  }, []);

  const handleModeChange = (mode: InteractionMode) => {
    if (mode === "plan") {
      localStorage.setItem(PLAN_MODE_USED_KEY, "true");
      setHasUsedPlanMode(true);
    }
    onInteractionModeChange?.(mode);
  };

  const showPlanNudge =
    !nudgeDismissed &&
    interactionMode === "generate" &&
    input.trim().length > PLAN_NUDGE_CHAR_THRESHOLD &&
    !!onInteractionModeChange;

  const canSubmit = !isLoading && !creditsLoading && hasCredits && (input.trim() || files?.length);

  // Auto-resize textarea and track whether content overflows (so we only show scrollbar when needed)
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      const maxHeight = 120; // ~6 lines
      textarea.style.height = Math.min(scrollHeight, maxHeight) + 'px';
      setIsOverflowing(scrollHeight > maxHeight);
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSubmit) {
        onSubmit(e as React.FormEvent);
      }
    }
  };

  const getPlaceholderText = () => {
    if (creditsLoading) return "Loading...";
    if (!hasCredits) return "Free credits used. Upgrade to keep creating more diagrams. ";
    return "Describe your diagram... (Enter to send, Shift+Enter for new line)";
  };

  return (
    <div className="relative">
      {/* File Attachments Preview - Above input */}
      {files && files.length > 0 && (
        <div className="mb-3 px-4">
          <div className="bg-card border border-border/60 rounded-xl p-3 shadow-sm">
            <div className="text-xs text-muted-foreground mb-2 font-medium">
              Attachments ({files.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from(files).map((file, index) => (
                <div
                  key={index}
                  className="group relative flex items-center bg-muted/50 hover:bg-muted/80 transition-colors duration-200 rounded-lg p-2 pr-8 border border-border/40"
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    {file.type.startsWith('image/') ? (
                      <FileImage className="w-4 h-4 text-primary flex-shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className="text-sm text-foreground truncate max-w-[120px]" title={file.name}>
                      {file.name}
                    </span>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {(file.size / 1024).toFixed(1)}KB
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveFile(index)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-destructive/10 hover:text-destructive"
                    title="Remove file"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileChange}
        multiple
        accept="image/*,.pdf,.txt,.md,.doc,.docx"
        className="hidden"
      />

      {/* Smart Plan Mode Nudge - shown when prompt is long and in generate mode */}
      {showPlanNudge && (
        <div className="mx-4 mb-2 flex items-center gap-2 px-3 py-2 bg-primary/5 border border-primary/20 rounded-xl text-xs animate-in slide-in-from-top-2 duration-200">
          <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-muted-foreground flex-1">
            Complex prompt —{" "}
            <span className="text-foreground font-medium">Plan mode</span>{" "}
            could improve quality
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-primary hover:text-primary/80 hover:bg-primary/10 shrink-0"
            onClick={() => {
              setNudgeDismissed(true);
              handleModeChange("plan");
            }}
          >
            Try Plan
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/80 shrink-0"
            onClick={() => setNudgeDismissed(true)}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      )}

      {/* Basic plan: high credit usage (≥80% used, still has remaining) */}
      {showCreditUsageWarning && (
        <div
          className={cn(
            "mx-4 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs",
            "animate-in slide-in-from-top-2 duration-200"
          )}
        >
          <Info className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <p className="min-w-0 flex-1 text-muted-foreground leading-snug">
            <span className="tabular-nums font-medium text-foreground">
              {creditUsagePercentUsed ?? 0}%
            </span>{" "}
            of credit used.{" "}
            <button
              type="button"
              className="font-medium text-primary underline underline-offset-2 decoration-primary/60 hover:decoration-primary"
              onClick={() => openPricingModal("chat_credit_usage_warning_buy_credits")}
            >
              Buy credit
            </button>{" "}
            to continue creating diagrams.
          </p>
        </div>
      )}

      {/* Main Input Container */}
      <div className="relative mx-4 mb-4">
        <div className="relative bg-card border border-border/60 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 focus-within:border-primary/50 focus-within:shadow-xl focus-within:shadow-primary/5">
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={onInputChange}
            onKeyDown={handleKeyDown}
            placeholder={getPlaceholderText()}
            disabled={isLoading || !hasCredits}
            className={cn(
              "w-full resize-none bg-transparent px-4 py-3 pr-24 text-sm placeholder:text-muted-foreground focus:outline-none",
              "min-h-[48px] max-h-[120px]",
              isOverflowing ? "overflow-y-auto scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent" : "overflow-y-hidden"
            )}
            rows={1}
          />

          {/* Bottom Controls Bar */}
          <div className="flex items-center justify-between px-3 pb-3">
            {/* Left side - Mode toggle, Credits, Attach, Code, and Icons buttons */}
            <div className="flex items-center gap-1">
              {/* Plan / Generate mode toggle - leftmost, highest-level decision */}
              {onInteractionModeChange && (
                <>
                  <div id="onboarding-mode-toggle" className={cn(TOGGLE_CONTAINER_CLASSES, "relative")}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          onClick={() => handleModeChange("plan")}
                          variant={interactionMode === "plan" ? "default" : "ghost"}
                          size="sm"
                          className={cn(
                            "h-7 px-2 text-xs transition-all relative",
                            interactionMode !== "plan" && INACTIVE_BUTTON_CLASSES
                          )}
                        >
                          {/* Pulsing dot: shown for new users who have never used plan mode */}
                          {!hasUsedPlanMode && interactionMode === "generate" && (
                            <span className="absolute -top-1.5 -right-1.5 flex h-2.5 w-2.5 z-10">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                            </span>
                          )}
                          <Lightbulb className="w-3.5 h-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        <p>Plan — think before drawing</p>
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          onClick={() => handleModeChange("generate")}
                          variant={interactionMode === "generate" ? "default" : "ghost"}
                          size="sm"
                          className={cn(
                            "h-7 px-2 text-xs transition-all",
                            interactionMode !== "generate" && INACTIVE_BUTTON_CLASSES
                          )}
                        >
                          <Workflow className="w-3.5 h-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        <p>Generate — create diagram instantly</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="w-px h-5 bg-border/60" aria-hidden />
                </>
              )}
              <ChatCreditDisplay
                onBuyCredits={() => openPricingModal("chat_credit_tooltip_buy_credits")}
              />
              <div className="w-px h-5 bg-border/60" aria-hidden />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                id="onboarding-attach-file"
                onClick={onTriggerFileInput}
                disabled={!hasCredits}
                className={cn(
                  "h-8 w-8 p-0 rounded-full transition-all duration-200",
                  "hover:bg-muted/80 hover:scale-105",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
                title="Attach files (images, PDFs, documents)"
              >
                <Paperclip className="w-4 h-4" />
              </Button>
              {onDiagramTypeChange && (
                <DiagramTypeSelector
                  value={diagramType}
                  onChange={onDiagramTypeChange}
                  disabled={!hasCredits}
                  triggerId="onboarding-diagram-type"
                />
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                id="onboarding-code-upload"
                onClick={onTriggerCodeUpload}
                disabled={!hasCredits || !showCodeUpload}
                className={cn(
                  "h-8 w-8 p-0 rounded-full transition-all duration-200",
                  "hover:bg-muted/80 hover:scale-105",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
                title={!showCodeUpload ? "Code upload is only available when creating a new diagram" : "Generate diagram from code repository"}
              >
                <Code2 className="w-4 h-4" />
              </Button>
              {onIconsToggle && (
                <Button
                  type="button"
                  variant={iconsEnabled ? "default" : "ghost"}
                  size="sm"
                  id="onboarding-icons-toggle"
                  onClick={() => onIconsToggle(!iconsEnabled)}
                  disabled={!hasCredits}
                  className={cn(
                    "h-8 w-8 p-0 rounded-full transition-all duration-200",
                    "hover:bg-muted/80 hover:scale-105",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    iconsEnabled && "bg-primary/20 hover:bg-primary/30 shadow-sm"
                  )}
                  title={iconsEnabled ? "Icons enabled - Click to disable" : "Add visual icons to diagram shapes"}
                >
                  <ImagePlus className={cn(
                    "w-4 h-4 transition-colors",
                    iconsEnabled && "text-primary"
                  )} />
                </Button>
              )}
            </div>

            {/* Right side - Send/Upgrade button */}
            <div className="flex items-center">
              {!hasCredits && !creditsLoading ? (
                // Show Upgrade button when no credits
                <Button
                  type="button"
                  onClick={() => openPricingModal("chat_input_upgrade_button")}
                  size="sm"
                  className={cn(
                    "h-8 px-4 rounded-full",
                    "bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700",
                    "text-primary-foreground shadow-sm transition-all duration-200 hover:shadow-md",
                    "hover:scale-105 active:scale-95 gap-1"
                  )}
                  title="Upgrade to get more credits"
                >
                  <Zap className="w-4 h-4 mr-1.5" />
                  <span className="text-sm font-medium">Upgrade</span>
                </Button>
              ) : (
                // Show Send button when has credits
                <Button
                  type="button"
                  onClick={(e) => canSubmit && onSubmit(e as React.FormEvent)}
                  disabled={!canSubmit}
                  size="sm"
                  className={cn(
                    "h-8 w-8 p-0 rounded-full transition-all duration-200",
                    "bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground",
                    "hover:scale-105 active:scale-95",
                    "shadow-sm hover:shadow-md",
                    canSubmit && "animate-pulse-subtle"
                  )}
                  title={hasCredits ? "Send message (Enter)" : "No credits available"}
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Modal */}
      <PricingModal
        open={showPricingModal}
        onOpenChange={setShowPricingModal}
      />
    </div>
  );
};
