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
