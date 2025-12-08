/**
 * Shared constants for D2 element editors
 */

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

export const STROKE_DASH_HINTS = {
    solid: 0,
    dashed: 5,
    dotted: 3,
} as const;

export const LINE_STYLE_OPTIONS = [
    { value: '0', label: 'Solid' },
    { value: '5', label: 'Dashed' },
    { value: '3', label: 'Dotted' },
] as const;
