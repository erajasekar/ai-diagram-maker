import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// MCP Server Configuration - server-side only
export const D2_API_MCP_SERVER_URL = process.env.NEXT_PUBLIC_D2_API_MCP_SERVER_URL || "http://localhost:8080/mcp";

// Cache for MCP client connection
let mcpClient: Client | null = null;
let mcpTransport: StreamableHTTPClientTransport | null = null;

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

// Real MCP client interface
export interface MCPClient {
  connected: boolean;
  client: Client;
}

/**
 * Connect to MCP server directly (server-side only)
 */
export async function connectToMCPServer(): Promise<MCPClient | null> {
  if (mcpClient) {
    return { connected: true, client: mcpClient };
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
    
    return { connected: true, client: mcpClient };
  } catch (error) {
    console.error('❌ Error connecting to MCP server:', error);
    mcpClient = null;
    mcpTransport = null;
    return null;
  }
}

/**
 * List available MCP tools from the server directly
 */
export async function listMCPTools(client: MCPClient): Promise<MCPTool[]> {
  try {
    const result = await client.client.listTools({});
    const tools = result.tools.map(tool => ({
      name: tool.name,
      description: tool.description || 'No description available',
      inputSchema: tool.inputSchema || {}
    }));

    console.log(`📋 Available MCP tools: ${tools.length}`);
    
    if (tools && tools.length > 0) {
      return tools;
    } else {
      console.log('No tools found on the MCP server.');
      return [];
    }
  } catch (error) {
    console.error('Error listing MCP tools:', error);
    return [];
  }
}

/**
 * Execute an MCP tool call directly
 */
export async function executeMCPTool(
  client: MCPClient,
  toolName: string,
  arguments_: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    console.log(`🔧 Executing MCP tool: ${toolName}`);
    console.log('Arguments:', arguments_);
    
    const result = await client.client.callTool({
      name: toolName,
      arguments: arguments_
    });
    
    console.log(`✅ Tool ${toolName} executed successfully!`);
    console.log('Result:', result);
    
    return result;
  } catch (error) {
    console.error(`❌ Error executing MCP tool ${toolName}:`, error);
    throw error;
  }
}

/**
 * Serialize a diagram using d2_oracle_serialize and extract D2 code directly
 */
export async function serializeDiagramAndExtractD2Code(
  client: MCPClient,
  diagramId: string
): Promise<string | null> {
  try {
    console.log(`🔧 Serializing diagram: ${diagramId}`);
    
    const result = await client.client.callTool({
      name: 'd2_oracle_serialize',
      arguments: {
        diagram_id: diagramId
      }
    });
    
    // Extract D2 code from the response
    const content = result.content as Array<{ text: string }>;
    const d2Code = content && content[0]?.text ? content[0].text : null;
    
    console.log('✅ Diagram serialized successfully!');
    console.log('Result:', result);
    
    return d2Code;
  } catch (error) {
    console.error(`❌ Error serializing diagram ${diagramId}:`, error);
    throw error;
  }
}

/**
 * Execute MCP tool and then serialize diagram to get updated D2 code directly
 */
export async function executeMCPToolAndGetD2Code(
  client: MCPClient,
  toolName: string,
  arguments_: Record<string, unknown>,
  diagramId: string
): Promise<{ toolResult: Record<string, unknown>; d2Code: string | null }> {
  try {
    // Execute the requested tool
    const toolResult = await client.client.callTool({
      name: toolName,
      arguments: arguments_
    });
    
    // Always serialize the diagram after tool execution to get updated D2 code
    const serializeResult = await client.client.callTool({
      name: 'd2_oracle_serialize',
      arguments: {
        diagram_id: diagramId
      }
    });
    
    const content = serializeResult.content as Array<{ text: string }>;
    const d2Code = content && content[0]?.text ? content[0].text : null;
    
    return { toolResult, d2Code };
  } catch (error) {
    console.error('Error in executeMCPToolAndGetD2Code:', error);
    throw error;
  }
}

/**
 * Load cached MCP tools from localStorage
 */
export function loadCachedMCPTools(): MCPTool[] {
  try {
    const cachedTools = localStorage.getItem('mcpTools');
    if (cachedTools) {
      const tools = JSON.parse(cachedTools);
      console.log('Loaded cached MCP tools from localStorage');
      return tools;
    }
  } catch (parseError) {
    console.error('Failed to parse cached MCP tools:', parseError);
  }
  return [];
}

/**
 * Save MCP tools to localStorage
 */
export function saveMCPToolsToCache(tools: MCPTool[]): void {
  try {
    localStorage.setItem('mcpTools', JSON.stringify(tools));
    console.log('Saved MCP tools to localStorage');
  } catch (error) {
    console.error('Failed to save MCP tools to localStorage:', error);
  }
}
