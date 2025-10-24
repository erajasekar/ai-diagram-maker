'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { Configuration, DiagramApi } from '@/code2prompt-api-client'
import type { 
  DiagramType,
  GeneratePromptRequest,
  RepositoryInput,
  ModelConfiguration,
  PromptMetadata,
  GeneratePromptResponse
} from '@/code2prompt-api-client'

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

// Re-export types from API client for convenience
export type { DiagramType, ModelConfiguration, RepositoryInput, PromptMetadata } from '@/code2prompt-api-client'

// Server action input type (simplified interface for client use)
export interface GeneratePromptInput {
  repositoryUrl: string
  diagramType: DiagramType
  accessToken?: string
  branch?: string
  customInstructions?: string
  config?: ModelConfiguration
}

// Server action result type
export interface GeneratePromptResult {
  success: boolean
  prompt?: string
  metadata?: PromptMetadata
  error?: string
  details?: string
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

    // Use config directly (already matches ModelConfiguration type)
    const config = input.config

    // Compose request
    const request: GeneratePromptRequest = {
      source,
      diagramType: input.diagramType,
      customInstructions: input.customInstructions || undefined,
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
