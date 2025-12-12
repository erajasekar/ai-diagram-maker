import { useState, useCallback, useRef, useEffect } from 'react';
import { compileD2ClientSide, compileD2ClientSideDebounced, D2CompilationResult } from '@/lib/d2-client-compiler';
import {
  D2CodeSource,
  MAX_LLM_D2_CODE_RETRY,
  type DiagramState,
  type StreamingState
} from '@/lib/diagram-types';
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
import { exportSvg as exportSvgUtil, exportPng as exportPngUtil, generateExportFilename, type AspectRatio } from '@/lib/diagram-export';
import { calculateAICredits } from '@/lib/pricing/model-pricing';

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
}

interface UseD2CodeProcessorReturn extends DiagramState, StreamingState {
  processD2Code: (d2Code: string, source: D2CodeSource) => void;
  compileD2Code: (d2Code: string, isFromLLM?: boolean) => Promise<string | null>; // Returns compilationError or null
  handleCodeChange: (newCode: string) => void;
  saveD2Code: (codeOverride?: string) => Promise<void>;
  copyD2Code: (cMode: "chat" | "code") => Promise<void>;
  exportSvg: () => void;
  exportPng: (aspectRatio?: AspectRatio) => Promise<void>;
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
  ) => Promise<void>;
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
  onDiagramCompiled
}: UseD2CodeProcessorProps): UseD2CodeProcessorReturn => {
  // Diagram state
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [editableD2Code, setEditableD2Code] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [compilationError, setCompilationError] = useState<string>("");
  const [isErrorFromLLM, setIsErrorFromLLM] = useState<boolean>(false);
  const [isAutoFixingError, setIsAutoFixingError] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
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
  ) => {
    try {
      // Use passed workspaceId if provided, otherwise fall back to ref
      const currentWorkspaceId = passedWorkspaceId || currentWorkspaceIdRef?.current;

      // Ensure workspaceId is provided - this should never happen with proper UI flow
      if (!currentWorkspaceId) {
        console.error('❌ No workspaceId provided for diagram save operation');
        return;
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
        };

        const result = await saveDiagramRevisionOnlyAction(actionData);

        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0]; // Latest revision is first due to desc order

          console.log(`✅ DiagramRevision saved: ${latestRevision.id} (diagram: ${diagram.id})`);

          setCurrentDiagramId(diagram.id);
          setCurrentDiagramRevisionId(latestRevision.id);
          setCurrentDiagramTitle(diagram.title);
          diagramIdRef.current = diagram.id;
          diagramRevisionIdRef.current = latestRevision.id;
          latestSavedRevisionIdRef.current = latestRevision.id; // Track latest saved revision
        } else {
          console.error('❌ Failed to save diagram revision:', result.error);
        }
      } else {
        // Save diagram revision with conversation tracking
        // Note: Code2prompt tokens are now tracked separately (not combined here)
        // This prevents double-counting since code2prompt saves its own conversation record

        // Check if this diagram came from code2prompt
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

        const actionData = {
          diagramId: shouldUpdateExisting ? diagramIdRef.current : undefined,
          title: shouldUpdateExisting ? undefined : title,
          d2Code,
          changeComment: changeComment,
          workspaceId: currentWorkspaceId,
          compilationError: compilationError || undefined,

          // Conversation data - ONLY diagram generation (code2prompt tracked separately)
          prompt: userPrompt,
          llmResponse: llmResponseText,
          conversationType,
          inputTokens,
          outputTokens,
          cachedInputTokens,
          cacheWriteInputTokens,
          totalTokens,
          creditsUsed: creditCalculation.credits,
          costUsd: metadata?.totalCost || 0,
          modelUsed: metadata?.model,
          processingTime: metadata?.executionTime || 0,
          errorMessage: undefined
        };

        const result = await saveDiagramAndRevisionAndConversationAction(actionData);

        // Clear code2prompt metadata after diagram is saved (no longer used for combining)
        if (code2PromptMetadataRef) {
          code2PromptMetadataRef.current = null;
        }

        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0];

          console.log(`✅ Diagram saved: ${diagram.id} (revision: ${latestRevision.id})`);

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
        } else {
          console.error('❌ Failed to save diagram:', result.error);
        }
      }
    } catch (error) {
      console.error('❌ Error saving diagram to database:', error);
    }
  }, [currentWorkspaceIdRef, code2PromptMetadataRef]);

  // Function to render D2 code using client-side terrastruct/d2 (optimized for streaming)
  const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
    try {
      // Use debounced compilation for streaming to avoid excessive concurrent requests
      const result: D2CompilationResult = await compileD2ClientSideDebounced(d2Code, 300);

      if (result.svg) {
        console.log('🎨 Debounced client-side compilation - Success, SVG Length:', result.svg.length);

        const svgToSet = typeof result.svg === 'string' ? result.svg : '';
        setStreamingD2Html(svgToSet);
        setCompiledSvg(result.svg);
      } else if (result.error !== "Compilation cancelled") {
        // Only log actual errors, not cancellations
        // Don't update streamingD2Html to preserve any successful render
      }
    } catch (error) {
      console.error("Failed to render D2 with client-side terrastruct:", error);
    }
  }, []);

  const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false): Promise<string | null> => {
    if (!d2Code.trim()) return null;

    setCompilationError("");

    try {
      // Use regular compilation (not debounced) for explicit compile requests
      const result: D2CompilationResult = await compileD2ClientSide(d2Code, isFromLLM);

      if (result.svg) {
        setCompiledSvg(result.svg);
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
  }, [onAppendMessage, onDiagramCompiled]);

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

        // Load D2 code and compile it
        // Note: diagramCode can be null if stored in source control
        const d2Code = latestRevision.diagramCode || "";
        setCurrentD2Code(d2Code);
        setEditableD2Code(d2Code);
        setHasUnsavedChanges(false);

        // Compile the D2 code to show the diagram
        // Also call renderD2WithTerrastruct to ensure streamingD2Html is set
        compileD2Code(d2Code, false);
        // renderD2WithTerrastruct(d2Code);

      }
    }
  }, [initialDiagram, initialDiagramId, compileD2Code]);

  // Helper function to process extracted D2 code
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const processD2Code = useCallback((d2Code: string, _source: D2CodeSource) => {
    // Note: source parameter is required by interface but not currently used in implementation
    // It's kept for API consistency and potential future use for source-specific processing

    // Don't clear diagram ID - we want to update existing diagrams, not create new ones
    // The diagram ID should only be cleared when explicitly creating a new diagram
    // (e.g., when user clicks "New Diagram" button or navigates to /diagram/new)

    setCurrentD2Code(d2Code);
    setEditableD2Code(d2Code);
    setHasUnsavedChanges(false);
    compileD2Code(d2Code, true); // Pass true to indicate this is LLM-generated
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
      const mockMessage: CustomUIMessage = {
        id: `user-edit-${Date.now()}`,
        role: 'assistant',
        parts: [],
        metadata: {
          sequenceId: Date.now(),
          hasD2Code: true
        }
      };

      const userPrompt = lastUserPromptRef.current
        ? lastUserPromptRef.current + ' (user edited)'
        : ' (user edited)';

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

  const copyD2Code = useCallback(async (viewMode: "chat" | "code") => {
    const codeToCopy = viewMode === "code" ? editableD2Code : currentD2Code;
    if (!codeToCopy) return;

    try {
      await navigator.clipboard.writeText(codeToCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error("Failed to copy D2 code:", error);
    }
  }, [editableD2Code, currentD2Code]);

  const exportSvg = useCallback(() => {
    if (!compiledSvg) return;

    const filename = generateExportFilename(currentDiagramTitle, 'svg');
    exportSvgUtil(compiledSvg, filename);
  }, [compiledSvg, currentDiagramTitle]);

  const exportPng = useCallback(async (aspectRatio: AspectRatio = 'original') => {
    if (!compiledSvg) return;

    const filename = generateExportFilename(currentDiagramTitle, 'png');

    try {
      // Client-side PNG export
      await exportPngUtil(compiledSvg, filename, aspectRatio);
    } catch (error) {
      console.error("PNG export failed:", error);
      // You could show a toast notification here if you have one
    }
  }, [compiledSvg, currentDiagramTitle]);

  // Wrapper function to set both selectedDiagramId and isTextSelection
  const setSelectedDiagramIdWithTextFlag = useCallback((id: string | null, isTextClick: boolean = false) => {
    // Normalize duplicate composite IDs like 'Start::Start' for flowchart diagrams
    try {
      // Lazy import detector to avoid top-level cycles
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { isFlowchartDiagram } = require('@/lib/d2-parser/diagram-type-detector');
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
    } catch (e) {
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
