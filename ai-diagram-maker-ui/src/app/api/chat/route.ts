import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages } from "ai";
import { SYSTEM_PROMPT } from "./system-prompt";

export async function POST(req: Request) {
  try {
    const { messages, mcpTools } = await req.json();

    // Log the incoming request
    console.log("=== Chat API Request ===");
    console.log("Messages:", JSON.stringify(messages, null, 2));
    console.log("MCP Tools:", JSON.stringify(mcpTools, null, 2));

    // Validate messages format
    if (!messages || !Array.isArray(messages)) {
      throw new Error("Invalid messages format: expected array");
    }

    // Convert UIMessages to ModelMessages
    const modelMessages = convertToModelMessages(messages);
    console.log("Converted messages:", JSON.stringify(modelMessages, null, 2));

    // Convert MCP tools to AI SDK format if available
    let tools: Record<string, any> = {};
    if (mcpTools && mcpTools.length > 0) {
      tools = mcpTools.reduce((acc: Record<string, any>, tool: any) => {
        acc[tool.name] = {
          type: "function" as const,
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.inputSchema,
          },
        };
        return acc;
      }, {});
      console.log("Converted tools:", JSON.stringify(tools, null, 2));
    }

    // Prepare the request payload
    const requestPayload = {
      model: "claude-3-5-sonnet-20241022",
      system: SYSTEM_PROMPT,
      messages: modelMessages,
      ...(Object.keys(tools).length > 0 && { tools }),
    };

    // Log the full request being sent to LLM
    console.log("=== Full LLM Request ===");
    console.log(JSON.stringify(requestPayload, null, 2));

    const result = await streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      system: SYSTEM_PROMPT,
      messages: modelMessages,
      ...(Object.keys(tools).length > 0 && { tools }),
    });

    console.log("=== LLM Response Started ===");
    return result.toTextStreamResponse();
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
