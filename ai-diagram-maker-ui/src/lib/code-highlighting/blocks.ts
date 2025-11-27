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

    // Check if the current line or next line has an opening brace
    const currentTrimmed = lines[startIndex].trimStart();
    const hasOpenBrace = currentTrimmed.includes('{');

    if (hasOpenBrace) {
        // Find the matching closing brace
        let braceCount = 0;
        let foundOpenBrace = false;

        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i];

            // Count braces in this line
            for (const char of line) {
                if (char === '{') {
                    braceCount++;
                    foundOpenBrace = true;
                } else if (char === '}') {
                    braceCount--;
                }
            }

            endLine = i;

            // When braceCount returns to 0 after finding an opening brace, we've found the closing brace
            if (foundOpenBrace && braceCount === 0) {
                break;
            }
        }
    } else {
        // No braces, just select the single line
        endLine = startIndex;
    }

    return { startLine, endLine };
};
