import { readFileSync } from 'fs';
import { join } from 'path';

// Cache for the system prompt to avoid reading the file multiple times
let cachedSystemPrompt: string | null = null;

/**
 * Loads the system prompt from the markdown file.
 * Uses caching to ensure the file is only read once during the application lifecycle.
 * 
 * @returns The system prompt content as a string
 */
export function getSystemPrompt(): string {
  // Return cached version if already loaded
  if (cachedSystemPrompt !== null) {
    return cachedSystemPrompt;
  }

  try {
    // Read the system prompt from the markdown file
    const promptPath = join(process.cwd(), 'prompts', 'system-prompt.md');
    cachedSystemPrompt = readFileSync(promptPath, 'utf-8');
    
    console.log('System prompt loaded from markdown file and cached');
    return cachedSystemPrompt;
  } catch (error) {
    console.error('Failed to load system prompt from markdown file:', error);
    
    // Fallback: try to load from the old TypeScript file if it still exists
    try {
      const { SYSTEM_PROMPT } = require('../app/api/chat/system-prompt');
      console.warn('Falling back to TypeScript system prompt file');
      cachedSystemPrompt = SYSTEM_PROMPT;
      return SYSTEM_PROMPT;
    } catch (fallbackError) {
      console.error('Failed to load system prompt from fallback:', fallbackError);
      throw new Error('Could not load system prompt from either markdown or TypeScript file');
    }
  }
}

/**
 * Clears the cached system prompt (useful for testing or hot reloading)
 */
export function clearSystemPromptCache(): void {
  cachedSystemPrompt = null;
}
