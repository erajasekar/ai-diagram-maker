import { EDITOR_CONFIG } from '../editor-config';

export const calculateCharacterPosition = (
    lines: string[],
    lineNumber: number
): number => {
    let position = 0;
    for (let i = 0; i < lineNumber; i++) {
        position += lines[i].length + 1; // +1 for newline
    }
    return position;
};

export const calculateBlockRange = (
    lines: string[],
    startLine: number,
    endLine: number
): { start: number; end: number } => {
    const start = calculateCharacterPosition(lines, startLine);
    let end = start;

    for (let i = startLine; i <= endLine; i++) {
        end += lines[i].length + (i < endLine ? 1 : 0); // +1 for newline except last line
    }

    return { start, end };
};

export const calculateScrollPosition = (
    lineNumber: number,
    viewportHeight: number
): number => {
    return Math.max(0, lineNumber * EDITOR_CONFIG.LINE_HEIGHT - viewportHeight / 2);
};

export const selectAndScrollToRange = (
    textarea: HTMLTextAreaElement,
    start: number,
    end: number,
    lineNumber: number
): void => {
    setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, end);

        const targetScroll = calculateScrollPosition(lineNumber, textarea.clientHeight);
        textarea.scrollTop = targetScroll;
    }, 100);
};

export { EDITOR_CONFIG };
