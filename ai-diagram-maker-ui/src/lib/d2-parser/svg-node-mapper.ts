/**
 * SVG to D2 Node mapping utilities
 * Helps identify which D2 node corresponds to clicked SVG elements
 */

import {
  SVG_NODE_PREFIX_REGEX,
  SVG_TRAILING_NUMBER_REGEX,
  SVG_CLASS_NODE_PATTERN_REGEX,
  SVG_BASE64_PATTERN_REGEX,
  SVG_VALID_NODE_ID_REGEX,
  SVG_WHITESPACE_SPLIT_REGEX
} from './parser/regex-constants';

// Configuration constants
const MIN_BASE64_CLASS_LENGTH = 4;
const MAX_PARENT_SEARCH_LEVELS = 5;

/**
 * Extract node ID from SVG element or its parents
 * D2 generates SVG with specific patterns for nodes
 * 
 * @param element - The SVG element that was clicked
 * @returns The node ID if found, null otherwise
 */
export function getNodeIdFromSvgElement(element: SVGElement | null): string | null {
  if (!element) return null;

  // Check for data-node-id attribute (if we add it ourselves)
  const dataNodeId = element.getAttribute('data-node-id');
  if (dataNodeId) return dataNodeId;

  // D2 generates SVG with specific class patterns for nodes
  // Try to find the node ID from various attributes

  // Check id attribute (D2 often uses node IDs in the id attribute)
  const id = element.getAttribute('id');
  if (id) {
    // D2 node IDs in SVG are often prefixed or encoded
    // Try to clean it up
    const cleanId = cleanSvgNodeId(id);
    if (cleanId) {
      return cleanId;
    }
  }

  // Check class attribute for node identifiers
  const className = element.getAttribute('class');
  if (className) {
    const nodeId = extractNodeIdFromClass(className);
    if (nodeId) {
      return nodeId;
    }
  }

  // Check aria-label attribute (D2 might use this for accessibility)
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    const cleanLabel = cleanSvgNodeId(ariaLabel);
    if (cleanLabel) {
      return cleanLabel;
    }
  }

  // Traverse up the DOM to find parent with node information
  const parent = element.parentElement as SVGElement | null;
  if (parent && parent.tagName.toLowerCase() !== 'svg') {
    const parentNodeId = getNodeIdFromSvgElement(parent);
    if (parentNodeId) {
      return parentNodeId;
    }
  }

  // Last resort: search parent groups more deeply
  const groupNodeId = findNodeIdInParentGroups(element);
  if (groupNodeId) {
    return groupNodeId;
  }

  return null;
}

/**
 * Clean up SVG ID to extract D2 node ID
 * D2 SVG IDs might be encoded or prefixed
 */
function cleanSvgNodeId(svgId: string): string | null {
  if (!svgId) return null;

  // Remove common D2 prefixes
  let cleaned = svgId.replace(SVG_NODE_PREFIX_REGEX, '');

  // Decode any URL encoding
  try {
    cleaned = decodeURIComponent(cleaned);
  } catch (e) {
    // If decode fails, use as-is
  }

  // Remove D2 label separator (::Label)
  // D2 encodes node IDs with labels as "nodeId::Label"
  const doubleColonIndex = cleaned.indexOf('::');
  if (doubleColonIndex !== -1) {
    cleaned = cleaned.substring(0, doubleColonIndex);
  }

  // Remove trailing numbers that D2 might add for uniqueness
  cleaned = cleaned.replace(SVG_TRAILING_NUMBER_REGEX, '');

  return cleaned || null;
}

/**
 * Extract node ID from SVG class names
 */
function extractNodeIdFromClass(className: string): string | null {
  if (!className) return null;

  // Split class names
  const classes = className.split(SVG_WHITESPACE_SPLIT_REGEX);

  for (const cls of classes) {
    // D2 might use class names like "node-myNode" or similar
    const match = cls.match(SVG_CLASS_NODE_PATTERN_REGEX);
    if (match && match[1]) {
      return cleanSvgNodeId(match[1]);
    }

    // Check if this looks like a Base64 encoded string
    // Base64 strings typically end with = or == and contain only alphanumeric + / characters
    if (SVG_BASE64_PATTERN_REGEX.test(cls) && cls.length >= MIN_BASE64_CLASS_LENGTH) {
      try {
        // Try to decode as Base64
        const decoded = atob(cls);

        // D2 encodes node identifiers with labels as "nodeId::Label"
        // We need to extract just the nodeId part
        let nodeId = decoded;

        // If the decoded string contains "::", split and take the part before it
        const doubleColonIndex = decoded.indexOf('::');
        if (doubleColonIndex !== -1) {
          nodeId = decoded.substring(0, doubleColonIndex);
        }

        // Check if the extracted node ID looks valid (alphanumeric, underscore, dash, dot)
        if (SVG_VALID_NODE_ID_REGEX.test(nodeId)) {
          console.log(`   🔓 [SVG Mapper] Decoded Base64 class "${cls}" → "${nodeId}"`);
          return nodeId;
        }
      } catch (e) {
        // Not valid Base64, continue
      }
    }
  }

  return null;
}

/**
 * Find node ID by searching parent SVG group elements
 * This is a fallback for when the icon element itself doesn't have the ID
 */
function findNodeIdInParentGroups(element: SVGElement, maxLevels: number = MAX_PARENT_SEARCH_LEVELS): string | null {
  let current: SVGElement | null = element;
  let level = 0;

  while (current && level < maxLevels) {
    current = current.parentElement as SVGElement | null;
    if (!current || current.tagName.toLowerCase() === 'svg') {
      break;
    }

    level++;

    // Check if this parent group has a recognizable ID or class
    const id = current.getAttribute('id');
    if (id) {
      const cleanId = cleanSvgNodeId(id);
      if (cleanId) {
        return cleanId;
      }
    }

    const className = current.getAttribute('class');
    if (className) {
      const nodeId = extractNodeIdFromClass(className);
      if (nodeId) {
        return nodeId;
      }
    }
  }

  return null;
}

/**
 * Check if an SVG element is an icon element
 */
export function isIconElement(element: SVGElement): boolean {
  return element.tagName.toLowerCase() === 'image';
}
