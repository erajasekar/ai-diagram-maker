import { TOPLEVEL_PIPE_LANG_LINE_REGEX } from '@/lib/d2-parser/parser/regex-constants';

export const findSingleLine = (
    startIndex: number
): { startLine: number; endLine: number } => {
    return { startLine: startIndex, endLine: startIndex };
};

export const findCompleteBlock = (
    lines: string[],
    startIndex: number
): { startLine: number; endLine: number } => {
    const startLine = startIndex;
    let endLine = startIndex;

    const currentTrimmed = (lines[startIndex] ?? '').trim();
    const hasOpenBrace = currentTrimmed.includes('{');

    if (hasOpenBrace) {
        let braceCount = 0;
        let foundOpenBrace = false;

        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i];

            for (const char of line) {
                if (char === '{') {
                    braceCount++;
                    foundOpenBrace = true;
                } else if (char === '}') {
                    braceCount--;
                }
            }

            endLine = i;

            if (foundOpenBrace && braceCount === 0) {
                break;
            }
        }
    } else if (TOPLEVEL_PIPE_LANG_LINE_REGEX.test(currentTrimmed)) {
        // Pipe-delimited block (e.g. "js: |javascript" or "go: |go"); find closing "|"
        for (let i = startIndex + 1; i < lines.length; i++) {
            const t = (lines[i] ?? '').trim();
            if (t === '|') {
                endLine = i;
                break;
            }
            endLine = i;
        }
    } else {
        endLine = startIndex;
    }

    return { startLine, endLine };
};
