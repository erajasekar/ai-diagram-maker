/**
 * Chat Request Processor
 * 
 * Handles processing of chat requests, including message validation,
 * conversion, and system message generation.
 */

import { convertToModelMessages, type ModelMessage } from "ai";
import { stripD2CodeFromMessages } from "@/lib/message-utils";
import { getDiagramTypeInstructions } from "@/lib/server/diagram-type-instructions";
import { type CustomUIMessage } from "@/types/message-metadata";
import { getD2LanguageInstructions } from "@/config/d2-language-instructions";
import { DIAGRAM_SYSTEM_PROMPT } from "@/config/diagram-system-prompt";
import { PLAN_SYSTEM_PROMPT } from "@/config/plan-system-prompt";
import { GENERATE_SYSTEM_PROMPT } from "@/config/generate-system-prompt";
import { config } from "@/lib/config";
import { getThemeById } from "@/config/color-themes";
import { type InteractionMode } from "@/lib/diagram-types";
import { parsePlanSections } from "@/lib/plan-utils";

export interface ChatRequest {
  messages: CustomUIMessage[];
  diagramId?: string;
  d2Code?: string;
  workspaceId?: string;
  colorTheme?: string;
  colorMode?: 'light' | 'dark';
  /** When set (and not "auto"), the last user message is enhanced with diagram-type instructions. */
  diagramType?: string;
  /**
   * When true, the server may return a streamed canned D2 response for an exact welcome-card prompt (no LLM, no credits).
   * Must only be set from trusted UI for catalog prompt strings; unknown prompts fall through to the normal LLM path.
   */
  returnPredefinedDiagramCode?: boolean;
  /** When set with `returnPredefinedDiagramCode`, resolves canned D2 by catalog card id (avoids fragile exact prompt matching). */
  welcomePromptCardId?: string;
  /** Interaction mode: 'plan' uses lightweight prompt (no D2 instructions), 'generate' uses full D2 instructions. */
  interactionMode?: InteractionMode;
  /** Plan content to include as context when generating a diagram from a plan. */
  planContent?: string;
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
   * Check if LLM caching is enabled via environment variable
   * Default: false (caching disabled due to inaccurate cost calculation)
   */
  private static isCachingEnabled(): boolean {
    return config.features.llmCachingEnabled;
  }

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
   * Generate system messages based on request context and interaction mode
   */
  public static generateSystemMessages(
    diagramId?: string,
    d2Code?: string,
    colorTheme?: string,
    colorMode?: 'light' | 'dark',
    interactionMode?: InteractionMode,
    planContent?: string
  ): SystemMessage[] {
    const cachingEnabled = this.isCachingEnabled();
    const cacheOptions = cachingEnabled ? this.ANTHROPIC_CACHE_CONTROL : undefined;

    // Plan mode: lightweight prompt only, no D2 language instructions
    if (interactionMode === 'plan') {
      console.log("=== Plan Mode: Using lightweight system prompt (no D2 instructions) ===");
      return [
        {
          role: 'system' as const,
          content: PLAN_SYSTEM_PROMPT,
          providerOptions: cacheOptions,
        }
      ];
    }

    // Edit mode (existing diagram): use original prompt + D2 instructions + modification context
    if (diagramId) {
      console.log("=== Edit Mode: Using diagram system prompt with modification instructions ===");
      const theme = getThemeById(colorTheme ?? config.features.defaultColorTheme);
      const palette = theme[colorMode ?? 'light'];
      const d2Instructions = getD2LanguageInstructions(palette);

      const systemMessages: SystemMessage[] = [
        {
          role: 'system' as const,
          content: DIAGRAM_SYSTEM_PROMPT,
          providerOptions: cacheOptions,
        },
        {
          role: 'system' as const,
          content: d2Instructions,
          providerOptions: cacheOptions,
        }
      ];

      console.log("Diagram ID:", diagramId);
      console.log("D2 Code length:", d2Code?.length || 0);
      console.log("Adding modification instructions to system messages");
      
      systemMessages.push({
        role: 'system' as const,
        content: this.generateDiagramModificationInstructions(d2Code),
      });

      return systemMessages;
    }

    // Generate mode (new diagram or generate-from-plan): no clarifying questions
    console.log("=== Generate Mode: Using generate system prompt with D2 instructions ===");
    const theme = getThemeById(colorTheme ?? config.features.defaultColorTheme);
    const palette = theme[colorMode ?? 'light'];
    const d2Instructions = getD2LanguageInstructions(palette);

    const systemMessages: SystemMessage[] = [
      {
        role: 'system' as const,
        content: GENERATE_SYSTEM_PROMPT,
        providerOptions: cacheOptions,
      },
      {
        role: 'system' as const,
        content: d2Instructions,
        providerOptions: cacheOptions,
      }
    ];

    // Include plan content as context when generating from a plan
    if (planContent) {
      console.log("Plan content provided as context, length:", planContent.length);
      systemMessages.push({
        role: 'system' as const,
        content: this.generatePlanContextInstructions(planContent),
      });
    }

    return systemMessages;
  }

  /**
   * Generate plan context instructions for generate-from-plan mode.
   * Parses the synthesized plan format (Diagram Type / Content / Diagramming Instructions)
   * and structures each section clearly for the generation prompt.
   */
  private static generatePlanContextInstructions(planContent: string): string {
    const { diagramType, content, systemInstructions, structurePreview } = parsePlanSections(planContent);

    // New three-section format
    if (content) {
      const parts: string[] = [
        `## DIAGRAM PLAN CONTEXT`,
        ``,
        `The user has reviewed and approved the following plan. Generate a D2 diagram that follows it closely.`,
      ];

      if (diagramType) {
        parts.push(``, `### Diagram Type`, diagramType);
      }

      parts.push(``, `### Content`, content);

      if (structurePreview) {
        parts.push(
          ``,
          `### Structure Preview (Node Inventory)`,
          `The following ASCII diagram defines what nodes exist and how they connect:`,
          `\`\`\``,
          structurePreview,
          `\`\`\``
        );
      }

      if (systemInstructions) {
        parts.push(``, `### Diagramming Instructions`, systemInstructions);
      }

      parts.push(
        ``,
        `### Generation Rules`,
        `- Use the Structure Preview as the definitive source for node names, count, and connections — do NOT add nodes beyond what it shows`,
        `- Use the Diagramming Instructions for visual organization — implement the Visual Groups as D2 containers; this is what makes diagrams readable and is separate from the topology shown in the Structure Preview`,
        `- Use the Overview and Key Flows for semantic context on what nodes mean and how paths work`,
        `- IMPORTANT: A flat diagram with no containers is almost always worse than a grouped one. Always use D2 containers to implement the Visual Groups from the Diagramming Instructions.`,
        `- Apply appropriate D2 styling as specified in the D2 language instructions`
      );

      return parts.join(`\n`);
    }

    // Fallback: legacy plan format — pass as-is
    return `## DIAGRAM PLAN CONTEXT

The user has created and approved the following plan. Generate a D2 diagram that follows this plan closely.

### Plan:
${planContent}

### Instructions:
- Include ALL components listed in the plan
- Represent ALL relationships described in the plan
- Follow the layout guidance from the plan
- Apply appropriate D2 styling and colors as specified in the D2 language instructions`;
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

### RESPONSE FORMAT REQUIREMENTS:
**CRITICAL**: Always provide both explanation AND code, even when modifying existing diagrams:

1. **EXPLAIN** what changes you're making and why
2. **DESCRIBE** how the modifications enhance or update the diagram
3. **PROVIDE** the complete updated D2 code wrapped in \`\`\`d2 blocks
4. **CLARIFY** what elements were preserved vs what was changed

### When User Asks for Changes to Existing Diagram:
- **ANALYZE** the current D2 code carefully to understand the existing structure
- **EXPLAIN** your analysis and planned changes before providing the code
- **ONLY MODIFY** the specific elements, relationships, or styling that the user requested
- **PRESERVE** all other existing elements, connections, and styling unchanged
- **MAINTAIN** the overall layout and structure unless specifically asked to change it
- **ADD** new elements only where requested, without removing or changing existing ones
- **UPDATE** styling or labels only for the specific elements mentioned by the user
- **DESCRIBE** the changes you made after providing the updated code

### When User Asks for Completely New Diagram:
- **DO** generate complete new D2 code wrapped in \`\`\`d2 blocks
- **DO** follow all the standard D2 generation guidelines
- **DO** apply proper styling and colors
- **EXPLAIN** the overall approach and design decisions

### Key Principles for Modifications:
1. **Always Explain**: Provide clear explanations before and after code changes
2. **Minimal Changes**: Only modify what the user specifically requested
3. **Preserve Context**: Keep all existing relationships and structure intact
4. **Selective Updates**: Target specific nodes, edges, or styling as requested
5. **Incremental Changes**: Build upon existing structure rather than recreating it
6. **Clear Communication**: Describe what changed and what stayed the same

### Example Response Format:
"I'll add a database connection to your existing API server. Looking at your current diagram, I can see [analysis of current structure]. I'll add a new database node and connect it to the API server while preserving all your existing components and styling.

\`\`\`d2
[updated D2 code here]
\`\`\`

The changes I made:
- Added a new database node with appropriate cylinder shape and styling
- Connected it to the existing API server with a labeled connection
- Preserved all existing nodes, connections, and styling unchanged"

**NEVER provide D2 code without explanatory text, even for small modifications.**`;
  }

  /**
   * Process complete chat request
   */
  public static processRequest(request: ChatRequest): ProcessedChatRequest {
    this.validateRequest(request);

    let modelMessages = this.processMessages(request.messages);

    if (request.diagramType && request.diagramType !== 'auto') {
      modelMessages = this.enhanceLastUserMessageWithDiagramType(
        modelMessages,
        request.diagramType
      );
    }

    const systemMessages = this.generateSystemMessages(
      request.diagramId,
      request.d2Code,
      request.colorTheme,
      request.colorMode,
      request.interactionMode,
      request.planContent
    );

    return {
      systemMessages,
      modelMessages,
      originalMessages: request.messages,
    };
  }

  /**
   * Append diagram-type instruction to the last user message.
   * Follows the same pattern as v1/v2 generate API (enhancePromptWithDiagramType).
   */
  private static enhanceLastUserMessageWithDiagramType(
    messages: ModelMessage[],
    diagramType: string
  ): ModelMessage[] {
    const instruction = `\n\nDIAGRAM TYPE: ${getDiagramTypeInstructions(diagramType)}`;
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex < 0) return messages;

    const msg = messages[lastUserIndex] as Extract<ModelMessage, { role: 'user' }>;
    const content = msg.content;
    const updatedContent: typeof content =
      typeof content === 'string'
        ? content + instruction
        : [...content, { type: 'text' as const, text: instruction }];

    const out = [...messages];
    out[lastUserIndex] = { ...msg, content: updatedContent };
    return out;
  }
}
