import { DEFAULT_STYLES } from '@/lib/d2-parser/default-styles';

/** Icon name for stroke color picker - matches label semantics (Line, Row, Body, Stroke) */
export type StrokeIconName = 'minus' | 'rows3' | 'layout' | 'square';

export interface NodeStyleUiMeta {
  fillLabel: string;
  strokeLabel: string;
  fillPlaceholder: string;
  strokePlaceholder: string;
  /** Icon for stroke color - matches strokeLabel (Row→rows3, Body→layout, Stroke→square) */
  strokeIcon: StrokeIconName;
}

export interface NodeResolvedStyleColors {
  fill: string;
  stroke: string;
}

export function getNodeStyleUiMeta(shape?: string): NodeStyleUiMeta {
  if (shape === 'class') {
    return {
      fillLabel: 'Heading',
      strokeLabel: 'Body',
      fillPlaceholder: DEFAULT_STYLES.fontColor,
      strokePlaceholder: DEFAULT_STYLES.fill,
      strokeIcon: 'layout',
    };
  }

  if (shape === 'sql_table') {
    return {
      fillLabel: 'Heading',
      strokeLabel: 'Row',
      fillPlaceholder: DEFAULT_STYLES.fill,
      strokePlaceholder: DEFAULT_STYLES.fill,
      strokeIcon: 'rows3',
    };
  }

  return {
    fillLabel: 'Fill',
    strokeLabel: 'Stroke',
    fillPlaceholder: DEFAULT_STYLES.fill,
    strokePlaceholder: DEFAULT_STYLES.stroke,
    strokeIcon: 'square',
  };
}

export function getNodeDefaultColors(shape?: string): NodeResolvedStyleColors {
  if (shape === 'class') {
    return {
      fill: DEFAULT_STYLES.fontColor,
      stroke: DEFAULT_STYLES.fill,
    };
  }

  if (shape === 'sql_table') {
    return {
      fill: DEFAULT_STYLES.fill,
      stroke: DEFAULT_STYLES.fill,
    };
  }

  return {
    fill: DEFAULT_STYLES.fill,
    stroke: DEFAULT_STYLES.stroke,
  };
}

export function resolveNodeStyleColors(
  shape: string | undefined,
  fill: string | undefined,
  stroke: string | undefined
): NodeResolvedStyleColors {
  const defaults = getNodeDefaultColors(shape);
  return {
    fill: fill || defaults.fill,
    stroke: stroke || defaults.stroke,
  };
}
