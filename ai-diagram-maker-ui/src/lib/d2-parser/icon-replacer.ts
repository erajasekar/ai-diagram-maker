/**
 * Icon replacement utilities for D2 code
 * Handles updating icon URLs in D2 node definitions
 */

import { ICON_URL_REGEX } from './parser/icon-regex-constants';

/**
 * Replace or add icon URL for a specific node in D2 code
 * 
 * @param d2Code - The complete D2 diagram code
 * @param nodeId - The ID of the node to update (supports nested nodes with dots)
 * @param newIconUrl - The new icon URL to set
 * @returns Updated D2 code with the new icon
 * 
 * @example
 * ```typescript
 * const code = 'myNode: "Label" { shape: rectangle }';
 * const updated = replaceNodeIcon(code, 'myNode', 'https://example.com/icon.svg');
 * // Result: 'myNode: "Label" { shape: rectangle; icon: https://example.com/icon.svg }'
 * ```
 */
export function replaceNodeIcon(
  d2Code: string,
  nodeId: string,
  newIconUrl: string
): string {
  if (!d2Code || !nodeId || !newIconUrl) {
    throw new Error('Invalid parameters for replaceNodeIcon');
  }

  // Validate icon URL format
  if (!ICON_URL_REGEX.test(newIconUrl)) {
    console.warn(`Invalid icon URL format: ${newIconUrl}`);
  }

  // Strip D2 label separator if present (nodeId::Label -> nodeId)
  let cleanedNodeId = nodeId;
  const doubleColonIndex = nodeId.indexOf('::');
  if (doubleColonIndex !== -1) {
    cleanedNodeId = nodeId.substring(0, doubleColonIndex);
  }

  // For nested nodes (e.g., "aws_cloud.vpc.ec2_group.ec2_2"), extract the local node name
  const localNodeId = cleanedNodeId.includes('.') ? cleanedNodeId.split('.').pop()! : cleanedNodeId;

  // Escape special regex characters in local node ID
  const escapedLocalNodeId = localNodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Strategy 1: Try to replace existing icon property in a node block
  // Matches: nodeId: Label { ... icon: oldUrl ... }
  const existingIconRegex = new RegExp(
    `(^\\s*${escapedLocalNodeId}:\\s*[^{]*\\{[^}]*?)(icon:\\s*"[^"]*"|icon:\\s*[^\\s\\n}]+)([^}]*?\\})`,
    'gm'
  );

  if (existingIconRegex.test(d2Code)) {
    return d2Code.replace(existingIconRegex, `$1icon: "${newIconUrl}"$3`);
  }

  // Strategy 2: Add icon to existing block with properties
  // Matches: nodeId: Label { shape: rectangle ... }
  const blockWithPropsRegex = new RegExp(
    `(^\\s*${escapedLocalNodeId}:\\s*[^{]*\\{[^}]*?)(\\})`,
    'gm'
  );

  if (blockWithPropsRegex.test(d2Code)) {
    return d2Code.replace(blockWithPropsRegex, (match, before, closingBrace) => {
      // Detect the indentation level from the line
      const lines = before.split('\n');
      const lastLine = lines[lines.length - 1];
      const baseIndent = lastLine.match(/^(\s*)/)?.[1] || '';
      const propertyIndent = baseIndent + '  ';

      // Check if the block already has content
      const hasContent = before.trim().endsWith('{') === false;
      const separator = hasContent ? '\n' + propertyIndent : '\n' + propertyIndent;
      return `${before}${separator}icon: "${newIconUrl}"\n${baseIndent}}`;
    });
  }

  // Strategy 3: Add block with icon if node is simple (no existing block)
  // Patterns: nodeId: "Label" or nodeId: Label
  const simpleNodeRegex = new RegExp(
    `^(\\s*${escapedLocalNodeId}:\\s*)([^{\\n]+)(\\n|$)`,
    'gm'
  );

  if (simpleNodeRegex.test(d2Code)) {
    return d2Code.replace(simpleNodeRegex, (match, prefix, content, lineEnd) => {
      const baseIndent = prefix.match(/^(\s*)/)?.[1] || '';
      const propertyIndent = baseIndent + '  ';
      const trimmedContent = content.trim();

      if (trimmedContent) {
        // Has label: nodeId: "Label" -> nodeId: "Label" { icon: url }
        return `${prefix}${trimmedContent} {\n${propertyIndent}icon: "${newIconUrl}"\n${baseIndent}}${lineEnd}`;
      } else {
        // No label: nodeId: -> nodeId: { icon: url }
        return `${prefix}{\n${propertyIndent}icon: "${newIconUrl}"\n${baseIndent}}${lineEnd}`;
      }
    });
  }

  // Strategy 4: If node not found, warn but don't append
  // For nested nodes, we should not append at the end as it would be out of context
  console.error(`Node "${localNodeId}" (from path "${nodeId}") not found in D2 code. Cannot update icon.`);
  throw new Error(`Node "${localNodeId}" not found in D2 code structure`);
}

/**
 * Extract icon URL from a node definition
 * 
 * @param d2Code - The D2 code containing the node
 * @param nodeId - The ID of the node to extract icon from (supports nested nodes with dots)
 * @returns The icon URL if found, null otherwise
 */
export function extractNodeIcon(d2Code: string, nodeId: string): string | null {
  if (!d2Code || !nodeId) {
    return null;
  }

  // Strip D2 label separator if present (nodeId::Label -> nodeId)
  let cleanedNodeId = nodeId;
  const doubleColonIndex = nodeId.indexOf('::');
  if (doubleColonIndex !== -1) {
    cleanedNodeId = nodeId.substring(0, doubleColonIndex);
  }

  // For nested nodes (e.g., "aws_cloud.vpc.ec2_group.ec2_2"), extract the local node name
  const localNodeId = cleanedNodeId.includes('.') ? cleanedNodeId.split('.').pop()! : cleanedNodeId;

  const escapedLocalNodeId = localNodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Match the node block and extract icon
  // Look for: nodeId: Label { ... icon: "url" ... }
  const nodeBlockRegex = new RegExp(
    `^\\s*${escapedLocalNodeId}:\\s*[^{]*\\{([^}]*)\\}`,
    'gm'
  );

  const match = nodeBlockRegex.exec(d2Code);
  if (match && match[1]) {
    // Search for icon property with or without quotes
    const iconMatch = match[1].match(/icon:\s*"([^"]+)"|icon:\s*([^\s\n}]+)/);
    if (iconMatch) {
      return iconMatch[1] || iconMatch[2];
    }
  }

  // Try inline icon pattern (less common)
  const inlineIconRegex = new RegExp(
    `^\\s*${escapedLocalNodeId}:[^\\n]*icon:\\s*"([^"]+)"|icon:\\s*([^\\s\\n}]+)`,
    'gm'
  );

  const inlineMatch = inlineIconRegex.exec(d2Code);
  if (inlineMatch) {
    return inlineMatch[1] || inlineMatch[2];
  }

  return null;
}

/**
 * Remove icon property from a specific node in D2 code
 * Also changes 'shape: image' to 'shape: rectangle' if present, as D2 requires shape: image to have an icon URL
 * 
 * @param d2Code - The complete D2 diagram code
 * @param nodeId - The ID of the node to remove icon from (supports nested nodes with dots)
 * @returns Updated D2 code with the icon removed (and shape: image changed to shape: rectangle if present)
 * 
 * @example
 * ```typescript
 * const code = 'myNode: "Label" { shape: image; icon: "https://example.com/icon.svg" }';
 * const updated = removeNodeIcon(code, 'myNode');
 * // Result: 'myNode: "Label" { shape: rectangle }'
 * ```
 */
export function removeNodeIcon(
  d2Code: string,
  nodeId: string
): string {
  if (!d2Code || !nodeId) {
    throw new Error('Invalid parameters for removeNodeIcon');
  }

  // Strip D2 label separator if present (nodeId::Label -> nodeId)
  let cleanedNodeId = nodeId;
  const doubleColonIndex = nodeId.indexOf('::');
  if (doubleColonIndex !== -1) {
    cleanedNodeId = nodeId.substring(0, doubleColonIndex);
  }

  // For nested nodes (e.g., "aws_cloud.vpc.ec2_group.ec2_2"), extract the local node name
  const localNodeId = cleanedNodeId.includes('.') ? cleanedNodeId.split('.').pop()! : cleanedNodeId;

  // Escape special regex characters in local node ID
  const escapedLocalNodeId = localNodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Split code into lines for precise line removal
  const lines = d2Code.split('\n');
  let inTargetBlock = false;
  let blockDepth = 0;
  let iconLineIndex = -1;
  let shapeImageLineIndex = -1;

  // Find the node block and the icon line within it
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check if this is the start of our target node block
    const nodeStartMatch = line.match(new RegExp(`^\\s*${escapedLocalNodeId}:\\s*[^{]*\\{`));
    if (nodeStartMatch && !inTargetBlock) {
      inTargetBlock = true;
      blockDepth = 1;
      continue;
    }

    // Track block depth when inside target block
    if (inTargetBlock) {
      // Count opening braces
      const openBraces = (line.match(/\{/g) || []).length;
      const closeBraces = (line.match(/\}/g) || []).length;

      // Check if this line contains the icon property
      if (line.match(/^\s*icon:\s*(?:"[^"]*"|[^\s\n}]+)/)) {
        iconLineIndex = i;
      }

      // Check if this line contains shape: image
      // D2 requires shape: image to have an icon URL, so we change it to rectangle when deleting the icon
      if (line.match(/^\s*shape:\s*image\s*$/)) {
        shapeImageLineIndex = i;
      }

      blockDepth += openBraces - closeBraces;

      // If we've exited the block, stop searching
      if (blockDepth <= 0) {
        break;
      }
    }
  }

  // If we found the icon line, remove it (and change shape: image to shape: rectangle)
  if (iconLineIndex >= 0) {
    // Remove the icon line
    lines.splice(iconLineIndex, 1);

    // If shape: image exists, change it to shape: rectangle
    if (shapeImageLineIndex >= 0) {
      // Adjust index if we removed a line before it
      const adjustedShapeIndex = shapeImageLineIndex > iconLineIndex
        ? shapeImageLineIndex - 1
        : shapeImageLineIndex;

      // Replace shape: image with shape: rectangle (preserve indentation)
      lines[adjustedShapeIndex] = lines[adjustedShapeIndex].replace(
        /^(\s*)shape:\s*image\s*$/,
        '$1shape: rectangle'
      );
    }

    return lines.join('\n');
  }

  // Strategy 2: Handle inline icon (same line as node definition)
  const inlineIconRegex = new RegExp(
    `(^\\s*${escapedLocalNodeId}:[^\\n]*?)\\s*(?:;\\s*)?icon:\\s*(?:"[^"]*"|[^\\s\\n}]+)`,
    'gm'
  );

  if (inlineIconRegex.test(d2Code)) {
    return d2Code.replace(inlineIconRegex, '$1');
  }

  // If no icon found, return original code
  console.warn(`No icon found for node "${localNodeId}" to remove`);
  return d2Code;
}


