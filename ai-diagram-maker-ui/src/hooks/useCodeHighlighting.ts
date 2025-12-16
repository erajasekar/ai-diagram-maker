import { useEffect, useRef } from 'react';
import type * as Monaco from 'monaco-editor';
import { extractHighlightedBlock } from '@/lib/d2-parser/extractor';

export function useCodeHighlighting({
  selectedDiagramId,
  editableD2Code,
  isTextSelection,
  isEditorReady,
  monaco,
  editor,
}: {
  selectedDiagramId?: string | null;
  editableD2Code: string;
  isTextSelection?: boolean;
  isEditorReady: boolean;
  monaco: typeof Monaco | null;
  editor: Monaco.editor.IStandaloneCodeEditor | null;
}) {
  const decorationsRef = useRef<string[]>([]);

  // Apply highlighting when selectedDiagramId changes
  useEffect(() => {
    if (!editor || !monaco || !isEditorReady || !editableD2Code) {
      return;
    }

    // Clear previous decorations
    if (decorationsRef.current.length > 0) {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
    }

    // If no element is selected, just clear and return
    if (!selectedDiagramId) {
      return;
    }

    try {
      // Extract the block corresponding to the selected diagram element
      const extracted = extractHighlightedBlock(
        editableD2Code,
        selectedDiagramId,
        isTextSelection || false
      );

      if (extracted) {
        const { startLine, endLine } = extracted;

        // Apply range highlight decoration
        const newDecorations: Monaco.editor.IModelDeltaDecoration[] = [
          {
            range: new monaco.Range(startLine + 1, 1, endLine + 1, 1),
            options: {
              className: 'rangeHighlight',
              isWholeLine: true,
            },
          },
        ];

        decorationsRef.current = editor.deltaDecorations([], newDecorations);

        // Scroll to reveal the highlighted range
        editor.revealLineInCenter(startLine + 1);
      }
    } catch (error) {
      console.error('Failed to highlight code block:', error);
    }
  }, [selectedDiagramId, editableD2Code, isTextSelection, isEditorReady, monaco, editor]);

  return {
    setupUserInteractionListeners: () => {
      // User interaction listener setup placeholder
    },
  };
}
