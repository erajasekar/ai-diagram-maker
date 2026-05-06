"use client";

import { useState, useRef, useEffect, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from "sonner";
import type { DiagramChatPageProps } from './types';
import { ChatInterface } from './chat/ChatInterface';
import { ChatPanelToolbar } from './chat/ChatPanelToolbar';
import { CodeEditor } from './editor/CodeEditor';
import { DiagramCanvas, DiagramCanvasHeader } from './canvas/DiagramCanvas';
import { FullscreenDiagramViewer } from './canvas/FullscreenDiagramViewer';
import { DiagramEditorSidebar } from './diagram-editor/DiagramEditorSidebar';
import { OpenDiagramDialog } from './diagram-editor/OpenDiagramDialog';
import { ConfirmationDialog } from './ui/confirmation-dialog';
import { CodeUploadDialog, type CodeUploadData } from './chat/CodeUploadDialog';
import { CodeGenerationLoadingOverlay } from './chat/CodeGenerationLoadingOverlay';
import { IconPickerModal } from './diagram/icon-picker';
import { DiagramEditToolbar } from './canvas/DiagramEditToolbar';
import { DIAGRAM_EDIT_TOOLBAR } from './canvas/diagramedit-toolbar-constants';
import { useD2ElementParser } from './editor/hooks/useD2ElementParser';
import { useD2CodeProcessor } from '@/hooks/useD2CodeProcessor';
import { useZoomControls } from '@/hooks/useZoomControls';
import { useChatInterface } from '@/hooks/useChatInterface';
import { useDiagramTitle } from '@/hooks/useDiagramTitle';
import { useIconPicker } from '@/hooks/useIconPicker';
import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { nodeHasIcon } from '@/lib/services/d2-node-extraction';
import { extractNodeIcon } from '@/lib/d2-parser/icon-replacer';
import { hasChildren } from '@/lib/services/icon-shape-optimizer';
import { useWorkspaceSelector } from '@/hooks/useWorkspaceSelector';
import { useRevisionViewer } from '@/hooks/useRevisionViewer';
import { useCreditDetails } from '@/hooks/useCredits';
import { D2CodeSource, type ViewMode, type InteractionMode } from '@/lib/diagram-types';
import { isAutoFixMessage } from '@/lib/diagram-utils';
import { CreditSyncService } from '@/lib/client/credit-sync';
import { generateDiagramPromptFromCode } from '@/app/actions/code2prompt-actions';
import { ICONS_ENABLED_STORAGE_KEY, COLOR_THEME_STORAGE_KEY, DIAGRAM_COLOR_MODE_STORAGE_KEY } from '@/lib/constants/icons';
import { getThemeById } from '@/config/color-themes';
import { reapplyColorTheme } from '@/lib/d2-theme-applicator';
import {
  exportPdf as exportPdfUtil,
  exportPng as exportPngUtil,
  exportText,
  generateExportFilename,
  getPngBlobForPublish,
} from '@/lib/diagram-export';
import type { AspectRatio, PdfPageOrientation } from '@/lib/diagram-export';
import { DiagramThemeProvider } from '@/context/DiagramThemeContext';
import { useHeaderHelpTour } from '@/components/HeaderHelpTourContext';
import { updateDiagramColorThemeAction } from '@/app/actions/diagram-actions';
import { recordOnboardingProductTourCompletedAction } from '@/app/actions/onboarding-actions';
import { type D2Direction, applyD2Direction } from '@/lib/d2-direction-utils';
import { applyFontSizeToD2Code } from '@/lib/d2-font-size-utils';
import { type D2LayoutEngine, DEFAULT_LAYOUT_ENGINE } from '@/lib/d2-layout-utils';
import { type D2LookMode, DEFAULT_LOOK_MODE } from '@/lib/d2-look-utils';
import {
  applyShadowToNode,
  applyAnimatedToEdge,
  applyAnimatedAtRange,
  hasShadowOnNode,
  hasAnimatedOnEdge,
  hasAnimatedAtRange,
  extractConnectionTypeFromEdgeId,
} from '@/lib/d2-style-utils';
import { D2Code } from '@/lib/d2-document';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import { isEdgePattern } from '@/lib/d2-parser/parser/arrow-detection-utils';
import { OCCURRENCE_MARKER_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { collectAllTopLevelNodeIds, generateUniqueNodeId, getContainerNodes, getParentNodeId, hasChildNodes, getDirectChildNodeIds, updateEdgeReferencesAfterReparent, updateEdgeReferencesAfterRemoveFromSubgraph } from '@/lib/diagram-edit-utils';
import { config } from '@/lib/config';
import {
  DIAGRAM_LLM_CHOICE_STORAGE_KEY,
  LEGACY_CHAT_SELECTED_MODEL_STORAGE_KEY,
  type DiagramLlmChoice,
  type DiagramLlmOption,
} from '@/lib/llm-model-options';
import { cn } from '@/lib/utils';
import { d2ToMermaid } from '@/lib/d2-to-mermaid';
import { flushPendingPropertySaves } from '@/components/properties-panel/property-save-registry';
import { OnboardingCoachMarks } from '@/components/onboarding/OnboardingCoachMarks';
import { ONBOARDING_AUTO_TOUR_DELAY_MS } from '@/components/onboarding/onboarding-coach-marks.constants';
import {
  DIAGRAM_CHAT_PAGE_ROOT_HEIGHT_CLASS,
  EDITOR_PANEL_COLLAPSED_STORAGE_KEY,
} from '@/lib/constants/diagram-page-layout';
import type { CustomUIMessage } from '@/types/message-metadata';
import type { WelcomePromptCardSelection } from '@/types/welcome-prompt-cards';
import { Button } from './ui/button';
import {
  ChevronsLeft,
  ChevronsRight,
  MessageSquare,
  Image as ImageIcon,
  Menu,
  Plus,
  FolderOpen,
  RotateCcw,
  Folder,
} from 'lucide-react';
import { isMobileViewport } from '@/lib/breakpoints';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { PricingModal } from '@/components/pricing/PricingModal';
import { recordUpgradeClickAction } from '@/app/actions/user-event-actions';

function DiagramChatPageInner({
  diagramId,
  initialDiagram,
  hasCompletedOnboardingProductTour,
  showWelcomePromptCards: showWelcomePromptCardsProp,
}: DiagramChatPageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("chat");
  const [showRevertConfirmation, setShowRevertConfirmation] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCodeUploadDialog, setShowCodeUploadDialog] = useState(false);
  const [isCodeGenerationLoading, setIsCodeGenerationLoading] = useState(false);
  const [mobileView, setMobileView] = useState<'chat' | 'canvas'>('chat'); // Mobile view toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // Mobile menu state
  const [isEditorPanelCollapsed, setIsEditorPanelCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(EDITOR_PANEL_COLLAPSED_STORAGE_KEY) === 'true';
  });
  const [openDiagramDialogOpen, setOpenDiagramDialogOpen] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [publishAspectRatio, setPublishAspectRatio] = useState<AspectRatio | null>(null);
  /** Full public URL of the published image — populated after publish or on load for already-published diagrams. */
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  /** Baseline at last publish/republish — Republish only shown when title or content differs from this. */
  const [lastPublishedTitle, setLastPublishedTitle] = useState<string | null>(null);
  const [lastPublishedRevisionVersion, setLastPublishedRevisionVersion] = useState<number | null>(null);
  /** Content fingerprint at last publish (length + prefix of D2 code) so Republish shows when diagram elements change (e.g. via chat) even before revision list refreshes. */
  const [lastPublishedContentFingerprint, setLastPublishedContentFingerprint] = useState<string | null>(null);
  const historicalD2CodeSnapshotRef = useRef<string>('');

  // Plan/Generate interaction mode — defaults to 'generate'; users can switch to Plan for complex diagrams
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('generate');

  // D2 -> Mermaid conversion (emits a chat message)
  const [isConvertingMermaid, setIsConvertingMermaid] = useState(false);
  const [mermaidCache, setMermaidCache] = useState<{ d2: string; mermaid: string } | null>(null);
  const [showPricingModal, setShowPricingModal] = useState(false);

  // Keep a synchronous reference to the *latest* D2 code the user has edited.
  // This avoids stale-state reads when the user edits via the bottom properties panel
  // (or Monaco) and immediately clicks Convert/Export before React state flushes.
  const latestD2CodeRef = useRef<string>('');

  const [iconsEnabled, setIconsEnabled] = useState(false); // Default to false for SSR
  const [chatDiagramType, setChatDiagramType] = useState<string>("auto");
  const diagramLlmChoiceRef = useRef<DiagramLlmChoice | null>(null);
  const [diagramLlmOptions, setDiagramLlmOptions] = useState<DiagramLlmOption[]>([]);
  const [selectedDiagramLlmOptionId, setSelectedDiagramLlmOptionId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/diagram-llm-models")
      .then((res) => res.json())
      .then(
        (data: {
          options?: DiagramLlmOption[];
          defaultChoice?: DiagramLlmChoice;
        }) => {
          if (cancelled) return;
          const options = data.options ?? [];
          setDiagramLlmOptions(options);
          const def = data.defaultChoice;
          if (!options.length || !def) return;

          const applyChoice = (choice: DiagramLlmChoice) => {
            const opt = options.find(
              (o) => o.provider === choice.provider && o.modelId === choice.modelId
            );
            if (opt) {
              diagramLlmChoiceRef.current = {
                provider: opt.provider,
                modelId: opt.modelId,
              };
              setSelectedDiagramLlmOptionId(opt.id);
            }
          };

          try {
            const rawPrimary = localStorage.getItem(DIAGRAM_LLM_CHOICE_STORAGE_KEY);
            const rawLegacy = localStorage.getItem(LEGACY_CHAT_SELECTED_MODEL_STORAGE_KEY);
            const raw = rawPrimary ?? rawLegacy;
            if (raw) {
              const parsed = JSON.parse(raw) as DiagramLlmChoice;
              if (
                parsed &&
                (parsed.provider === "anthropic" || parsed.provider === "openai") &&
                typeof parsed.modelId === "string"
              ) {
                // One-time migration from legacy key to the current key.
                if (!rawPrimary && rawLegacy) {
                  localStorage.setItem(DIAGRAM_LLM_CHOICE_STORAGE_KEY, rawLegacy);
                  localStorage.removeItem(LEGACY_CHAT_SELECTED_MODEL_STORAGE_KEY);
                }
                applyChoice(parsed);
                return;
              }
            }
          } catch {
            /* ignore */
          }
          applyChoice(def);
        }
      )
      .catch(() => {
        if (!cancelled) setDiagramLlmOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // colorThemeId tracks the DB-persisted theme for the current diagram.
  // null means "unknown" (legacy diagram) — picker is hidden; the value is set on first LLM save.
  const [diagramColorThemeId, setDiagramColorThemeId] = useState<string | null>(
    (initialDiagram as any)?.colorThemeId ?? null
  );
  // selectedColorTheme is the rendering palette (used for compile-time injection).
  // Use a lazy initializer so the value is correct on the very first render, preventing
  // the write-to-localStorage effect from overwriting the user's saved theme.
  const [selectedColorTheme, setSelectedColorTheme] = useState(() => {
    if ((initialDiagram as any)?.colorThemeId) return (initialDiagram as any).colorThemeId;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
      if (stored) return stored;
    }
    return config.features.defaultColorTheme;
  });
  // Use a lazy initializer so the correct mode is available on the very first render,
  // mirroring selectedColorTheme. DB value takes precedence; new/legacy diagrams fall back to localStorage.
  const [diagramColorMode, setDiagramColorMode] = useState<'light' | 'dark'>(() => {
    const dbMode = (initialDiagram as any)?.colorMode as 'light' | 'dark' | null | undefined;
    if (dbMode === 'light' || dbMode === 'dark') return dbMode;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(DIAGRAM_COLOR_MODE_STORAGE_KEY) as 'light' | 'dark' | null;
      if (stored === 'light' || stored === 'dark') return stored;
    }
    return 'light';
  });
  const colorThemePalette = getThemeById(selectedColorTheme)[diagramColorMode];
  const canvasBg = colorThemePalette.canvasBg;
  const { exportCapabilities } = useCreditDetails();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tipsQueryKey = searchParams.toString();

  // Ref holding the current color theme — updated synchronously on every render
  // so compileD2Code always picks up the latest palette without needing it in deps
  const colorThemeRef = useRef<{ mode: 'light' | 'dark' } | null>(null);
  colorThemeRef.current = { mode: diagramColorMode };

  // Ref holding the effective theme ID for DB saving (never null — always falls back to selectedColorTheme)
  const colorThemeIdForSaveRef = useRef<string>(selectedColorTheme);
  colorThemeIdForSaveRef.current = selectedColorTheme;

  // Layout engine for the current diagram session — defaults to ELK, reset on new diagram
  const [selectedLayoutEngine, setSelectedLayoutEngine] = useState<D2LayoutEngine>(DEFAULT_LAYOUT_ENGINE);
  const layoutEngineRef = useRef<D2LayoutEngine>(DEFAULT_LAYOUT_ENGINE);
  layoutEngineRef.current = selectedLayoutEngine;

  // Look mode (Classic/Sketch) for render options — reset on new diagram
  const [selectedLook, setSelectedLook] = useState<D2LookMode>(DEFAULT_LOOK_MODE);
  const lookRef = useRef<D2LookMode>(DEFAULT_LOOK_MODE);
  lookRef.current = selectedLook;

  // Use a ref to always have the current iconsEnabled value
  const iconsEnabledRef = useRef(false);

  // Debug wrapper for icon toggle
  const handleIconsToggle = useCallback((enabled: boolean) => {
    iconsEnabledRef.current = enabled;
    setIconsEnabled(enabled);
  }, []);

  // Hydrate icons enabled state from localStorage after mount (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(ICONS_ENABLED_STORAGE_KEY);
      if (stored === 'true') {
        iconsEnabledRef.current = true;
        setIconsEnabled(true);
      }
    }
  }, []); // Run once on mount

  // Persist icons enabled state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(ICONS_ENABLED_STORAGE_KEY, String(iconsEnabled));
    }
  }, [iconsEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(EDITOR_PANEL_COLLAPSED_STORAGE_KEY, isEditorPanelCollapsed ? 'true' : 'false');
  }, [isEditorPanelCollapsed]);

  // Sync color theme state when switching to a different diagram (initialDiagram changes)
  useEffect(() => {
    if (initialDiagram) {
      const dbThemeId = (initialDiagram as any).colorThemeId ?? null;
      const dbMode = (initialDiagram as any).colorMode as 'light' | 'dark' | null | undefined;
      setDiagramColorThemeId(dbThemeId);
      if (dbThemeId) {
        setSelectedColorTheme(dbThemeId);
        if (dbMode === 'light' || dbMode === 'dark') {
          // DB has an explicit mode — use it as the source of truth
          setDiagramColorMode(dbMode);
        } else {
          // DB has no colorMode (legacy diagram) — preserve the user's localStorage preference
          const storedMode = typeof window !== 'undefined'
            ? localStorage.getItem(DIAGRAM_COLOR_MODE_STORAGE_KEY) as 'light' | 'dark' | null
            : null;
          if (storedMode === 'light' || storedMode === 'dark') {
            setDiagramColorMode(storedMode);
          }
        }
      }
    } else {
      // New diagram — reset to no tracked theme (will be set on first save)
      setDiagramColorThemeId(null);
    }
  }, [initialDiagram]);

  // Hydrate color theme/mode from localStorage on mount.
  // - selectedColorTheme: only update from localStorage if diagram has no DB-tracked theme (DB is source of truth).
  // - diagramColorMode: update from localStorage unless the diagram has an explicit colorMode in DB.
  //   This handles legacy diagrams that have a colorThemeId but no stored colorMode.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const storedTheme = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    const storedMode = localStorage.getItem(DIAGRAM_COLOR_MODE_STORAGE_KEY) as 'light' | 'dark' | null;

    if (!(initialDiagram as any)?.colorThemeId && storedTheme) {
      setSelectedColorTheme(storedTheme);
    }

    const dbMode = (initialDiagram as any)?.colorMode as 'light' | 'dark' | null | undefined;
    if (dbMode !== 'light' && dbMode !== 'dark' && (storedMode === 'light' || storedMode === 'dark')) {
      setDiagramColorMode(storedMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist active color theme/mode to localStorage whenever they change (for new-diagram defaults)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, selectedColorTheme);
      localStorage.setItem(DIAGRAM_COLOR_MODE_STORAGE_KEY, diagramColorMode);
    }
  }, [selectedColorTheme, diagramColorMode]);

  // Recompile when diagram color mode or color theme changes so theme-overrides are baked into the SVG
  useEffect(() => {
    const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
    if (code) {
      d2Processor.compileD2Code(code, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagramColorMode, selectedColorTheme]);

  // Determine if this is a new diagram
  const isNewDiagram = diagramId === "new" || !diagramId;

  // Refs for components
  const chatEndRef = useRef<HTMLDivElement>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Refs for stable references in hooks
  const currentD2CodeRef = useRef<string>("");
  const currentDiagramIdRef = useRef<string>("");
  const currentWorkspaceIdRef = useRef<string>("");
  const lastUserPromptRef = useRef<string>("");
  const appendMessageRef = useRef<((message: { role: "user"; content: string }) => Promise<void>) | null>(null);
  const code2PromptMetadataRef = useRef<{
    tokensUsed?: { inputTokens: number; outputTokens: number; totalTokens: number };
    creditsUsed?: number;
    costUsd?: number;
    processingTime?: number;
  } | null>(null);

  // Initialize workspace selector hook
  const workspaceSelector = useWorkspaceSelector({
    diagramId,
    initialDiagram
  });

  // Initialize plan manager hook
  // Initialize D2 processor hook with a stable ref-based onAppendMessage
  const d2Processor = useD2CodeProcessor({
    onAppendMessage: useCallback(async (message) => {
      if (appendMessageRef.current) {
        return appendMessageRef.current(message);
      } else {
        return Promise.resolve();
      }
    }, []),
    initialDiagramId: isNewDiagram ? undefined : diagramId,
    initialDiagram: initialDiagram,
    currentWorkspaceIdRef: currentWorkspaceIdRef,
    code2PromptMetadataRef: code2PromptMetadataRef,
    onDiagramCompiled: useCallback(() => {
      // Auto-switch to canvas view on mobile when diagram is successfully created
      if (isMobileViewport()) {
        setMobileView('canvas');
      }
    }, []),
    iconsEnabledRef: iconsEnabledRef,
    colorThemeRef: colorThemeRef,
    colorThemeIdForSaveRef: colorThemeIdForSaveRef,
    layoutEngineRef: layoutEngineRef,
    lookRef: lookRef,
  });

  const zoomControls = useZoomControls({
    diagramContainerRef,
    svgWrapperRef
  });

  const coachMarkDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLaunchedCoachMarksRef = useRef(false);
  /** Auto-tour only after the user sends a prompt (typed, welcome card, or code→diagram upload), not on initial page load. */
  const coachMarkUserIntentRef = useRef(false);
  const tipsDeepLinkConsumedRef = useRef(false);
  const [runCoachMarks, setRunCoachMarks] = useState(false);
  /** Server says tour was completed before, or we recorded FINISHED/SKIPPED this session — blocks auto-tour only. */
  const suppressAutoProductTourRef = useRef(hasCompletedOnboardingProductTour);

  useEffect(() => {
    suppressAutoProductTourRef.current = hasCompletedOnboardingProductTour;
  }, [hasCompletedOnboardingProductTour]);

  const endCoachMarks = useCallback(() => setRunCoachMarks(false), []);

  const releaseCoachMarkLaunch = useCallback(() => {
    hasLaunchedCoachMarksRef.current = false;
  }, []);

  const handleTourFinishedOrSkipped = useCallback(() => {
    void recordOnboardingProductTourCompletedAction().then((r) => {
      if (r.ok) {
        suppressAutoProductTourRef.current = true;
      }
    });
  }, []);

  /**
   * Manual tour from Help → Tips on `/diagram/new`.
   * In-page Tips requires D2 (avoids tour over empty welcome). `?tips=1` deep link passes `bypassD2Gate` so dashboard → Tips works on a blank new diagram.
   */
  const handleStartProductTour = useCallback(
    (options?: { bypassD2Gate?: boolean }) => {
    if (!isNewDiagram) return;
    if (
      !options?.bypassD2Gate &&
      !currentD2CodeRef.current.trim()
    ) {
      return;
    }
    setViewMode("chat");
    if (isMobileViewport()) {
      setMobileView("chat");
    }
    setRunCoachMarks(false);
    queueMicrotask(() => setRunCoachMarks(true));
  },
  [isNewDiagram]
);

  const { setOnStartProductTour } = useHeaderHelpTour();
  useEffect(() => {
    // Always register the tour handler so Tips menu item appears (manual start on /diagram/new only).
    setOnStartProductTour(handleStartProductTour);
    return () => setOnStartProductTour(undefined);
  }, [
    setOnStartProductTour,
    handleStartProductTour,
  ]);

  /**
   * Help → Tips from dashboard uses `/diagram/new?tips=1`.
   * Depends on `tipsQueryKey` so client navigations that only change the query (diagramId stays `new`) still run.
   */
  useEffect(() => {
    if (diagramId !== "new" || typeof window === "undefined") return;
    const paramsForTips = new URLSearchParams(tipsQueryKey);
    if (paramsForTips.get("tips") !== "1") {
      tipsDeepLinkConsumedRef.current = false;
      return;
    }
    if (tipsDeepLinkConsumedRef.current) return;
    tipsDeepLinkConsumedRef.current = true;

    const params = new URLSearchParams(tipsQueryKey);
    params.delete("tips");
    const qs = params.toString();
    const path = `/diagram/new${qs ? `?${qs}` : ""}`;
    window.history.replaceState(null, "", path);
    router.replace(path, { scroll: false });

    queueMicrotask(() =>
      handleStartProductTour({ bypassD2Gate: true })
    );
  }, [diagramId, router, handleStartProductTour, tipsQueryKey]);

  useEffect(() => {
    return () => {
      if (coachMarkDelayRef.current) clearTimeout(coachMarkDelayRef.current);
    };
  }, []);

  const onDiagramRenderedForChat = useCallback(() => {
    zoomControls.fitToPage();
    if (hasLaunchedCoachMarksRef.current) return;
    // Auto-tour only on the "new diagram" route (not when editing an existing diagram id).
    if (!isNewDiagram) return;
    if (!currentD2CodeRef.current.trim()) return;
    if (suppressAutoProductTourRef.current) return;
    if (!coachMarkUserIntentRef.current) return;
    if (typeof window === 'undefined') return;
    hasLaunchedCoachMarksRef.current = true;
    coachMarkDelayRef.current = setTimeout(() => {
      coachMarkDelayRef.current = null;
      // After generation, chat hook switches to code view — that unmounts ModernChatInput (icons/attach).
      // Coach steps 1–2 target chat; restore chat + (on small screens) the chat panel before Joyride runs.
      setViewMode('chat');
      if (isMobileViewport()) {
        setMobileView('chat');
      }
      setRunCoachMarks(true);
    }, ONBOARDING_AUTO_TOUR_DELAY_MS);
  }, [zoomControls.fitToPage, isNewDiagram]);

  useEffect(() => {
    coachMarkUserIntentRef.current = false;
    hasLaunchedCoachMarksRef.current = false;
  }, [diagramId]);

  // Track the node id for which the icon was most recently updated.
  // When a node's icon is updated we hide the "Change icon" button for that
  // node. It will re-appear when the user selects/clicks another node.
  const [lastIconUpdatedNodeId, setLastIconUpdatedNodeId] = useState<string | null>(null);

  // Track highlight trigger to force re-highlighting when clicking already selected icons
  const [highlightTrigger, setHighlightTrigger] = useState(0);

  // Track element under pointer for hover highlight (so connection/edge is easier to click)
  const [hoveredDiagramId, setHoveredDiagramId] = useState<string | null>(null);

  // Initialize diagram title hook
  const diagramTitle = useDiagramTitle({
    diagramId: d2Processor.currentDiagramId || null,
    initialTitle: "New Diagram"
  });

  // Initialize revision viewer hook
  const revisionViewer = useRevisionViewer({
    diagramId: d2Processor.currentDiagramId || null,
    currentWorkspaceId: workspaceSelector.currentWorkspace?.id || '',
    onRevisionCompiled: (svg, d2Code) => {
      // Preserve the live/latest code so we can restore it when the user exits
      // version history and returns to the latest diagram state.
      if (!historicalD2CodeSnapshotRef.current) {
        historicalD2CodeSnapshotRef.current = d2Processor.currentD2Code;
      }

      // Keep the editor/header state aligned with the historical revision.
      d2Processor.setCurrentD2Code(d2Code);
      d2Processor.setEditableD2Code(d2Code);
      d2Processor.setHasUnsavedChanges(false);
    },
    onRevertComplete: (d2Code) => {
      // When revert completes, update the current D2 code and recompile
      historicalD2CodeSnapshotRef.current = '';
      d2Processor.setCurrentD2Code(d2Code);
      d2Processor.setEditableD2Code(d2Code);
      d2Processor.compileD2Code(d2Code, false);
      // Clear chat history to avoid LLM confusion
      chat.clearMessages();
      // Refresh revisions to show the new one
      revisionViewer.refreshRevisions();
      // Close the confirmation dialog
      setShowRevertConfirmation(false);
    }
  });

  useEffect(() => {
    if (revisionViewer.isViewingLatest && historicalD2CodeSnapshotRef.current) {
      const latestCode = historicalD2CodeSnapshotRef.current;
      historicalD2CodeSnapshotRef.current = '';

      d2Processor.setCurrentD2Code(latestCode);
      d2Processor.setEditableD2Code(latestCode);
      d2Processor.setHasUnsavedChanges(false);
    }
  }, [revisionViewer.isViewingLatest, d2Processor]);

  const [welcomePromptsEnabled, setWelcomePromptsEnabled] = useState(
    () => showWelcomePromptCardsProp
  );

  useEffect(() => {
    setWelcomePromptsEnabled(showWelcomePromptCardsProp);
  }, [showWelcomePromptCardsProp]);

  const saveDiagramWithWelcomeTracking = useCallback(
    async (
      d2Code: string,
      message: CustomUIMessage,
      userPrompt: string,
      source: D2CodeSource,
      workspaceId?: string,
      revisionOnly?: boolean,
      compilationError?: string | null,
      uploadedFiles?: { hasImages: boolean; hasDocuments: boolean; fileTypes: string[] } | null
    ) => {
      const outcome = await d2Processor.saveDiagramToDatabase(
        d2Code,
        message,
        userPrompt,
        source,
        workspaceId,
        revisionOnly,
        compilationError,
        uploadedFiles
      );

      if (outcome?.savedDiagramChatConversation) {
        setWelcomePromptsEnabled(false);
      }
    },
    [d2Processor.saveDiagramToDatabase]
  );

  // Initialize chat interface hook
  const chat = useChatInterface({
    currentD2CodeRef,
    currentDiagramIdRef,
    currentWorkspaceIdRef,
    onD2CodeProcessed: d2Processor.processD2Code,
    onStreamingD2Code: (d2Code: string) => {
      d2Processor.setStreamingD2Code(d2Code);
    },
    onRenderD2: d2Processor.renderD2WithTerrastruct,
    onCompileD2: d2Processor.compileD2Code,
    onSaveDiagram: saveDiagramWithWelcomeTracking,
    onSetStreamingState: (state) => {
      if (state.streamingD2Code !== undefined) d2Processor.setStreamingD2Code(state.streamingD2Code);
      if (state.isStreamingD2 !== undefined) d2Processor.setIsStreamingD2(state.isStreamingD2);
      if (state.streamingMessageText !== undefined) d2Processor.setStreamingMessageText(state.streamingMessageText);
      if (state.streamingD2Html !== undefined) d2Processor.setStreamingD2Html(state.streamingD2Html);
      if (state.isAutoFixingError !== undefined) d2Processor.setIsAutoFixingError(state.isAutoFixingError);
    },
    lastUserPromptRef,
    viewMode,
    onViewModeChange: setViewMode,
    onDiagramRendered: onDiagramRenderedForChat,
    iconsEnabled,
    iconsEnabledSyncRef: iconsEnabledRef,
    // DB-tracked theme id — null for new/legacy diagrams; onColorThemeSet sets it after first save
    colorTheme: diagramColorThemeId,
    // User's last-applied theme; used as fallback for new diagrams when colorTheme is null
    selectedColorTheme,
    colorMode: diagramColorMode,
    onColorThemeSet: useCallback((themeId: string) => {
      setDiagramColorThemeId(themeId);
    }, []),
    diagramType: chatDiagramType,
    interactionMode,
    diagramLlmChoiceRef,
  });

  const handleDiagramLlmModelChange = useCallback(
    (
      optionId: string,
      choice: { provider: DiagramLlmOption["provider"]; modelId: string }
    ) => {
      setSelectedDiagramLlmOptionId(optionId);
      diagramLlmChoiceRef.current = choice;
      try {
        const serialized = JSON.stringify(choice);
        localStorage.setItem(DIAGRAM_LLM_CHOICE_STORAGE_KEY, serialized);
        localStorage.removeItem(LEGACY_CHAT_SELECTED_MODEL_STORAGE_KEY);
      } catch {
        /* ignore */
      }
    },
    []
  );

  // Connect the chat's append function to the D2 processor's onAppendMessage
  useEffect(() => {
    appendMessageRef.current = chat.append;
  }, [chat.append]);

  const openPricingModal = useCallback((location: string) => {
    void recordUpgradeClickAction({
      location,
      action: "open_pricing_modal",
    });
    setShowPricingModal(true);
  }, []);

  const handleConvertToMermaid = useCallback(() => {
    if (!exportCapabilities.canExportMermaid) {
      openPricingModal("convert_mermaid_sidebar");
      return;
    }
    // Ensure any in-progress bottom-panel edits are applied before reading code.
    flushPendingPropertySaves();

    // Prefer the processor's editable code (it reflects toolbar/property-panel edits).
    // Fall back to the latest editor ref for the rare case where the user clicks Convert
    // between a Monaco keystroke and the next React state commit.
    const code = d2Processor.editableD2Code || latestD2CodeRef.current || d2Processor.currentD2Code || '';
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error('No D2 code to convert.');
      return;
    }

    setIsConvertingMermaid(true);
    try {
      const result = d2ToMermaid(trimmed);

      if (!result.mermaid.trim()) {
        toast.error('Could not convert D2 to Mermaid.');
        return;
      }

      // Ensure the user sees the result in the chat panel
      setViewMode('chat');
      setMobileView('chat');

      // Make it feel like a normal chat exchange (user request -> assistant response)
      chat.appendUserMessage('Convert to Mermaid');

      const mermaid = result.mermaid.trim();
      setMermaidCache({ d2: trimmed, mermaid });
      const markdown = `Here is the Mermaid version of your diagram:\n\n\`\`\`mermaid\n${mermaid}\n\`\`\``;
      const lineCount = markdown.split('\n').length;
      chat.appendAssistantMessageStreaming(markdown, {
        intervalMs: lineCount > 200 ? 10 : 25,
        linesPerTick: lineCount > 200 ? 4 : 1,
      });
    } catch (e) {
      console.error('Mermaid conversion failed:', e);
      toast.error('Mermaid conversion failed.');
    } finally {
      setIsConvertingMermaid(false);
    }
  }, [d2Processor.editableD2Code, d2Processor.currentD2Code, chat.appendAssistantMessageStreaming, chat.appendUserMessage, exportCapabilities.canExportMermaid, openPricingModal]);

  const handleExportMermaid = useCallback(() => {
    if (!exportCapabilities.canExportMermaid) {
      openPricingModal("export_mermaid");
      return;
    }
    flushPendingPropertySaves();

    const code = d2Processor.editableD2Code || latestD2CodeRef.current || d2Processor.currentD2Code || '';
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error('No D2 code to export.');
      return;
    }

    // If the user already ran Convert-to-Mermaid for this exact D2 snapshot, reuse it.
    let mermaid = mermaidCache?.d2 === trimmed ? mermaidCache.mermaid : '';

    if (!mermaid) {
      if (isConvertingMermaid) {
        toast.error('Mermaid conversion is in progress. Try again in a moment.');
        return;
      }

      try {
        const result = d2ToMermaid(trimmed);
        mermaid = result.mermaid.trim();
        if (!mermaid) {
          toast.error('Could not convert D2 to Mermaid.');
          return;
        }
        setMermaidCache({ d2: trimmed, mermaid });
      } catch (e) {
        console.error('Mermaid export conversion failed:', e);
        toast.error('Mermaid export failed.');
        return;
      }
    }

    const filename = generateExportFilename(diagramTitle.title, 'mmd');
    try {
      exportText(mermaid, filename);
    } catch (e) {
      console.error('Mermaid export download failed:', e);
      toast.error('Mermaid export failed.');
    }
  }, [d2Processor.editableD2Code, d2Processor.currentD2Code, diagramTitle.title, isConvertingMermaid, mermaidCache, exportCapabilities.canExportMermaid, openPricingModal]);

  // Wrap code-editor edits so our latest-code ref updates synchronously.
  const handleEditorCodeChange = useCallback((newCode: string) => {
    latestD2CodeRef.current = newCode;
    d2Processor.handleCodeChange(newCode);
  }, [d2Processor.handleCodeChange]);

  // Initialize icon picker hook
  const iconPicker = useIconPicker({
    d2Code: d2Processor.editableD2Code || d2Processor.currentD2Code,
    onCodeUpdate: useCallback((newCode: string) => {
      latestD2CodeRef.current = newCode;
      d2Processor.setEditableD2Code(newCode);
      d2Processor.setCurrentD2Code(newCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(newCode);
      d2Processor.compileD2Code(newCode, false);
    }, [d2Processor]),
    onIconReplaced: useCallback((result: { success: boolean; nodeId: string; error?: string; newIconUrl?: string | null }) => {
      if (result.success) {
        setLastIconUpdatedNodeId(result.nodeId);
      }
    }, [setLastIconUpdatedNodeId]),
  });

  // Reset function for starting a new diagram
  const handleNewDiagram = useCallback(() => {
    // Clear all chat messages
    chat.clearMessages();

    // Clear any cached D2 snapshot / conversions from the previous diagram
    latestD2CodeRef.current = '';
    setMermaidCache(null);
    historicalD2CodeSnapshotRef.current = '';

    // Reset D2 processor state
    d2Processor.setCurrentDiagramId("");
    d2Processor.setCurrentDiagramRevisionId("");
    d2Processor.setCurrentDiagramTitle("New Diagram");
    d2Processor.setLastUserPrompt("");
    d2Processor.setCurrentD2Code("");
    d2Processor.setEditableD2Code("");
    d2Processor.setStreamingD2Code("");
    d2Processor.setStreamingD2Html("");
    d2Processor.setStreamingMessageText("");
    d2Processor.setIsStreamingD2(false);
    d2Processor.setIsAutoFixingError(false);
    d2Processor.setIsSaving(false);
    d2Processor.setRetryCount(0);
    d2Processor.setHasUnsavedChanges(false);

    // Clear canvas SVG states to remove old diagram from display
    d2Processor.setCompiledSvg("");
    d2Processor.setCompilationError("");

    // Clear code2prompt metadata
    code2PromptMetadataRef.current = null;

    coachMarkUserIntentRef.current = false;
    hasLaunchedCoachMarksRef.current = false;
    setRunCoachMarks(false);

    // Reset diagram title
    diagramTitle.setTitle("New Diagram");

    // Reset view mode to chat
    setViewMode("chat");

    // Reset diagram type to auto for new diagram
    setChatDiagramType("auto");

    // Reset layout engine and look to defaults for new diagram
    setSelectedLayoutEngine(DEFAULT_LAYOUT_ENGINE);
    setSelectedLook(DEFAULT_LOOK_MODE);

    // Navigate to new diagram URL
    router.push('/diagram/new');
  }, [chat, d2Processor, diagramTitle, router]);

  // Handle user prompt tracking for chat
  const handleUserPromptTracking = useCallback((prompt: string) => {
    if (!isAutoFixMessage(prompt)) {
      lastUserPromptRef.current = prompt;
      d2Processor.setLastUserPrompt(prompt);
    }
  }, [d2Processor]);

  // Submit clarifying question answers — uses append (not appendUserMessage) to trigger an API call
  const handleClarifyingAnswerSubmit = useCallback((answer: string) => {
    chat.append({ role: 'user', content: answer });
  }, [chat.append]);

  // Handle code upload dialog
  const handleTriggerCodeUpload = useCallback(() => {
    setShowCodeUploadDialog(true);
  }, []);

  // Publish diagram as public PNG URL (for embedding in Notion, Confluence, etc.)
  const handlePublish = useCallback(async () => {
    if (!exportCapabilities.canPublishImage) {
      openPricingModal("publish_image");
      return;
    }
    const diagramId = d2Processor.currentDiagramId;
    const title = diagramTitle.title?.trim() || 'Diagram';
    const compiledSvg = revisionViewer.isViewingLatest ? d2Processor.compiledSvg : revisionViewer.revisionSvg;
    if (!diagramId || !compiledSvg) {
      toast.error('Save the diagram first to publish.');
      return;
    }
    if (!publishAspectRatio) {
      toast.error('Select a size to publish.');
      return;
    }
    try {
      const blob = await getPngBlobForPublish(
        compiledSvg,
        undefined,
        publishAspectRatio,
        canvasBg
      );
      const formData = new FormData();
      formData.append('image', blob, 'diagram.png');
      formData.append('diagramId', diagramId);
      formData.append('title', title);
      formData.append('aspectRatio', publishAspectRatio);
      const res = await fetch('/api/diagrams/publish', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Publish failed');
        return;
      }
      const { publicUrl } = (await res.json()) as { publicUrl: string };
      setIsPublished(true);
      setPublishedUrl(publicUrl);
      setLastPublishedTitle(title);
      setLastPublishedRevisionVersion(revisionViewer.currentViewingVersion ?? revisionViewer.latestVersion);
      const code = d2Processor.currentD2Code || '';
      setLastPublishedContentFingerprint(`${code.length}:${code.slice(0, 80)}`);
      await navigator.clipboard.writeText(publicUrl);
    } catch (e) {
      console.error('Publish failed:', e);
      toast.error('Failed to publish. Try again.');
    }
  }, [d2Processor.currentDiagramId, d2Processor.currentD2Code, d2Processor.compiledSvg, diagramTitle.title, revisionViewer.isViewingLatest, revisionViewer.revisionSvg, revisionViewer.currentViewingVersion, revisionViewer.latestVersion, publishAspectRatio, canvasBg, exportCapabilities.canPublishImage, openPricingModal]);

  // Export PNG with canvas-matched background color (applies only to downloaded PNG)
  const handleExportPng = useCallback(async (aspectRatio: AspectRatio = 'original') => {
    if (!exportCapabilities.canExportPng) {
      openPricingModal("export_png");
      return;
    }
    if (!d2Processor.compiledSvg) return;
    const filename = generateExportFilename(diagramTitle.title, 'png');
    try {
      await exportPngUtil(d2Processor.compiledSvg, filename, aspectRatio, canvasBg);
    } catch (error) {
      console.error("Failed to export PNG:", error);
    }
  }, [d2Processor.compiledSvg, diagramTitle.title, canvasBg, exportCapabilities.canExportPng, openPricingModal]);

  const handleExportPdf = useCallback(
    async (orientation: PdfPageOrientation) => {
      if (!exportCapabilities.canExportPdf) {
        openPricingModal("export_pdf");
        return;
      }
      if (!d2Processor.compiledSvg) return;
      const filename = generateExportFilename(diagramTitle.title, 'pdf');
      try {
        await exportPdfUtil(d2Processor.compiledSvg, filename, orientation, canvasBg);
      } catch (error) {
        console.error('Failed to export PDF:', error);
      }
    },
    [d2Processor.compiledSvg, diagramTitle.title, canvasBg, exportCapabilities.canExportPdf, openPricingModal]
  );

  const handleExportDrawio = useCallback(() => {
    if (!exportCapabilities.canExportDrawio) {
      openPricingModal("export_drawio");
      return;
    }
    d2Processor.exportDrawio();
  }, [d2Processor, exportCapabilities.canExportDrawio, openPricingModal]);

  // Unpublish diagram (remove public image URL)
  const handleUnpublish = useCallback(async () => {
    const diagramId = d2Processor.currentDiagramId;
    if (!diagramId) return;
    try {
      const res = await fetch('/api/diagrams/unpublish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagramId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Unpublish failed');
        return;
      }
      setIsPublished(false);
      setPublishedUrl(null);
      setLastPublishedTitle(null);
      setLastPublishedRevisionVersion(null);
      setLastPublishedContentFingerprint(null);
    } catch (e) {
      console.error('Unpublish failed:', e);
      toast.error('Failed to unpublish. Try again.');
    }
  }, [d2Processor.currentDiagramId]);

  // Reset publish baseline when switching to a different diagram
  useEffect(() => {
    setLastPublishedTitle(null);
    setLastPublishedRevisionVersion(null);
    setLastPublishedContentFingerprint(null);
    setPublishAspectRatio(null);
    setPublishedUrl(null);
    historicalD2CodeSnapshotRef.current = '';
  }, [diagramId]);

  // Fetch published status when viewing a saved diagram
  useEffect(() => {
    const id = diagramId && diagramId !== 'new' ? diagramId : d2Processor.currentDiagramId;
    if (!id || id === 'new') {
      setIsPublished(false);
      setPublishedUrl(null);
      setLastPublishedTitle(null);
      setLastPublishedRevisionVersion(null);
      setLastPublishedContentFingerprint(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/diagrams/${id}/published`)
      .then((res) => (res.ok ? res.json() : { published: false }))
      .then((data: { published?: boolean; aspectRatio?: AspectRatio | null; publicUrl?: string | null }) => {
        if (!cancelled) {
          const published = !!data.published;
          setIsPublished(published);
          if (data.aspectRatio) setPublishAspectRatio(data.aspectRatio);
          setPublishedUrl(data.publicUrl ?? null);
          if (!published) {
            setLastPublishedTitle(null);
            setLastPublishedRevisionVersion(null);
            setLastPublishedContentFingerprint(null);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsPublished(false);
          setPublishedUrl(null);
          setLastPublishedTitle(null);
          setLastPublishedRevisionVersion(null);
          setLastPublishedContentFingerprint(null);
        }
      });
    return () => { cancelled = true; };
  }, [diagramId, d2Processor.currentDiagramId]);

  // When diagram is published and we have no baseline yet, set baseline from current title/revision/content (e.g. after load)
  useEffect(() => {
    if (!isPublished || !d2Processor.currentDiagramId) return;
    const code = d2Processor.currentD2Code || '';
    if (lastPublishedTitle === null) {
      const title = diagramTitle.title?.trim() || 'Diagram';
      const version = revisionViewer.currentViewingVersion ?? revisionViewer.latestVersion;
      setLastPublishedTitle(title);
      setLastPublishedRevisionVersion(version);
      if (code.length > 0) setLastPublishedContentFingerprint(`${code.length}:${code.slice(0, 80)}`);
    } else if (lastPublishedContentFingerprint === null && code.length > 0) {
      setLastPublishedContentFingerprint(`${code.length}:${code.slice(0, 80)}`);
    }
  }, [isPublished, d2Processor.currentDiagramId, d2Processor.currentD2Code, lastPublishedTitle, lastPublishedContentFingerprint, diagramTitle.title, revisionViewer.currentViewingVersion, revisionViewer.latestVersion]);

  const showRepublish = useMemo(() => {
    if (!isPublished || lastPublishedTitle === null) return false;
    if (lastPublishedRevisionVersion === null && lastPublishedContentFingerprint === null) return false;
    const title = diagramTitle.title?.trim() || 'Diagram';
    if (title !== lastPublishedTitle) return true;
    const currentVersion = revisionViewer.currentViewingVersion ?? revisionViewer.latestVersion;
    if (currentVersion !== lastPublishedRevisionVersion) return true;
    if (d2Processor.hasUnsavedChanges) return true;
    if (lastPublishedContentFingerprint !== null && d2Processor.currentD2Code) {
      const fp = d2Processor.currentD2Code.length + ':' + d2Processor.currentD2Code.slice(0, 80);
      if (fp !== lastPublishedContentFingerprint) return true;
    }
    return false;
  }, [isPublished, lastPublishedTitle, lastPublishedRevisionVersion, lastPublishedContentFingerprint, diagramTitle.title, revisionViewer.currentViewingVersion, revisionViewer.latestVersion, d2Processor.hasUnsavedChanges, d2Processor.currentD2Code]);

  // Apply a color theme to the current diagram code and persist to DB
  const handleColorThemeApply = useCallback(async (themeId: string, mode: 'light' | 'dark') => {
    const currentCode = d2Processor.currentD2Code;
    if (!currentCode) return;

    // Update the ref synchronously so compileD2Code reads the correct mode/themeID
    // before React has a chance to re-render and propagate the state update.
    colorThemeRef.current = { mode };

    const sourcePalette = getThemeById(selectedColorTheme)[diagramColorMode];
    const targetPalette = getThemeById(themeId)[mode];
    const updatedCode = reapplyColorTheme(currentCode, sourcePalette, targetPalette);

    // Update rendering state
    setSelectedColorTheme(themeId);
    setDiagramColorMode(mode);
    setDiagramColorThemeId(themeId);

    if (updatedCode !== currentCode) {
      d2Processor.setEditableD2Code(updatedCode);
      d2Processor.setCurrentD2Code(updatedCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(updatedCode);
      d2Processor.compileD2Code(updatedCode, false);
    } else {
      // Recompile so theme-override injection re-runs with the new palette
      d2Processor.compileD2Code(currentCode, false);
    }

    // Persist to DB
    const diagramId = d2Processor.currentDiagramId;
    if (diagramId) {
      await updateDiagramColorThemeAction(diagramId, themeId, mode);
    }
  }, [d2Processor, selectedColorTheme, diagramColorMode]);

  // Apply a layout direction change to the current diagram code and save as a new revision
  const handleDirectionChange = useCallback(async (direction: D2Direction) => {
    const currentCode = d2Processor.currentD2Code;
    if (!currentCode) return;

    const updatedCode = applyD2Direction(currentCode, direction);
    if (updatedCode === currentCode) return;

    d2Processor.setEditableD2Code(updatedCode);
    d2Processor.setCurrentD2Code(updatedCode);
    d2Processor.saveD2Code(updatedCode);
  }, [d2Processor]);

  // Apply a font-size change directly from the toolbar picker
  const handleFontSizeChange = useCallback((nodeFontSize: string | null, connectionFontSize: string | null) => {
    const currentCode = d2Processor.currentD2Code;
    if (!currentCode) return;

    const settings = {
      nodeFontSize: nodeFontSize ?? '',
      connectionFontSize: connectionFontSize ?? '',
      enableNodeFontSize: !!nodeFontSize,
      enableConnectionFontSize: !!connectionFontSize,
    };

    const updatedCode = applyFontSizeToD2Code(currentCode, settings);
    if (updatedCode === currentCode) return;

    d2Processor.setEditableD2Code(updatedCode);
    d2Processor.setCurrentD2Code(updatedCode);
    d2Processor.saveD2Code(updatedCode);
  }, [d2Processor]);

  // Switch the layout engine for the current diagram session and recompile
  const handleLayoutEngineChange = useCallback((engine: D2LayoutEngine) => {
    if (engine === selectedLayoutEngine) return;
    layoutEngineRef.current = engine;
    setSelectedLayoutEngine(engine);
    const currentCode = d2Processor.currentD2Code;
    if (currentCode) {
      d2Processor.compileD2Code(currentCode, false);
    }
  }, [selectedLayoutEngine, d2Processor]);

  // Switch the look mode (Classic/Sketch) and recompile — sketch is passed to render options
  const handleLookChange = useCallback((look: D2LookMode) => {
    if (look === selectedLook) return;
    lookRef.current = look;
    setSelectedLook(look);
    const currentCode = d2Processor.currentD2Code;
    if (currentCode) {
      d2Processor.compileD2Code(currentCode, false);
    }
  }, [selectedLook, d2Processor]);

  // Per-node shadow toggle (from bottom bar when node selected)
  const handleShadowToggle = useCallback(() => {
    const currentCode = d2Processor.editableD2Code || d2Processor.currentD2Code;
    const nodeId = d2Processor.selectedDiagramId;
    if (!currentCode || !nodeId) return;
    const enabled = !hasShadowOnNode(currentCode, nodeId);
    const updatedCode = applyShadowToNode(currentCode, nodeId, enabled);
    if (updatedCode === currentCode) return;
    d2Processor.setEditableD2Code(updatedCode);
    d2Processor.setCurrentD2Code(updatedCode);
    d2Processor.setHasUnsavedChanges(true);
    d2Processor.saveD2Code(updatedCode);
  }, [d2Processor]);

  // Per-edge animate toggle (from bottom bar when edge selected)
  const handleAnimateToggle = useCallback(
    (edgeBlockInfo: { startLine: number; endLine: number } | null) => {
      const currentCode = d2Processor.editableD2Code || d2Processor.currentD2Code;
      const edgeId = d2Processor.selectedDiagramId;
      if (!currentCode || !edgeId) return;
      if (!extractConnectionTypeFromEdgeId(edgeId)) return;

      let enabled: boolean;
      let updatedCode: string;

      if (
        edgeBlockInfo &&
        edgeBlockInfo.startLine >= 0 &&
        edgeBlockInfo.endLine >= 0
      ) {
        enabled = !hasAnimatedAtRange(
          currentCode,
          edgeBlockInfo.startLine,
          edgeBlockInfo.endLine
        );
        updatedCode = applyAnimatedAtRange(
          currentCode,
          edgeBlockInfo.startLine,
          edgeBlockInfo.endLine,
          enabled
        );
      } else {
        enabled = !hasAnimatedOnEdge(currentCode, edgeId);
        updatedCode = applyAnimatedToEdge(currentCode, edgeId, enabled);
      }

      if (updatedCode === currentCode) return;
      d2Processor.setEditableD2Code(updatedCode);
      d2Processor.setCurrentD2Code(updatedCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(updatedCode);
    },
    [d2Processor]
  );

  // Delete selected node (and all its connections); reconnect flows through the node (e.g. Process -> End when deleting Decision)
  const handleDeleteNode = useCallback(() => {
    const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
    const nodeId = d2Processor.selectedDiagramId;
    if (!code || !nodeId || isEdgePattern(nodeId)) return;
    // Strip any ::... suffix (e.g. from text selections) before calling D2Code APIs
    const baseNodeId = nodeId.replace(/\s*::.*$/, '').trim();
    const doc = D2Code.parse(code);
    const deleted = doc.deleteNodeAndReconnect(baseNodeId);
    if (!deleted) return;
    const newCode = doc.toString();
    d2Processor.setEditableD2Code(newCode);
    d2Processor.setCurrentD2Code(newCode);
    d2Processor.setHasUnsavedChanges(true);
    d2Processor.saveD2Code(newCode);
    d2Processor.compileD2Code(newCode, false);
    d2Processor.setSelectedDiagramId(null);
  }, [d2Processor]);

  // Delete selected connection (edge)
  const handleDeleteConnection = useCallback(
    (edgeBlockInfo: { startLine: number; endLine: number } | null) => {
      const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
      const edgeId = d2Processor.selectedDiagramId;
      if (!code || !edgeId || !isEdgePattern(edgeId)) return;
      const doc = D2Code.parse(code);
      let deleted = false;
      if (edgeBlockInfo && edgeBlockInfo.startLine >= 0 && edgeBlockInfo.endLine >= 0) {
        deleted = doc.deleteAtRange(edgeBlockInfo.startLine, edgeBlockInfo.endLine);
      } else {
        const baseId = edgeId.replace(/\s*::.*$/, '').trim();
        const occMatch = baseId.match(OCCURRENCE_MARKER_REGEX);
        const occurrence = occMatch ? parseInt(occMatch[1], 10) : 1;
        const simpleId = baseId.replace(OCCURRENCE_MARKER_REGEX, '').trim();
        deleted = doc.deleteEdge(simpleId, occurrence);
      }
      if (!deleted) return;
      const newCode = doc.toString();
      d2Processor.setEditableD2Code(newCode);
      d2Processor.setCurrentD2Code(newCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(newCode);
      d2Processor.compileD2Code(newCode, false);
      d2Processor.setSelectedDiagramId(null);
    },
    [d2Processor]
  );

  // Add child node to selected node (with connection)
  const handleAddChildNode = useCallback(() => {
    const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
    const parentId = d2Processor.selectedDiagramId;
    if (!code || !parentId || isEdgePattern(parentId)) return;
    const nodeId = parentId.split('::')[0].trim();
    const existingIds = collectAllTopLevelNodeIds(code);
    const childId = generateUniqueNodeId('child', existingIds);
    const doc = D2Code.parse(code);
    // Add new node at top level with a connection (Mermaid-style), not nested inside parent
    doc.addNode(childId, { label: 'New Node' });
    doc.addEdge(nodeId, childId);
    const newCode = doc.toString();
    d2Processor.setEditableD2Code(newCode);
    d2Processor.setCurrentD2Code(newCode);
    d2Processor.setHasUnsavedChanges(true);
    d2Processor.saveD2Code(newCode);
    d2Processor.compileD2Code(newCode, false);
    d2Processor.setSelectedDiagramId(null);
  }, [d2Processor]);

  // Create edge from source to target (used by NodePlusHandle drag-to-connect)
  const handleConnectToNodeFromPlus = useCallback(
    (sourceNodeId: string, targetNodeId: string) => {
      const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
      if (!code) return;
      const doc = D2Code.parse(code);
      doc.addEdge(sourceNodeId, targetNodeId);
      const newCode = doc.toString();
      d2Processor.setEditableD2Code(newCode);
      d2Processor.setCurrentD2Code(newCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(newCode);
      d2Processor.compileD2Code(newCode, false);
      d2Processor.setSelectedDiagramId(null);
    },
    [d2Processor]
  );

  // Move selected node to a container (or create new container)
  const handleMoveToContainer = useCallback(
    (containerId: string | null) => {
      const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
      const nodeId = d2Processor.selectedDiagramId;
      if (!code || !nodeId || isEdgePattern(nodeId)) return;
      const nodeIdClean = nodeId.split('::')[0].trim();
      const doc = D2Code.parse(code);
      let targetParentId: string | null = containerId;
      if (containerId === null) {
        const existingIds = collectAllTopLevelNodeIds(code);
        const newContainerId = generateUniqueNodeId('container', existingIds);
        doc.addNode(newContainerId, { label: 'New Container' });
        targetParentId = newContainerId;
      }
      const ok = doc.reparentNode(nodeIdClean, targetParentId);
      let newCode = doc.toString();
      if (ok && targetParentId !== null) {
        newCode = updateEdgeReferencesAfterReparent(newCode, nodeIdClean, targetParentId);
      }
      if (!ok) return;
      d2Processor.setEditableD2Code(newCode);
      d2Processor.setCurrentD2Code(newCode);
      d2Processor.setHasUnsavedChanges(true);
      d2Processor.saveD2Code(newCode);
      d2Processor.compileD2Code(newCode, false);
      d2Processor.setSelectedDiagramId(null);
    },
    [d2Processor]
  );

  // Remove selected node from its container (move to top level); parent container remains in place (empty if no other children)
  const handleRemoveFromContainer = useCallback(() => {
    const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
    const nodeId = d2Processor.selectedDiagramId;
    if (!code || !nodeId || isEdgePattern(nodeId)) return;
    const nodeIdClean = nodeId.split('::')[0].trim();
    const parentId = getParentNodeId(nodeIdClean);
    if (!parentId) return;
    const doc = D2Code.parse(code);
    const ok = doc.reparentNode(nodeIdClean, null);
    if (!ok) return;
    let newCode = doc.toString();
    // Rewrite edge references (e.g. x -> process.child_1 becomes x -> child_1) so layout is correct
    newCode = updateEdgeReferencesAfterRemoveFromSubgraph(newCode, nodeIdClean, parentId);
    d2Processor.setEditableD2Code(newCode);
    d2Processor.setCurrentD2Code(newCode);
    d2Processor.setHasUnsavedChanges(true);
    d2Processor.saveD2Code(newCode);
    d2Processor.compileD2Code(newCode, false);
    d2Processor.setSelectedDiagramId(null);
  }, [d2Processor]);

  // Delete selected container (move its children to top level, then delete the container node)
  const handleDeleteContainer = useCallback(() => {
    const code = d2Processor.editableD2Code || d2Processor.currentD2Code;
    const nodeId = d2Processor.selectedDiagramId;
    if (!code || !nodeId || isEdgePattern(nodeId)) return;
    const nodeIdClean = nodeId.split('::')[0].trim();
    const doc = D2Code.parse(code);
    const lines = code.split('\n');
    const childIds = getDirectChildNodeIds(code, nodeIdClean);
    // Reparent last (bottom-most) children first so line numbers stay valid
    childIds.sort((a, b) => {
      const ra = findNodeRange(lines, a);
      const rb = findNodeRange(lines, b);
      return (rb?.startLine ?? 0) - (ra?.startLine ?? 0);
    });
    for (const childId of childIds) {
      doc.reparentNode(childId, null);
    }
    let newCode = doc.toString();
    // Rewrite edges first (container_1.child_1 -> child_1) so deleteNode doesn't remove them
    for (const childId of childIds) {
      newCode = updateEdgeReferencesAfterRemoveFromSubgraph(newCode, childId, nodeIdClean);
    }
    const doc2 = D2Code.parse(newCode);
    doc2.deleteNode(nodeIdClean);
    newCode = doc2.toString();
    d2Processor.setEditableD2Code(newCode);
    d2Processor.setCurrentD2Code(newCode);
    d2Processor.setHasUnsavedChanges(true);
    d2Processor.saveD2Code(newCode);
    d2Processor.compileD2Code(newCode, false);
    d2Processor.setSelectedDiagramId(null);
  }, [d2Processor]);

  const handleGeneratePrompt = useCallback(async (data: CodeUploadData) => {
    try {
      console.log('Generating diagram prompt from code:', data);

      // If user is viewing an old revision, automatically switch back to latest
      // so the chat continues on the current version
      if (!revisionViewer.isViewingLatest) {
        revisionViewer.resetToLatest();
      }

      const result = await generateDiagramPromptFromCode({
        repositoryUrl: data.repositoryUrl,
        diagramType: data.diagramType,
        selectedPaths: data.selectedPaths,
        excludePatterns: data.excludePatterns,
        instructions: data.instructions,
        repositoryId: data.repositoryId, // For private repos: will regenerate fresh token
        accessToken: data.accessToken, // Initial token (may be expired, will be refreshed)
        llmChoice: diagramLlmChoiceRef.current ?? undefined,
      });

      if (result.success && result.diagramPrompt) {
        // Store code2prompt metadata for later use when saving diagram conversation
        code2PromptMetadataRef.current = {
          tokensUsed: result.tokensUsed,
          creditsUsed: result.creditsUsed,
          costUsd: result.costUsd,
          processingTime: result.processingTime,
        };

        coachMarkUserIntentRef.current = true;

        // Track the user prompt for database saving
        handleUserPromptTracking(result.diagramPrompt);

        // Automatically send the generated prompt as a user message
        // This triggers the diagram generation immediately
        await chat.append({
          role: "user",
          content: result.diagramPrompt
        });

        // Invalidate credit cache since credits were used
        CreditSyncService.invalidateCreditCache();
      } else {
        console.error('Failed to generate diagram prompt:', result.error, result.details);

        // Show user-friendly error notification with error code
        const errorTitle = result.errorCode
          ? `${result.error || 'Failed to Generate Diagram'} (${result.errorCode})`
          : result.error || 'Failed to Generate Diagram';

        toast.error(errorTitle, {
          description: result.details || 'An error occurred while analyzing your code. Please try again.',
          duration: 6000,
        });
      }
    } catch (error) {
      console.error('Error in handleGeneratePrompt:', error);

      // Show generic error notification for unexpected errors
      toast.error('Unexpected Error', {
        description: error instanceof Error
          ? error.message
          : 'An unexpected error occurred. Please try again or contact support.',
        duration: 6000,
      });
    } finally {
      // Hide loading overlay when done
      setIsCodeGenerationLoading(false);
    }
  }, [chat, revisionViewer, handleUserPromptTracking]);

  // Refresh credit cache when diagram page loads
  useEffect(() => {
    CreditSyncService.invalidateCreditCache();
  }, []);

  // Note: We intentionally don't update the URL when a new diagram is created
  // to avoid causing a page reload and disrupting the chat flow. The diagram
  // is saved to the database but the URL stays at /diagram/new for seamless UX.

  // Update refs when values change
  useEffect(() => {
    currentD2CodeRef.current = d2Processor.currentD2Code;
  }, [d2Processor.currentD2Code]);

  useEffect(() => {
    currentDiagramIdRef.current = d2Processor.currentDiagramId;
  }, [d2Processor.currentDiagramId]);

  useEffect(() => {
    currentWorkspaceIdRef.current = workspaceSelector.currentWorkspace?.id || "";
  }, [workspaceSelector.currentWorkspace]);

  useEffect(() => {
    lastUserPromptRef.current = d2Processor.lastUserPrompt;
  }, [d2Processor.lastUserPrompt]);

  // Update diagram title when diagram title from database changes
  useEffect(() => {
    if (d2Processor.currentDiagramId && d2Processor.currentDiagramTitle) {
      // Use the actual title from the database
      if (d2Processor.currentDiagramTitle !== diagramTitle.title) {
        diagramTitle.setTitle(d2Processor.currentDiagramTitle);
      }
    } else if (!d2Processor.currentDiagramId) {
      // Reset to "New Diagram" when no diagram is active
      diagramTitle.setTitle("New Diagram");
    }
  }, [d2Processor.currentDiagramId, d2Processor.currentDiagramTitle, diagramTitle]);

  // Track previous D2 code to detect when new revisions are saved
  const previousD2CodeRef = useRef<string>('');

  // Refresh revisions when D2 code changes (indicates a new revision was saved)
  useEffect(() => {
    if (d2Processor.currentDiagramId && d2Processor.currentD2Code) {
      // Only refresh if the code actually changed (new revision saved)
      if (previousD2CodeRef.current !== d2Processor.currentD2Code) {
        console.log('D2 code changed, refreshing revisions...');
        revisionViewer.refreshRevisions();
        previousD2CodeRef.current = d2Processor.currentD2Code;
      }
    }
    // We intentionally don't include revisionViewer in dependencies to avoid unnecessary effect runs.
    // This effect should ONLY run when D2 code changes (indicating a new revision was saved),
    // not when the revisionViewer object reference changes on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d2Processor.currentDiagramId, d2Processor.currentD2Code]);

  // Custom title update function that syncs both hooks
  const handleTitleUpdate = useCallback(async (newTitle: string) => {
    try {
      // Update via the title hook (which calls the server action)
      await diagramTitle.updateTitle(newTitle);

      // Also update the D2 processor hook to keep them in sync
      d2Processor.setCurrentDiagramTitle(newTitle);
    } catch (error) {
      // Re-throw the error so the inline editor can handle it
      throw error;
    }
  }, [diagramTitle, d2Processor]);


  // Update the D2 processor's append function
  useEffect(() => {
    // This is a bit of a hack to update the onAppendMessage function
    // In a real implementation, you might want to restructure this
    d2Processor.onAppendMessage = async (message: { role: "user"; content: string }) => {
      handleUserPromptTracking(message.content);
      return chat.append(message);
    };
  }, [chat, handleUserPromptTracking, d2Processor]);

  // Handle input submission
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!chat.input.trim() && !chat.files?.length) return;

    coachMarkUserIntentRef.current = true;

    // If user is viewing an old revision, automatically switch back to latest
    // so the chat continues on the current version
    if (!revisionViewer.isViewingLatest) {
      revisionViewer.resetToLatest();
    }

    // Track the user prompt for database saving
    handleUserPromptTracking(chat.input.trim());

    chat.handleSubmit(e);
  }, [chat, handleUserPromptTracking, revisionViewer]);

  const handlePromptCardSelect = useCallback(
    (selection: WelcomePromptCardSelection) => {
      coachMarkUserIntentRef.current = true;
      handleIconsToggle(true);
      if (!revisionViewer.isViewingLatest) {
        revisionViewer.resetToLatest();
      }
      handleUserPromptTracking(selection.prompt);
      void chat.append(
        { role: "user", content: selection.prompt },
        {
          returnPredefinedDiagramCode: true,
          welcomePromptCardId: selection.cardId,
        }
      );
    },
    [
      chat.append,
      handleIconsToggle,
      handleUserPromptTracking,
      revisionViewer,
    ]
  );

  // Focus management refs
  const isUserInteractingWithCanvas = useRef(false);
  const focusTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Focus canvas when D2 content is rendered
  const focusCanvas = useCallback(() => {
    if (canvasRef.current && !isUserInteractingWithCanvas.current) {
      // Clear any existing timeout
      if (focusTimeoutRef.current) {
        clearTimeout(focusTimeoutRef.current);
      }

      // Add a small delay to ensure the canvas is fully rendered
      focusTimeoutRef.current = setTimeout(() => {
        canvasRef.current?.focus({ preventScroll: true });
        canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  }, []);

  // Track canvas interactions to prevent focus stealing
  const handleCanvasInteractionStart = useCallback(() => {
    isUserInteractingWithCanvas.current = true;
    // Clear the flag after a short delay to allow focus management to resume
    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
    }
    focusTimeoutRef.current = setTimeout(() => {
      isUserInteractingWithCanvas.current = false;
    }, 2000); // 2 seconds of no interaction before allowing auto-scroll again
  }, []);

  // Focus canvas when streaming D2 HTML is updated (diagram is rendered)
  useEffect(() => {
    if (d2Processor.streamingD2Html) {
      focusCanvas();
    }
  }, [d2Processor.streamingD2Html, focusCanvas]);

  // Focus canvas when compiled SVG is updated (diagram is compiled)
  useEffect(() => {
    if (d2Processor.compiledSvg) {
      focusCanvas();
    }
  }, [d2Processor.compiledSvg, focusCanvas]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current) {
        clearTimeout(focusTimeoutRef.current);
      }
    };
  }, []);

  // Handle revert revision with confirmation
  const handleRevertRevision = useCallback(() => {
    // Show confirmation dialog instead of reverting immediately
    setShowRevertConfirmation(true);
  }, []);

  // Confirm revert and clear chat history
  const handleConfirmRevert = useCallback(async () => {
    // Proceed with the revert
    // The chat history will be cleared in the onRevertComplete callback
    await revisionViewer.revertToRevision();
  }, [revisionViewer]);

  // Handler for saving code with mobile view switch
  const handleSaveCode = useCallback(async () => {
    await d2Processor.saveD2Code();
    // Switch to canvas view on mobile after saving to show the result
    if (isMobileViewport()) {
      setMobileView('canvas');
    }
  }, [d2Processor]);

  // Add keyboard shortcut for saving
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (viewMode === "code" && d2Processor.hasUnsavedChanges) {
          handleSaveCode();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, d2Processor.hasUnsavedChanges, handleSaveCode]);

  const activeD2Code = d2Processor.editableD2Code || d2Processor.currentD2Code || '';
  const currentDiagramType = getDiagramType(activeD2Code);
  const { element: selectedElement, blockInfo } = useD2ElementParser(
    activeD2Code,
    d2Processor.selectedDiagramId,
    d2Processor.isTextSelection,
    currentDiagramType
  );
  const isElementSelected = !!selectedElement;
  const isSelectedNode = selectedElement?.type === 'node';
  const isSelectedEdge = selectedElement?.type === 'edge';
  const isSelectedMarkdown = selectedElement?.type === 'markdown';
  const canShowIconActions = !!(
    d2Processor.selectedDiagramId &&
    isSelectedNode &&
    d2Processor.selectedDiagramId !== lastIconUpdatedNodeId &&
    currentDiagramType !== 'erd' &&
    currentDiagramType !== 'class' &&
    (nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId) ||
      !hasChildren(d2Processor.editableD2Code, d2Processor.selectedDiagramId))
  );

  const emptyDiagramTourAnchors =
    runCoachMarks && !d2Processor.currentD2Code.trim();
  const canvasHeaderToolbarHandlers =
    revisionViewer.isViewingLatest &&
    (!!d2Processor.currentD2Code.trim() || emptyDiagramTourAnchors);

  return (
    <DiagramThemeProvider palette={colorThemePalette}>
      <>
        {/* Revert Confirmation Dialog */}
        <ConfirmationDialog
          open={showRevertConfirmation}
          onOpenChange={setShowRevertConfirmation}
          title="Revert to Previous Version?"
          description="Reverting to a previous version will clear your chat history. This is necessary to prevent confusion for the AI assistant, as it will be working with an earlier state of your diagram. Are you sure you want to continue?"
          confirmText="Clear History & Revert"
          cancelText="Cancel"
          onConfirm={handleConfirmRevert}
          onCancel={() => setShowRevertConfirmation(false)}
          variant="destructive"
          isLoading={revisionViewer.isReverting}
        />

        <div
          className={cn(
            "flex flex-col bg-background",
            DIAGRAM_CHAT_PAGE_ROOT_HEIGHT_CLASS
          )}
        >
          {/* Mobile View Toggle - Only visible on mobile/tablet */}
          <div className="lg:hidden flex border-b border-border bg-card mt-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-none border-r"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-2 mt-6">
                  {/* Workspace Info */}
                  <div className="px-3 py-2 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">Workspace</div>
                    <div className="flex items-center gap-2">
                      <Folder className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{workspaceSelector.currentWorkspace?.name || 'Default'}</span>
                    </div>
                  </div>

                  <Separator className="my-2" />

                  {/* Open Diagram */}
                  <Button
                    variant="outline"
                    className="justify-start"
                    onClick={() => {
                      setOpenDiagramDialogOpen(true);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <FolderOpen className="w-4 h-4 mr-2" />
                    Open Diagram
                  </Button>

                  {/* New Diagram */}
                  <Button
                    className="justify-start bg-gradient-to-r from-primary to-primary-600"
                    onClick={() => {
                      handleNewDiagram();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Diagram
                  </Button>

                  {/* Clear Chat History - Only in chat mode */}
                  {viewMode === 'chat' && (
                    <>
                      <Separator className="my-2" />
                      <Button
                        variant="outline"
                        className="justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => {
                          chat.clearMessages();
                          setMobileMenuOpen(false);
                        }}
                      >
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Clear Chat History
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            <Button
              variant={mobileView === 'chat' ? 'default' : 'ghost'}
              className="flex-1 rounded-none"
              onClick={() => setMobileView('chat')}
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Chat
            </Button>
            <Button
              variant={mobileView === 'canvas' ? 'default' : 'ghost'}
              className="flex-1 rounded-none"
              onClick={() => setMobileView('canvas')}
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              Canvas
            </Button>
          </div>

          <div className="flex flex-1 flex-col lg:flex-row overflow-hidden relative">
            {/* Left Sidebar - Navigation - Hidden on mobile/tablet */}
            <div className="hidden lg:block">
              <DiagramEditorSidebar
                onNewDiagram={handleNewDiagram}
                viewMode={viewMode}
                onClearChat={chat.clearMessages}
                canConvertMermaid={!!(d2Processor.editableD2Code ?? d2Processor.currentD2Code ?? '').trim()}
                isConvertMermaidLocked={!exportCapabilities.canExportMermaid}
                isConvertingMermaid={isConvertingMermaid}
                onConvertMermaid={handleConvertToMermaid}
                onConvertMermaidLockedClick={() => openPricingModal("convert_mermaid_sidebar")}
              />
            </div>

            {/* Middle Panel - Chat Interface or Code Editor */}
            <div
              className={cn(
                "w-full bg-card border-r border-border flex flex-col h-full min-h-0",
                isEditorPanelCollapsed ? "lg:hidden" : "lg:w-1/3 lg:min-w-[400px]",
                mobileView === "canvas" ? "hidden lg:flex" : "flex",
              )}
            >
              {/* Toolbar: Chat/Code toggle + code-mode actions */}
              <ChatPanelToolbar
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                workspaceName={workspaceSelector.currentWorkspace?.name}
                workspaces={workspaceSelector.workspaces}
                onWorkspaceChange={workspaceSelector.handleWorkspaceChange}
                currentWorkspaceId={workspaceSelector.currentWorkspace?.id}
                isNewDiagram={isNewDiagram}
                diagramTitle={diagramTitle.title}
                onTitleUpdate={handleTitleUpdate}
                canEditTitle={!!d2Processor.currentDiagramId}
                hasUnsavedChanges={d2Processor.hasUnsavedChanges}
                isSaving={d2Processor.isSaving}
                copySuccess={d2Processor.copySuccess}
                onSave={handleSaveCode}
                onCopy={() => d2Processor.copyD2Code(viewMode)}
              />

              {/* Chat Messages or Code View */}
              {viewMode === "chat" ? (
                <>
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    <ChatInterface
                      messages={chat.messages}
                      input={chat.input}
                      onInputChange={chat.handleInputChange}
                      onSubmit={handleSubmit}
                      isLoading={chat.isLoading}
                      files={chat.files}
                      fileInputRef={chat.fileInputRef}
                      onFileChange={chat.handleFileChange}
                      onRemoveFile={chat.removeFile}
                      onTriggerFileInput={chat.triggerFileInput}
                      onTriggerCodeUpload={handleTriggerCodeUpload}
                      onPromptSelect={handlePromptCardSelect}
                      showWelcomePromptCards={welcomePromptsEnabled}
                      showCodeUpload={!d2Processor.currentDiagramId}
                      iconsEnabled={iconsEnabled}
                      onIconsToggle={handleIconsToggle}
                      diagramType={chatDiagramType}
                      onDiagramTypeChange={setChatDiagramType}
                      diagramLlmOptions={diagramLlmOptions}
                      selectedDiagramLlmOptionId={selectedDiagramLlmOptionId}
                      onDiagramLlmModelChange={handleDiagramLlmModelChange}
                      onOpenPricingModal={openPricingModal}
                      taskProgress={chat.taskProgress}
                      onClearTaskProgress={chat.clearTaskProgress}
                      interactionMode={interactionMode}
                      onClarifyingAnswerSubmit={handleClarifyingAnswerSubmit}
                    />
                  </div>
                  <div ref={chatEndRef} />
                </>
              ) : (
                <CodeEditor
                  currentD2Code={d2Processor.currentD2Code}
                  editableD2Code={d2Processor.editableD2Code}
                  streamingD2Code={d2Processor.streamingD2Code}
                  isStreamingD2={d2Processor.isStreamingD2}
                  onCodeChange={handleEditorCodeChange}
                  readOnly={!revisionViewer.isViewingLatest}
                  selectedDiagramId={d2Processor.selectedDiagramId}
                  isTextSelection={d2Processor.isTextSelection}
                />
              )}
            </div>

            {/* Desktop splitter: collapse chat/code to maximize diagram */}
            {!isEditorPanelCollapsed && (
              <div className="hidden lg:flex w-px shrink-0 self-stretch flex-col items-center justify-center border-r border-border z-10">
                <Button
                  id="onboarding-collapse-chat-panel"
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-3.5 min-w-0 rounded-sm border border-border/80 bg-background/95 px-0 shadow-none hover:bg-muted/70"
                  onClick={() => setIsEditorPanelCollapsed(true)}
                  title="Maximize diagram — hide chat and code"
                  aria-label="Maximize diagram"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {/* Right Panel - Canvas View */}
            <div
              className={cn(
                "flex-1 min-w-0 h-full w-full min-h-0 flex flex-col",
                isEditorPanelCollapsed && "lg:flex-row",
                !isEditorPanelCollapsed && "lg:w-auto",
                mobileView === "canvas" ? "flex" : "hidden lg:flex",
                "relative",
              )}
            >
              {isEditorPanelCollapsed && (
                <div className="hidden lg:flex w-px shrink-0 flex-col items-center justify-center border-r border-border">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-3.5 min-w-0 rounded-sm border border-border/80 bg-background/95 px-0 shadow-none hover:bg-muted/70"
                    onClick={() => setIsEditorPanelCollapsed(false)}
                    title="Show chat and code"
                    aria-label="Show chat and code"
                  >
                    <ChevronsRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              <div className="flex-1 min-w-0 min-h-0 flex flex-col">
              <DiagramCanvasHeader
                currentD2Code={d2Processor.currentD2Code}
                compiledSvg={d2Processor.compiledSvg}
                copySuccess={d2Processor.copySuccess}
                onCopy={() => d2Processor.copyD2Code(viewMode)}
                onExportSvg={d2Processor.exportSvg}
                onExportPng={handleExportPng}
                onExportPdf={handleExportPdf}
                onExportDrawio={handleExportDrawio}
                onExportMermaid={handleExportMermaid}
                canExportPng={exportCapabilities.canExportPng}
                canExportPdf={exportCapabilities.canExportPdf}
                canExportMermaid={exportCapabilities.canExportMermaid}
                canExportDrawio={exportCapabilities.canExportDrawio}
                canPublishImage={exportCapabilities.canPublishImage}
                onUpgradeRequired={openPricingModal}
                onPublish={d2Processor.currentDiagramId ? handlePublish : undefined}
                onUnpublish={d2Processor.currentDiagramId && isPublished ? handleUnpublish : undefined}
                isPublished={isPublished}
                showRepublish={showRepublish}
                publishAspectRatio={publishAspectRatio}
                onPublishAspectRatioChange={setPublishAspectRatio}
                publishedUrl={publishedUrl}
                diagramTitle={diagramTitle.title}
                showRevisionNavigator={d2Processor.currentDiagramId !== ''}
                currentRevisionVersion={revisionViewer.currentViewingVersion}
                latestRevisionVersion={revisionViewer.latestVersion}
                totalRevisions={revisionViewer.revisions.length}
                isViewingLatest={revisionViewer.isViewingLatest}
                onPreviousRevision={revisionViewer.goToPreviousRevision}
                onNextRevision={revisionViewer.goToNextRevision}
                onRevertRevision={handleRevertRevision}
                isReverting={revisionViewer.isReverting}
                onFontSizeChange={
                  canvasHeaderToolbarHandlers ? handleFontSizeChange : undefined
                }
                colorTheme={diagramColorThemeId ?? selectedColorTheme}
                diagramColorMode={diagramColorMode}
                onColorThemeApply={
                  canvasHeaderToolbarHandlers ? handleColorThemeApply : undefined
                }
                onDirectionChange={
                  canvasHeaderToolbarHandlers ? handleDirectionChange : undefined
                }
                selectedLayoutEngine={selectedLayoutEngine}
                onLayoutEngineChange={
                  canvasHeaderToolbarHandlers ? handleLayoutEngineChange : undefined
                }
                selectedLook={selectedLook}
                onLookChange={
                  canvasHeaderToolbarHandlers ? handleLookChange : undefined
                }
                onboardingTourAnchors={emptyDiagramTourAnchors}
              />

              <DiagramCanvas
                compiledSvg={revisionViewer.isViewingLatest ? d2Processor.compiledSvg : revisionViewer.revisionSvg}
                streamingD2Html={d2Processor.streamingD2Html}
                isStreamingD2={d2Processor.isStreamingD2}
                isAutoFixingError={d2Processor.isAutoFixingError}
                isErrorFromLLM={d2Processor.isErrorFromLLM}
                compilationError={d2Processor.compilationError}
                copySuccess={d2Processor.copySuccess}
                diagramContainerRef={diagramContainerRef}
                svgWrapperRef={svgWrapperRef}
                canvasRef={canvasRef}
                zoomScale={zoomControls.zoomScale}
                canvasBackground={canvasBg}
                onCopy={() => d2Processor.copyD2Code(viewMode)}
                onFitToPage={() => {
                  handleCanvasInteractionStart();
                  zoomControls.fitToPage();
                }}
                onZoomIn={() => {
                  handleCanvasInteractionStart();
                  zoomControls.zoomIn();
                }}
                onZoomOut={() => {
                  handleCanvasInteractionStart();
                  zoomControls.zoomOut();
                }}
                onResetZoom={() => {
                  handleCanvasInteractionStart();
                  zoomControls.resetZoom();
                }}
                diagramType={currentDiagramType}
                selectedDiagramId={d2Processor.selectedDiagramId}
                highlightTrigger={highlightTrigger}
                hoveredDiagramId={hoveredDiagramId}
                onElementHover={setHoveredDiagramId}
                onAddChildNode={isSelectedNode && !!activeD2Code ? handleAddChildNode : undefined}
                onConnectToNode={isSelectedNode && !!activeD2Code ? handleConnectToNodeFromPlus : undefined}
                onFullscreen={() => setIsFullscreen(true)}
                onboardingTourAnchors={emptyDiagramTourAnchors}
                onElementClick={(id, isTextClick) => {
                  // Set the selected diagram element ID
                  d2Processor.setSelectedDiagramId(id, isTextClick);
                  // Clear the last-updated node so the change-icon button will
                  // re-appear when the user clicks this node.
                  setLastIconUpdatedNodeId(null);
                  // Force icon highlight to run (helps when clicking shape instead of icon)
                  setHighlightTrigger(prev => prev + 1);

                  // Clicking an element signals edit intent — switch to code mode
                  if (viewMode === 'chat') {
                    setViewMode('code');
                  }
                  // On mobile, always show the left panel (code editor) when selecting an element
                  if (isMobileViewport()) {
                    setMobileView('chat');
                  }
                }}
                onIconClick={(nodeId, iconUrl, element) => {
                  // Select the node when icon is clicked (opens widget panel)
                  d2Processor.setSelectedDiagramId(nodeId, false);
                  // Clear the last-updated node so the change-icon button will
                  // re-appear when the user clicks this icon.
                  setLastIconUpdatedNodeId(null);
                  // Increment highlight trigger to force re-highlighting
                  setHighlightTrigger(prev => prev + 1);

                  // Clicking an icon signals edit intent — switch to code mode
                  if (viewMode === 'chat') {
                    setViewMode('code');
                  }
                  // On mobile, always show the left panel (code editor) when selecting an element
                  if (isMobileViewport()) {
                    setMobileView('chat');
                  }
                }}
              />

              {/* Diagram Edit Toolbar — floating icon/context actions for selected node or edge */}
              {viewMode === 'code'
                && d2Processor.selectedDiagramId
                && revisionViewer.isViewingLatest
                && (d2Processor.selectedDiagramId !== lastIconUpdatedNodeId || isSelectedNode === false)
                && (canShowIconActions || isSelectedNode || isSelectedEdge || isSelectedMarkdown)
                && (
                  <DiagramEditToolbar
                    selectedNodeId={d2Processor.selectedDiagramId}
                    hasIcon={isSelectedNode ? nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId) : false}
                    isPickerOpen={iconPicker.isOpen}
                    currentIconUrl={
                      isSelectedNode
                        ? (extractNodeIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId) ?? iconPicker.currentIconUrl)
                        : null
                    }
                    d2Code={d2Processor.editableD2Code}
                    showIconActions={canShowIconActions}
                    selectedDiagramId={d2Processor.selectedDiagramId}
                    isTextSelection={d2Processor.isTextSelection}
                    onCodeUpdate={async (newCode) => {
                      latestD2CodeRef.current = newCode;
                      d2Processor.setEditableD2Code(newCode);
                      d2Processor.setHasUnsavedChanges(true);
                      await d2Processor.saveD2Code(newCode);
                    }}
                    onOpenPicker={iconPicker.openPicker}
                    onClosePicker={iconPicker.closePicker}
                    onSelectIcon={iconPicker.selectIcon}
                    onDeleteIcon={() => {
                      iconPicker.deleteIcon(d2Processor.selectedDiagramId ?? undefined);
                      setLastIconUpdatedNodeId(d2Processor.selectedDiagramId);
                    }}
                    showShadowButton={isSelectedNode && !!activeD2Code}
                    shadowEnabled={isSelectedNode && !!activeD2Code ? hasShadowOnNode(activeD2Code, d2Processor.selectedDiagramId) : false}
                    onShadowToggle={isSelectedNode && !!activeD2Code ? handleShadowToggle : undefined}
                    showAnimateButton={isSelectedEdge && !!activeD2Code && !!extractConnectionTypeFromEdgeId(d2Processor.selectedDiagramId)}
                    animateEnabled={
                      isSelectedEdge && !!activeD2Code && d2Processor.selectedDiagramId
                        ? blockInfo && blockInfo.startLine >= 0 && blockInfo.endLine >= 0
                          ? hasAnimatedAtRange(
                            activeD2Code,
                            blockInfo.startLine,
                            blockInfo.endLine
                          )
                          : hasAnimatedOnEdge(
                            activeD2Code,
                            d2Processor.selectedDiagramId
                          )
                        : false
                    }
                    onAnimateToggle={
                      isSelectedEdge && !!activeD2Code
                        ? () => handleAnimateToggle(blockInfo)
                        : undefined
                    }
                    showDeleteButton={!!(isSelectedNode || isSelectedEdge) && !!activeD2Code}
                    onDeleteNode={isSelectedNode && !!activeD2Code ? handleDeleteNode : undefined}
                    onDeleteConnection={isSelectedEdge && !!activeD2Code ? () => handleDeleteConnection(blockInfo) : undefined}
                    showMoveToContainerButton={
                      isSelectedNode &&
                      !!activeD2Code &&
                      !!d2Processor.selectedDiagramId &&
                      !isEdgePattern(d2Processor.selectedDiagramId)
                    }
                    containerOptions={(
                      () => {
                        const nodeId = d2Processor.selectedDiagramId?.split('::')[0]?.trim();
                        if (!nodeId || !activeD2Code) return [];
                        const all = getContainerNodes(activeD2Code);
                        return all
                          .filter(
                            (s) => s.id !== nodeId && !nodeId.startsWith(s.id + '.')
                          )
                          .filter((s) => s.id !== 'title')
                          .filter((s) => {
                            try {
                              const shape = D2Code.parse(activeD2Code).node(s.id).get('shape');
                              return shape !== 'image';
                            } catch {
                              return true;
                            }
                          })
                          .map((s) => ({ id: s.id, label: s.label ?? s.id }));
                      }
                    )()}
                    onMoveToContainer={
                      isSelectedNode && !!activeD2Code ? handleMoveToContainer : undefined
                    }
                    showRemoveFromContainerButton={
                      isSelectedNode &&
                      !!activeD2Code &&
                      !!d2Processor.selectedDiagramId &&
                      !isEdgePattern(d2Processor.selectedDiagramId) &&
                      getParentNodeId(d2Processor.selectedDiagramId.split('::')[0].trim()) !== null
                    }
                    onRemoveFromContainer={
                      isSelectedNode && !!activeD2Code ? handleRemoveFromContainer : undefined
                    }
                    showDeleteContainerButton={
                      isSelectedNode &&
                      !!activeD2Code &&
                      !!d2Processor.selectedDiagramId &&
                      !isEdgePattern(d2Processor.selectedDiagramId) &&
                      hasChildNodes(activeD2Code, d2Processor.selectedDiagramId.split('::')[0].trim())
                    }
                    onDeleteContainer={
                      isSelectedNode && !!activeD2Code ? handleDeleteContainer : undefined
                    }
                  />
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Fullscreen Diagram Viewer */}
        {isFullscreen && d2Processor.compiledSvg && (
          <FullscreenDiagramViewer
            compiledSvg={revisionViewer.isViewingLatest ? d2Processor.compiledSvg : revisionViewer.revisionSvg}
            onClose={() => setIsFullscreen(false)}
            onExportSvg={d2Processor.exportSvg}
            onExportPng={handleExportPng}
            onExportPdf={handleExportPdf}
            onExportDrawio={handleExportDrawio}
            onExportMermaid={handleExportMermaid}
            canExportPng={exportCapabilities.canExportPng}
            canExportPdf={exportCapabilities.canExportPdf}
            canExportMermaid={exportCapabilities.canExportMermaid}
            canExportDrawio={exportCapabilities.canExportDrawio}
            onUpgradeRequired={openPricingModal}
            canvasBackground={canvasBg}
            diagramTitle={diagramTitle.title}
          />
        )}

        {/* Code Upload Dialog */}
        <CodeUploadDialog
          open={showCodeUploadDialog}
          onOpenChange={setShowCodeUploadDialog}
          onGeneratePrompt={handleGeneratePrompt}
          onLoadingStart={() => setIsCodeGenerationLoading(true)}
          workspaceId={workspaceSelector.currentWorkspace?.id}
        />

        {/* Code Generation Loading Overlay */}
        <CodeGenerationLoadingOverlay isLoading={isCodeGenerationLoading} />

        {/* Open Diagram Dialog */}
        <OpenDiagramDialog
          open={openDiagramDialogOpen}
          onOpenChange={setOpenDiagramDialogOpen}
        />

        <OnboardingCoachMarks
          run={runCoachMarks}
          onRunEnd={endCoachMarks}
          onFinishedOrSkipped={handleTourFinishedOrSkipped}
          onTargetsUnavailable={releaseCoachMarkLaunch}
        />
        <PricingModal open={showPricingModal} onOpenChange={setShowPricingModal} />
      </>
    </DiagramThemeProvider>
  );
}

export default function DiagramChatPage(props: DiagramChatPageProps) {
  return (
    <Suspense fallback={null}>
      <DiagramChatPageInner {...props} />
    </Suspense>
  );
}
