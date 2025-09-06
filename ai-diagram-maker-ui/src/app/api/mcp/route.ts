import { NextRequest, NextResponse } from 'next/server';
import { 
  connectToMCPServer, 
  listMCPTools, 
  executeMCPTool, 
  serializeDiagramAndExtractD2Code, 
  executeMCPToolAndGetD2Code,
  D2_API_MCP_SERVER_URL 
} from '@/lib/server/mcp-server-utils';

/**
 * Handle POST requests for MCP operations
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, ...params } = body;

    // Connect to MCP server
    const mcpClient = await connectToMCPServer();
    if (!mcpClient) {
      return NextResponse.json(
        { error: 'Failed to connect to MCP server' },
        { status: 500 }
      );
    }

    switch (action) {
      case 'listTools': {
        const tools = await listMCPTools(mcpClient);
        return NextResponse.json({ tools });
      }

      case 'callTool': {
        const { toolName, arguments: toolArgs } = params;
        const result = await executeMCPTool(mcpClient, toolName, toolArgs);
        return NextResponse.json({ result });
      }

      case 'serializeDiagram': {
        const { diagramId } = params;
        const d2Code = await serializeDiagramAndExtractD2Code(mcpClient, diagramId);
        return NextResponse.json({ d2Code, fullResult: { content: [{ text: d2Code }] } });
      }

      case 'executeToolAndGetD2Code': {
        const { toolName, arguments: toolArgs, diagramId } = params;
        const { toolResult, d2Code } = await executeMCPToolAndGetD2Code(
          mcpClient, 
          toolName, 
          toolArgs, 
          diagramId
        );
        return NextResponse.json({ toolResult, d2Code });
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('MCP API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * Handle GET requests for health check
 */
export async function GET() {
  try {
    const mcpClient = await connectToMCPServer();
    if (mcpClient) {
      return NextResponse.json({ status: 'connected', serverUrl: D2_API_MCP_SERVER_URL });
    } else {
      return NextResponse.json({ status: 'disconnected', serverUrl: D2_API_MCP_SERVER_URL }, { status: 503 });
    }
  } catch (error) {
    return NextResponse.json(
      { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
