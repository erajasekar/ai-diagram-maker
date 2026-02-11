/**
 * Configuration for icon shape optimization
 * 
 * Structure-based optimization: automatically applies shape: image to 
 * standalone/leaf nodes, while preserving containers for manual control.
 */

export const ICON_SHAPE_CONFIG = {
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
