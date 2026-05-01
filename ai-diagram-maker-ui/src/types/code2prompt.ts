// Shared types for code2prompt functionality
// These types are re-exported from the API client for convenience

// DiagramType is both a const object and a type, so we need a regular export
export { DiagramType } from '@/code2prompt-api-client';

// Type-only exports
export type { 
  DiagramType as DiagramTypeValue,
  ModelConfiguration, 
  RepositoryInput, 
  PromptMetadata 
} from '@/code2prompt-api-client';

// Import for use in interfaces
import type { 
  DiagramType as ApiDiagramType,
  ModelConfiguration as ApiModelConfiguration,
  PromptMetadata as ApiPromptMetadata
} from '@/code2prompt-api-client';
import type { DiagramLlmChoice } from '@/lib/llm-model-options';

// Server action input type (simplified interface for client use)
export interface GeneratePromptInput {
  repositoryUrl: string;
  diagramType: ApiDiagramType;
  selectedPaths?: string[];
  excludePatterns?: string[];
  repositoryId?: string; // For private repos: used to regenerate fresh token
  accessToken?: string;
  branch?: string;
  instructions: string;
  config?: ApiModelConfiguration;
  /** Same LLM selection as diagram chat; validated server-side. */
  llmChoice?: DiagramLlmChoice | null;
}

// Server action result type
export interface GeneratePromptResult {
  success: boolean;
  prompt?: string;
  metadata?: ApiPromptMetadata;
  error?: string;
  errorCode?: string;
  details?: string;
}
