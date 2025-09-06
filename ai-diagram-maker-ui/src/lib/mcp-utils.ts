// Re-export server-side MCP utilities for backward compatibility
export {
  connectToMCPServer,
  listMCPTools,
  executeMCPTool,
  serializeDiagramAndExtractD2Code,
  executeMCPToolAndGetD2Code,
  D2_API_MCP_SERVER_URL,
  type MCPTool,
  type MCPClient
} from '@/lib/server/mcp-server-utils';

import { MCPTool } from '@/lib/server/mcp-server-utils';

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
