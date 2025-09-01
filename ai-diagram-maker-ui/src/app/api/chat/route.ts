import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages, tool } from "ai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./system-prompt";

export async function POST(req: Request) {
  try {
    const { messages, mcpTools } = await req.json();
    
    // Log the incoming request
    console.log("=== Chat API Request ===");
    console.log("Messages:", JSON.stringify(messages, null, 2));
    console.log("MCP Tools:", JSON.stringify(mcpTools, null, 2));
    console.log("MCP Tools type:", typeof mcpTools);
    console.log("MCP Tools is array:", Array.isArray(mcpTools));
    console.log("MCP Tools length:", mcpTools?.length || 0);

    // Validate messages format
    if (!messages || !Array.isArray(messages)) {
      throw new Error("Invalid messages format: expected array");
    }

    // Convert UIMessages to ModelMessages
    const modelMessages = convertToModelMessages(messages);
    console.log("Converted messages:", JSON.stringify(modelMessages, null, 2));

    // Convert MCP tools to AI SDK format if available
    let tools: Record<string, any> = {};
    if (mcpTools && Array.isArray(mcpTools) && mcpTools.length > 0) {
      console.log("Processing MCP tools...");
      mcpTools.forEach((mcpTool: any) => {
        // Convert MCP inputSchema to Zod schema
        let zodSchema: any = z.object({});
        
        if (mcpTool.inputSchema && mcpTool.inputSchema.properties) {
          const schemaProperties: Record<string, any> = {};
          
          Object.entries(mcpTool.inputSchema.properties).forEach(([key, prop]: [string, any]) => {
            if (prop.type === 'string') {
              schemaProperties[key] = z.string().describe(prop.description || '');
            } else if (prop.type === 'number' || prop.type === 'integer') {
              schemaProperties[key] = z.number().describe(prop.description || '');
            } else if (prop.type === 'boolean') {
              schemaProperties[key] = z.boolean().describe(prop.description || '');
            } else if (prop.type === 'array') {
              schemaProperties[key] = z.array(z.string()).describe(prop.description || '');
            } else {
              schemaProperties[key] = z.string().describe(prop.description || '');
            }
          });
          
          zodSchema = z.object(schemaProperties);
        }
        
        // Create tool using AI SDK tool helper
        tools[mcpTool.name] = tool({
          name: mcpTool.name,
          description: mcpTool.description || 'No description available',
          inputSchema: zodSchema,
          execute: async (params: any) => {
            // This is a placeholder - in a real implementation, you'd call the MCP tool
            console.log(`Executing MCP tool ${mcpTool.name} with params:`, params);
            return { result: `Tool ${mcpTool.name} executed with params: ${JSON.stringify(params)}` };
          },
        });
      });
      console.log("Converted tools:", JSON.stringify(tools, null, 2));
    } else {
      console.log("No MCP tools available or invalid format");
    }

    
    const result = await streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      system: SYSTEM_PROMPT,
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
