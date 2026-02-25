/**
 * Icon replacement utilities for D2 code.
 * Delegates to D2Code for property manipulation.
 */

import { D2Code } from '@/lib/d2-document';
import { ICON_URL_REGEX } from './parser/icon-regex-constants';

/**
 * Clean a node ID: strip label separator (nodeId::Label -> nodeId)
 */
function cleanNodeId(nodeId: string): string {
  const doubleColonIndex = nodeId.indexOf('::');
  return doubleColonIndex !== -1 ? nodeId.substring(0, doubleColonIndex) : nodeId;
}

/**
 * For nested nodes like "aws_cloud.vpc.ec2", extract just the leaf ID "ec2".
 * The D2Code.node() method handles dotted paths natively, but we also
 * need to try the local (leaf) name as a fallback for nodes declared
 * inside a parent block without a fully qualified path.
 */
function getLocalNodeId(cleanedId: string): string {
  return cleanedId.includes('.') ? cleanedId.split('.').pop()! : cleanedId;
}

/**
 * Replace or add icon URL for a specific node in D2 code.
 *
 * @param d2Code - The complete D2 diagram code
 * @param nodeId - The ID of the node to update (supports nested nodes with dots)
 * @param newIconUrl - The new icon URL to set
 * @returns Updated D2 code with the new icon
 */
export function replaceNodeIcon(
  d2Code: string,
  nodeId: string,
  newIconUrl: string
): string {
  if (!d2Code || !nodeId || !newIconUrl) {
    throw new Error('Invalid parameters for replaceNodeIcon');
  }

  if (!ICON_URL_REGEX.test(newIconUrl)) {
    console.warn(`Invalid icon URL format: ${newIconUrl}`);
  }

  const cleanedId = cleanNodeId(nodeId);
  const doc = D2Code.parse(d2Code);

  // Try full dotted path first, then fall back to local (leaf) name
  let sel = doc.node(cleanedId);
  if (!sel.exists()) {
    const localId = getLocalNodeId(cleanedId);
    if (localId !== cleanedId) {
      sel = doc.node(localId);
    }
  }

  if (!sel.exists()) {
    const localId = getLocalNodeId(cleanedId);
    console.error(`Node "${localId}" (from path "${nodeId}") not found in D2 code. Cannot update icon.`);
    throw new Error(`Node "${localId}" not found in D2 code structure`);
  }

  sel.set('icon', newIconUrl);
  return doc.toString();
}

/**
 * Extract icon URL from a node definition.
 *
 * @param d2Code - The D2 code containing the node
 * @param nodeId - The ID of the node to extract icon from (supports nested nodes with dots)
 * @returns The icon URL if found, null otherwise
 */
export function extractNodeIcon(d2Code: string, nodeId: string): string | null {
  if (!d2Code || !nodeId) return null;

  const cleanedId = cleanNodeId(nodeId);
  const doc = D2Code.parse(d2Code);

  let sel = doc.node(cleanedId);
  if (!sel.exists()) {
    const localId = getLocalNodeId(cleanedId);
    if (localId !== cleanedId) {
      sel = doc.node(localId);
    }
  }

  if (!sel.exists()) return null;
  return sel.get('icon');
}

/**
 * Remove icon property from a specific node in D2 code.
 * Also changes 'shape: image' to 'shape: rectangle' if present,
 * as D2 requires shape: image to have an icon URL.
 *
 * @param d2Code - The complete D2 diagram code
 * @param nodeId - The ID of the node to remove icon from (supports nested nodes with dots)
 * @returns Updated D2 code with the icon removed
 */
export function removeNodeIcon(
  d2Code: string,
  nodeId: string
): string {
  if (!d2Code || !nodeId) {
    throw new Error('Invalid parameters for removeNodeIcon');
  }

  const cleanedId = cleanNodeId(nodeId);
  const doc = D2Code.parse(d2Code);

  let sel = doc.node(cleanedId);
  if (!sel.exists()) {
    const localId = getLocalNodeId(cleanedId);
    if (localId !== cleanedId) {
      sel = doc.node(localId);
    }
  }

  if (!sel.exists()) {
    const localId = getLocalNodeId(cleanedId);
    console.warn(`No icon found for node "${localId}" to remove`);
    return d2Code;
  }

  // Check if icon actually exists before trying to remove
  const currentIcon = sel.get('icon');
  if (!currentIcon) {
    const localId = getLocalNodeId(cleanedId);
    console.warn(`No icon found for node "${localId}" to remove`);
    return d2Code;
  }

  sel.remove('icon');

  // If shape is "image", change to "rectangle" since image shape requires an icon
  const currentShape = sel.get('shape');
  if (currentShape === 'image') {
    sel.set('shape', 'rectangle');
  }

  return doc.toString();
}
