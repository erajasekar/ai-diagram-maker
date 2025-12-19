/**
 * Centralized default style values shared between parser and UI editors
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

// Backwards-compatible shape for parser code that previously used DEFAULT_D2_STYLES
export const DEFAULT_D2_STYLES = {
    fill: DEFAULT_STYLES.fill,
    stroke: DEFAULT_STYLES.stroke,
    strokeWidth: DEFAULT_STYLES.strokeWidth,
    sequenceFill: DEFAULT_STYLES.sequence.fill,
    sequenceStroke: DEFAULT_STYLES.sequence.stroke,
    sequenceStrokeWidth: DEFAULT_STYLES.sequence.strokeWidth,
} as const;
