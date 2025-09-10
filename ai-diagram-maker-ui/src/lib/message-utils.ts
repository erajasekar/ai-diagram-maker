/**
 * Utility functions for processing chat messages and reducing prompt size
 */

/**
 * Removes d2Code from tool results in message parts to reduce token usage
 * Should be called AFTER convertToModelMessages() to ensure consistent message format
 * @param messages Array of model messages (after AI SDK conversion)
 * @returns Array of messages with d2Code stripped from tool results
 */
export function stripD2CodeFromMessages(messages: any[]): any[] {
  return messages.map(message => {
    // After convertToModelMessages, tool messages have content array (AI SDK format)
    if (message.role === 'tool' && message.content && Array.isArray(message.content)) {
      const processedContent = message.content.map((item: any) => {
        if (item.type === 'tool-result' && item.output && typeof item.output === 'object') {
          const processedItem = { ...item };
          const processedOutput = { ...item.output };
          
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
          
          processedItem.output = processedOutput;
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

/**
 * Extracts the current d2Code from the latest successful tool result
 * @param messages Array of UI messages
 * @returns The most recent d2Code from tool results, or empty string if none found
 */
export function extractCurrentD2Code(messages: any[]): string {
  // Iterate through messages in reverse order to find the most recent d2Code
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (!message.parts || !Array.isArray(message.parts)) continue;

    // Look for tool-result parts with d2Code
    for (const part of message.parts) {
      if (part.type === 'tool-result' && part.output && typeof part.output === 'object') {
        // Check direct d2Code property
        if (part.output.d2Code && typeof part.output.d2Code === 'string') {
          return part.output.d2Code;
        }
        
        // Check nested value.d2Code property
        if (part.output.value && typeof part.output.value === 'object' && 
            part.output.value.d2Code && typeof part.output.value.d2Code === 'string') {
          return part.output.value.d2Code;
        }
      }
    }
  }
  
  return '';
}
