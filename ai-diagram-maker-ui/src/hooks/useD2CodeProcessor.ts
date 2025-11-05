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
import { calculateAICredits, calculateLLMCost } from '@/lib/model-pricing';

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
}

interface UseD2CodeProcessorReturn extends DiagramState, StreamingState {
  processD2Code: (d2Code: string, source: D2CodeSource) => void;
  compileD2Code: (d2Code: string, isFromLLM?: boolean) => Promise<string | null>; // Returns compilationError or null
  handleCodeChange: (newCode: string) => void;
  saveD2Code: () => Promise<void>;
  copyD2Code: (viewMode: "chat" | "code") => Promise<void>;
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
  // Append message function
  onAppendMessage: (message: { role: "user"; content: string }) => Promise<void>;
}

export const useD2CodeProcessor = ({ 
  onAppendMessage,
  initialDiagramId,
  initialDiagram,
  currentWorkspaceIdRef,
  code2PromptMetadataRef
}: UseD2CodeProcessorProps): UseD2CodeProcessorReturn => {
  // Diagram state
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [editableD2Code, setEditableD2Code] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [compilationError, setCompilationError] = useState<string>("");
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
      let metadata = hasMessageMetadata(message) ? message.metadata : undefined;
      
      // Fetch provider metadata from server to get cache write tokens
      // (They're not available in streaming metadata due to timing issues)
      if (message.id) {
        try {
          const response = await fetch(`/api/provider-metadata/${message.id}`);
          if (response.ok) {
            const providerData = await response.json();
            
            // Merge cache write tokens into metadata and recalculate totals
            if (metadata && providerData.cacheWriteInputTokens > 0) {
              const cacheWriteTokens = providerData.cacheWriteInputTokens;
              
              // Recalculate totalTokens to include cache write tokens
              const recalculatedTotalTokens = (metadata.inputTokens || 0) + 
                                              (metadata.cachedInputTokens || 0) + 
                                              cacheWriteTokens + 
                                              (metadata.outputTokens || 0);
              
              // Recalculate totalCost to include cache write cost
              const recalculatedCostResult = calculateLLMCost(
                metadata.model || 'claude-sonnet-4.5',
                metadata.inputTokens || 0,
                metadata.outputTokens || 0,
                metadata.cachedInputTokens || 0,
                cacheWriteTokens
              );
              
              console.log(`RAJA: Recalculated with cache write tokens (${cacheWriteTokens}): totalTokens=${recalculatedTotalTokens}, totalCost=${recalculatedCostResult.totalCost}`);
              
              metadata = {
                ...metadata,
                cacheWriteInputTokens: cacheWriteTokens,
                totalTokens: recalculatedTotalTokens, // Updated with cache write tokens
                totalCost: recalculatedCostResult.totalCost, // Updated with cache write cost
                cacheWriteCost: recalculatedCostResult.cacheWriteCost, // Updated cache write cost
              };
            }
          }
        } catch (error) {
          console.error("Error fetching provider metadata:", error);
        }
      }
      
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
        // Get code2prompt metadata if available
        const code2PromptMetadata = code2PromptMetadataRef?.current;
        
        // Calculate combined token usage (LLM + code2prompt)
        const combinedInputTokens = (metadata?.inputTokens || 0) + (code2PromptMetadata?.tokensUsed?.inputTokens || 0);
        const combinedOutputTokens = (metadata?.outputTokens || 0) + (code2PromptMetadata?.tokensUsed?.outputTokens || 0);
        const combinedCachedInputTokens = (metadata?.cachedInputTokens || 0); // Only LLM has cached tokens (reads), not code2prompt
        const combinedCacheWriteInputTokens = (metadata?.cacheWriteInputTokens || 0); // Only LLM has cache writes, not code2prompt
        const combinedTotalTokens = (metadata?.totalTokens || 0) + (code2PromptMetadata?.tokensUsed?.totalTokens || 0);
        
        // Calculate combined cost (LLM + code2prompt)
        const combinedCost = (metadata?.totalCost || 0) + (code2PromptMetadata?.costUsd || 0);
        
        // Calculate combined processing time (LLM + code2prompt)
        const combinedProcessingTime = (metadata?.executionTime || 0) + (code2PromptMetadata?.processingTime || 0);
        
        // Calculate combined credits using cost-based method
        const creditCalculation = calculateAICredits(
          metadata?.model || 'claude-sonnet-4.5',
          combinedInputTokens,
          combinedOutputTokens,
          combinedCachedInputTokens,
          combinedCacheWriteInputTokens
        );
        
        // Detect conversation type based on code2prompt metadata and uploaded files
        let conversationType: string = 'text';
        if (code2PromptMetadata) {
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
          
          // Conversation data - includes both LLM and code2prompt costs
          prompt: userPrompt,
          llmResponse: llmResponseText,
          conversationType,
          inputTokens: combinedInputTokens,
          outputTokens: combinedOutputTokens,
          cachedInputTokens: combinedCachedInputTokens,
          cacheWriteInputTokens: combinedCacheWriteInputTokens,
          totalTokens: combinedTotalTokens,
          creditsUsed: creditCalculation.credits,
          costUsd: combinedCost,
          modelUsed: metadata?.model,
          processingTime: combinedProcessingTime,
          errorMessage: undefined
        };
        
        const result = await saveDiagramAndRevisionAndConversationAction(actionData);
        
        // Clear code2prompt metadata after use so it doesn't apply to subsequent saves
        if (code2PromptMetadataRef) {
          code2PromptMetadataRef.current = null;
        }
        
        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0];
          
          console.log(`✅ Diagram saved successfully:`, {
            diagramId: diagram.id,
            latestRevisionId: latestRevision.id,
            isNewDiagram: !shouldUpdateExisting,
            includedCode2PromptCost: !!code2PromptMetadata
          });
          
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
        console.log('✅ D2 compilation successful');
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
          setCompilationError(finalError);
          console.error(`Max retries (${MAX_LLM_D2_CODE_RETRY}) reached for D2 compilation. Error:`, errorMessage);
          
          // Return the final error so it can be saved with the revision
          return finalError;
        } else {
          // This is user-edited code or not from LLM - store both error message and details
          const errorToSet = errorDetails || errorMessage;
          setIsAutoFixingError(false);
          setCompilationError(errorToSet);
          console.error("D2 compilation error (user-edited code):", errorMessage);
          
          // Return the error so it can be saved with the revision
          return errorToSet;
        }
      }
    } catch (error) {
      const errorMessage = "Failed to compile D2 code on client side";
      setCompilationError(errorMessage);
      setIsAutoFixingError(false);
      console.error("Client-side compilation error:", error);
      
      // Return the error so it can be saved with the revision
      return errorMessage;
    }
  }, [onAppendMessage]);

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

  const saveD2Code = useCallback(async () => {
    if (!hasUnsavedChanges) return;
    
    setIsSaving(true);
    try {
      // Update current code state
      setCurrentD2Code(editableD2Code);
      setHasUnsavedChanges(false);
      
      // Compile the code first to get any compilation error
      const compilationError = await compileD2Code(editableD2Code, false);
      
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
        editableD2Code, 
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


  return {
    // Diagram state
    currentD2Code,
    editableD2Code,
    hasUnsavedChanges,
    compiledSvg,
    compilationError,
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
    
    // Append message function
    onAppendMessage
  };
};
