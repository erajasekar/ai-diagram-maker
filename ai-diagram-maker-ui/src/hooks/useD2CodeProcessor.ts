import { useState, useCallback, useRef, useEffect } from 'react';
import { compileD2ClientSide, compileD2ClientSideDebounced, cancelCurrentD2Compilation, D2CompilationResult } from '@/lib/d2-client-compiler';
import { preprocessD2Code } from '@/lib/d2-preprocessor';
import type { D2LayoutEngine } from '@/lib/d2-layout-utils';
import type { D2LookMode } from '@/lib/d2-look-utils';
import {
  D2CodeSource,
  MAX_LLM_D2_CODE_RETRY,
  type DiagramState,
  type StreamingState
} from '@/lib/diagram-types';
import { useD2Export } from './useD2Export';
import {
  createAutoFixMessage,
  generateDiagramTitle,
  generateChangeComment,
  getTextWithoutD2Code,
  extractTextFromMessageParts
} from '@/lib/diagram-utils';
import { saveDiagramAndRevisionAndConversationAction, saveDiagramRevisionOnlyAction } from '@/app/actions/diagram-actions';
import { type DiagramWithLatestRevision } from '@/prisma/diagramFunctions';
import { type CustomUIMessage, hasMessageMetadata } from '@/types/message-metadata';
import { CreditSyncService } from '@/lib/client/credit-sync';
import { calculateAICredits } from '@/lib/pricing/model-pricing';
import type { D2Diagram } from '@/types/drawio';
import type { AspectRatio } from '@/lib/diagram-export';

interface UseD2CodeProcessorProps {
  onAppendMessage: (message: { role: "user"; content: string }) => Promise<void>;
  initialDiagramId?: string;
  initialDiagram?: DiagramWithLatestRevision;
  currentWorkspaceIdRef?: React.RefObject<string>;
  code2PromptMetadataRef?: React.RefObject<{
    tokensUsed?: { inputTokens: number; outputTokens: number; totalTokens: number };
    creditsUsed?: number;
    costUsd?: number;
    processingTime?: number;
  } | null>;
  onDiagramCompiled?: () => void; // Callback when diagram is successfully compiled
  iconsEnabledRef?: React.RefObject<boolean>; // Ref to track if icons are enabled
  /** Ref holding the current color mode — updated on every render so compile calls always use the latest mode */
  colorThemeRef?: React.RefObject<{ mode: 'light' | 'dark' } | null>;
  /** Ref holding the effective color theme ID to stamp on the diagram when saving (always non-null) */
  colorThemeIdForSaveRef?: React.RefObject<string>;
  /** Ref holding the user-selected layout engine for the current diagram session */
  layoutEngineRef?: React.RefObject<D2LayoutEngine>;
  /** Ref holding the user-selected look mode (Classic/Sketch) for render options */
  lookRef?: React.RefObject<D2LookMode>;
  /** Ref holding the current plan ID — used to link a newly created diagram back to the plan
   * that produced it (and mark the plan as completed). Only consumed when a brand-new diagram
   * is created (not when updating an existing diagram). */
  planIdRef?: React.RefObject<string>;
}

interface UseD2CodeProcessorReturn extends DiagramState, StreamingState {
  processD2Code: (d2Code: string, source: D2CodeSource) => void;
  compileD2Code: (d2Code: string, isFromLLM?: boolean) => Promise<string | null>; // Returns compilationError or null
  handleCodeChange: (newCode: string) => void;
  saveD2Code: (codeOverride?: string) => Promise<void>;
  copyD2Code: (cMode: "chat" | "code") => Promise<void>;
  exportSvg: () => void;
  exportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  exportDrawio: () => void;
  renderD2WithTerrastruct: (d2Code: string) => Promise<void>;
  saveDiagramToDatabase: (
    d2Code: string,
    message: CustomUIMessage,
    userPrompt: string,
    source: D2CodeSource,
    workspaceId?: string,
    revisionOnly?: boolean,
    compilationError?: string | null,
    uploadedFiles?: { hasImages: boolean; hasDocuments: boolean; fileTypes: string[] } | null
  ) => Promise<{ savedDiagramChatConversation?: boolean } | undefined>;
  // Diagram management
  currentDiagramId: string;
  currentDiagramRevisionId: string;
  currentDiagramTitle: string;
  lastUserPrompt: string;
  isErrorFromLLM: boolean; // Track if current error is from LLM-generated code
  setCurrentDiagramId: (id: string) => void;
  setCurrentDiagramRevisionId: (id: string) => void;
  setCurrentDiagramTitle: (title: string) => void;
  setLastUserPrompt: (prompt: string) => void;
  // Streaming state setters
  setStreamingD2Code: (code: string) => void;
  setIsStreamingD2: (isStreaming: boolean) => void;
  setStreamingMessageText: (text: string) => void;
  setStreamingD2Html: (html: string) => void;
  setIsAutoFixingError: (isFixing: boolean) => void;
  // Additional state setters
  setCurrentD2Code: (code: string) => void;
  setEditableD2Code: (code: string) => void;
  setIsSaving: (saving: boolean) => void;
  setRetryCount: (count: number) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  setCompiledSvg: (svg: string) => void;
  setCompilationError: (error: string) => void;
  // Diagram element selection (for mapping canvas clicks to code)
  selectedDiagramId: string | null;
  setSelectedDiagramId: (id: string | null, isTextClick?: boolean) => void;
  isTextSelection: boolean;
  // Append message function
  onAppendMessage: (message: { role: "user"; content: string }) => Promise<void>;
}

export const useD2CodeProcessor = ({
  onAppendMessage,
  initialDiagramId,
  initialDiagram,
  currentWorkspaceIdRef,
  code2PromptMetadataRef,
  onDiagramCompiled,
  iconsEnabledRef,
  colorThemeRef,
  colorThemeIdForSaveRef,
  layoutEngineRef,
  lookRef,
  planIdRef,
}: UseD2CodeProcessorProps): UseD2CodeProcessorReturn => {
  // Diagram state
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [editableD2Code, setEditableD2Code] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [compiledDiagram, setCompiledDiagram] = useState<D2Diagram | null>(null);
  const [compilationError, setCompilationError] = useState<string>("");
  const [isErrorFromLLM, setIsErrorFromLLM] = useState<boolean>(false);
  const [isAutoFixingError, setIsAutoFixingError] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);
  const [retryCount, setRetryCount] = useState<number>(0);

  // Streaming state
  const [streamingD2Code, setStreamingD2Code] = useState<string>("");
  const [isStreamingD2, setIsStreamingD2] = useState<boolean>(false);
  const [streamingMessageText, setStreamingMessageText] = useState<string>("");
  const [streamingD2Html, setStreamingD2Html] = useState<string>("");

  // Diagram management state
  const [currentDiagramId, setCurrentDiagramId] = useState<string>("");
  const [currentDiagramRevisionId, setCurrentDiagramRevisionId] = useState<string>("");
  const [currentDiagramTitle, setCurrentDiagramTitle] = useState<string>("");
  const [lastUserPrompt, setLastUserPrompt] = useState<string>("");
  const [selectedDiagramId, setSelectedDiagramId] = useState<string | null>(null);
  const [isTextSelection, setIsTextSelection] = useState<boolean>(false);

  // Use dedicated export hook
  const { copySuccess, copyD2Code, exportSvg, exportPng, exportDrawio } = useD2Export({
    compiledSvg,
    compiledDiagram,
    currentDiagramTitle,
    currentD2Code,
    editableD2Code
  });

  // Refs for stable references
  const diagramIdRef = useRef<string>("");
  const diagramRevisionIdRef = useRef<string>("");
  const latestSavedRevisionIdRef = useRef<string>(""); // Track the latest revision ID from save operations
  const currentD2CodeRef = useRef<string>("");
  const retryCountRef = useRef<number>(0);
  const lastUserPromptRef = useRef<string>("");

  // Update refs when state changes
  useEffect(() => {
    diagramIdRef.current = currentDiagramId;
  }, [currentDiagramId]);

  useEffect(() => {
    diagramRevisionIdRef.current = currentDiagramRevisionId;
  }, [currentDiagramRevisionId]);

  useEffect(() => {
    currentD2CodeRef.current = currentD2Code;
  }, [currentD2Code]);

  useEffect(() => {
    retryCountRef.current = retryCount;
  }, [retryCount]);

  useEffect(() => {
    lastUserPromptRef.current = lastUserPrompt;
  }, [lastUserPrompt]);


  // Helper function to save diagram to database asynchronously
  const saveDiagramToDatabase = useCallback(async (
    d2Code: string,
    message: CustomUIMessage,
    userPrompt: string,
    source: D2CodeSource,
    passedWorkspaceId?: string,
    revisionOnly: boolean = false,
    compilationError?: string | null,
    uploadedFiles?: { hasImages: boolean; hasDocuments: boolean; fileTypes: string[] } | null
  ): Promise<{ savedDiagramChatConversation?: boolean } | undefined> => {
    // Get current iconsEnabled value from ref
    const iconsEnabled = iconsEnabledRef?.current || false;

    try {
      // Use passed workspaceId if provided, otherwise fall back to ref
      const currentWorkspaceId = passedWorkspaceId || currentWorkspaceIdRef?.current;

      // Ensure workspaceId is provided - this should never happen with proper UI flow
      if (!currentWorkspaceId) {
        return undefined;
      }

      // Extract metadata from the message if available
      const metadata = hasMessageMetadata(message) ? message.metadata : undefined;

      // Extract LLM response text (without D2 code) from message
      let llmResponseText: string | undefined;
      if (message.role === 'assistant' && message.parts) {
        const fullText = extractTextFromMessageParts(message.parts);
        llmResponseText = fullText ? getTextWithoutD2Code(fullText) : undefined;
      }

      // Determine if we should update existing diagram or create new one
      const shouldUpdateExisting = diagramIdRef.current && (
        source === D2CodeSource.USER_EDIT ||
        source === D2CodeSource.TEXT_MARKDOWN_BLOCK ||
        source === D2CodeSource.TOOL_RESULT
      );

      // Generate title from D2 code first, fallback to user prompt
      const title = generateDiagramTitle(userPrompt, d2Code);
      const changeComment = generateChangeComment(userPrompt, source);

      if (revisionOnly) {
        // Save only diagram revision without conversation tracking
        const actionData = {
          diagramId: shouldUpdateExisting ? diagramIdRef.current : undefined,
          title: shouldUpdateExisting ? undefined : title,
          d2Code,
          changeComment: changeComment,
          workspaceId: currentWorkspaceId,
          compilationError: compilationError || undefined,
          colorThemeId: colorThemeIdForSaveRef?.current,
          colorMode: colorThemeRef?.current?.mode,
        };

        const result = await saveDiagramRevisionOnlyAction(actionData);

        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0]; // Latest revision is first due to desc order

          setCurrentDiagramId(diagram.id);
          setCurrentDiagramRevisionId(latestRevision.id);
          setCurrentDiagramTitle(diagram.title);
          diagramIdRef.current = diagram.id;
          diagramRevisionIdRef.current = latestRevision.id;
          latestSavedRevisionIdRef.current = latestRevision.id; // Track latest saved revision

        }
        return undefined;
      } else {

        const code2PromptMetadata = code2PromptMetadataRef?.current;

        // Use only diagram generation token usage (no combining with code2prompt)
        const inputTokens = metadata?.inputTokens || 0;
        const outputTokens = metadata?.outputTokens || 0;
        const cachedInputTokens = metadata?.cachedInputTokens || 0;
        const cacheWriteInputTokens = metadata?.cacheWriteInputTokens || 0;
        const totalTokens = metadata?.totalTokens || 0;

        // Calculate credits for diagram generation only (code2prompt tracked separately)
        const creditCalculation = calculateAICredits(
          metadata?.model || 'claude-sonnet-4.5',
          inputTokens,
          outputTokens,
          cachedInputTokens,
          cacheWriteInputTokens
        );

        // Detect conversation type
        // Priority: code2prompt > image > document > text
        let conversationType: string = 'text';
        if (code2PromptMetadata) {
          // This diagram was generated from a code repository
          conversationType = 'code';
        } else if (uploadedFiles) {
          if (uploadedFiles.hasImages) {
            conversationType = 'image';
          } else if (uploadedFiles.hasDocuments) {
            conversationType = 'document';
          }
        }

        // Only link the plan when we're creating a brand-new diagram (first save).
        // For subsequent edits/revisions to the same diagram we skip linking so the
        // plan retains its original linkage.
        const planIdToLink = !shouldUpdateExisting ? planIdRef?.current : undefined;

        const actionData = {
          diagramId: shouldUpdateExisting ? diagramIdRef.current : undefined,
          title: shouldUpdateExisting ? undefined : title,
          d2Code,
          changeComment: changeComment,
          workspaceId: currentWorkspaceId,
          compilationError: compilationError || undefined,
          colorThemeId: colorThemeIdForSaveRef?.current,
          colorMode: colorThemeRef?.current?.mode,
          planId: planIdToLink || undefined,

          // Conversation data - ONLY diagram generation (code2prompt tracked separately)
          prompt: userPrompt,
          llmResponse: llmResponseText,
          conversationType,
          isIconEnabled: iconsEnabled,
          inputTokens,
          outputTokens,
          cachedInputTokens,
          cacheWriteInputTokens,
          totalTokens,
          creditsUsed: creditCalculation.credits,
          costUsd: creditCalculation.costUsd,
          modelUsed: metadata?.model,
          processingTime: metadata?.executionTime || 0,
          errorMessage: compilationError
            ? (compilationError.startsWith('Unable to automatically fix')
                ? `${compilationError}\n\n\`\`\`d2\n${d2Code}\n\`\`\``
                : `[AUTOFIX] ${compilationError}\n\n\`\`\`d2\n${d2Code}\n\`\`\``)
            : undefined,
        };

        const result = await saveDiagramAndRevisionAndConversationAction(actionData);

        // Clear code2prompt metadata after diagram is saved (no longer used for combining)
        if (code2PromptMetadataRef) {
          code2PromptMetadataRef.current = null;
        }

        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0];

          setCurrentDiagramId(diagram.id);
          setCurrentDiagramRevisionId(latestRevision.id);
          setCurrentDiagramTitle(diagram.title);
          diagramIdRef.current = diagram.id;
          diagramRevisionIdRef.current = latestRevision.id;
          latestSavedRevisionIdRef.current = latestRevision.id; // Track latest saved revision

          // Sync credit cache if credits were consumed (optimized)
          if (result.data.conversation.creditsConsumed && result.data.conversation.creditsConsumed > 0) {
            // Use debounced, optimized sync method
            if (CreditSyncService.shouldSync()) {
              await CreditSyncService.syncAfterCreditConsumption(result.data.conversation.creditsConsumed);
            }
          }

          return { savedDiagramChatConversation: true };
        }
        return undefined;
      }
    } catch {
      // Error saving diagram
    }
    return undefined;
  }, [currentWorkspaceIdRef, code2PromptMetadataRef, iconsEnabledRef, colorThemeIdForSaveRef, colorThemeRef]);

  // Function to render D2 code using client-side terrastruct/d2 (optimized for streaming)
  const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
    try {
      const colorMode = colorThemeRef?.current?.mode;
      const layoutEngine = layoutEngineRef?.current;
      const sketch = lookRef?.current === 'sketch';

      // Use debounced compilation for streaming to avoid excessive concurrent requests
      const result: D2CompilationResult = await compileD2ClientSideDebounced(d2Code, 300, colorMode, layoutEngine, sketch);

      if (result.svg) {
        console.log('🎨 Debounced client-side compilation - Success, SVG Length:', result.svg.length);
        setStreamingD2Html(result.svg);
        setCompiledSvg(result.svg);
      } else if (result.error !== "Compilation cancelled") {
        // Only log actual errors, not cancellations
        // Don't update streamingD2Html to preserve any successful render
      }
    } catch (error) {
      console.error("Failed to render D2 with client-side terrastruct:", error);
    }
  }, [colorThemeRef, layoutEngineRef, lookRef]);

  const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false): Promise<string | null> => {
    if (!d2Code.trim()) return null;

    setCompilationError("");

    try {
      const colorMode = colorThemeRef?.current?.mode;
      const layoutEngine = layoutEngineRef?.current;
      const sketch = lookRef?.current === 'sketch';

      // Cancel any in-flight streaming compilation before running the final compile.
      // isFromLLM must NOT be passed as isStreaming — doing so would skip brace-balancing
      // (Rule 7 in d2-preprocessor) on truncated LLM output, causing "maps must be
      // terminated with }" errors even though the saved code (preprocessed with
      // isStreaming=false) compiles fine.
      if (isFromLLM) {
        cancelCurrentD2Compilation();
      }
      const result: D2CompilationResult = await compileD2ClientSide(d2Code, false, false, colorMode, layoutEngine, sketch);

      if (result.svg) {
        setCompiledSvg(result.svg);
        // Store the compiled diagram JSON for Draw.io export
        if (result.diagram) {
          setCompiledDiagram(result.diagram);
        }
        setRetryCount(0);
        setIsAutoFixingError(false);
        setIsErrorFromLLM(false); // Clear error source on successful compilation
        console.log('✅ D2 compilation successful');

        // Call onDiagramCompiled callback if provided
        if (onDiagramCompiled) {
          onDiagramCompiled();
        }

        return null; // No error
      } else if (result.error === "Compilation cancelled") {
        // Don't process cancelled compilations
        return null;
      } else {
        const errorMessage = result.error || 'Unknown compilation error';
        const errorDetails = result.details;
        console.error("D2 compilation error:", errorMessage, errorDetails ? `Details: ${errorDetails}` : '');

        // Only retry if this is LLM-generated code and we haven't exceeded max retries
        if (isFromLLM && retryCountRef.current < MAX_LLM_D2_CODE_RETRY) {
          console.log(`D2 compilation failed (attempt ${retryCountRef.current + 1}/${MAX_LLM_D2_CODE_RETRY}). Requesting LLM to fix the error.`);

          setIsAutoFixingError(true);
          setCompilationError("");
          setIsErrorFromLLM(true); // Track that this error is from LLM code

          // Increment retry count
          setRetryCount(prev => prev + 1);

          // Send error back to LLM for correction - use detailed error for better LLM understanding
          const llmErrorMessage = createAutoFixMessage(errorDetails || errorMessage);
          await onAppendMessage({
            role: "user",
            content: llmErrorMessage
          });

          // Return the error so it can be saved with the current revision
          return errorDetails || errorMessage;
        } else if (isFromLLM && retryCountRef.current >= MAX_LLM_D2_CODE_RETRY) {
          // Max retries reached - include detailed error information
          const detailedError = errorDetails || errorMessage;
          const finalError = `Unable to automatically fix the diagram code after ${MAX_LLM_D2_CODE_RETRY} attempts. Original error: ${detailedError}`;
          setIsAutoFixingError(false);
          setIsErrorFromLLM(true); // Track that this error is from LLM code
          setCompilationError(finalError);
          console.error(`Max retries (${MAX_LLM_D2_CODE_RETRY}) reached for D2 compilation. Error:`, errorMessage);

          // Call onDiagramCompiled callback even on error to switch to canvas view
          if (onDiagramCompiled) {
            onDiagramCompiled();
          }

          // Return the final error so it can be saved with the revision
          return finalError;
        } else {
          // This is user-edited code or not from LLM - store error message and details
          const errorToSet = errorDetails || errorMessage;
          setIsAutoFixingError(false);
          setIsErrorFromLLM(false); // Track that this error is from user-edited code
          setCompilationError(errorToSet);
          console.error("D2 compilation error (user-edited code):", errorMessage);

          // Call onDiagramCompiled callback even on error to switch to canvas view
          if (onDiagramCompiled) {
            onDiagramCompiled();
          }

          // Return the error so it can be saved with the revision
          return errorToSet;
        }
      }
    } catch (error) {
      const errorMessage = "Failed to compile D2 code on client side";
      setCompilationError(errorMessage);
      setIsAutoFixingError(false);
      setIsErrorFromLLM(false); // Generic compilation errors are not from LLM
      console.error("Client-side compilation error:", error);

      // Call onDiagramCompiled callback even on error to switch to canvas view
      if (onDiagramCompiled) {
        onDiagramCompiled();
      }

      // Return the error so it can be saved with the revision
      return errorMessage;
    }
  }, [onAppendMessage, onDiagramCompiled, colorThemeRef, layoutEngineRef, lookRef]);

  // Load initial diagram data if provided
  useEffect(() => {
    if (initialDiagram && initialDiagramId && initialDiagramId !== "new") {
      console.log('🔄 Loading initial diagram:', initialDiagram.id);

      // Set diagram metadata
      setCurrentDiagramId(initialDiagram.id);
      setCurrentDiagramTitle(initialDiagram.title);
      diagramIdRef.current = initialDiagram.id;

      // Get latest revision
      const latestRevision = initialDiagram.revisions[0];
      if (latestRevision) {
        setCurrentDiagramRevisionId(latestRevision.id);
        diagramRevisionIdRef.current = latestRevision.id;
        latestSavedRevisionIdRef.current = latestRevision.id; // Track latest saved revision

        const d2Code = latestRevision.diagramCode || "";
        const processedCode = preprocessD2Code(d2Code);
        setCurrentD2Code(processedCode);
        setEditableD2Code(processedCode);
        setHasUnsavedChanges(false);

        compileD2Code(processedCode, false);
        // renderD2WithTerrastruct(d2Code);

      }
    }
  }, [initialDiagram, initialDiagramId, compileD2Code]);

  const processD2Code = useCallback((d2Code: string) => {
    const processedCode = preprocessD2Code(d2Code);
    setCurrentD2Code(processedCode);
    setEditableD2Code(processedCode);
    setHasUnsavedChanges(false);
    compileD2Code(processedCode, true); // Pass true to indicate this is LLM-generated
  }, [compileD2Code]);

  const handleCodeChange = useCallback((newCode: string) => {
    setEditableD2Code(newCode);
    setHasUnsavedChanges(newCode !== currentD2Code);
  }, [currentD2Code]);

  const saveD2Code = useCallback(async (codeOverride?: string) => {
    const codeToSave = codeOverride ?? editableD2Code;

    // If using override, we always save. Otherwise check hasUnsavedChanges
    if (!codeOverride && !hasUnsavedChanges) return;

    setIsSaving(true);
    try {
      // Update current code state
      setCurrentD2Code(codeToSave);
      setEditableD2Code(codeToSave);
      setHasUnsavedChanges(false);

      // Compile the code first to get any compilation error
      const compilationError = await compileD2Code(codeToSave, false);

      // Save user-edited code to database with compilation result
      // Distinguish edits coming from the code editor vs widget panel
      const editSourceLabel = codeOverride ? 'widget edited' : 'user edited';

      const mockMessage: CustomUIMessage = {
        id: `user-edit-${editSourceLabel}-${Date.now()}`,
        role: 'assistant',
        parts: [],
        metadata: {
          sequenceId: Date.now(),
          hasD2Code: true,
          finishReason: editSourceLabel
        }
      };

      const userPrompt = lastUserPromptRef.current
        ? `${lastUserPromptRef.current} (${editSourceLabel})`
        : `(${editSourceLabel})`;

      // Save with compilation error if any
      await saveDiagramToDatabase(
        codeToSave,
        mockMessage,
        userPrompt,
        D2CodeSource.USER_EDIT,
        currentWorkspaceIdRef?.current, // workspaceId
        true, // revisionOnly
        compilationError
      );

    } catch (error) {
      console.error("Failed to save user-edited D2 code:", error);
      setHasUnsavedChanges(true); // Restore unsaved state on error
    } finally {
      setIsSaving(false);
    }
  }, [hasUnsavedChanges, editableD2Code, saveDiagramToDatabase, currentWorkspaceIdRef, compileD2Code]);

  // Wrapper function to set both selectedDiagramId and isTextSelection
  const setSelectedDiagramIdWithTextFlag = useCallback(async (id: string | null, isTextClick: boolean = false) => {
    // Normalize duplicate composite IDs like 'Start::Start' for flowchart diagrams
    try {
      // Lazy import detector to avoid top-level cycles
      const detectorModule = await import('@/lib/d2-parser/diagram-type-detector');
      const { isFlowchartDiagram } = detectorModule;
      const codeToCheck = editableD2Code || currentD2CodeRef.current || '';
      if (id && isFlowchartDiagram(codeToCheck) && id.includes('::')) {
        const parts = id.split('::');
        if (parts.length >= 2 && parts[0] === parts[1]) {
          // Treat as node click rather than text selection
          setSelectedDiagramId(parts[0]);
          setIsTextSelection(false);
          return;
        }
      }
    } catch {
      // ignore errors and fall back to passed values
    }

    setSelectedDiagramId(id);
    setIsTextSelection(isTextClick);
  }, [editableD2Code]);

  return {
    // Diagram state
    currentD2Code,
    editableD2Code,
    hasUnsavedChanges,
    compiledSvg,
    compilationError,
    isErrorFromLLM,
    isAutoFixingError,
    isSaving,
    copySuccess,
    retryCount,

    // Streaming state
    streamingD2Code,
    isStreamingD2,
    streamingMessageText,
    streamingD2Html,

    // Diagram management
    currentDiagramId,
    currentDiagramRevisionId,
    currentDiagramTitle,
    lastUserPrompt,
    setCurrentDiagramId,
    setCurrentDiagramRevisionId,
    setCurrentDiagramTitle,
    setLastUserPrompt,

    // Actions
    processD2Code,
    compileD2Code,
    handleCodeChange,
    saveD2Code,
    copyD2Code,
    exportSvg,
    exportPng,
    exportDrawio,
    renderD2WithTerrastruct,
    saveDiagramToDatabase,

    // Setters for streaming state (needed for external updates)
    setStreamingD2Code,
    setIsStreamingD2,
    setStreamingMessageText,
    setStreamingD2Html,
    setIsAutoFixingError,

    // Additional state setters
    setCurrentD2Code,
    setEditableD2Code,
    setIsSaving,
    setRetryCount,
    setHasUnsavedChanges,
    setCompiledSvg,
    setCompilationError,
    selectedDiagramId,
    setSelectedDiagramId: setSelectedDiagramIdWithTextFlag,
    isTextSelection,

    // Append message function
    onAppendMessage
  };
};
