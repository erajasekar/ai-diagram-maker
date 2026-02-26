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
  let cleaned = name.replace(ICON_NUMERIC_PREFIX_REGEX, '');

  cleaned = cleaned
    .split(ICON_WORD_SEPARATOR_REGEX)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

  return cleaned;
}

/**
 * Shared helper: decode a URL and return just the filename without extension.
 * Throws if decodeURIComponent fails — callers should handle that.
 */
function getFilenameFromUrl(url: string): string {
  const decoded = decodeURIComponent(url);
  const last = decoded.split('/').pop() ?? '';
  return last.replace(SVG_EXTENSION_REGEX, '');
}

/**
 * Extract icon name from URL for pre-filling search
 * @param iconUrl - The icon URL to extract name from
 * @returns Extracted icon name or empty string
 */
export function extractIconNameFromUrl(iconUrl: string | null): string {
  if (!iconUrl) return '';

  try {
    const nameWithoutExt = getFilenameFromUrl(iconUrl);
    return nameWithoutExt.replace(ICON_NAME_SEPARATOR_REGEX, ' ');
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
    return formatIconName(getFilenameFromUrl(iconUrl));
  } catch {
    return iconUrl;
  }
}

/**
 * Normalize icon URL for reliable selection comparison.
 * Handles encoded/decoded variants and case differences.
 */
export function normalizeIconUrlForCompare(iconUrl: string | null | undefined): string {
  if (!iconUrl) return '';

  try {
    return decodeURIComponent(iconUrl).trim().toLowerCase();
  } catch {
    return iconUrl.trim().toLowerCase();
  }
}
