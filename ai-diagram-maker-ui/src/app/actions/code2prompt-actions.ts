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
      const errorMessage = error.message.toLowerCase()

      // Check for API-specific errors
      if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
        return {
          success: false,
          error: 'Authentication Error',
          details: 'Unable to authenticate with the code analysis service. Please contact support if this persists.',
        }
      }

      if (errorMessage.includes('403') || errorMessage.includes('forbidden')) {
        return {
          success: false,
          error: 'Access Denied',
          details: 'You don\'t have permission to access this repository. Please check if the repository is public or provide valid credentials.',
        }
      }

      if (errorMessage.includes('404') || errorMessage.includes('not found')) {
        return {
          success: false,
          error: 'Repository Not Found',
          details: 'The GitHub repository could not be found. Please verify the URL is correct and the repository exists.',
        }
      }

      if (errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        return {
          success: false,
          error: 'Rate Limit Exceeded',
          details: 'Too many requests. Please wait a few minutes before trying again.',
        }
      }

      if (errorMessage.includes('500') || errorMessage.includes('502') || errorMessage.includes('503') || errorMessage.includes('service unavailable')) {
        return {
          success: false,
          error: 'Service Temporarily Unavailable',
          details: 'The code analysis service is currently experiencing issues. Please try again in a few minutes.',
        }
      }

      if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
        return {
          success: false,
          error: 'Request Timeout',
          details: 'The repository is taking too long to process. Try selecting fewer files or a smaller repository.',
        }
      }

      if (errorMessage.includes('network') || errorMessage.includes('econnrefused') || errorMessage.includes('enotfound')) {
        return {
          success: false,
          error: 'Network Error',
          details: 'Unable to connect to the code analysis service. Please check your internet connection and try again.',
        }
      }

      if (errorMessage.includes('invalid url') || errorMessage.includes('malformed')) {
        return {
          success: false,
          error: 'Invalid Repository URL',
          details: 'The repository URL format is incorrect. Please enter a valid GitHub repository URL.',
        }
      }

      // Generic error with the actual message
      return {
        success: false,
        error: 'Code Analysis Failed',
        details: error.message || 'An error occurred while analyzing your code. Please try again.',
      }
    }

    return {
      success: false,
      error: 'Unexpected Error',
      details: 'An unexpected error occurred. Please try again or contact support if the issue persists.',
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
      const errorMessage = error.message.toLowerCase()

      // Provide context-specific error messages
      if (errorMessage.includes('credit') || errorMessage.includes('insufficient')) {
        return {
          success: false,
          error: 'Insufficient Credits',
          details: 'You don\'t have enough credits to generate a diagram from code. Please purchase more credits.',
        }
      }

      if (errorMessage.includes('timeout')) {
        return {
          success: false,
          error: 'Processing Timeout',
          details: 'The code analysis took too long. Try selecting fewer files or simplifying your request.',
        }
      }

      return {
        success: false,
        error: 'Diagram Generation Failed',
        details: error.message || 'Unable to generate a diagram from the provided code. Please try again.',
      }
    }

    return {
      success: false,
      error: 'Unexpected Error',
      details: 'An unexpected error occurred while generating your diagram. Please try again or contact support.',
    }
  }
}
