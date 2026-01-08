/**
 * Constants for D2 diagram editor panel
 * Contains info messages and help text for different diagram types
 */

import { DiagramType as ApiDiagramType } from '@/code2prompt-api-client/models/DiagramType';

// Re-export a local DiagramType that uses the generated API type as the base
// and preserves a few additional local values (legacy hyphenated forms and
// UI-only types). This keeps a single source of truth for API-backed types
// while allowing the UI to accept a few extra values without breaking.
export type DiagramType =
  | ApiDiagramType
  | 'class'
  | 'layer'
  | 'network-architecture' // hyphenated legacy form used in UI
  | 'system-architecture' // hyphenated legacy form used in UI
  | 'structured'
  | undefined;

/**
 * Info messages displayed in the panel footer for different diagram types
 * These messages explain what can be edited in the panel vs what requires source code changes
 */
export const DIAGRAM_EDIT_INFO_MESSAGES: Record<string, string> = {
  // Specialized message shown when the font-size editor panel is open
  fontSizePanel: 'Increase shape and connection font sizes to improve readability and produce higher-quality exported images. These settings only affect label rendering; structural edits (schema, relationships or topology) must be made in the diagram source. Click \u2018Save Changes\u2019 to apply.',

  structured: 'For ERD and UML diagrams the panel edits labels, colors and entity visibility. Schema, relationships or other structural changes must be made in the diagram source.',

  sequence: 'For Sequence diagrams you can edit actor/lifeline names, message labels and basic visual styling (colors, fonts). Ordering and interaction structure must be edited in the diagram source.',

  layer: 'For layered diagrams the panel edits layer labels, visibility and basic styles (colors, icons). Adding, removing or reordering layers requires editing the diagram source.',

  flowchart: 'For Flowchart diagrams edit node and connector labels, basic styles and visibility here. To change layout, connectors or the flow structure, edit the diagram source.',

  erd: 'For ERD and UML diagrams the panel edits labels, colors and visibility. Structural schema or relationship edits require changes to the diagram source.',

  uml: 'For ERD and UML diagrams the panel edits labels, colors and visibility. Structural schema or relationship edits require changes to the diagram source.',

  'network-architecture': 'For architecture diagrams edit labels, icons, colors and simple annotations here. Topology, connectivity or major structural edits must be done in the diagram source.',

  'system-architecture': 'For architecture diagrams edit labels, icons, colors and simple annotations here. Topology, connectivity or major structural edits must be done in the diagram source.',

  default: 'Use the panel to edit labels, visibility, colors and simple visual properties. Structural changes (layout, topology, ordering, connectors, relationships) must be made in the diagram source.',
};

/**
 * Gets the appropriate info message for the given diagram type and flags
 * @param isStructured - Whether the diagram is a structured diagram (ERD/UML)
 * @param isSequence - Whether the diagram is a sequence diagram
 * @param isLayer - Whether the diagram is a layered diagram
 * @param diagramType - The specific diagram type
 * @returns The appropriate info message
 */
export function getDiagramEditInfoMessage(
  isStructured: boolean = false,
  isSequence: boolean = false,
  isLayer: boolean = false,
  diagramType?: DiagramType,
  fontPanelOpen: boolean = false
): string {
  if (fontPanelOpen) {
    return DIAGRAM_EDIT_INFO_MESSAGES.fontSizePanel;
  }

  if (isStructured) {
    return DIAGRAM_EDIT_INFO_MESSAGES.structured;
  }

  if (isSequence || diagramType === 'sequence') {
    return DIAGRAM_EDIT_INFO_MESSAGES.sequence;
  }

  if (isLayer) {
    return DIAGRAM_EDIT_INFO_MESSAGES.layer;
  }

  if (diagramType && diagramType in DIAGRAM_EDIT_INFO_MESSAGES) {
    return DIAGRAM_EDIT_INFO_MESSAGES[diagramType];
  }

  return DIAGRAM_EDIT_INFO_MESSAGES.default;
}
