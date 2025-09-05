import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// MCP Server Configuration
export const D2_API_MCP_SERVER_URL = process.env.NEXT_PUBLIC_D2_API_MCP_SERVER_URL || "http://localhost:8080/mcp";

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface MCPClientConfig {
  name: string;
  version: string;
  [key: string]: unknown;
}

/**
 * Connect to MCP server and return client instance
 */
export async function connectToMCPServer(config: MCPClientConfig = {
  name: "AI-Diagram-Maker-Client",
  version: "1.0.0"
}): Promise<Client | null> {
  let client: Client | null = null;
  let transport: StreamableHTTPClientTransport | null = null;

  try {
    console.log(`Connecting to MCP server at ${D2_API_MCP_SERVER_URL}...`);
    
    // Create the transport
    transport = new StreamableHTTPClientTransport(
      new URL(D2_API_MCP_SERVER_URL)
    );

    // Create the client
    client = new Client(config);

    // Connect to the transport
    await client.connect(transport);
    console.log('✅ Successfully connected to MCP server!');
    
    return client;
  } catch (error) {
    console.error('❌ Error connecting to MCP server:', error);
    return null;
  } finally {
    // Don't close the client here - we want to keep the connection open
    // Only close transport if connection failed
    if (!client && transport) {
      try {
        await transport.close();
      } catch (closeError) {
        console.error('Error closing transport:', closeError);
      }
    }
  }
}

/**
 * List available MCP tools from the server
 */
export async function listMCPTools(client: Client): Promise<MCPTool[]> {
  try {
    const result = await client.listTools({});
    const tools = result.tools;

    console.log(`\n📋 Available MCP tools: ${tools.length}`);
    
    if (tools && tools.length > 0) {
      const toolList: MCPTool[] = tools.map(tool => ({
        name: tool.name,
        description: tool.description || 'No description available',
        inputSchema: tool.inputSchema || {}
      }));
      
      return toolList;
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
 * Execute an MCP tool call
 */
export async function executeMCPTool(
  client: Client,
  toolName: string,
  arguments_: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    console.log(`🔧 Executing MCP tool: ${toolName}`);
    console.log('Arguments:', arguments_);
    
    const result = await client.callTool({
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
 * Serialize a diagram using d2_oracle_serialize and extract D2 code
 */
export async function serializeDiagramAndExtractD2Code(
  client: Client,
  diagramId: string
): Promise<string | null> {
  try {
    console.log(`🔧 Serializing diagram: ${diagramId}`);
    
    const serializeResult = await client.callTool({
      name: 'd2_oracle_serialize',
      arguments: {
        diagram_id: diagramId
      }
    });
    
    console.log('✅ Diagram serialized successfully!');
    console.log('Result:', serializeResult);
    
    // Extract D2 code from the response
    const content = serializeResult.content as Array<{ text: string }>;
    if (content && content[0]?.text) {
      const d2Code = content[0].text;
      return d2Code;
    } else {
      console.warn('No D2 code found in serialize result');
      return null;
    }
  } catch (error) {
    console.error(`❌ Error serializing diagram ${diagramId}:`, error);
    throw error;
  }
}

/**
 * Execute MCP tool and then serialize diagram to get updated D2 code
 */
export async function executeMCPToolAndGetD2Code(
  client: Client,
  toolName: string,
  arguments_: Record<string, unknown>,
  diagramId: string
): Promise<{ toolResult: Record<string, unknown>; d2Code: string | null }> {
  try {
    // Execute the requested tool
    const toolResult = await executeMCPTool(client, toolName, arguments_);
    
    // Always serialize the diagram after tool execution to get updated D2 code
    const d2Code = await serializeDiagramAndExtractD2Code(client, diagramId);
    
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
