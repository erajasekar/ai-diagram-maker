import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages, tool, stepCountIs, type Tool } from "ai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./system-prompt";
import { connectToMCPServer, executeMCPToolAndGetD2Code } from "@/lib/mcp-utils";

export async function POST(req: Request) {
  try {
    const { messages, mcpTools, diagramId } = await req.json();
    
    // Log the incoming request
    console.log("=== Chat API Request ===");
    console.log("Messages:", JSON.stringify(messages, null, 2));
    console.log("MCP Tools:", JSON.stringify(mcpTools, null, 2));
    console.log("MCP Tools type:", typeof mcpTools);
    console.log("MCP Tools is array:", Array.isArray(mcpTools));
    console.log("MCP Tools length:", mcpTools?.length || 0);
    console.log("Diagram ID:", diagramId);

    // Validate messages format
    if (!messages || !Array.isArray(messages)) {
      throw new Error("Invalid messages format: expected array");
    }

    // Convert UIMessages to ModelMessages
    const modelMessages = convertToModelMessages(messages);
    console.log("Converted messages:", JSON.stringify(modelMessages, null, 2));

    // Convert MCP tools to AI SDK format only when diagramId is present
    const tools: Record<string, Tool> = {};
    if (diagramId && mcpTools && Array.isArray(mcpTools) && mcpTools.length > 0) {
      console.log("Processing MCP tools for diagram modification...");
      mcpTools.forEach((mcpTool: Record<string, unknown>) => {
        // Convert MCP inputSchema to Zod schema
        let zodSchema: z.ZodSchema = z.object({});
        
        if (mcpTool.inputSchema && typeof mcpTool.inputSchema === 'object' && 'properties' in mcpTool.inputSchema) {
          const schemaProperties: Record<string, z.ZodSchema> = {};
          
          Object.entries((mcpTool.inputSchema as Record<string, unknown>).properties as Record<string, unknown>).forEach(([key, prop]) => {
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
        
        // Create tool using AI SDK tool helper
        tools[mcpTool.name as string] = tool({
          name: mcpTool.name as string,
          description: (mcpTool.description as string) || 'No description available',
          inputSchema: zodSchema,
          execute: async (params: Record<string, unknown>) => {
            console.log(`Executing MCP tool ${mcpTool.name as string} with params:`, params);
            
            try {
              // Connect to MCP server
              const mcpClient = await connectToMCPServer();
              if (!mcpClient) {
                throw new Error('Failed to connect to MCP server');
              }

              // Execute the tool and get updated D2 code
              const { toolResult, d2Code } = await executeMCPToolAndGetD2Code(
                mcpClient,
                mcpTool.name as string,
                params,
                diagramId
              );

              // Close the MCP client connection
              await mcpClient.close();

              // Return the result with D2 code if available
              const result = {
                success: true,
                toolResult,
                d2Code: d2Code || null,
                message: `Tool ${mcpTool.name as string} executed successfully`
              };

              console.log(`✅ MCP tool ${mcpTool.name as string} executed successfully`);
              console.log('D2 Code extracted:', d2Code ? 'Yes' : 'No');
              
              return result;
            } catch (error) {
              console.error(`❌ Error executing MCP tool ${mcpTool.name as string}:`, error);
              return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
                message: `Failed to execute tool ${mcpTool.name as string}`
              };
            }
          },
        });
      });
      console.log("Converted tools:", JSON.stringify(tools, null, 2));
    } else if (diagramId) {
      console.log("No MCP tools available for diagram modification");
    } else {
      console.log("No diagram ID provided - MCP tools not included");
    }

    // Modify system prompt based on whether we have a diagram ID
    let systemPrompt = SYSTEM_PROMPT;
    if (diagramId) {
      const diagramModificationInstructions = `

## DIAGRAM MODIFICATION MODE

**IMPORTANT**: You are currently working with an existing diagram (ID: ${diagramId}). 

### When User Asks for Changes to Existing Diagram:
- **DO NOT** generate complete new D2 code
- **DO** use the available MCP tools to modify the existing diagram
- **DO** provide specific instructions on what changes to make
- **DO** use tools like d2_oracle_set, d2_oracle_create, d2_oracle_delete, etc.

### When User Asks for Completely New Diagram:
- **DO** generate complete new D2 code wrapped in \`\`\`d2 blocks
- **DO** follow all the standard D2 generation guidelines
- **DO** apply proper styling and colors

### Example Response for Diagram Modifications:
Instead of generating new D2 code, provide instructions like:
"To modify the existing diagram, I'll use the available MCP tools to make the requested changes. The diagram will be updated with the new elements while preserving the existing structure."

### Example Response for New Diagrams:
Generate complete D2 code as usual when the user explicitly requests a completely new diagram.`;

      systemPrompt += diagramModificationInstructions;
    }

    // Log diagram ID and system prompt
    console.log("=== System Configuration ===");
    console.log("Diagram ID:", diagramId || "None");
    console.log("System Prompt Length:", systemPrompt.length);
    console.log("System Prompt Preview:", systemPrompt.substring(0, 500) + "...");

    
    const result = await streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      stopWhen: stepCountIs(10),
      system: systemPrompt,
      messages: modelMessages,
      ...(Object.keys(tools).length > 0 && { tools }),
    });

    console.log("=== LLM Response Started ===");
    return result.toUIMessageStreamResponse();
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
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
