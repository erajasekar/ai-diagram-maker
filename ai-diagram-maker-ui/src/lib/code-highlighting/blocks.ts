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

    const currentTrimmed = lines[startIndex].trimStart();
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
    } else {
        endLine = startIndex;
    }

    return { startLine, endLine };
};
