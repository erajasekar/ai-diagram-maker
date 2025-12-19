export const POSITION_OPTIONS = [
    { value: 'none', label: 'Default' },
    { value: 'top-left', label: 'Top Left' },
    { value: 'top-center', label: 'Top Center' },
    { value: 'top-right', label: 'Top Right' },
    { value: 'center-left', label: 'Center Left' },
    { value: 'center-right', label: 'Center Right' },
    { value: 'bottom-left', label: 'Bottom Left' },
    { value: 'bottom-center', label: 'Bottom Center' },
    { value: 'bottom-right', label: 'Bottom Right' },
] as const;

export const CONNECTION_TYPE_LABELS: Record<string, string> = {
    '--': '-- (Undirected)',
    '->': '-> (Forward)',
    '<-': '<- (Backward)',
    '<->': '<-> (Bidirectional)',
} as const;

export const ELEMENT_TYPE_LABELS: Record<string, string> = {
    field: 'Edit Field',
    node: 'Edit Node',
    edge: 'Edit Connection',
    markdown: 'Edit Markdown',
};

// Line style values mapped to D2 stroke-dash property
export const LINE_STYLES = {
    solid: 0,
    dashed: 5,
    dotted: 3,
} as const;

// Line style options for dropdowns, derived from LINE_STYLES
export const LINE_STYLE_OPTIONS = [
    { value: String(LINE_STYLES.solid), label: 'Solid' },
    { value: String(LINE_STYLES.dashed), label: 'Dashed' },
    { value: String(LINE_STYLES.dotted), label: 'Dotted' },
] as const;
