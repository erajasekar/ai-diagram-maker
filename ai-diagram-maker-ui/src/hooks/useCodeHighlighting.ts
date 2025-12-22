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
  rangeSelectionBackground,
  rangeSelectionForeground,
}: {
  selectedDiagramId?: string | null;
  editableD2Code: string;
  isTextSelection?: boolean;
  isEditorReady: boolean;
  monaco: typeof Monaco | null;
  editor: Monaco.editor.IStandaloneCodeEditor | null;
  rangeSelectionBackground?: string;
  rangeSelectionForeground?: string;
}) {
  const decorationsRef = useRef<string[]>([]);
  const selectionDecorationsRef = useRef<string[]>([]);
  const highlightedRangeRef = useRef<{ startLine: number; endLine: number } | null>(null);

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
      highlightedRangeRef.current = null;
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
        highlightedRangeRef.current = { startLine, endLine };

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

  // Handle selection changes to apply custom selection styling within highlighted ranges
  useEffect(() => {
    if (!editor || !monaco || !isEditorReady) {
      return;
    }

    const disposable = editor.onDidChangeCursorSelection((e) => {
      // Clear previous selection decorations
      if (selectionDecorationsRef.current.length > 0) {
        selectionDecorationsRef.current = editor.deltaDecorations(selectionDecorationsRef.current, []);
      }

      // Check if there's a highlighted range
      if (!highlightedRangeRef.current) {
        return;
      }

      const selection = e.selection;
      
      // Only apply custom selection styling if there's actual text selected
      if (selection.isEmpty()) {
        return;
      }

      const { startLine, endLine } = highlightedRangeRef.current;
      const selectionStartLine = selection.startLineNumber;
      const selectionEndLine = selection.endLineNumber;

      // Check if selection intersects with highlighted range
      const intersects =
        selectionStartLine <= endLine + 1 &&
        selectionEndLine >= startLine + 1;

      if (intersects && rangeSelectionBackground) {
        // Apply custom selection decoration
        const selectionDecorations: Monaco.editor.IModelDeltaDecoration[] = [
          {
            range: selection,
            options: {
              className: 'rangeSelection',
              inlineClassName: 'rangeSelectionInline',
            },
          },
        ];

        selectionDecorationsRef.current = editor.deltaDecorations([], selectionDecorations);
      }
    });

    return () => {
      disposable.dispose();
      if (selectionDecorationsRef.current.length > 0) {
        selectionDecorationsRef.current = editor.deltaDecorations(selectionDecorationsRef.current, []);
      }
    };
  }, [isEditorReady, monaco, editor, rangeSelectionBackground, rangeSelectionForeground]);

  return {
    setupUserInteractionListeners: () => {
      // User interaction listener setup placeholder
    },
  };
}
