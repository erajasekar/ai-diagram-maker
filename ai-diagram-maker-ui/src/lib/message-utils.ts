/**
 * Utility functions for processing chat messages and reducing prompt size
 */

import type { ModelMessage, ToolResultPart } from 'ai';

// Type for manipulating tool output (allows d2Code removal)
interface MutableToolOutput {
  d2Code?: string;
  value?: {
    d2Code?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Removes d2Code from tool results in message parts to reduce token usage
 * Should be called AFTER convertToModelMessages() to ensure consistent message format
 * @param messages Array of model messages (after AI SDK conversion)
 * @returns Array of messages with d2Code stripped from tool results
 */
export function stripD2CodeFromMessages(messages: ModelMessage[]): ModelMessage[] {
  return messages.map(message => {
    // After convertToModelMessages, tool messages have content array (AI SDK format)
    if (message.role === 'tool' && message.content && Array.isArray(message.content)) {
      const processedContent = message.content.map((item: ToolResultPart) => {
        if (item.type === 'tool-result' && item.output && typeof item.output === 'object') {
          const processedItem = { ...item };
          const processedOutput = { ...item.output } as MutableToolOutput;
          
          // Remove d2Code from direct output
          if ('d2Code' in processedOutput) {
            console.log("Removing d2Code from tool result (direct)");
            delete processedOutput.d2Code;
          }
          
          // Remove d2Code from nested value
          if (processedOutput.value && typeof processedOutput.value === 'object' && 'd2Code' in processedOutput.value) {
            console.log("Removing d2Code from tool result (nested value)");
            processedOutput.value = { ...processedOutput.value };
            delete processedOutput.value.d2Code;
          }
          
          processedItem.output = processedOutput as typeof item.output;
          return processedItem;
        }
        
        return item;
      });
      
      return {
        ...message,
        content: processedContent
      };
    }
    
    return message;
  });
}
