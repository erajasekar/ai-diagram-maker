/**
 * Utility functions for icon picker feature
 */

import type { Icon } from '@/lib/types/icon-picker.types';
import {
  SVG_EXTENSION_REGEX,
  ICON_NAME_SEPARATOR_REGEX,
  ICON_NUMERIC_PREFIX_REGEX,
  ICON_WORD_SEPARATOR_REGEX,
} from '@/lib/d2-parser/parser/regex-constants';

/**
 * Clean icon name by removing numeric prefixes and formatting
 * e.g., "001 analytics" -> "Analytics"
 *      "admin user" -> "Admin User"
 */
export function formatIconName(name: string): string {
  // Remove numeric prefix (e.g., "001 ", "002-", "003_")
  let cleaned = name.replace(ICON_NUMERIC_PREFIX_REGEX, '');
  
  // Capitalize first letter of each word
  cleaned = cleaned
    .split(ICON_WORD_SEPARATOR_REGEX)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return cleaned;
}

/**
 * Extract icon name from URL for pre-filling search
 * @param iconUrl - The icon URL to extract name from
 * @returns Extracted icon name or empty string
 */
export function extractIconNameFromUrl(iconUrl: string | null): string {
  if (!iconUrl) return '';

  try {
    // Decode URL to handle encoded characters
    const decoded = decodeURIComponent(iconUrl);

    // Get the last segment (filename)
    const segments = decoded.split('/');
    const filename = segments[segments.length - 1];

    // Remove .svg extension
    const nameWithoutExt = filename.replace(SVG_EXTENSION_REGEX, '');

    // Replace hyphens and underscores with spaces
    const formatted = nameWithoutExt.replace(ICON_NAME_SEPARATOR_REGEX, ' ');

    return formatted;
  } catch (error) {
    console.warn('Failed to extract icon name from URL:', error);
    return '';
  }
}

/**
 * Format icon URL for display
 * Extracts the filename from URL and formats it nicely
 * @param iconUrl - The icon URL to format
 * @returns Formatted icon name
 */
export function formatIconUrlForDisplay(iconUrl: string): string {
  try {
    const decoded = decodeURIComponent(iconUrl);
    const segments = decoded.split('/');
    const last = segments[segments.length - 1].replace(SVG_EXTENSION_REGEX, '');
    return formatIconName(last);
  } catch {
    return iconUrl;
  }
}

