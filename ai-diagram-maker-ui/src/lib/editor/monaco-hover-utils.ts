import type * as Monaco from 'monaco-editor';

export function disableMonacoHover(editor: Monaco.editor.IStandaloneCodeEditor) {
  // Disable Monaco editor hover functionality
  editor.updateOptions({
    hover: {
      enabled: false,
    },
  });
}
