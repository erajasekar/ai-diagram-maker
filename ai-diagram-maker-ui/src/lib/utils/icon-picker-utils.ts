/**
 * Utility functions for icon picker feature
 */

import type { Icon } from '@/lib/types/icon-picker.types';

/**
 * Clean icon name by removing numeric prefixes and formatting
 * e.g., "001 analytics" -> "Analytics"
 *      "admin user" -> "Admin User"
 */
export function formatIconName(name: string): string {
  // Remove numeric prefix (e.g., "001 ", "002-", "003_")
  let cleaned = name.replace(/^\d+[-_\s]+/, '');
  
  // Capitalize first letter of each word
  cleaned = cleaned
    .split(/[\s-_]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return cleaned;
}
