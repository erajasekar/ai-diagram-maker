/**
 * Types and constants for diagram functionality
 */

import { config } from '@/lib/config';

// Maximum number of times to retry D2 code generation when LLM-generated code fails compilation
export const MAX_LLM_D2_CODE_RETRY = config.app.maxLlmD2CodeRetry;

// Enum for D2 code source types
export enum D2CodeSource {
  TOOL_RESULT = "tool_result",
  STREAMED_D2_CODE = "streamed_d2_code", 
  TEXT_MARKDOWN_BLOCK = "text_markdown_block",
  USER_EDIT = "user_edit"
}

// View modes for the chat interface
export type ViewMode = "chat" | "code";

// Interaction modes for diagram creation workflow
// 'plan' = lightweight planning phase (no D2 instructions, cheaper)
// 'generate' = full diagram generation (includes D2 language instructions)
export type InteractionMode = "plan" | "generate";

// Zoom control constants
export const ZOOM_CONFIG = {
  MIN_SCALE: 0.01,
  MAX_SCALE: 10,
  ZOOM_STEP: 0.05,
  MIN_VISIBLE_SIZE: 100
} as const;

// Diagram state interface
export interface DiagramState {
  currentD2Code: string;
  editableD2Code: string;
  hasUnsavedChanges: boolean;
  compiledSvg: string;
  compilationError: string;
  isErrorFromLLM: boolean; // Track if error is from LLM-generated code (true) or user-edited code (false)
  isAutoFixingError: boolean;
  isSaving: boolean;
  copySuccess: boolean;
  retryCount: number;
}

// Streaming state interface
export interface StreamingState {
  streamingD2Code: string;
  isStreamingD2: boolean;
  streamingMessageText: string;
  streamingD2Html: string;
}

// Zoom state interface
export interface ZoomState {
  zoomScale: number;
  zoomTranslateX: number;
  zoomTranslateY: number;
  isDragging: boolean;
  lastMouseX: number;
  lastMouseY: number;
}

// Diagram management state interface
export interface DiagramManagementState {
  currentDiagramId: string;
  currentDiagramRevisionId: string;
  lastUserPrompt: string;
}
