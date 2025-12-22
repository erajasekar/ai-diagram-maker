export function EditorDecorationStyles({
  borderColor,
  rangeBackgroundColor,
  selectionColor,
  rangeSelectionBackground,
  rangeSelectionForeground,
}: {
  borderColor: string;
  rangeBackgroundColor: string;
  selectionColor?: string;
  rangeSelectionBackground?: string;
  rangeSelectionForeground?: string;
}) {
  return (
    <style jsx global>{`
      /* Stronger selectors and !important to override any default/yellow highlights */
      .monaco-editor .selected-range-decoration {
        border: 2px solid ${borderColor} !important;
        background-color: ${rangeBackgroundColor} !important;
      }

      .monaco-editor .rangeHighlight {
        background-color: ${rangeBackgroundColor} !important;
      }

      /* Target Monaco view lines to ensure decorations show the expected background */
      .monaco-editor .view-line .rangeHighlight {
        background-color: ${rangeBackgroundColor} !important;
      }

      /* Ensure native text selection inside the editor matches the theme selection color if provided */
      .monaco-editor ::selection {
        background: ${selectionColor || 'transparent'} !important;
      }

      .monaco-editor .view-lines ::selection {
        background: ${selectionColor || 'transparent'} !important;
      }

      /* Special styling for text selection within highlighted ranges - darker/more visible */
      .monaco-editor .rangeHighlight ::selection {
        background: ${rangeSelectionBackground || rangeBackgroundColor} !important;
        color: ${rangeSelectionForeground || 'inherit'} !important;
      }

      .monaco-editor .view-line .rangeHighlight ::selection {
        background: ${rangeSelectionBackground || rangeBackgroundColor} !important;
        color: ${rangeSelectionForeground || 'inherit'} !important;
      }

      /* Decoration-based selection styling for Monaco's virtual rendering */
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
