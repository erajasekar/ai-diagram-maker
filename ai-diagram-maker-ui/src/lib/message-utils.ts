/**
 * Utility functions for processing chat messages and reducing prompt size
 */

/**
 * Removes d2Code from tool results in message parts to reduce token usage
 * @param messages Array of UI messages
 * @returns Array of messages with d2Code stripped from tool results
 */
export function stripD2CodeFromMessages(messages: any[]): any[] {
  return messages.map(message => {
    if (!message.parts || !Array.isArray(message.parts)) {
      return message;
    }

    const processedParts = message.parts.map((part: any) => {
      // Check if this is a tool-result part
      if (part.type === 'tool-result' && part.output && typeof part.output === 'object') {
        // Create a deep copy to avoid mutating the original
        const processedPart = { ...part };
        const processedOutput = { ...part.output };
        
        // Remove d2Code from the output if it exists
        if ('d2Code' in processedOutput) {
          delete processedOutput.d2Code;
        }
        
        // Also check if there's a nested value object with d2Code
        if (processedOutput.value && typeof processedOutput.value === 'object' && 'd2Code' in processedOutput.value) {
          processedOutput.value = { ...processedOutput.value };
          delete processedOutput.value.d2Code;
        }
        
        processedPart.output = processedOutput;
        return processedPart;
      }
      
      return part;
    });

    return {
      ...message,
      parts: processedParts
    };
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
