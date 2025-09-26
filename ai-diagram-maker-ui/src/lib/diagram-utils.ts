/**
 * Utility functions for diagram processing
 */

/**
 * Helper function to get text content without D2 code blocks
 */
export const getTextWithoutD2Code = (text: string): string => {
  // Remove complete D2 blocks
  let filteredText = text.replace(/```d2\n[\s\S]*?\n```/g, '');
  
  // Remove incomplete D2 blocks (streaming)
  filteredText = filteredText.replace(/```d2\n[\s\S]*$/g, '');
  
  return filteredText.trim();
};

/**
 * Extract D2 code from streaming text up to the last complete line
 */
export const extractStreamingD2Code = (currentText: string): string => {
  if (!currentText) return '';
  
  // Find the last newline in currentText to avoid partial lines during streaming
  const lastNewlineIndex = currentText.lastIndexOf('\n');
  const textUpToLastNewline = lastNewlineIndex >= 0 ? currentText.substring(0, lastNewlineIndex + 1) : '';
  
  // Extract D2 code by finding ```d2 block (complete or incomplete) up to last newline
  const d2Match = textUpToLastNewline.match(/```d2\n([\s\S]*?)(?:\n```|$)/);
  
  return d2Match ? d2Match[1] : '';
};

/**
 * Extract D2 code from complete markdown text
 */
export const extractD2CodeFromMarkdown = (text: string): string | null => {
  const d2CodeMatch = text.match(/```d2\n([\s\S]*?)\n```/);
  return d2CodeMatch ? d2CodeMatch[1] : null;
};

/**
 * Generate a title from user prompt
 */
export const generateDiagramTitle = (userPrompt: string): string => {
  return userPrompt.length > 50 ? 
    userPrompt.substring(0, 47) + '...' : 
    userPrompt || 'AI Generated Diagram';
};

/**
 * Generate a change comment from user prompt
 */
export const generateChangeComment = (userPrompt: string, source: string): string => {
  return userPrompt ? 
    `Changes for: ${userPrompt.length > 100 ? userPrompt.substring(0, 97) + '...' : userPrompt}` :
    `Generated from AI chat (${source})`;
};

/**
 * Check if a message is an auto-fix message
 */
export const isAutoFixMessage = (content: string): boolean => {
  const isAutoFix = content.startsWith('[AUTO_ERROR_FIX]');
  console.log('🔧 RAJA UTILS isAutoFixMessage:', { 
    contentLength: content.length,
    contentPreview: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
    isAutoFix
  });
  return isAutoFix;
};

/**
 * Create an auto-fix error message for the LLM
 */
export const createAutoFixMessage = (errorMessage: string): string => {
  console.log('🔧 RAJA UTILS createAutoFixMessage called:', { 
    errorMessageLength: errorMessage.length,
    errorMessagePreview: errorMessage.substring(0, 200) + (errorMessage.length > 200 ? '...' : '')
  });
  
  const autoFixMessage = `[AUTO_ERROR_FIX] The D2 code you just generated has a compilation error. Please fix it and provide the corrected D2 code.

Error: ${errorMessage}

Please analyze the error and provide a corrected version of the D2 code.`;
  
  console.log('🔧 RAJA UTILS Created auto-fix message:', { 
    messageLength: autoFixMessage.length,
    messagePreview: autoFixMessage.substring(0, 200) + (autoFixMessage.length > 200 ? '...' : '')
  });
  
  return autoFixMessage;
};
