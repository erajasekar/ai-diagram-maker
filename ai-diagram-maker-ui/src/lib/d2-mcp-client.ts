/**
 * D2 MCP Client Service
 * 
 * This module provides a reusable MCP client for D2 diagram operations
 * with connection pooling and error handling for optimal performance.
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { config } from '@/lib/config';

interface D2CreateResult {
  content: Array<{
    type: string;
    text: string;
  }>;
}

interface D2ExportResult {
  content: Array<{
    type: string;
    text: string;
  }>;
}

interface D2MCPClientOptions {
  serverUrl?: string;
  clientName?: string;
  clientVersion?: string;
}

/**
 * D2 MCP Client with connection pooling and reuse
 */
class D2MCPClient {
  private client: Client | null = null;
  private transport: StreamableHTTPClientTransport | null = null;
  private isConnecting = false;
  private connectionPromise: Promise<void> | null = null;
  private lastUsed = 0;
  private readonly CONNECTION_TIMEOUT = 30000; // 30 seconds
  private readonly IDLE_TIMEOUT = 300000; // 5 minutes

  constructor(private options: D2MCPClientOptions = {}) {
    // Set up automatic cleanup of idle connections
    this.scheduleIdleCleanup();
  }

  /**
   * Get or create a connected MCP client
   */
  private async getClient(): Promise<Client> {
    this.lastUsed = Date.now();

    // If we have a connected client, return it
    if (this.client && this.transport) {
      return this.client;
    }

    // If we're already connecting, wait for that connection
    if (this.isConnecting && this.connectionPromise) {
      await this.connectionPromise;
      if (this.client) {
        return this.client;
      }
    }

    // Create new connection
    return this.connect();
  }

  /**
   * Connect to the MCP server
   */
  private async connect(): Promise<Client> {
    if (this.isConnecting) {
      throw new Error('Connection already in progress');
    }

    this.isConnecting = true;
    this.connectionPromise = this.performConnection();

    try {
      await this.connectionPromise;
      if (!this.client) {
        throw new Error('Failed to establish connection');
      }
      return this.client;
    } finally {
      this.isConnecting = false;
      this.connectionPromise = null;
    }
  }

  /**
   * Perform the actual connection
   */
  private async performConnection(): Promise<void> {
    try {
      // Clean up any existing connection
      await this.disconnect();

      const serverUrl = this.options.serverUrl || config.d2.mcpServerUrl;
      
      console.log('🔌 Connecting to D2 MCP server:', serverUrl);

      // Create transport
      this.transport = new StreamableHTTPClientTransport(new URL(serverUrl));

      // Create client
      this.client = new Client({
        name: this.options.clientName || "D2-Diagram-Export-Client",
        version: this.options.clientVersion || "1.0.0"
      });

      // Connect with timeout
      const connectPromise = this.client.connect(this.transport);
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), this.CONNECTION_TIMEOUT);
      });

      await Promise.race([connectPromise, timeoutPromise]);
      
      console.log('✅ Successfully connected to D2 MCP server');
      this.lastUsed = Date.now();
    } catch (error) {
      console.error('❌ Failed to connect to D2 MCP server:', error);
      await this.disconnect();
      throw new Error(`Failed to connect to D2 MCP server: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Disconnect from the MCP server
   */
  private async disconnect(): Promise<void> {
    try {
      if (this.client) {
        await this.client.close();
        this.client = null;
      }
      if (this.transport) {
        await this.transport.close();
        this.transport = null;
      }
    } catch (error) {
      console.warn('Warning during disconnect:', error);
    }
  }

  /**
   * Schedule cleanup of idle connections
   */
  private scheduleIdleCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      if (this.client && (now - this.lastUsed) > this.IDLE_TIMEOUT) {
        console.log('🧹 Cleaning up idle D2 MCP connection');
        this.disconnect().catch(console.warn);
      }
    }, 60000); // Check every minute
  }

  /**
   * Create a D2 diagram on the MCP server
   */
  async createDiagram(id: string, d2Code: string): Promise<D2CreateResult> {
    const client = await this.getClient();
    
    try {
      console.log('📝 Creating D2 diagram with ID:', id);
      
      const result = await client.callTool({
        name: 'd2_create',
        arguments: {
          id,
          content: d2Code
        }
      });

      console.log('✅ D2 diagram created successfully');
      return result as D2CreateResult;
    } catch (error) {
      console.error('❌ Failed to create D2 diagram:', error);
      throw new Error(`Failed to create D2 diagram: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Export a D2 diagram to PNG format
   */
  async exportToPng(diagramId: string): Promise<string> {
    const client = await this.getClient();
    
    try {
      console.log('🖼️ Exporting D2 diagram to PNG:', diagramId);
      
      const result = await client.callTool({
        name: 'd2_export',
        arguments: {
          diagramId,
          format: 'png'
        }
      }) as D2ExportResult;

      if (!result.content || !result.content[0] || !result.content[0].text) {
        throw new Error('No PNG data received from MCP server');
      }

      const base64Data = result.content[0].text;
      console.log('✅ D2 diagram exported to PNG successfully');
      
      return base64Data;
    } catch (error) {
      console.error('❌ Failed to export D2 diagram to PNG:', error);
      throw new Error(`Failed to export D2 diagram to PNG: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Create and export a D2 diagram to PNG in one operation
   */
  async createAndExportToPng(d2Code: string, diagramId?: string): Promise<string> {
    const id = diagramId || `diagram-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      // Step 1: Create the diagram
      await this.createDiagram(id, d2Code);
      
      // Step 2: Export to PNG
      const base64Data = await this.exportToPng(id);
      
      return base64Data;
    } catch (error) {
      console.error('❌ Failed to create and export D2 diagram:', error);
      throw error;
    }
  }

  /**
   * Check if the client is connected
   */
  isConnected(): boolean {
    return this.client !== null && this.transport !== null;
  }

  /**
   * Force disconnect (useful for cleanup)
   */
  async forceDisconnect(): Promise<void> {
    await this.disconnect();
  }
}

// Singleton instance for connection reuse
let mcpClientInstance: D2MCPClient | null = null;

/**
 * Get the singleton D2 MCP client instance
 */
export function getD2MCPClient(options?: D2MCPClientOptions): D2MCPClient {
  if (!mcpClientInstance) {
    mcpClientInstance = new D2MCPClient(options);
  }
  return mcpClientInstance;
}

/**
 * Reset the singleton instance (useful for testing)
 */
export function resetD2MCPClient(): void {
  if (mcpClientInstance) {
    mcpClientInstance.forceDisconnect().catch(console.warn);
    mcpClientInstance = null;
  }
}

/**
 * Utility function to create and export a D2 diagram to PNG
 */
export async function exportD2ToPng(d2Code: string, diagramId?: string): Promise<string> {
  const client = getD2MCPClient();
  return client.createAndExportToPng(d2Code, diagramId);
}

/**
 * Utility function to extract base64 PNG data from MCP response
 */
export function extractBase64FromMCPResponse(base64Data: string): Buffer {
  // Remove data URL prefix if present
  const base64Image = base64Data.replace(/^data:image\/png;base64,/, '');
  
  // Convert base64 to buffer
  return Buffer.from(base64Image, 'base64');
}

export type { D2CreateResult, D2ExportResult, D2MCPClientOptions };
