/**
 * Configuration for icon shape optimization heuristics
 * 
 * These constants control when the system automatically applies
 * shape: image to nodes with icons.
 * 
 * Adjust these values based on user feedback and visual testing.
 */

export const ICON_SHAPE_CONFIG = {
  /**
   * Maximum label length to consider node as "short label"
   * Nodes with labels <= this length are candidates for shape: image
   * 
   * Examples: "AWS" (3), "DB" (2), "API" (3)
   * 
   * @default 3
   */
  MAX_SHORT_LABEL_LENGTH: 5,

  /**
   * Maximum connection count for standalone icon shape
   * Nodes with connections <= this count can use shape: image
   * 
   * Rationale: Nodes with many connections need visual boundaries
   * 
   * @default 1
   */
  MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 2,

  /**
   * Shapes that should never be automatically changed
   * These shapes have specific purposes and shouldn't be overridden
   */
  PROTECTED_SHAPES: [
    'circle',
    'diamond',
    'hexagon',
    'cloud',
    'person',
    'cylinder',  // Databases should keep cylinder shape
    'sql_table',
    'class',
    'queue',     // Message queues should keep queue shape
    'package',   // Packages should keep package shape
  ] as const,

  /**
   * Enable/disable shape optimization globally
   * Useful for feature flagging or A/B testing
   * 
   * @default true
   */
  ENABLE_SHAPE_OPTIMIZATION: true,

  /**
   * Enable/disable edit widget enhancements
   * Controls hints and visual indicators in NodeEditor
   * 
   * @default true
   */
  ENABLE_EDIT_HINTS: true,
} as const;

/**
 * Type-safe access to protected shapes
 */
export type ProtectedShape = typeof ICON_SHAPE_CONFIG.PROTECTED_SHAPES[number];
