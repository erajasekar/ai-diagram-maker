'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { Configuration, DiagramApi } from '@/code2prompt-api-client'
import type { 
  GeneratePromptRequest,
  RepositoryInput,
  ModelConfiguration
} from '@/code2prompt-api-client'
import type { GeneratePromptInput, GeneratePromptResult } from '@/types/code2prompt'

// Environment configuration for Code2Prompt API
function getCode2PromptConfig() {
  const serverUrl = process.env.CODE2PROMPT_SERVER_URL
  const apiKey = process.env.CODE2PROMPT_SERVER_API_KEY

  if (!serverUrl) {
    throw new Error('CODE2PROMPT_SERVER_URL is not configured')
  }

  if (!apiKey) {
    throw new Error('CODE2PROMPT_SERVER_API_KEY is not configured')
  }

  return { serverUrl, apiKey }
}

// Initialize Code2Prompt API client
function getCode2PromptClient() {
  const { serverUrl, apiKey } = getCode2PromptConfig()

  const configuration = new Configuration({
    basePath: serverUrl,
  })

  return { client: new DiagramApi(configuration), apiKey }
}

/**
 * Server action to generate a diagram prompt from code
 * 
 * @param input - The input containing repository URL, diagram type, and config
 * @returns Response with generated prompt or error
 */
export async function generatePromptFromCode(
  input: GeneratePromptInput
): Promise<GeneratePromptResult> {
  try {
    // Verify user is authenticated
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'Unauthorized',
        details: 'You must be logged in to generate prompts from code',
      }
    }

    // Validate input
    if (!input.repositoryUrl) {
      return {
        success: false,
        error: 'Invalid request',
        details: 'Repository URL is required',
      }
    }

    if (!input.diagramType) {
      return {
        success: false,
        error: 'Invalid request',
        details: 'Diagram type is required',
      }
    }

    // Get Code2Prompt API client
    const { client, apiKey } = getCode2PromptClient()

    // Compose repository source
    const source: RepositoryInput = {
      type: 'repository',
      url: input.repositoryUrl,
      accessToken: input.accessToken || undefined,
      branch: input.branch || undefined,
    }

    // Build config with include/exclude patterns
    const config: ModelConfiguration = {
      ...input.config,
      includePatterns: input.selectedPaths && input.selectedPaths.length > 0 
        ? input.selectedPaths 
        : undefined,
      excludePatterns: input.excludePatterns && input.excludePatterns.length > 0 
        ? input.excludePatterns 
        : undefined,
    }
    console.log('Code2Prompt Config:', config)

    // Compose request (instructions handled separately in LLM step)
    const request: GeneratePromptRequest = {
      source,
      diagramType: input.diagramType,
      config,
    }

    // Call the Code2Prompt API
    const response = await client.generatePromptApiV1GeneratePromptPost({
      generatePromptRequest: request,
      xApiKey: apiKey,
    })

    // Return successful response
    return {
      success: true,
      prompt: response.prompt,
      metadata: response.metadata,
    }
  } catch (error) {
    console.error('Error generating prompt from code:', error)

    // Handle specific error types
    if (error instanceof Error) {
      // Check for API-specific errors
      if (error.message.includes('401') || error.message.includes('403')) {
        return {
          success: false,
          error: 'Authentication failed',
          details: 'Invalid or expired API key for Code2Prompt service',
        }
      }

      if (error.message.includes('404')) {
        return {
          success: false,
          error: 'Resource not found',
          details: 'The specified code source could not be found',
        }
      }

      if (error.message.includes('429')) {
        return {
          success: false,
          error: 'Rate limit exceeded',
          details: 'Too many requests to Code2Prompt service. Please try again later',
        }
      }

      if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503')) {
        return {
          success: false,
          error: 'Service unavailable',
          details: 'Code2Prompt service is temporarily unavailable. Please try again later',
        }
      }

      return {
        success: false,
        error: 'Failed to generate prompt',
        details: error.message,
      }
    }

    return {
      success: false,
      error: 'Unknown error',
      details: 'An unexpected error occurred while generating the prompt',
    }
  }
}

/**
 * Validate Code2Prompt service configuration
 * 
 * @returns Object indicating if configuration is valid
 */
export async function validateCode2PromptConfig(): Promise<{
  isValid: boolean
  error?: string
}> {
  try {
    getCode2PromptConfig()
    return { isValid: true }
  } catch (error) {
    if (error instanceof Error) {
      return {
        isValid: false,
        error: error.message,
      }
    }
    return {
      isValid: false,
      error: 'Unknown configuration error',
    }
  }
}

/**
 * Result type for generating diagram prompt from code
 */
export interface GenerateDiagramPromptFromCodeResult {
  success: boolean
  diagramPrompt?: string
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number
  costUsd?: number
  processingTime?: number
  error?: string
  details?: string
}

/**
 * Combined action: Generate prompt from code and then generate diagram prompt using LLM
 * 
 * This action orchestrates the complete workflow:
 * 1. Calls Code2Prompt service to generate prompt from repository
 * 2. Calls LLM with the generated prompt to create a diagram prompt
 * 3. Tracks token usage and updates user credits
 * 
 * Note: This is called before a diagram is created, so no diagramId or workspaceId is needed
 * 
 * @param input - The input containing repository URL, diagram type, and config
 * @returns Response with generated diagram prompt, token usage, and metadata
 */
export async function generateDiagramPromptFromCode(
  input: GeneratePromptInput
): Promise<GenerateDiagramPromptFromCodeResult> {
  try {
    // Step 1: Generate prompt from code repository
    console.log('=== Step 1: Generating prompt from code ===')
    const promptResult = await generatePromptFromCode(input)

    if (!promptResult.success) {
      return {
        success: false,
        error: promptResult.error,
        details: promptResult.details,
      }
    }

    if (!promptResult.prompt) {
      return {
        success: false,
        error: 'No prompt generated',
        details: 'The Code2Prompt service did not return a prompt',
      }
    }

    console.log('✅ Code prompt generated successfully')
    console.log('Metadata:', promptResult.metadata)

    // Step 2: Generate diagram prompt from code prompt using LLM
    console.log('=== Step 2: Generating diagram prompt from code prompt ===')
    
    // Import the LLM action dynamically to avoid circular dependencies
    const { generateDiagramPromptFromCodePrompt } = await import('./code2prompt-llm-actions')
    
    const diagramPromptResult = await generateDiagramPromptFromCodePrompt({
      prompt: promptResult.prompt,
      instructions: input.instructions,
    })

    if (!diagramPromptResult.success) {
      return {
        success: false,
        error: diagramPromptResult.error,
        details: diagramPromptResult.details,
      }
    }

    console.log('✅ Diagram prompt generated successfully')

    // Return combined results
    return {
      success: true,
      diagramPrompt: diagramPromptResult.diagramPrompt,
      tokensUsed: diagramPromptResult.tokensUsed,
      creditsUsed: diagramPromptResult.creditsUsed,
      costUsd: diagramPromptResult.costUsd,
      processingTime: diagramPromptResult.processingTime,
    }
  } catch (error) {
    console.error('Error in generateDiagramPromptFromCode:', error)

    if (error instanceof Error) {
      return {
        success: false,
        error: 'Failed to generate diagram prompt from code',
        details: error.message,
      }
    }

    return {
      success: false,
      error: 'Unknown error',
      details: 'An unexpected error occurred while generating diagram prompt from code',
    }
  }
}
