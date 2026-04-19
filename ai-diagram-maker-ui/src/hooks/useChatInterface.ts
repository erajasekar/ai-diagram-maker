import { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { preprocessD2Code } from '@/lib/d2-preprocessor';
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { type CustomUIMessage, hasMessageMetadata } from '@/types/message-metadata';
import {
  extractStreamingD2Code,
  extractD2CodeFromMarkdown,
  isAutoFixMessage,
  extractTextFromMessageParts,
  getTextWithoutD2Code
} from '@/lib/diagram-utils';
import { isD2CodeComplete } from '@/lib/d2-parser';
import { D2CodeSource, type InteractionMode } from '@/lib/diagram-types';
import { createConversationAction } from '@/app/actions/diagram-actions';
import { calculateAICredits } from '@/lib/pricing/model-pricing';
import { config } from '@/lib/config';
import { enrichD2WithIcons } from '@/lib/services/d2-icon-enrichment';
import type { TaskProgressState, TaskStage, TaskStatus } from '@/types/task-progress';

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

interface UseChatInterfaceProps {
  currentD2CodeRef: React.RefObject<string>;
  currentDiagramIdRef?: React.RefObject<string>;
  currentWorkspaceIdRef?: React.RefObject<string>;
  onD2CodeProcessed: (d2Code: string, source: D2CodeSource) => void;
  onStreamingD2Code: (d2Code: string) => void;
  onRenderD2: (d2Code: string) => Promise<void>;
  onCompileD2: (d2Code: string, isFromLLM: boolean) => Promise<string | null>;
  onSaveDiagram: (d2Code: string, message: CustomUIMessage, userPrompt: string, source: D2CodeSource, workspaceId?: string, revisionOnly?: boolean, compilationError?: string | null, uploadedFiles?: { hasImages: boolean; hasDocuments: boolean; fileTypes: string[] } | null) => Promise<void | { savedDiagramChatConversation?: boolean } | undefined>;
  onSetStreamingState: (state: {
    streamingD2Code?: string;
    isStreamingD2?: boolean;
    streamingMessageText?: string;
    streamingD2Html?: string;
    isAutoFixingError?: boolean;
  }) => void;
  lastUserPromptRef: React.RefObject<string>;
  viewMode: "chat" | "code";
  onViewModeChange: (mode: "chat" | "code") => void;
  onDiagramRendered?: () => void;
  iconsEnabled: boolean;
  /** Same value as `iconsEnabled`, updated synchronously (e.g. before `append`) so task progress matches toggle + prompt cards */
  iconsEnabledSyncRef?: React.MutableRefObject<boolean>;
  // null = legacy diagram with unknown theme; hook substitutes selectedColorTheme / DEFAULT_COLOR_THEME for the API request
  colorTheme: string | null;
  // The currently active rendering theme (persisted in localStorage); used as fallback when colorTheme is null
  selectedColorTheme?: string;
  colorMode: 'light' | 'dark';
  // Called after the first LLM diagram save so the picker becomes visible
  onColorThemeSet?: (themeId: string) => void;
  /** Selected diagram type for prompt enhancement; "auto" = no enhancement. */
  diagramType?: string;
  /** Current interaction mode (plan or generate). */
  interactionMode?: InteractionMode;
  /** Plan content to include when generating from a plan. */
  planContentForGenerate?: string;
  /** Callback when plan content is received from AI in plan mode. */
  onPlanContentReceived?: (content: string) => void;
  /** Callback when plan content is streaming from AI. */
  onPlanContentStreaming?: (content: string) => void;
  /** Callback when the LLM signals it wants to generate the diagram from the current plan. */
  onGenerateFromPlanRequested?: () => void;
}

interface UseChatInterfaceReturn {
  messages: CustomUIMessage[];
  input: string;
  setInput: (value: string) => void;
  isLoading: boolean;
  files: FileList | undefined;
  setFiles: (files: FileList | undefined) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleSubmit: (e: React.FormEvent) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  triggerFileInput: () => void;
  append: (
    message: { role: "user"; content: string },
    options?: {
      returnPredefinedDiagramCode?: boolean;
      welcomePromptCardId?: string;
      bodyOverrides?: Record<string, unknown>;
    }
  ) => Promise<void>;
  appendUserMessage: (content: string) => void;
  appendAssistantMessageStreaming: (content: string, options?: { intervalMs?: number; linesPerTick?: number }) => void;
  clearMessages: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sendMessage: any;
  status: string;
  taskProgress: TaskProgressState;
  clearTaskProgress: () => void;
}

export const useChatInterface = ({
  currentD2CodeRef,
  currentDiagramIdRef,
  currentWorkspaceIdRef,
  onD2CodeProcessed,
  onStreamingD2Code,
  onRenderD2,
  onCompileD2,
  onSaveDiagram,
  onSetStreamingState,
  lastUserPromptRef,
  viewMode,
  onViewModeChange,
  onDiagramRendered,
  iconsEnabled,
  iconsEnabledSyncRef,
  colorTheme,
  selectedColorTheme,
  colorMode,
  onColorThemeSet,
  diagramType = 'auto',
  interactionMode,
  planContentForGenerate,
  onPlanContentReceived,
  onPlanContentStreaming,
  onGenerateFromPlanRequested,
}: UseChatInterfaceProps): UseChatInterfaceReturn => {
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<FileList | undefined>(undefined);
  const [streamingMessageText, setStreamingMessageText] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null!);

  const localStreamTimersRef = useRef<Map<string, number>>(new Map());
  useEffect(() => {
    return () => {
      for (const timerId of localStreamTimersRef.current.values()) {
        clearInterval(timerId);
      }
      localStreamTimersRef.current.clear();
    };
  }, []);

  // Task progress state for multi-stage operations
  const [taskProgress, setTaskProgress] = useState<TaskProgressState>({
    isActive: false,
    tasks: []
  });

  // Helper functions for task progress management
  const startTaskProgress = useCallback((tasks: TaskStage[]) => {
    setTaskProgress({
      isActive: true,
      tasks
    });
  }, []);

  const updateTaskStatus = useCallback((taskId: string, status: TaskStatus) => {
    setTaskProgress(prev => ({
      ...prev,
      tasks: prev.tasks.map(task =>
        task.id === taskId ? { ...task, status } : task
      )
    }));
  }, []);

  const clearTaskProgress = useCallback(() => {
    setTaskProgress({
      isActive: false,
      tasks: []
    });
  }, []);

  // Track uploaded files for conversation type detection (similar to code2PromptMetadataRef)
  const uploadedFilesRef = useRef<{
    hasImages: boolean;
    hasDocuments: boolean;
    fileTypes: string[];
  } | null>(null);

  // Track icon enrichment status to ensure enriched code is saved
  const iconEnrichmentStatusRef = useRef<{
    isEnriching: boolean;
    enrichedCode: string | null;
  }>({ isEnriching: false, enrichedCode: null });

  // Track iconsEnabled as a ref to avoid stale closure in useChat callbacks
  const iconsEnabledRef = useRef(iconsEnabled);
  useEffect(() => {
    iconsEnabledRef.current = iconsEnabled;
  }, [iconsEnabled]);

  const readIconsEnabled = () =>
    iconsEnabledSyncRef?.current ?? iconsEnabledRef.current;

  // Track colorTheme and colorMode as refs to avoid stale closures.
  // colorTheme may be null for legacy/new diagrams — use selectedColorTheme (user's last-applied theme)
  // as first fallback, then env default as last resort.
  const effectiveColorThemeRef = useRef(colorTheme ?? selectedColorTheme ?? config.features.defaultColorTheme);
  const colorModeRef = useRef(colorMode);
  useEffect(() => {
    effectiveColorThemeRef.current = colorTheme ?? selectedColorTheme ?? config.features.defaultColorTheme;
  }, [colorTheme, selectedColorTheme]);
  useEffect(() => { colorModeRef.current = colorMode; }, [colorMode]);

  const diagramTypeRef = useRef<string>('auto');
  useEffect(() => {
    diagramTypeRef.current = diagramType;
  }, [diagramType]);

  const interactionModeRef = useRef<InteractionMode | undefined>(interactionMode);
  useEffect(() => {
    interactionModeRef.current = interactionMode;
  }, [interactionMode]);

  const planContentForGenerateRef = useRef<string | undefined>(planContentForGenerate);
  useEffect(() => {
    planContentForGenerateRef.current = planContentForGenerate;
  }, [planContentForGenerate]);

  const onPlanContentReceivedRef = useRef(onPlanContentReceived);
  useEffect(() => {
    onPlanContentReceivedRef.current = onPlanContentReceived;
  }, [onPlanContentReceived]);

  const onPlanContentStreamingRef = useRef(onPlanContentStreaming);
  useEffect(() => {
    onPlanContentStreamingRef.current = onPlanContentStreaming;
  }, [onPlanContentStreaming]);

  const onGenerateFromPlanRequestedRef = useRef(onGenerateFromPlanRequested);
  useEffect(() => {
    onGenerateFromPlanRequestedRef.current = onGenerateFromPlanRequested;
  }, [onGenerateFromPlanRequested]);

  // Tracks the interaction mode actually used for the most recent request,
  // which may differ from interactionModeRef if body overrides were used.
  const lastSentModeRef = useRef<InteractionMode | undefined>(undefined);

  const { messages, sendMessage, status, setMessages } = useChat<CustomUIMessage>({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => ({
        diagramId: currentDiagramIdRef?.current,
        d2Code: currentD2CodeRef.current,
        workspaceId: currentWorkspaceIdRef?.current,
        colorTheme: effectiveColorThemeRef.current,
        colorMode: colorModeRef.current,
        diagramType:
          diagramTypeRef.current === "auto" ? undefined : diagramTypeRef.current,
        interactionMode: interactionModeRef.current,
        planContent: planContentForGenerateRef.current,
      }),
    }),
    onFinish: async ({ message }) => {
      // Check if we have streaming D2 code to process
      const fullText = extractTextFromMessageParts(message.parts);

      // Plan mode: forward the plan text to parent without D2 processing
      if (lastSentModeRef.current === 'plan') {
        updateTaskStatus('generate', 'completed');
        onSetStreamingState({
          isStreamingD2: false,
          streamingMessageText: "",
          streamingD2Html: "",
          isAutoFixingError: false,
        });

        // Check whether the LLM called the generate_diagram_from_plan tool.
        // If so, fire the generation callback and skip plan-content forwarding —
        // we are pivoting out of plan mode into generate mode.
        const generateRequested = message.parts?.some(
          (p: Record<string, unknown>) => p.type === 'tool-generate_diagram_from_plan'
        );

        // Track plan conversation for token usage and credit accounting (always — even if
        // we're pivoting to generate mode, the plan-round LLM call consumed credits).
        const metadata = hasMessageMetadata(message) ? message.metadata : undefined;
        if (metadata && metadata.totalTokens && metadata.totalTokens > 0 && lastUserPromptRef.current) {
          try {
            const inputTokens = metadata.inputTokens || 0;
            const outputTokens = metadata.outputTokens || 0;
            const cachedInputTokens = metadata.cachedInputTokens || 0;
            const cacheWriteInputTokens = metadata.cacheWriteInputTokens || 0;

            const creditCalculation = calculateAICredits(
              metadata.model || 'claude-sonnet-4.5',
              inputTokens,
              outputTokens,
              cachedInputTokens,
              cacheWriteInputTokens
            );

            const llmResponseText = fullText ? getTextWithoutD2Code(fullText) : undefined;

            await createConversationAction({
              diagramId: undefined,
              workspaceId: currentWorkspaceIdRef?.current,
              prompt: lastUserPromptRef.current,
              llmResponse: llmResponseText,
              conversationType: 'plan',
              inputTokens,
              outputTokens,
              cachedInputTokens,
              cacheWriteInputTokens,
              totalTokens: metadata.totalTokens,
              creditsUsed: creditCalculation.credits,
              costUsd: metadata.totalCost,
              modelUsed: metadata.model,
              processingTime: metadata.executionTime,
              errorMessage: undefined,
            });
          } catch (error) {
            console.error('Failed to track plan conversation:', error);
          }
        }

        if (generateRequested && onGenerateFromPlanRequestedRef.current) {
          // LLM decided to generate — hand off to the generate flow.
          // Do NOT forward plan content; the existing planContent state is already
          // populated from the previous AI response.
          onGenerateFromPlanRequestedRef.current();
          return;
        }

        if (fullText && onPlanContentReceivedRef.current) {
          onPlanContentReceivedRef.current(fullText);
        }

        return;
      }

      // Wait for icon enrichment to complete if in progress
      const maxWaitTime = 5000; // 5 seconds max wait
      const startWait = Date.now();
      while (iconEnrichmentStatusRef.current.isEnriching && (Date.now() - startWait) < maxWaitTime) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Mark diagram generation as complete
      updateTaskStatus('generate', 'completed');

      // Reset streaming state
      onSetStreamingState({
        isStreamingD2: false,
        streamingMessageText: "",
        streamingD2Html: "",
        isAutoFixingError: false
      });

      // Extract base D2 code from message.
      // Primary: require a proper closing fence. Fallback: accept an incomplete block
      // (no closing ```) to handle cases where the AI generated D2 code but was
      // interrupted before outputting the closing fence (e.g. tool call mid-block or
      // response truncation). Without this fallback the diagram renders during
      // streaming but onFinish classifies the conversation as 'clarify' with a null
      // diagramId, losing the generated code entirely.
      const completeD2Code = extractD2CodeFromMarkdown(fullText);
      const baseD2Code = completeD2Code ?? (() => {
        const fallback = extractStreamingD2Code(fullText);
        if (fallback.trim()) {
          return fallback;
        }
        return null;
      })();

      // Check if we have enriched code (with icons)
      const hasEnrichedCode = iconEnrichmentStatusRef.current.enrichedCode !== null;

      // Use enriched code if icons were added, otherwise use base code
      const d2Code = iconEnrichmentStatusRef.current.enrichedCode || baseD2Code;

      if (d2Code) {
        // Only process if we haven't already processed the enriched code
        if (!hasEnrichedCode) {
          onD2CodeProcessed(d2Code, D2CodeSource.STREAMED_D2_CODE);
        }

        // Compile first to get any errors, then save to database
        if (lastUserPromptRef.current) {
          const currentWorkspaceId = currentWorkspaceIdRef?.current;

          // Enrich with icons BEFORE compilation (only if not already enriched)
          let finalD2Code = d2Code;

          if (readIconsEnabled() && !hasEnrichedCode) {
            // Mark icon enrichment as in progress
            updateTaskStatus('icons', 'in-progress');

            const { enrichedCode, iconCount } = await enrichD2WithIcons(d2Code);
            if (iconCount > 0) {
              finalD2Code = enrichedCode;
              iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode };
              onD2CodeProcessed(enrichedCode, D2CodeSource.STREAMED_D2_CODE);
            }

            // Mark icon enrichment as complete
            updateTaskStatus('icons', 'completed');
          }

          // If enriched code was used, it was already compiled successfully during enrichment
          // So we don't need to trigger auto-fix (isFromLLM=false)
          // Otherwise, compile with auto-fix enabled for LLM-generated code
          const compilationError = finalD2Code !== d2Code
            ? null  // Already validated during enrichment
            : await onCompileD2(finalD2Code, true);

          // If compilation was successful (no error), trigger fit-to-page
          if (!compilationError && onDiagramRendered) {
            // Small delay to ensure DOM is updated with new SVG
            setTimeout(() => {
              onDiagramRendered();
            }, 100);
          }

          // Save the preprocessed code to database so editor and DB are consistent
          onSaveDiagram(
            preprocessD2Code(finalD2Code),
            message,
            lastUserPromptRef.current,
            D2CodeSource.TEXT_MARKDOWN_BLOCK,
            currentWorkspaceId,
            false, // revisionOnly = false (include conversation)
            compilationError,
            uploadedFilesRef.current // Pass file upload metadata
          ).then(() => {
            // For legacy diagrams (colorTheme was null), notify parent that the theme is now known
            // so the color theme picker becomes visible.
            if (!colorTheme && onColorThemeSet) {
              onColorThemeSet(effectiveColorThemeRef.current);
            }
          }).catch(error => console.error('Background database save failed:', error));

          // Clear uploaded files ref after save (like code2prompt metadata)
          uploadedFilesRef.current = null;
        }

        // Clear icon enrichment status after saving
        iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode: null };

        // Stay in chat until optional icon enrichment finishes so the task indicator is visible
        onViewModeChange("code");
      } else {
        // ✅ NEW: Track conversation even if there's NO diagram/D2 code
        // This ensures all chat interactions are tracked for token accounting
        const metadata = hasMessageMetadata(message) ? message.metadata : undefined;

        // Only track if message has token usage metadata
        if (metadata && metadata.totalTokens && metadata.totalTokens > 0 && lastUserPromptRef.current) {
          try {
            const inputTokens = metadata.inputTokens || 0;
            const outputTokens = metadata.outputTokens || 0;
            const cachedInputTokens = metadata.cachedInputTokens || 0;
            const cacheWriteInputTokens = metadata.cacheWriteInputTokens || 0;

            // Calculate credits for this conversation
            const creditCalculation = calculateAICredits(
              metadata.model || 'claude-sonnet-4.5',
              inputTokens,
              outputTokens,
              cachedInputTokens,
              cacheWriteInputTokens
            );

            // Extract response text (without D2 code blocks)
            const llmResponseText = fullText ? getTextWithoutD2Code(fullText) : undefined;

            // Save conversation record without diagram
            // Note: diagramId is intentionally undefined (NULL) since there's no diagram
            await createConversationAction({
              diagramId: undefined, // No diagram for chat-only conversations
              workspaceId: currentWorkspaceIdRef?.current,
              prompt: lastUserPromptRef.current,
              llmResponse: llmResponseText,
              conversationType: 'clarify', // Mark as chat-only (no diagram)
              inputTokens,
              outputTokens,
              cachedInputTokens,
              cacheWriteInputTokens,
              totalTokens: metadata.totalTokens,
              creditsUsed: creditCalculation.credits,
              costUsd: metadata.totalCost,
              modelUsed: metadata.model,
              processingTime: metadata.executionTime,
              errorMessage: undefined
            });
          } catch (error) {
            console.error('Failed to track conversation:', error);
            // Don't fail the UX if tracking fails
          }
        }
      }
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  // Icon enrichment callback
  const enrichAndRenderWithIcons = useCallback(async (d2Code: string) => {
    if (!readIconsEnabled()) {
      iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode: null };
      return;
    }

    try {
      iconEnrichmentStatusRef.current = { isEnriching: true, enrichedCode: null };
      onSetStreamingState({ isAutoFixingError: true });

      const { enrichedCode, iconCount } = await enrichD2WithIcons(d2Code);

      if (iconCount > 0) {
        // Validate that enriched code compiles successfully before using it
        const compilationError = await onCompileD2(enrichedCode, false);

        if (!compilationError) {
          // Enriched code compiles successfully, use it
          iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode };

          // Update streaming code
          onStreamingD2Code(enrichedCode);

          // Update the processed D2 code with icons
          onD2CodeProcessed(enrichedCode, D2CodeSource.STREAMED_D2_CODE);

          // Re-render with icons (already compiled above)
          // No need to render again as compile already updated the SVG
        } else {
          // Enriched code has compilation errors, fall back to original
          iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode: null };
        }
      } else {
        // No icons added, clear enrichment status
        iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode: null };
      }
    } catch (error) {
      // Graceful degradation - base diagram already rendered
      iconEnrichmentStatusRef.current = { isEnriching: false, enrichedCode: null };
    } finally {
      onSetStreamingState({ isAutoFixingError: false });
    }
  }, [onRenderD2, onStreamingD2Code, onSetStreamingState, onD2CodeProcessed, onCompileD2]);

  // Monitor messages for streaming D2 code extraction
  useEffect(() => {
    if (messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') return;

    // Get the current streaming text from the last assistant message
    const currentText = extractTextFromMessageParts(lastMessage.parts);

    // Check if this is different from our last processed text
    if (currentText !== streamingMessageText) {
      setStreamingMessageText(currentText);

      // In plan mode, stream plan text to PlanViewer instead of extracting D2 code
      if (lastSentModeRef.current === 'plan') {
        if (currentText && onPlanContentStreamingRef.current) {
          onPlanContentStreamingRef.current(currentText);
        }
        onSetStreamingState({ streamingMessageText: currentText });
        return;
      }

      if (currentText) {
        const extractedD2Code = extractStreamingD2Code(currentText);

        if (extractedD2Code.trim()) {
          onStreamingD2Code(extractedD2Code);
          onSetStreamingState({ isStreamingD2: true });

          if (extractedD2Code.endsWith('\n')) {
            const isComplete = isD2CodeComplete(extractedD2Code);
            if (isComplete) {
              // Render base diagram during streaming (NO icon enrichment yet)
              onRenderD2(extractedD2Code);
              // Icon enrichment will happen in onFinish with complete code
            }
          }

          // Auto-switch to chat view when D2 streaming starts
          if (viewMode !== "chat") {
            onViewModeChange("chat");
          }
        } else {
          // No D2 code found, reset streaming state if we were streaming
          onSetStreamingState({
            isStreamingD2: false,
            streamingD2Html: ""
          });
        }
      }

      onSetStreamingState({ streamingMessageText: currentText });
    }
  }, [messages, streamingMessageText, viewMode, onStreamingD2Code, onSetStreamingState, onRenderD2, onViewModeChange, enrichAndRenderWithIcons]);

  // Monitor when streaming should end
  useEffect(() => {
    if (!isLoading) {
      // Streaming ended, but keep streaming active if we have rendered SVG content
      // This will be handled by the parent component
    }
  }, [isLoading]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value);
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !files?.length) return;

    // Track uploaded files for conversation type detection
    if (files && files.length > 0) {
      const fileTypes: string[] = [];
      let hasImages = false;
      let hasDocuments = false;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        fileTypes.push(file.type);

        if (file.type.startsWith('image/')) {
          hasImages = true;
        } else if (
          file.type === 'application/pdf' ||
          file.type.startsWith('application/') ||
          file.type.startsWith('text/')
        ) {
          hasDocuments = true;
        }
      }

      uploadedFilesRef.current = { hasImages, hasDocuments, fileTypes };
    }

    // Record the mode for this request so onFinish/streaming use the correct one
    lastSentModeRef.current = interactionModeRef.current;

    const isPlanMode = lastSentModeRef.current === 'plan';
    const tasks: TaskStage[] = [
      { id: 'generate', label: isPlanMode ? 'Creating plan...' : 'Generating diagram...', status: 'in-progress' }
    ];

    if (!isPlanMode && readIconsEnabled()) {
      tasks.push({ id: 'icons', label: 'Adding icons...', status: 'pending' });
    }

    startTaskProgress(tasks);

    sendMessage(
      {
        text: input,
        files: files,
      },
      { body: { returnPredefinedDiagramCode: false } }
    );

    setInput("");
    setFiles(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [input, files, sendMessage, startTaskProgress]);

  const append = useCallback(
    async (
      message: { role: "user"; content: string },
      options?: {
        returnPredefinedDiagramCode?: boolean;
        welcomePromptCardId?: string;
        bodyOverrides?: Record<string, unknown>;
      }
    ) => {
      // Body overrides take precedence over refs (avoids stale-state issues
      // when the caller sets React state and calls append in the same tick).
      const effectiveMode = (options?.bodyOverrides?.interactionMode as InteractionMode | undefined) ?? interactionModeRef.current;
      lastSentModeRef.current = effectiveMode;
      const isPlanMode = effectiveMode === 'plan';

      const tasks: TaskStage[] = [
        { id: "generate", label: isPlanMode ? "Creating plan..." : "Generating diagram...", status: "in-progress" },
      ];

      if (!isPlanMode && readIconsEnabled()) {
        tasks.push({ id: "icons", label: "Adding icons...", status: "pending" });
      }

      startTaskProgress(tasks);

      sendMessage(
        {
          role: "user",
          parts: [{ type: "text", text: message.content }],
        },
        {
          body: {
            returnPredefinedDiagramCode:
              options?.returnPredefinedDiagramCode === true,
            ...(options?.welcomePromptCardId
              ? { welcomePromptCardId: options.welcomePromptCardId }
              : {}),
            ...options?.bodyOverrides,
          },
        }
      );
    },
    [sendMessage, startTaskProgress]
  );

  const appendAssistantMessageStreaming = useCallback((content: string, options?: { intervalMs?: number; linesPerTick?: number }) => {
    const id = globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const intervalMs = Math.max(5, options?.intervalMs ?? 25);
    const linesPerTick = Math.max(1, options?.linesPerTick ?? 1);

    // Add a placeholder assistant message, then update it over time.
    setMessages(prev => ([
      ...prev,
      {
        id,
        role: 'assistant',
        parts: [{ type: 'text', text: '' }],
      } as CustomUIMessage,
    ]));

    const lines = content.split('\n');
    let cursor = 0;

    const tick = () => {
      cursor = Math.min(lines.length, cursor + linesPerTick);
      const partial = lines.slice(0, cursor).join('\n');

      setMessages(prev => prev.map((m) => {
        if (m.id !== id) return m;
        return {
          ...m,
          parts: [{ type: 'text', text: partial }],
        } as CustomUIMessage;
      }));

      if (cursor >= lines.length) {
        const timerId = localStreamTimersRef.current.get(id);
        if (timerId !== undefined) clearInterval(timerId);
        localStreamTimersRef.current.delete(id);
      }
    };

    // Start immediately so the user sees progress right away.
    tick();
    const timerId = setInterval(tick, intervalMs) as unknown as number;
    localStreamTimersRef.current.set(id, timerId);
  }, [setMessages]);

  const appendUserMessage = useCallback((content: string) => {
    const id = globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    setMessages(prev => ([
      ...prev,
      {
        id,
        role: 'user',
        parts: [{ type: 'text', text: content }],
      } as CustomUIMessage,
    ]));
  }, [setMessages]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const oversizedFiles = Array.from(e.target.files).filter(
        (file) => file.size > MAX_FILE_SIZE_BYTES
      );

      if (oversizedFiles.length > 0) {
        const names = oversizedFiles.map((f) => f.name).join(", ");
        toast.error(`File too large: ${names}. Maximum allowed size is ${MAX_FILE_SIZE_MB}MB.`);
        e.target.value = "";
        return;
      }

      setFiles(e.target.files);
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    if (!files) return;
    const newFiles = Array.from(files);
    newFiles.splice(index, 1);

    const dt = new DataTransfer();
    newFiles.forEach(file => dt.items.add(file));
    setFiles(dt.files.length > 0 ? dt.files : undefined);

    if (fileInputRef.current && dt.files.length === 0) {
      fileInputRef.current.value = '';
    }
  }, [files]);

  const triggerFileInput = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const clearMessages = useCallback(() => {
    for (const timerId of localStreamTimersRef.current.values()) {
      clearInterval(timerId);
    }
    localStreamTimersRef.current.clear();

    setMessages([]);
    setInput("");
    setFiles(undefined);
    setStreamingMessageText("");
    uploadedFilesRef.current = null; // Clear uploaded files metadata
    clearTaskProgress(); // Clear task progress
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [setMessages, clearTaskProgress]);

  return {
    messages: messages.filter((message) => {
      // Filter out auto error fix messages from display
      if (message.role === "user") {
        const textContent = extractTextFromMessageParts(message.parts);
        return !isAutoFixMessage(textContent);
      }
      return true;
    }),
    input,
    setInput,
    isLoading,
    files,
    setFiles,
    fileInputRef,
    handleSubmit,
    handleInputChange,
    handleFileChange,
    removeFile,
    triggerFileInput,
    append,
    appendUserMessage,
    appendAssistantMessageStreaming,
    clearMessages,
    sendMessage,
    status,
    taskProgress,
    clearTaskProgress
  };
};
