/**
 * Utility functions for D2 MCP tools
 */

/**
 * Get a human-readable display name for a tool type
 * @param toolType - The tool type identifier (e.g., 'tool-d2_oracle_set')
 * @returns A formatted display name for the tool
 */
export const getToolDisplayName = (toolType: string): string => {
  const toolMap: Record<string, string> = {
    'tool-d2_create': 'Create Diagram',
    'tool-d2_export': 'Export Diagram',
    'tool-d2_oracle_create': 'Add Diagram Element',
    'tool-d2_oracle_delete': 'Delete Diagram Element',
    'tool-d2_oracle_get_info': 'Get Diagram Info',
    'tool-d2_oracle_move': 'Move Diagram Element',
    'tool-d2_oracle_rename': 'Rename Diagram Element',
    'tool-d2_oracle_serialize': 'Serialize Diagram',
    'tool-d2_oracle_set': 'Set Diagram Element',
    'tool-d2_save': 'Save Diagram'
  };
  return toolMap[toolType] || toolType.replace('tool-', '').replace(/_/g, ' ');
};
