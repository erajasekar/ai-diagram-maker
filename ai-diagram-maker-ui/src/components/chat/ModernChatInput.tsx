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
  Check,
  Workflow,
  ArrowLeftRight,
  Database,
  Box,
  Layers,
  Shapes,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useHasCredits } from "@/hooks/useCredits";
import { cn } from "@/lib/utils";
import { CHAT_DIAGRAM_TYPE_OPTIONS } from "@/lib/diagram-type-options";
import { PricingModal } from "@/components/pricing/PricingModal";
import { ChatCreditDisplay } from "./ChatCreditDisplay";

/** Same icons as code-to-diagram (DiagramConfigStep). Auto = Shapes (any diagram type). */
const DIAGRAM_TYPE_ICONS: Record<string, LucideIcon> = {
  auto: Shapes,
  flowchart: Workflow,
  sequence: ArrowLeftRight,
  erd: Database,
  uml: Box,
  system_architecture: Layers,
};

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
}: ModernChatInputProps) => {
  const { hasCredits, isLoading: creditsLoading } = useHasCredits();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showPricingModal, setShowPricingModal] = useState(false);

  const canSubmit = !isLoading && !creditsLoading && hasCredits && (input.trim() || files?.length);

  const selectedDiagramLabel =
    CHAT_DIAGRAM_TYPE_OPTIONS.find((opt) => opt.value === diagramType)?.label ?? "Auto";
  const DiagramTypeIcon = DIAGRAM_TYPE_ICONS[diagramType] ?? DIAGRAM_TYPE_ICONS.auto;

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      const maxHeight = 120; // ~6 lines
      textarea.style.height = Math.min(scrollHeight, maxHeight) + 'px';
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
              "min-h-[48px] max-h-[120px] overflow-y-auto",
              "scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent"
            )}
            rows={1}
          />

          {/* Bottom Controls Bar */}
          <div className="flex items-center justify-between px-3 pb-3">
            {/* Left side - Credits, Attach, Code, and Icons buttons */}
            <div className="flex items-center gap-1">
              <ChatCreditDisplay
                onBuyCredits={() => setShowPricingModal(true)}
              />
              <div className="w-px h-5 bg-border/60" aria-hidden />
              <Button
                type="button"
                variant="ghost"
                size="sm"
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
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={!hasCredits}
                          className={cn(
                            "h-8 w-8 p-0 rounded-full transition-all duration-200",
                            "hover:bg-muted/80 hover:scale-105",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                            diagramType !== "auto" && "bg-primary/10 text-primary hover:bg-primary/15"
                          )}
                        >
                          <DiagramTypeIcon className="w-4 h-4 shrink-0" />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      Diagram type: {selectedDiagramLabel}
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="start" className="min-w-[180px]">
                        {CHAT_DIAGRAM_TYPE_OPTIONS.map((opt) => {
                          const Icon = DIAGRAM_TYPE_ICONS[opt.value] ?? Shapes;
                          return (
                            <DropdownMenuItem
                              key={opt.value}
                              onClick={() => onDiagramTypeChange(opt.value)}
                            >
                              {diagramType === opt.value ? (
                                <Check className="w-4 h-4 mr-2 text-primary shrink-0" />
                              ) : (
                                <span className="w-4 h-4 mr-2 inline-block shrink-0" aria-hidden />
                              )}
                              <Icon className="w-4 h-4 mr-2 shrink-0 text-muted-foreground" />
                              {opt.label}
                            </DropdownMenuItem>
                          );
                        })}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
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
                  onClick={() => setShowPricingModal(true)}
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
