/**
 * Helpers for diagram canvas editing: list containers, generate unique ids.
 */

const NODE_DECLARATION = /^\s*([A-Za-z_][\w.-]*)\s*:/;

/**
 * Returns top-level node IDs (and optional labels) from D2 code for "Move to container" list.
 * Only considers root-level declarations (no indent or same indent as first line).
 * Skips lines that are edges (contain ->, <-, --).
 */
export function getTopLevelNodeIds(d2Code: string): { id: string; label?: string }[] {
  const lines = d2Code.split('\n');
  const result: { id: string; label?: string }[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    // Skip edge lines
    if (trimmed.includes('->') || trimmed.includes('<-') || trimmed.includes('--')) continue;
    const match = line.match(NODE_DECLARATION);
    if (!match) continue;
    const id = match[1].trim();
    if (seen.has(id)) continue;
    seen.add(id);
    // Optional label: "id: My Label" or "id: My Label {"
    const afterColon = line.slice(match[0].length).trim();
    const labelMatch = afterColon.match(/^["']?([^"{]+)["']?\s*\{?/);
    const label = labelMatch ? labelMatch[1].trim() : undefined;
    result.push({ id, label: label || id });
  }

  return result;
}

/**
 * Generate a unique node id for a new child or container.
 * Uses existingIds to avoid collision.
 */
export function generateUniqueNodeId(prefix: string, existingIds: Set<string>): string {
  let n = 1;
  let id = `${prefix}_${n}`;
  while (existingIds.has(id)) {
    n++;
    id = `${prefix}_${n}`;
  }
  return id;
}
