import { readFileSync } from 'fs';
import { join } from 'path';

// Cache for prompts to avoid reading files multiple times
// Maps promptName -> promptContent
const promptCache = new Map<string, string>();

/**
 * Loads prompt content from a markdown file.
 * Uses caching to ensure files are only read once during the application lifecycle.
 * 
 * @param promptName - The name of the prompt (without .md extension)
 * @returns The prompt content as a string
 */
export function getPromptContent(promptName: string): string {
  // Return cached version if already loaded
  if (promptCache.has(promptName)) {
    return promptCache.get(promptName)!;
  }

  try {
    // Read the prompt from the markdown file
    const promptPath = join(process.cwd(), 'src', 'config', `${promptName}.md`);
    const promptContent = readFileSync(promptPath, 'utf-8');
    
    // Cache the content
    promptCache.set(promptName, promptContent);
    
    console.log(`Prompt '${promptName}' loaded from markdown file and cached`);
    return promptContent;
  } catch (error) {
    console.error(`Failed to load prompt '${promptName}' from markdown file:`, error);
    throw new Error(`Could not load prompt '${promptName}' from markdown file`);
  }
}

/**
 * Clears the cached prompts (useful for testing or hot reloading)
 * @param promptName - Optional specific prompt to clear. If not provided, clears all.
 */
export function clearPromptCache(promptName?: string): void {
  if (promptName) {
    promptCache.delete(promptName);
    console.log(`Cleared cache for prompt '${promptName}'`);
  } else {
    promptCache.clear();
    console.log('Cleared all prompt caches');
  }
}


