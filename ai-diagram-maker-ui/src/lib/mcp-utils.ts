// MCP Server Configuration - server-side only now
function getMCPApiUrl(): string {
  // Server-side: construct absolute URL
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  const host = process.env.SERVER_BASE_URL || process.env.NEXT_PUBLIC_SERVER_BASE_URL || 'localhost:3000';
  return `${protocol}://${host}/api/mcp`;
}
export const D2_API_MCP_SERVER_URL = process.env.NEXT_PUBLIC_D2_API_MCP_SERVER_URL || "http://localhost:8080/mcp";

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

// Mock client interface for compatibility
export interface MCPClient {
  connected: boolean;
}

/**
 * Connect to MCP server via proxy API (browser-compatible)
 */
export async function connectToMCPServer(): Promise<MCPClient | null> {
  try {
    console.log('Connecting to MCP server via proxy API...');
    
    // Test connection via proxy API
    const response = await fetch(getMCPApiUrl(), {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    
    if (result.status === 'connected') {
      console.log('✅ Successfully connected to MCP server via proxy!');
      return { connected: true };
    } else {
      throw new Error(`MCP server status: ${result.status}`);
    }
  } catch (error) {
    console.error('❌ Error connecting to MCP server:', error);
    return null;
  }
}

/**
 * List available MCP tools from the server via proxy API
 */
export async function listMCPTools(client: MCPClient): Promise<MCPTool[]> {
  try {
    const response = await fetch(getMCPApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'listTools' }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    const tools = result.tools;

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
 * Execute an MCP tool call via proxy API
 */
export async function executeMCPTool(
  client: MCPClient,
  toolName: string,
  arguments_: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    console.log(`🔧 Executing MCP tool: ${toolName}`);
    console.log('Arguments:', arguments_);
    
    const response = await fetch(getMCPApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'callTool',
        toolName,
        arguments: arguments_
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const result = data.result;
    
    console.log(`✅ Tool ${toolName} executed successfully!`);
    console.log('Result:', result);
    
    return result;
  } catch (error) {
    console.error(`❌ Error executing MCP tool ${toolName}:`, error);
    throw error;
  }
}

/**
 * Serialize a diagram using d2_oracle_serialize and extract D2 code via proxy API
 */
export async function serializeDiagramAndExtractD2Code(
  client: MCPClient,
  diagramId: string
): Promise<string | null> {
  try {
    console.log(`🔧 Serializing diagram: ${diagramId}`);
    
    const response = await fetch(getMCPApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'serializeDiagram',
        diagramId
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    console.log('✅ Diagram serialized successfully!');
    console.log('Result:', data.fullResult);
    
    return data.d2Code;
  } catch (error) {
    console.error(`❌ Error serializing diagram ${diagramId}:`, error);
    throw error;
  }
}

/**
 * Execute MCP tool and then serialize diagram to get updated D2 code via proxy API
 */
export async function executeMCPToolAndGetD2Code(
  client: MCPClient,
  toolName: string,
  arguments_: Record<string, unknown>,
  diagramId: string
): Promise<{ toolResult: Record<string, unknown>; d2Code: string | null }> {
  try {
    const response = await fetch(getMCPApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'executeToolAndGetD2Code',
        toolName,
        arguments: arguments_,
        diagramId
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    return { toolResult: data.toolResult, d2Code: data.d2Code };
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
