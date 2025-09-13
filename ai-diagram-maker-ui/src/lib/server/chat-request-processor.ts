/**
 * Chat Request Processor
 * 
 * Handles processing of chat requests, including message validation,
 * conversion, and system message generation.
 */

import { convertToModelMessages, type ModelMessage } from "ai";
import { stripD2CodeFromMessages } from "@/lib/message-utils";
import { type CustomUIMessage } from "@/types/message-metadata";
import { SYSTEM_PROMPT } from "@/app/api/chat/system-prompt";

export interface ChatRequest {
  messages: CustomUIMessage[];
  diagramRevisionId?: string;
  d2Code?: string;
  workspaceId?: string;
}

export interface ProcessedChatRequest {
  systemMessages: SystemMessage[];
  modelMessages: ModelMessage[];
  originalMessages: CustomUIMessage[];
}

export interface SystemMessage {
  role: 'system';
  content: string;
  providerOptions?: {
    anthropic?: { cacheControl?: { type: string } };
  };
}

/**
 * Chat Request Processor class for handling message processing
 */
export class ChatRequestProcessor {
  private static readonly ANTHROPIC_CACHE_CONTROL = {
    anthropic: { cacheControl: { type: 'ephemeral' } }
  } as const;

  /**
   * Validate the incoming chat request
   */
  public static validateRequest(request: ChatRequest): void {
    if (!request.messages || !Array.isArray(request.messages)) {
      throw new Error("Invalid messages format: expected array");
    }

    if (request.messages.length === 0) {
      throw new Error("Messages array cannot be empty");
    }
  }

  /**
   * Process chat messages for AI consumption
   */
  public static processMessages(messages: CustomUIMessage[]): ModelMessage[] {
    console.log("=== Message Processing ===");
    console.log("Original messages count:", messages.length);
    
    // Convert UIMessages to ModelMessages first
    const convertedMessages = convertToModelMessages(messages);
    
    // Strip d2Code from tool results after conversion to reduce token usage
    const processedMessages = stripD2CodeFromMessages(convertedMessages);
    
    console.log("Processed messages count:", processedMessages.length);
    return processedMessages;
  }

  /**
   * Generate system messages based on request context
   */
  public static generateSystemMessages(
    diagramRevisionId?: string, 
    d2Code?: string
  ): SystemMessage[] {
    const systemMessages: SystemMessage[] = [
      {
        role: 'system' as const,
        content: SYSTEM_PROMPT,
        providerOptions: this.ANTHROPIC_CACHE_CONTROL,
      }
    ];

    // Add diagram modification instructions if working with existing diagram
    if (diagramRevisionId) {
      const diagramModificationInstructions = this.generateDiagramModificationInstructions(d2Code);
      
      systemMessages.push({
        role: 'system' as const,
        content: diagramModificationInstructions,
        // No caching for modification instructions
      });
    }

    return systemMessages;
  }

  /**
   * Generate diagram modification instructions
   */
  private static generateDiagramModificationInstructions(d2Code?: string): string {
    return `
## DIAGRAM MODIFICATION MODE

**IMPORTANT**: You are currently working with an existing diagram. When modifying existing diagrams, you must be selective and only change what the user specifically requested.

### Current Diagram D2 Code:
\`\`\`d2
${d2Code || 'No current D2 code available'}
\`\`\`

### When User Asks for Changes to Existing Diagram:
- **ANALYZE** the current D2 code carefully to understand the existing structure
- **ONLY MODIFY** the specific elements, relationships, or styling that the user requested
- **PRESERVE** all other existing elements, connections, and styling unchanged
- **MAINTAIN** the overall layout and structure unless specifically asked to change it
- **ADD** new elements only where requested, without removing or changing existing ones
- **UPDATE** styling or labels only for the specific elements mentioned by the user

### When User Asks for Completely New Diagram:
- **DO** generate complete new D2 code wrapped in \`\`\`d2 blocks
- **DO** follow all the standard D2 generation guidelines
- **DO** apply proper styling and colors

### Key Principles for Modifications:
1. **Minimal Changes**: Only modify what the user specifically requested
2. **Preserve Context**: Keep all existing relationships and structure intact
3. **Selective Updates**: Target specific nodes, edges, or styling as requested
4. **Incremental Changes**: Build upon existing structure rather than recreating it

### Example: If user says "Add a database connection to the API server"
- Keep all existing nodes, connections, and styling
- Only add the new database node and its connection to the API server
- Don't change colors, positions, or labels of existing elements`;
  }

  /**
   * Process complete chat request
   */
  public static processRequest(request: ChatRequest): ProcessedChatRequest {
    this.validateRequest(request);
    
    const modelMessages = this.processMessages(request.messages);
    const systemMessages = this.generateSystemMessages(
      request.diagramRevisionId, 
      request.d2Code
    );

    return {
      systemMessages,
      modelMessages,
      originalMessages: request.messages,
    };
  }
}
