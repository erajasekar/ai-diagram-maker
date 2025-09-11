import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, tool, stepCountIs, type Tool } from "ai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./system-prompt";
import { connectToMCPServer, executeMCPToolAndGetD2Code } from "@/lib/mcp-utils";
import { stripD2CodeFromMessages } from "@/lib/message-utils";
import { getUserId } from "@/lib/server/session-utils";
import { resolveWorkspaceId } from "@/lib/server/workspace-resolver";
import { type CustomUIMessage } from "@/types/message-metadata";
import { createMessageMetadataHandler, createMetadataHandlerConfig } from "@/lib/server/message-metadata-handler";
import { calculateLLMCost } from "@/lib/model-pricing";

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
    const { messages, mcpTools, diagramRevisionId, d2Code, workspaceId }: { 
      messages: CustomUIMessage[];
      mcpTools?: unknown[];
      diagramRevisionId?: string; // Diagram revision ID for MCP tools
      d2Code?: string;
      workspaceId?: string;
    } = await req.json();
    const userId = await getUserId();
    console.log("User ID:", userId);
    
    // Handle workspace resolution
    const resolvedWorkspaceId = await resolveWorkspaceId(workspaceId, userId);
    
    // Log the incoming request
    console.log("=== Chat API Request ===");
    //console.log("Messages:", JSON.stringify(messages, null, 2));
    //console.log("MCP Tools:", JSON.stringify(mcpTools, null, 2));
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
    
    // Convert MCP tools to AI SDK format only when diagramRevisionId is present
    const tools: Record<string, Tool> = {};
    if (diagramRevisionId && mcpTools && Array.isArray(mcpTools) && mcpTools.length > 0) {
      mcpTools.forEach((mcpTool: unknown) => {
        const mcpToolObj = mcpTool as Record<string, unknown>;
        // Convert MCP inputSchema to Zod schema
        let zodSchema: z.ZodSchema = z.object({});
        
        if (mcpToolObj.inputSchema && typeof mcpToolObj.inputSchema === 'object' && 'properties' in mcpToolObj.inputSchema) {
          const schemaProperties: Record<string, z.ZodSchema> = {};
          
          Object.entries((mcpToolObj.inputSchema as Record<string, unknown>).properties as Record<string, unknown>).forEach(([key, prop]) => {
            const propObj = prop as Record<string, unknown>;
            if (propObj.type === 'string') {
              schemaProperties[key] = z.string().describe((propObj.description as string) || '');
            } else if (propObj.type === 'number' || propObj.type === 'integer') {
              schemaProperties[key] = z.number().describe((propObj.description as string) || '');
            } else if (propObj.type === 'boolean') {
              schemaProperties[key] = z.boolean().describe((propObj.description as string) || '');
            } else if (propObj.type === 'array') {
              schemaProperties[key] = z.array(z.string()).describe((propObj.description as string) || '');
            } else {
              schemaProperties[key] = z.string().describe((propObj.description as string) || '');
            }
          });
          
          zodSchema = z.object(schemaProperties);
        }
        
        // Create tool using AI SDK tool helper with caching
        tools[mcpToolObj.name as string] = tool({
          name: mcpToolObj.name as string,
          description: (mcpToolObj.description as string) || 'No description available',
          inputSchema: zodSchema,
          execute: async (params: Record<string, unknown>) => {
            console.log(`Executing MCP tool ${mcpToolObj.name as string} with params:`, params);
            
            try {
              // Connect to MCP server
              const mcpClient = await connectToMCPServer();
              if (!mcpClient) {
                throw new Error('Failed to connect to MCP server');
              }

              // Execute the tool and get updated D2 code
              const { toolResult, d2Code } = await executeMCPToolAndGetD2Code(
                mcpClient,
                mcpToolObj.name as string,
                params,
                diagramRevisionId
              );

              console.log(`${mcpToolObj.name as string} result: ${JSON.stringify(toolResult)}`);

              // Note: No need to close connection as we're using HTTP requests via proxy

              // Return the result with D2 code if available
              const result = {
                success: true,
                toolResult,
                d2Code: d2Code || null,
                message: `Tool ${mcpToolObj.name as string} executed successfully`,
                sequenceId: Date.now()
              };

              console.log(`✅ MCP tool ${mcpToolObj.name as string} executed successfully, sequenceId: ${result.sequenceId}`);
              console.log('D2 Code extracted:', d2Code ? 'Yes' : 'No');
              
              return result;
            } catch (error) {
              console.error(`❌ Error executing MCP tool ${mcpToolObj.name as string}:`, error);
              return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
                message: `Failed to execute tool ${mcpToolObj.name as string}`,
                sequenceId: Date.now()
              };
            }
          },
        });
      });
    } else if (diagramRevisionId) {
      console.log("No MCP tools available for diagram modification");
    } else {
      console.log("No diagram revision ID provided - MCP tools not included");
    }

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

**IMPORTANT**: You are currently working with an existing diagram (Revision ID: ${diagramRevisionId}). 

### Current Diagram D2 Code:
\`\`\`d2
${d2Code || 'No current D2 code available'}
\`\`\`

### When User Asks for Changes to Existing Diagram:
- **DO NOT** generate complete new D2 code
- **DO** use the available MCP tools to modify the existing diagram
- **DO** provide specific instructions on what changes to make
- **DO** use tools like d2_oracle_set, d2_oracle_create, d2_oracle_delete, etc.
- **REFERENCE** the current D2 code above to understand the existing structure

### When User Asks for Completely New Diagram:
- **DO** generate complete new D2 code wrapped in \`\`\`d2 blocks
- **DO** follow all the standard D2 generation guidelines
- **DO** apply proper styling and colors

### Example Response for Diagram Modifications:
Instead of generating new D2 code, provide instructions like:
"To modify the existing diagram, I'll use the available MCP tools to make the requested changes. The diagram will be updated with the new elements while preserving the existing structure."

### Example Response for New Diagrams:
Generate complete D2 code as usual when the user explicitly requests a completely new diagram.`;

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
      ...(Object.keys(tools).length > 0 && { tools }),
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
