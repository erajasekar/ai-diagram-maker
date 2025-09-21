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
  generateChangeComment
} from '@/lib/diagram-utils';
import { saveDiagramAndRevisionAndConversationAction, saveDiagramRevisionOnlyAction } from '@/app/actions/diagram-actions';
import { type DiagramWithLatestRevision } from '@/prisma/diagramFunctions';
import { type CustomUIMessage, hasMessageMetadata } from '@/types/message-metadata';
import { CreditSyncService } from '@/lib/client/credit-sync';
import { exportSvg as exportSvgUtil, exportPng as exportPngUtil, generateExportFilename } from '@/lib/diagram-export';

interface UseD2CodeProcessorProps {
  onAppendMessage: (message: { role: "user"; content: string }) => Promise<void>;
  initialDiagramId?: string;
  initialDiagram?: DiagramWithLatestRevision;
  currentWorkspaceIdRef?: React.RefObject<string>;
}

interface UseD2CodeProcessorReturn extends DiagramState, StreamingState {
  processD2Code: (d2Code: string, source: D2CodeSource) => void;
  compileD2Code: (d2Code: string, isFromLLM?: boolean) => Promise<void>;
  handleCodeChange: (newCode: string) => void;
  saveD2Code: () => Promise<void>;
  copyD2Code: (viewMode: "chat" | "code") => Promise<void>;
  exportSvg: () => void;
  exportPng: () => Promise<void>;
  renderD2WithTerrastruct: (d2Code: string) => Promise<void>;
  saveDiagramToDatabase: (
    d2Code: string, 
    message: CustomUIMessage, 
    userPrompt: string,
    source: D2CodeSource,
    workspaceId?: string,
    revisionOnly?: boolean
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
  currentWorkspaceIdRef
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
    revisionOnly: boolean = false
  ) => {
    console.log('RAJA: saveDiagramToDatabase called', {
      d2CodeLength: d2Code.length,
      userPrompt,
      source,
      passedWorkspaceId,
      revisionOnly,
      currentDiagramId: diagramIdRef.current,
      currentWorkspaceId: currentWorkspaceIdRef?.current,
      timestamp: new Date().toISOString()
    });

    try {
      // Use passed workspaceId if provided, otherwise fall back to ref
      const currentWorkspaceId = passedWorkspaceId || currentWorkspaceIdRef?.current;
      
      console.log('RAJA: Workspace ID resolved', {
        passedWorkspaceId,
        currentWorkspaceIdRef: currentWorkspaceIdRef?.current,
        finalWorkspaceId: currentWorkspaceId
      });
      
      // Ensure workspaceId is provided - this should never happen with proper UI flow
      if (!currentWorkspaceId) {
        console.error('RAJA: No workspaceId provided for diagram save operation');
        console.error('❌ No workspaceId provided for diagram save operation');
        return;
      }
      
      // Extract metadata from the message if available
      const metadata = hasMessageMetadata(message) ? message.metadata : undefined;
      
      console.log('RAJA: Message metadata extracted', {
        hasMetadata: !!metadata,
        metadata: metadata
      });
      
      // Determine if we should update existing diagram or create new one
      const shouldUpdateExisting = diagramIdRef.current && (
        source === D2CodeSource.USER_EDIT || 
        source === D2CodeSource.TEXT_MARKDOWN_BLOCK || 
        source === D2CodeSource.TOOL_RESULT
      );
      
      console.log('RAJA: Diagram update strategy determined', {
        shouldUpdateExisting,
        currentDiagramId: diagramIdRef.current,
        source,
        isUserEdit: source === D2CodeSource.USER_EDIT,
        isTextMarkdown: source === D2CodeSource.TEXT_MARKDOWN_BLOCK,
        isToolResult: source === D2CodeSource.TOOL_RESULT
      });
      
      const title = generateDiagramTitle(userPrompt);
      const changeComment = generateChangeComment(userPrompt, source);

      console.log('RAJA: Generated title and change comment', {
        title,
        changeComment,
        userPrompt
      });

      
      if (revisionOnly) {
        console.log('RAJA: Using revisionOnly path for saving diagram');
        // Save only diagram revision without conversation tracking
        const actionData = {
          diagramId: shouldUpdateExisting ? diagramIdRef.current : undefined,
          title: shouldUpdateExisting ? undefined : title,
          d2Code,
          changeComment: changeComment,
          workspaceId: currentWorkspaceId,
        };
        
        console.log('RAJA: Calling saveDiagramRevisionOnlyAction with data', {
          actionData,
          isUpdate: shouldUpdateExisting,
          diagramId: actionData.diagramId
        });
        
        const result = await saveDiagramRevisionOnlyAction(actionData);
        
        console.log('RAJA: saveDiagramRevisionOnlyAction result', {
          success: result.success,
          error: result.error,
          hasData: !!result.data
        });
        
        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0]; // Latest revision is first due to desc order
          
          console.log('RAJA: Diagram revision saved successfully, updating state', {
            diagramId: diagram.id,
            latestRevisionId: latestRevision.id,
            isNewDiagram: !shouldUpdateExisting,
            revisionCount: diagram.revisions.length
          });
          console.log(`✅ Diagram revision saved successfully:`, {
            diagramId: diagram.id,
            latestRevisionId: latestRevision.id,
            isNewDiagram: !shouldUpdateExisting
          });
          
          setCurrentDiagramId(diagram.id);
          setCurrentDiagramRevisionId(latestRevision.id);
          setCurrentDiagramTitle(diagram.title);
          diagramIdRef.current = diagram.id;
          diagramRevisionIdRef.current = latestRevision.id;
        } else {
          console.error('RAJA: Failed to save diagram revision:', {
            error: result.error,
            success: result.success,
            hasData: !!result.data
          });
          console.error('❌ Failed to save diagram revision:', result.error);
        }
      } else {
        // Save diagram revision with conversation tracking
        const actionData = {
          diagramId: shouldUpdateExisting ? diagramIdRef.current : undefined,
          title: shouldUpdateExisting ? undefined : title,
          d2Code,
          changeComment: changeComment,
          workspaceId: currentWorkspaceId,
          
          // Conversation data - creditsUsed will be auto-calculated from totalTokens
          prompt: userPrompt,
          inputTokens: metadata?.inputTokens,
          outputTokens: metadata?.outputTokens,
          totalTokens: metadata?.totalTokens,
          costUsd: metadata?.totalCost,
          modelUsed: metadata?.model,
          processingTime: metadata?.executionTime,
          errorMessage: undefined
        };
        const result = await saveDiagramAndRevisionAndConversationAction(actionData);
        
        if (result.success && result.data) {
          const { diagram } = result.data;
          const latestRevision = diagram.revisions[0];
          
          console.log(`✅ Diagram saved successfully:`, {
            diagramId: diagram.id,
            latestRevisionId: latestRevision.id,
            isNewDiagram: !shouldUpdateExisting
          });
          
          setCurrentDiagramId(diagram.id);
          setCurrentDiagramRevisionId(latestRevision.id);
          setCurrentDiagramTitle(diagram.title);
          diagramIdRef.current = diagram.id;
          diagramRevisionIdRef.current = latestRevision.id;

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
      console.error('RAJA: Exception in saveDiagramToDatabase:', {
        error: error,
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        d2CodeLength: d2Code.length,
        userPrompt,
        source,
        revisionOnly
      });
      console.error('❌ Error saving diagram to database:', error);
    }
  }, [currentWorkspaceIdRef]);

  // Function to render D2 code using client-side terrastruct/d2 (optimized for streaming)
  const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
    try {
      console.log('🎨 Starting debounced client-side D2 compilation for streaming...');
      // Use debounced compilation for streaming to avoid excessive concurrent requests
      const result: D2CompilationResult = await compileD2ClientSideDebounced(d2Code, 300);
    
      if (result.svg) {
        console.log('🎨 Debounced client-side compilation - Success, SVG Length:', result.svg.length);
        
        const svgToSet = typeof result.svg === 'string' ? result.svg : '';
        setStreamingD2Html(svgToSet);
        setCompiledSvg(result.svg);
      } else if (result.error !== "Compilation cancelled") {
        // Only log actual errors, not cancellations
        console.log('❌ CLIENT-SIDE COMPILATION FAILED - Error:', result.error);
        // Don't update streamingD2Html to preserve any successful render
      }
    } catch (error) {
      console.error("Failed to render D2 with client-side terrastruct:", error);
    }
  }, []);

  const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false) => {
    if (!d2Code.trim()) return;
    
    setCompilationError("");
    
    try {
      console.log('🔧 Starting client-side D2 compilation...');
      // Use regular compilation (not debounced) for explicit compile requests
      const result: D2CompilationResult = await compileD2ClientSide(d2Code, isFromLLM);

      if (result.svg) {
        setCompiledSvg(result.svg);
        setRetryCount(0);
        setIsAutoFixingError(false);
        console.log('Client-side D2 compilation successful');
      } else if (result.error === "Compilation cancelled") {
        // Don't process cancelled compilations
        console.log('Compilation was cancelled, ignoring result');
        return;
      } else {
        const errorMessage = result.error || 'Unknown compilation error';
        console.error("D2 compilation error:", errorMessage);
        
        // Only retry if this is LLM-generated code and we haven't exceeded max retries
        if (isFromLLM && retryCountRef.current < MAX_LLM_D2_CODE_RETRY) {
          console.log(`D2 compilation failed (attempt ${retryCountRef.current + 1}/${MAX_LLM_D2_CODE_RETRY}). Requesting LLM to fix the error.`);
          
          setIsAutoFixingError(true);
          setCompilationError("");
          
          // Increment retry count
          setRetryCount(prev => prev + 1);
          
          // Send error back to LLM for correction
          const llmErrorMessage = createAutoFixMessage(errorMessage);
          await onAppendMessage({
            role: "user",
            content: llmErrorMessage
          });
        } else if (isFromLLM && retryCountRef.current >= MAX_LLM_D2_CODE_RETRY) {
          // Max retries reached
          setIsAutoFixingError(false);
          setCompilationError(`Unable to automatically fix the diagram code. You can:
• Rephrase your request to make a simpler diagram
• Switch to Code view to manually edit the D2 code`);
          console.error(`Max retries (${MAX_LLM_D2_CODE_RETRY}) reached for D2 compilation. Error:`, errorMessage);
        } else {
          // This is user-edited code or not from LLM
          setIsAutoFixingError(false);
          setCompilationError(errorMessage);
          console.error("D2 compilation error (user-edited code):", errorMessage);
        }
      }
    } catch (error) {
      const errorMessage = "Failed to compile D2 code on client side";
      setCompilationError(errorMessage);
      setIsAutoFixingError(false);
      console.error("Client-side compilation error:", error);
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
        
        // Load D2 code and compile it
        const d2Code = latestRevision.diagramCode;
        setCurrentD2Code(d2Code);
        setEditableD2Code(d2Code);
        setHasUnsavedChanges(false);
        
        // Compile the D2 code to show the diagram
        // Also call renderD2WithTerrastruct to ensure streamingD2Html is set
        compileD2Code(d2Code, false);
       // renderD2WithTerrastruct(d2Code);
        
        console.log('✅ Initial diagram loaded successfully:', {
          diagramId: initialDiagram.id,
          title: initialDiagram.title,
          revisionId: latestRevision.id,
          d2CodeLength: d2Code.length
        });
      }
    }
  }, [initialDiagram, initialDiagramId, compileD2Code]);

  // Helper function to process extracted D2 code
  const processD2Code = useCallback((d2Code: string, source: D2CodeSource) => {
    console.log(`Extracted D2 code from ${source}:`);
    
    // Only clear current diagram ID for streamed D2 code from LLM (not for user edits)
    if (source === D2CodeSource.STREAMED_D2_CODE) {
      setCurrentDiagramId("");
      setCurrentDiagramTitle("");
      diagramIdRef.current = "";
      console.log('Cleared diagram ID for streamed D2 code - LLM generated new diagram');
    }
    
    setCurrentD2Code(d2Code);
    setEditableD2Code(d2Code);
    setHasUnsavedChanges(false);
    compileD2Code(d2Code, true); // Pass true to indicate this is LLM-generated
  }, [compileD2Code]);

  const handleCodeChange = useCallback((newCode: string) => {
    console.log('RAJA: handleCodeChange called', {
      newCodeLength: newCode.length,
      currentD2CodeLength: currentD2Code.length,
      hasChanges: newCode !== currentD2Code,
      newCodePreview: newCode.substring(0, 100) + '...',
      currentCodePreview: currentD2Code.substring(0, 100) + '...',
      timestamp: new Date().toISOString()
    });
    
    setEditableD2Code(newCode);
    setHasUnsavedChanges(newCode !== currentD2Code);
    
    console.log('RAJA: handleCodeChange state updated', {
      hasUnsavedChanges: newCode !== currentD2Code,
      editableD2CodeLength: newCode.length
    });
  }, [currentD2Code]);

  const saveD2Code = useCallback(async () => {
    console.log('RAJA: saveD2Code called', {
      hasUnsavedChanges,
      editableD2CodeLength: editableD2Code.length,
      currentD2CodeLength: currentD2Code.length,
      workspaceId: currentWorkspaceIdRef?.current,
      diagramId: diagramIdRef.current,
      timestamp: new Date().toISOString()
    });

    if (!hasUnsavedChanges) {
      console.log('RAJA: No unsaved changes, returning early');
      return;
    }
    
    setIsSaving(true);
    try {
      console.log('RAJA: Starting compilation of user-edited code', {
        codeLength: editableD2Code.length,
        codePreview: editableD2Code.substring(0, 100) + '...'
      });
      console.log('🔧 Compiling user-edited code before saving...');
      // Use regular compilation for user edits (not streaming)
      const result: D2CompilationResult = await compileD2ClientSide(editableD2Code, false);
      
      console.log('RAJA: Compilation result received', {
        hasSvg: !!result.svg,
        hasError: !!result.error,
        error: result.error,
        svgLength: result.svg?.length || 0
      });

      if (result.svg) {
        console.log('RAJA: Compilation successful, updating state and saving to database', {
          svgLength: result.svg.length,
          lastUserPrompt: lastUserPromptRef.current,
          workspaceId: currentWorkspaceIdRef?.current
        });
        console.log('✅ User-edited code compiled successfully, saving to database...');
        
        setCurrentD2Code(editableD2Code);
        setHasUnsavedChanges(false);
        setCompiledSvg(result.svg);
        setCompilationError("");
        
        // Save user-edited code to database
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
        
        console.log('RAJA: Calling saveDiagramToDatabase with user edit', {
          d2Code: editableD2Code,
          userPrompt: userPrompt,
          source: D2CodeSource.USER_EDIT,
          workspaceId: currentWorkspaceIdRef?.current,
          revisionOnly: true,
          hasLastUserPrompt: !!lastUserPromptRef.current
        });
        
        saveDiagramToDatabase(
          editableD2Code, 
          mockMessage, 
          userPrompt, 
          D2CodeSource.USER_EDIT, 
          currentWorkspaceIdRef?.current, // workspaceId
          true // revisionOnly
        ).then((result) => {
          console.log('RAJA: saveDiagramToDatabase completed successfully', {
            result: result,
            timestamp: new Date().toISOString()
          });
        }).catch(error => {
          console.error('RAJA: Background database save failed with detailed error:', {
            error: error,
            message: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
            editableD2CodeLength: editableD2Code.length,
            workspaceId: currentWorkspaceIdRef?.current,
            diagramId: diagramIdRef.current,
            timestamp: new Date().toISOString()
          });
          console.error('Background database save failed:', error);
        });
      } else if (result.error === "Compilation cancelled") {
        // Don't process cancelled compilations
        console.log('RAJA: User edit compilation was cancelled, ignoring result');
        console.log('User edit compilation was cancelled, ignoring result');
        return;
      } else {
        const errorMessage = result.error || 'Unknown compilation error';
        console.error('RAJA: User-edited code compilation failed:', {
          error: errorMessage,
          codeLength: editableD2Code.length
        });
        console.error('❌ User-edited code compilation failed:', errorMessage);
        setCompilationError(errorMessage);
      }
    } catch (error) {
      console.error('RAJA: Exception during saveD2Code:', {
        error: error,
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        editableD2CodeLength: editableD2Code.length
      });
      console.error("Failed to compile user-edited D2 code:", error);
      setCompilationError("Failed to compile D2 code");
    } finally {
      console.log('RAJA: saveD2Code finally block - setting isSaving to false');
      setIsSaving(false);
    }
  }, [hasUnsavedChanges, editableD2Code, saveDiagramToDatabase, currentWorkspaceIdRef]);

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

  const exportPng = useCallback(async () => {
    if (!currentD2Code) return;

    const filename = generateExportFilename(currentDiagramTitle, 'png');
    
    try {
      // Pass both SVG content (for client-side) and D2 code (for server-side fallback)
      await exportPngUtil(compiledSvg, currentD2Code, filename);
    } catch (error) {
      console.error("PNG export failed:", error);
      // You could show a toast notification here if you have one
    }
  }, [currentD2Code, compiledSvg, currentDiagramTitle]);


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
