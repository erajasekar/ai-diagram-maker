import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import { SYSTEM_PROMPT } from "./system-prompt";

export async function POST(req: Request) {
  try {
    const { messages, mcpTools } = await req.json();

    // Enhance system prompt with MCP tools if available
    let enhancedSystemPrompt = SYSTEM_PROMPT;
    
    if (mcpTools && mcpTools.length > 0) {
      const mcpToolsSection = `

## MCP Tools Available

The following MCP (Model Context Protocol) tools are available for enhanced diagram creation and system analysis:

${mcpTools.map((tool: any) => `### ${tool.name}
${tool.description}
**Input Schema:** \`\`\`json
${JSON.stringify(tool.inputSchema, null, 2)}
\`\`\`

`).join('\n')}

**Note:** These tools can be used to gather additional information, analyze systems, or create more detailed diagrams. When appropriate, suggest using these tools to enhance the diagram creation process.`;
      
      enhancedSystemPrompt += mcpToolsSection;
    }

    const result = await streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      system: enhancedSystemPrompt,
      messages,
      maxTokens: 2000,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to process chat request" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
