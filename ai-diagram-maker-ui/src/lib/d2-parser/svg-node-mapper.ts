/**
 * SVG to D2 Node mapping utilities
 * Helps identify which D2 node corresponds to clicked SVG elements
 */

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

  // Traverse up the DOM to find parent with node information
  const parent = element.parentElement as SVGElement | null;
  if (parent && parent.tagName.toLowerCase() !== 'svg') {
    return getNodeIdFromSvgElement(parent);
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
  let cleaned = svgId.replace(/^(node-|shape-|group-)/, '');
  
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
  cleaned = cleaned.replace(/-\d+$/, '');

  return cleaned || null;
}

/**
 * Extract node ID from SVG class names
 */
function extractNodeIdFromClass(className: string): string | null {
  if (!className) return null;
  
  // Split class names
  const classes = className.split(/\s+/);
  
  for (const cls of classes) {
    // D2 might use class names like "node-myNode" or similar
    const match = cls.match(/^node-([^\s]+)$/);
    if (match && match[1]) {
      return cleanSvgNodeId(match[1]);
    }
    
    // Check if this looks like a Base64 encoded string
    // Base64 strings typically end with = or == and contain only alphanumeric + / characters
    if (/^[A-Za-z0-9+/]+=*$/.test(cls) && cls.length > 4) {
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
        if (/^[A-Za-z0-9_.\-]+$/.test(nodeId)) {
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
 * Check if an SVG element is an icon element
 */
export function isIconElement(element: SVGElement): boolean {
  return element.tagName.toLowerCase() === 'image';
}
