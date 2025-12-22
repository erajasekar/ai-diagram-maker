export function EditorDecorationStyles({
  borderColor,
  rangeBackgroundColor,
  rangeSelectionBackground,
  rangeSelectionForeground,
}: {
  borderColor: string;
  rangeBackgroundColor: string;
  rangeSelectionBackground?: string;
  rangeSelectionForeground?: string;
}) {
  return (
    <style jsx global>{`
      /* Range highlight styling for canvas element selection */
      .monaco-editor .selected-range-decoration {
        border: 2px solid ${borderColor} !important;
        background-color: ${rangeBackgroundColor} !important;
      }

      .monaco-editor .rangeHighlight {
        background-color: ${rangeBackgroundColor} !important;
      }

      .monaco-editor .view-line .rangeHighlight {
        background-color: ${rangeBackgroundColor} !important;
      }

      /* Selection styling within highlighted ranges - uses decoration-based approach */
      .monaco-editor .rangeSelection {
        background-color: ${rangeSelectionBackground || rangeBackgroundColor} !important;
      }

      .monaco-editor .rangeSelectionInline {
        color: ${rangeSelectionForeground || 'inherit'} !important;
        background-color: ${rangeSelectionBackground || rangeBackgroundColor} !important;
      }

      .monaco-editor .view-line .rangeSelectionInline {
        color: ${rangeSelectionForeground || 'inherit'} !important;
        background-color: ${rangeSelectionBackground || rangeBackgroundColor} !important;
      }
    `}</style>
  );
}
