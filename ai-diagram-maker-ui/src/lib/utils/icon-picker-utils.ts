/**
 * Utility functions for icon picker feature
 */

import type { Icon } from '@/lib/types/icon-picker.types';
import {
  SVG_EXTENSION_REGEX,
  ICON_NAME_SEPARATOR_REGEX,
  ICON_NUMERIC_PREFIX_REGEX,
  ICON_WORD_SEPARATOR_REGEX,
  LABEL_PROPERTY_REGEX,
  OPEN_BRACE_REGEX,
  CLOSE_BRACE_REGEX,
  LEADING_TRAILING_QUOTES_REGEX,
  buildNodeDefinitionPattern,
  REGEX_ESCAPE_PATTERN,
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
 * Helper function to escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(REGEX_ESCAPE_PATTERN, '\\$&');
}

/**
 * Extract node label from D2 code
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns The node label or undefined if not found
 */
export function extractNodeLabel(d2Code: string, nodeId: string): string | undefined {
  if (!d2Code || !nodeId) {
    return undefined;
  }

  // For nested nodes (e.g., "vpc.gce_instance"), extract the local node name
  const localNodeId = nodeId.includes('.') ? nodeId.split('.').pop()! : nodeId;

  const lines = d2Code.split('\n');
  let inNodeBlock = false;
  let braceCount = 0;
  let label: string | undefined;

  const escapedNodeId = escapeRegex(localNodeId);
  const nodePattern = buildNodeDefinitionPattern(escapedNodeId);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Check for node definition
    if (!inNodeBlock) {
      const nodeMatch = trimmed.match(nodePattern);

      if (nodeMatch) {
        inNodeBlock = true;

        // Extract label if present (from inline definition like "alb: Application Load Balancer {")
        if (nodeMatch[1]) {
          label = nodeMatch[1].trim();
        }

        // Count opening brace if present
        if (nodeMatch[2]) {
          braceCount = 1;
        }

        continue;
      }
    }

    // If inside node block, look for label property
    if (inNodeBlock && braceCount > 0) {
      // Track braces
      braceCount += (trimmed.match(OPEN_BRACE_REGEX) || []).length;
      braceCount -= (trimmed.match(CLOSE_BRACE_REGEX) || []).length;

      // Extract label property (overrides inline label)
      const labelMatch = trimmed.match(LABEL_PROPERTY_REGEX);
      if (labelMatch) {
        label = labelMatch[1].trim().replace(LEADING_TRAILING_QUOTES_REGEX, '');
      }

      // Exit node block when braces balanced
      if (braceCount === 0) {
        break;
      }
    }
  }

  return label;
}
