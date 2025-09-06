import { NextRequest, NextResponse } from 'next/server';
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// MCP Server Configuration
const D2_API_MCP_SERVER_URL = process.env.NEXT_PUBLIC_D2_API_MCP_SERVER_URL || "http://localhost:8080/mcp";

// Cache for MCP client connection
let mcpClient: Client | null = null;
let mcpTransport: StreamableHTTPClientTransport | null = null;

/**
 * Connect to MCP server (server-side only)
 */
async function connectToMCPServer(): Promise<Client | null> {
  if (mcpClient) {
    return mcpClient;
  }

  try {
    console.log(`Connecting to MCP server at ${D2_API_MCP_SERVER_URL}...`);
    
    // Create the transport
    mcpTransport = new StreamableHTTPClientTransport(
      new URL(D2_API_MCP_SERVER_URL)
    );

    // Create the client
    mcpClient = new Client({
      name: "AI-Diagram-Maker-Server",
      version: "1.0.0"
    });

    // Connect to the transport
    await mcpClient.connect(mcpTransport);
    console.log('✅ Successfully connected to MCP server!');
    
    return mcpClient;
  } catch (error) {
    console.error('❌ Error connecting to MCP server:', error);
    mcpClient = null;
    mcpTransport = null;
    return null;
  }
}

/**
 * Handle POST requests for MCP operations
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, ...params } = body;

    // Connect to MCP server
    const client = await connectToMCPServer();
    if (!client) {
      return NextResponse.json(
        { error: 'Failed to connect to MCP server' },
        { status: 500 }
      );
    }

    switch (action) {
      case 'listTools': {
        const result = await client.listTools({});
        const tools = result.tools.map(tool => ({
          name: tool.name,
          description: tool.description || 'No description available',
          inputSchema: tool.inputSchema || {}
        }));
        
        return NextResponse.json({ tools });
      }

      case 'callTool': {
        const { toolName, arguments: toolArgs } = params;
        const result = await client.callTool({
          name: toolName,
          arguments: toolArgs
        });
        
        return NextResponse.json({ result });
      }

      case 'serializeDiagram': {
        const { diagramId } = params;
        const result = await client.callTool({
          name: 'd2_oracle_serialize',
          arguments: {
            diagram_id: diagramId
          }
        });
        
        // Extract D2 code from the response
        const content = result.content as Array<{ text: string }>;
        const d2Code = content && content[0]?.text ? content[0].text : null;
        
        return NextResponse.json({ d2Code, fullResult: result });
      }

      case 'executeToolAndGetD2Code': {
        const { toolName, arguments: toolArgs, diagramId } = params;
        
        // Execute the requested tool
        const toolResult = await client.callTool({
          name: toolName,
          arguments: toolArgs
        });
        
        // Always serialize the diagram after tool execution to get updated D2 code
        const serializeResult = await client.callTool({
          name: 'd2_oracle_serialize',
          arguments: {
            diagram_id: diagramId
          }
        });
        
        const content = serializeResult.content as Array<{ text: string }>;
        const d2Code = content && content[0]?.text ? content[0].text : null;
        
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
    const client = await connectToMCPServer();
    if (client) {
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
