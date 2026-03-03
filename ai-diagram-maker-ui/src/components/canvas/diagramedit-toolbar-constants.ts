/**
 * Constants for canvas components
 */

/**
 * DiagramEditToolbar UI constants
 */
export const DIAGRAM_EDIT_TOOLBAR = {
  /** Delay before showing tooltips (ms) - fast like icon picker */
  TOOLTIP_DELAY: 100,
  /** Z-index for the floating toolbar */
  Z_INDEX: 40,
  /** Default bottom position from viewport edge */
  BOTTOM_POSITION: "1rem",
  /** Maximum width for node label display (px) */
  NODE_LABEL_MAX_WIDTH: 120,
  /** Icon picker popover width (px) */
  PICKER_WIDTH: 400,
  /** Icon picker popover height (px) */
  PICKER_HEIGHT: 450,
  /** Vertical offset between toolbar and popover (px) */
  POPOVER_SIDE_OFFSET: 8,
  /** Popover positioning */
  POPOVER_SIDE: "top" as const,
  POPOVER_ALIGN: "center" as const,
  /** Popover base className (no padding) */
  POPOVER_CLASS: "p-0",
  /** Button labels and tooltips */
  LABELS: {
    CHANGE_ICON: "Change icon",
    REMOVE_ICON: "Remove icon",
    ADD_ICON: "Add icon",
    DELETE_NODE: "Delete node",
    DELETE_CONNECTION: "Delete connection",
    ADD_CHILD_NODE: "Add child node",
    CONNECT_TO_NODE: "Connect to node",
    MOVE_TO_CONTAINER: "Move to container",
    NEW_CONTAINER: "New container",
  },
} as const;
