'use server'

import { generateText } from 'ai'
import { getUserId } from '@/lib/server/unified-auth'
import { getCode2PromptModelService } from '@/lib/server/code2prompt-ai-model-service'
import { createDiagramConversation } from '@/prisma/diagramFunctions'

/**
 * Input for generating diagram from code prompt
 */
export interface GenerateDiagramFromPromptInput {
  prompt: string
  diagramId?: string
  workspaceId?: string
}

/**
 * Result of generating diagram from code prompt
 */
export interface GenerateDiagramFromPromptResult {
  success: boolean
  response?: string
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number
  modelUsed?: string
  error?: string
  details?: string
}

/**
 * Server action to generate a diagram from a code prompt using LLM
 * 
 * @param input - The input containing the prompt and optional diagram/workspace IDs
 * @returns Response with LLM output, token usage, and credit information
 */
export async function generateDiagramFromPrompt(
  input: GenerateDiagramFromPromptInput
): Promise<GenerateDiagramFromPromptResult> {
  const startTime = Date.now()
  
  try {
    // Verify user is authenticated
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'Unauthorized',
        details: 'You must be logged in to generate diagrams from code',
      }
    }

    // Validate input
    if (!input.prompt || input.prompt.trim().length === 0) {
      return {
        success: false,
        error: 'Invalid request',
        details: 'Prompt is required',
      }
    }

    // Get Code2Prompt AI model service
    const modelService = getCode2PromptModelService()
    const modelInstance = modelService.createModelInstance()
    const modelName = modelService.getCurrentModelName()

    console.log('=== Code2Prompt LLM Call ===')
    console.log('Model:', modelInstance.config.provider)
    console.log('Model Name:', modelName)
    console.log('Temperature:', modelInstance.config.temperature)
    console.log('Prompt length:', input.prompt.length)

    // Call the LLM
    const result = await generateText({
      model: modelInstance.model,
      temperature: modelInstance.config.temperature,
      prompt: input.prompt,
    })

    const processingTime = Date.now() - startTime

    // Extract token usage
    const tokenUsage = {
      inputTokens: result.usage?.inputTokens || 0,
      outputTokens: result.usage?.outputTokens || 0,
      totalTokens: result.usage?.totalTokens || 0,
    }

    // Calculate credits used (1 credit per 1000 tokens)
    const creditsUsed = Math.ceil(tokenUsage.totalTokens / 1000)

    console.log('=== Token Usage ===')
    console.log('Input tokens:', tokenUsage.inputTokens)
    console.log('Output tokens:', tokenUsage.outputTokens)
    console.log('Total tokens:', tokenUsage.totalTokens)
    console.log('Credits used:', creditsUsed)
    console.log('Processing time:', processingTime, 'ms')

    // Save conversation and update credits in a transaction
    await createDiagramConversation({
      userId,
      diagramId: input.diagramId,
      workspaceId: input.workspaceId,
      prompt: input.prompt,
      llmResponse: result.text,
      inputTokens: tokenUsage.inputTokens,
      outputTokens: tokenUsage.outputTokens,
      totalTokens: tokenUsage.totalTokens,
      creditsUsed,
      modelUsed: modelName,
      processingTime,
    })

    console.log('✅ Conversation saved and credits updated')

    return {
      success: true,
      response: result.text,
      tokensUsed: tokenUsage,
      creditsUsed,
      modelUsed: modelName,
    }
  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('Error generating diagram from prompt:', error)

    // Try to save error conversation if we have user ID
    try {
      const userId = await getUserId()
      if (userId) {
        await createDiagramConversation({
          userId,
          diagramId: input.diagramId,
          workspaceId: input.workspaceId,
          prompt: input.prompt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          creditsUsed: 0,
          modelUsed: 'unknown',
          processingTime,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    } catch (saveError) {
      console.error('Failed to save error conversation:', saveError)
    }

    // Handle specific error types
    if (error instanceof Error) {
      // Check for API key errors
      if (error.message.includes('API key') || error.message.includes('ANTHROPIC_API_KEY') || error.message.includes('OPENAI_API_KEY')) {
        return {
          success: false,
          error: 'Configuration error',
          details: 'AI service configuration is invalid. Please check your API keys.',
        }
      }

      // Check for rate limiting
      if (error.message.includes('429') || error.message.includes('rate limit')) {
        return {
          success: false,
          error: 'Rate limit exceeded',
          details: 'Too many requests to AI service. Please try again later.',
        }
      }

      // Check for model errors
      if (error.message.includes('model') || error.message.includes('404')) {
        return {
          success: false,
          error: 'Model error',
          details: 'The configured AI model is not available.',
        }
      }

      return {
        success: false,
        error: 'Failed to generate diagram',
        details: error.message,
      }
    }

    return {
      success: false,
      error: 'Unknown error',
      details: 'An unexpected error occurred while generating the diagram',
    }
  }
}

