export function EditorDecorationStyles({
  borderColor,
  rangeBackgroundColor,
}: {
  borderColor: string;
  rangeBackgroundColor: string;
}) {
  return (
    <style jsx global>{`
      .monaco-editor .selected-range-decoration {
        border: 2px solid ${borderColor};
        background-color: ${rangeBackgroundColor};
      }
      
      .monaco-editor .rangeHighlight {
        background-color: ${rangeBackgroundColor};
      }
    `}</style>
  );
}
