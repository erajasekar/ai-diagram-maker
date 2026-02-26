/**
 * Utility functions for managing the D2 root-level `direction:` property.
 *
 * D2 supports four layout directions at the diagram root:
 *   down  (top → bottom, default)
 *   right (left → right)
 *   left  (right → left)
 *   up    (bottom → top)
 */

export type D2Direction = 'down' | 'right' | 'left' | 'up';

/** Human-readable labels shown in the direction picker */
export const D2_DIRECTION_LABELS: Record<D2Direction, string> = {
  down: 'Top → Bottom',
  right: 'Left → Right',
  left: 'Right → Left',
  up: 'Bottom → Top',
};

/** Short abbreviations for compact display */
export const D2_DIRECTION_ABBR: Record<D2Direction, string> = {
  down: 'TB',
  right: 'LR',
  left: 'RL',
  up: 'BT',
};

const DIRECTION_VALUES: D2Direction[] = ['down', 'right', 'left', 'up'];

// Matches a root-level `direction: <value>` line (not indented inside a block)
const ROOT_DIRECTION_RE = /^direction\s*:\s*(\w+)\s*$/m;

/**
 * Extracts the root-level `direction` value from D2 code.
 * Returns `"down"` (D2 default) if no `direction:` line is present.
 */
export function parseD2Direction(code: string): D2Direction {
  const match = code.match(ROOT_DIRECTION_RE);
  if (!match) return 'down';
  const value = match[1].toLowerCase();
  return DIRECTION_VALUES.includes(value as D2Direction)
    ? (value as D2Direction)
    : 'down';
}

/**
 * Sets (or replaces) the root-level `direction:` in D2 code.
 * - If `direction: <old>` already exists at the root, it is replaced in place.
 * - Otherwise the line is prepended at the top.
 * - Setting `direction: down` removes the line (it is the D2 default and adds noise).
 */
export function applyD2Direction(code: string, direction: D2Direction): string {
  const hasExisting = ROOT_DIRECTION_RE.test(code);

  if (direction === 'down') {
    // Remove the direction line when selecting the default to keep code clean
    return hasExisting ? code.replace(ROOT_DIRECTION_RE, '').replace(/^\n+/, '') : code;
  }

  const newLine = `direction: ${direction}`;

  if (hasExisting) {
    return code.replace(ROOT_DIRECTION_RE, newLine);
  }

  // Prepend with a trailing newline separator
  return `${newLine}\n\n${code.trimStart()}`;
}
