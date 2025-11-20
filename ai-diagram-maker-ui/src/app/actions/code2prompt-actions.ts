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
        errorCode: 'AUTH_REQUIRED',
        details: 'You must be logged in to generate prompts from code',
      }
    }

    // Validate input
    if (!input.repositoryUrl) {
      return {
        success: false,
        error: 'Invalid request',
        errorCode: 'MISSING_REPO_URL',
        details: 'Repository URL is required',
      }
    }

    if (!input.diagramType) {
      return {
        success: false,
        error: 'Invalid request',
        errorCode: 'MISSING_DIAGRAM_TYPE',
        details: 'Diagram type is required',
      }
    }

    // For private repos: Regenerate a fresh token to handle expiration
    // GitHub App installation tokens expire after 1 hour
    let accessToken = input.accessToken
    if (input.repositoryId) {
      console.log('RAJA: Regenerating fresh token for repository ID:', input.repositoryId)
      
      // Import the action to get fresh token
      const { getRepositoryAccessTokenAction } = await import('./source-control-actions')
      const tokenResult = await getRepositoryAccessTokenAction(input.repositoryId)
      
      if (!tokenResult.success) {
        console.log('RAJA: Failed to regenerate token:', tokenResult.error)
        
        // Handle token expiration or connection issues
        if (tokenResult.error?.includes('inactive') || tokenResult.error?.includes('expired')) {
          return {
            success: false,
            error: 'GitHub Connection Expired',
            errorCode: 'TOKEN_EXPIRED',
            details: 'Your GitHub connection has expired. Please reconnect your GitHub account from the Source Control settings.',
          }
        }
        
        return {
          success: false,
          error: 'Access Error',
          errorCode: 'TOKEN_REGENERATION_FAILED',
          details: tokenResult.error || 'Failed to access the repository. Please try reconnecting your GitHub account.',
        }
      }
      
      accessToken = tokenResult.data.accessToken
      console.log('RAJA: Fresh token generated successfully (length):', accessToken?.length || 0)
    } else if (accessToken) {
      console.log('RAJA: Using provided access token (length):', accessToken.length)
    } else {
      console.log('RAJA: No access token provided (public repository)')
    }

    // Get Code2Prompt API client
    const { client, apiKey } = getCode2PromptClient()

    // Compose repository source
    const source: RepositoryInput = {
      type: 'repository',
      url: input.repositoryUrl,
      accessToken: accessToken || undefined,
      branch: input.branch || undefined,
    }
    
    console.log('RAJA: Calling Code2Prompt API with repository URL:', input.repositoryUrl)
    console.log('RAJA: Access token being sent (length):', source.accessToken?.length || 0)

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

    // Extract HTTP status code and response details from ResponseError
    let statusCode: number | undefined
    let responseBody: unknown
    
    if (error && typeof error === 'object' && 'response' in error) {
      const response = (error as { response?: { status?: number; json?: () => Promise<unknown> } }).response
      if (response) {
        statusCode = response.status
        // Try to extract response body if available
        try {
          if (response.json && typeof response.json === 'function') {
            responseBody = await response.json()
          }
        } catch {
          // Ignore JSON parsing errors
        }
      }
    }

    // Log detailed error information
    console.error('Status Code:', statusCode)
    console.error('Response Body:', responseBody)

    // Handle specific error types
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase()

      // Check for API-specific errors using status code first, then message
      if (statusCode === 401 || errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
        console.log('RAJA: 401 Unauthorized error - possible token expiration')
        
        // If this is a private repo request, the token likely expired
        if (input.repositoryId) {
          return {
            success: false,
            error: 'GitHub Token Expired',
            errorCode: 'TOKEN_EXPIRED',
            details: 'Your GitHub access token has expired. Please close this dialog and try again - a fresh token will be generated automatically.',
          }
        }
        
        return {
          success: false,
          error: 'Authentication Issue',
          errorCode: 'API_AUTH_FAILED',
          details: 'We\'re having trouble connecting to the code analysis service. This is likely a temporary issue on our end. Please try again in a few moments, or contact support if the problem continues.',
        }
      }

      if (statusCode === 403 || errorMessage.includes('403') || errorMessage.includes('forbidden')) {
        console.log('RAJA: 403 Forbidden error - access denied')
        
        // If this is a private repo request, the token may have expired or lost access
        if (input.repositoryId) {
          return {
            success: false,
            error: 'Repository Access Lost',
            errorCode: 'REPO_ACCESS_LOST',
            details: 'We lost access to this repository. This can happen if the GitHub App was uninstalled or permissions were revoked. Please reconnect your GitHub account from the Source Control settings.',
          }
        }
        
        return {
          success: false,
          error: 'Can\'t Access Repository',
          errorCode: 'REPO_ACCESS_DENIED',
          details: 'It looks like this repository is private or restricted. Please make sure the repository is public, or connect your GitHub account to access private repositories.',
        }
      }

      if (statusCode === 404 || errorMessage.includes('404') || errorMessage.includes('not found')) {
        return {
          success: false,
          error: 'Repository Not Found',
          errorCode: 'REPO_NOT_FOUND',
          details: 'We couldn\'t find that repository. Please double-check the URL and make sure the repository exists on GitHub. You can copy the URL directly from your browser\'s address bar.',
        }
      }

      if (statusCode === 422) {
        // Extract validation error details from response body
        let validationDetails = 'The request has validation errors. Please check your repository URL and try again.'
        
        if (responseBody) {
          // Handle Pydantic validation error format (FastAPI)
          if (responseBody && typeof responseBody === 'object' && 'detail' in responseBody && Array.isArray(responseBody.detail)) {
            // Extract messages from Pydantic validation errors
            const messages = responseBody.detail.map((err: { msg?: string; message?: string }) => {
              if (err.msg) return err.msg
              if (err.message) return err.message
              return JSON.stringify(err)
            })
            validationDetails = messages.join('. ')
          } else if (responseBody && typeof responseBody === 'object' && 'detail' in responseBody && typeof responseBody.detail === 'string') {
            validationDetails = responseBody.detail
          } else if (responseBody && typeof responseBody === 'object' && 'message' in responseBody && typeof responseBody.message === 'string') {
            validationDetails = responseBody.message
          } else if (responseBody && typeof responseBody === 'object' && 'errors' in responseBody && Array.isArray(responseBody.errors)) {
            // Handle alternative error array format
            validationDetails = responseBody.errors.map((e: { message?: string; msg?: string } | string) => 
              typeof e === 'string' ? e : e.message || e.msg || JSON.stringify(e)
            ).join('. ')
          }
        }
        
        return {
          success: false,
          error: 'Invalid Request',
          errorCode: 'VALIDATION_ERROR',
          details: validationDetails,
        }
      }

      if (statusCode === 429 || errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        return {
          success: false,
          error: 'Taking a Quick Break',
          errorCode: 'RATE_LIMIT_EXCEEDED',
          details: 'You\'ve made quite a few requests! Please wait 2-3 minutes before trying again. This helps us keep the service running smoothly for everyone.',
        }
      }

      if (statusCode === 500 || statusCode === 502 || statusCode === 503 || errorMessage.includes('500') || errorMessage.includes('502') || errorMessage.includes('503') || errorMessage.includes('service unavailable')) {
        return {
          success: false,
          error: 'Service Temporarily Down',
          errorCode: 'SERVICE_UNAVAILABLE',
          details: 'Our code analysis service is taking a short break. Please try again in a few moments, or contact support if the problem continues.',
        }
      }

      if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
        return {
          success: false,
          error: 'Taking Longer Than Expected',
          errorCode: 'REQUEST_TIMEOUT',
          details: 'This repository is quite large and taking a while to process. Try selecting fewer files in the file tree, or use a smaller repository. You can also add exclude patterns to skip large folders like node_modules.',
        }
      }

      if (errorMessage.includes('network') || errorMessage.includes('econnrefused') || errorMessage.includes('enotfound')) {
        return {
          success: false,
          error: 'Connection Problem',
          errorCode: 'NETWORK_ERROR',
          details: 'We\'re having trouble connecting to our servers. Please check your internet connection and try again. If your connection is fine, the issue might be on our end—give it another try in a minute.',
        }
      }

      if (errorMessage.includes('invalid url') || errorMessage.includes('malformed')) {
        return {
          success: false,
          error: 'URL Doesn\'t Look Right',
          errorCode: 'INVALID_URL',
          details: 'The repository URL format isn\'t quite right. Please use a full GitHub URL like: https://github.com/username/repository. You can copy it directly from GitHub.',
        }
      }

      // Generic error with the actual message
      // Try to extract a meaningful error message from response body
      let userFriendlyDetails = 'We encountered an unexpected issue while analyzing your code. Please try again, and if the problem persists, let us know so we can help!'
      
      if (responseBody && typeof responseBody === 'object') {
        if ('detail' in responseBody && typeof responseBody.detail === 'string') {
          userFriendlyDetails = responseBody.detail
        } else if ('message' in responseBody && typeof responseBody.message === 'string') {
          userFriendlyDetails = responseBody.message
        } else if ('error' in responseBody && typeof responseBody.error === 'string') {
          userFriendlyDetails = responseBody.error
        }
      }
      
      return {
        success: false,
        error: 'Something Went Wrong',
        errorCode: statusCode ? `HTTP_${statusCode}` : 'CODE_ANALYSIS_ERROR',
        details: userFriendlyDetails,
      }
    }

    return {
      success: false,
      error: 'Oops, Something Unexpected Happened',
      errorCode: 'UNKNOWN_ERROR',
      details: 'We ran into an unexpected issue. Please try again, and if it keeps happening, reach out to us—we\'re here to help!',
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
  errorCode?: string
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
          error: 'Out of Credits',
          errorCode: 'INSUFFICIENT_CREDITS',
          details: 'Looks like you\'ve used all your credits! You can purchase more credits from your account page to continue creating amazing diagrams from your code.',
        }
      }

      if (errorMessage.includes('timeout')) {
        return {
          success: false,
          error: 'Processing Taking Too Long',
          errorCode: 'PROCESSING_TIMEOUT',
          details: 'Your code is taking longer than expected to analyze. Try selecting fewer files or a smaller codebase. You can also narrow down to specific folders you want to visualize.',
        }
      }

      return {
        success: false,
        error: 'Couldn\'t Generate Diagram',
        errorCode: 'DIAGRAM_GENERATION_ERROR',
        details: error.message || 'We had trouble creating your diagram. Please try again with a different selection of files, or reach out if you need help!',
      }
    }

    return {
      success: false,
      error: 'Oops, Something Went Wrong',
      errorCode: 'UNEXPECTED_ERROR',
      details: 'We hit an unexpected snag while generating your diagram. Please give it another try, and if the issue continues, we\'re here to help!',
    }
  }
}
