/**
 * Default style values for diagram editors
 * Centralized location for all default styling values
 */

export const DEFAULT_STYLES = {
    // Markdown/Node styles
    fill: '#FFFFFF',
    stroke: '#000000',
    strokeWidth: 1,
    fontSize: '14',
    fontColor: '#000000',

    // Sequence diagram specific
    sequence: {
        fill: '#d2dbfd',
        stroke: '#000000',
        strokeWidth: 1,
    },
} as const;
