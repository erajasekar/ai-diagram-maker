import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, stepCountIs } from "ai";
import { SYSTEM_PROMPT } from "./system-prompt";
import { stripD2CodeFromMessages } from "@/lib/message-utils";
import { getUserId } from "@/lib/server/session-utils";
import { resolveWorkspaceId } from "@/lib/server/workspace-resolver";
import { type CustomUIMessage } from "@/types/message-metadata";
import { createMessageMetadataHandler, createMetadataHandlerConfig } from "@/lib/server/message-metadata-handler";
import { calculateLLMCost } from "@/lib/model-pricing";
import { findMockResponse, extractUserPrompt } from "@/lib/mock-responses";
import { createMockStreamResponse } from "@/lib/mock-stream-generator";

// Cache control configuration for Anthropic provider
const ANTHROPIC_CACHE_CONTROL = {
  anthropic: { cacheControl: { type: 'ephemeral' } }
} as const;

// Function to get model configuration from environment variables
function getModelConfig() {
  const provider = process.env.AI_PROVIDER || 'anthropic';
  const anthropicModel = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
  const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  
  // Validate API keys based on provider
  if (provider === 'anthropic' && !process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is required when using Anthropic provider');
  }
  
  if (provider === 'openai' && !process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is required when using OpenAI provider');
  }
  
  return {
    provider,
    anthropicModel,
    openaiModel,
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY
  };
}

// Function to get the configured model instance
function getModel() {
  const config = getModelConfig();
  
  if (config.provider === 'openai') {
    return openai(config.openaiModel);
  } else {
    return anthropic(config.anthropicModel);
  }
}

export async function POST(req: Request) {
  try {
    const { messages, diagramRevisionId, d2Code, workspaceId }: { 
      messages: CustomUIMessage[];
      diagramRevisionId?: string; // Diagram revision ID for context
      d2Code?: string;
      workspaceId?: string;
    } = await req.json();
    
    // Check if mock mode is enabled
    const isMockMode = process.env.ENABLE_MOCK_RESPONSES === 'true';
    
    if (isMockMode) {
      console.log("=== MOCK MODE ENABLED ===");
      const userPrompt = extractUserPrompt(messages);
      console.log("User prompt:", userPrompt);
      
      const mockResponse = findMockResponse(userPrompt);
      console.log("Using mock response:", mockResponse.id);
      
      return createMockStreamResponse(mockResponse);
    }
    
    const userId = await getUserId();
    console.log("User ID:", userId);
    
    // Handle workspace resolution
    const resolvedWorkspaceId = await resolveWorkspaceId(workspaceId, userId);
    
    // Log the incoming request
    console.log("=== Chat API Request ===");
    //console.log("Messages:", JSON.stringify(messages, null, 2));
    console.log("Diagram Revision ID:", diagramRevisionId);
    console.log("D2 Code length:", d2Code ? d2Code.length : 0);

    // Validate messages format
    if (!messages || !Array.isArray(messages)) {
      throw new Error("Invalid messages format: expected array");
    }

    // Convert UIMessages to ModelMessages first
    console.log("=== Message Processing ===");
    console.log("Original messages count:", messages.length);
    
    const convertedMessages = convertToModelMessages(messages);
    
    // Strip d2Code from tool results after conversion to reduce token usage
    const modelMessages = stripD2CodeFromMessages(convertedMessages);

    // Prepare system messages array with proper typing
    const systemMessages: Array<{
      role: 'system';
      content: string;
      providerOptions?: {
        anthropic?: { cacheControl?: { type: string } };
      };
    }> = [
      {
        role: 'system' as const,
        content: SYSTEM_PROMPT,
        providerOptions: ANTHROPIC_CACHE_CONTROL,
      }
    ];

    // Add diagram modification instructions as separate system message if diagramRevisionId exists
    if (diagramRevisionId) {
      const diagramModificationInstructions = `

## DIAGRAM MODIFICATION MODE

**IMPORTANT**: You are currently working with an existing diagram. When modifying existing diagrams, you must be selective and only change what the user specifically requested.

### Current Diagram D2 Code:
\`\`\`d2
${d2Code || 'No current D2 code available'}
\`\`\`

### When User Asks for Changes to Existing Diagram:
- **ANALYZE** the current D2 code carefully to understand the existing structure
- **ONLY MODIFY** the specific elements, relationships, or styling that the user requested
- **PRESERVE** all other existing elements, connections, and styling unchanged
- **MAINTAIN** the overall layout and structure unless specifically asked to change it
- **ADD** new elements only where requested, without removing or changing existing ones
- **UPDATE** styling or labels only for the specific elements mentioned by the user

### When User Asks for Completely New Diagram:
- **DO** generate complete new D2 code wrapped in \`\`\`d2 blocks
- **DO** follow all the standard D2 generation guidelines
- **DO** apply proper styling and colors

### Key Principles for Modifications:
1. **Minimal Changes**: Only modify what the user specifically requested
2. **Preserve Context**: Keep all existing relationships and structure intact
3. **Selective Updates**: Target specific nodes, edges, or styling as requested
4. **Incremental Changes**: Build upon existing structure rather than recreating it

### Example: If user says "Add a database connection to the API server"
- Keep all existing nodes, connections, and styling
- Only add the new database node and its connection to the API server
- Don't change colors, positions, or labels of existing elements`;

      systemMessages.push({
        role: 'system' as const,
        content: diagramModificationInstructions,
        // No caching for modification instructions - explicitly set to undefined or omit providerOptions
      });
    }

    // Get model configuration and log it
    const modelConfig = getModelConfig();
    const model = getModel();
    
    console.log("Diagram Revision ID:", diagramRevisionId || "None");
    
    // Track LLM completion time
    const llmStartTime = Date.now();
    
    const result = await streamText({
      model,
      stopWhen: stepCountIs(3),
      messages: [...systemMessages, ...modelMessages],
      onFinish: ({ usage, finishReason, text, toolCalls, toolResults, response }) => {
        console.log("=== Token Usage ===");
        console.log("Cached input tokens:", usage.cachedInputTokens);
        console.log("Total tokens:", usage.totalTokens);
        console.log("Input Tokens", usage.inputTokens);
        console.log("Output Tokens", usage.outputTokens);
      },
    });

    console.log("=== LLM Response Started ===");
    
    // Create metadata handler configuration
    const metadataConfig = createMetadataHandlerConfig(
      modelConfig,
      d2Code,
      llmStartTime
    );
    
    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      messageMetadata: createMessageMetadataHandler(metadataConfig),
    });
  } catch (error) {
    console.error("Chat API error:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    return new Response(
      JSON.stringify({ 
        error: "Failed to process chat request",
        details: error instanceof Error ? error.message : 'Unknown error',
        sequenceId: Date.now()
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
