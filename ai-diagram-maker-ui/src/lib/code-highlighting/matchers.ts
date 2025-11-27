/**
 * Matchers for nodes, edges, and labels
 */
export const isNodeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    return (
        trimmedLine.startsWith(normalizedId + ' ') ||
        trimmedLine.startsWith(normalizedId + ':') ||
        trimmedLine.startsWith(normalizedId + ' {') ||
        trimmedLine.startsWith(normalizedId + '.') ||
        trimmedLine === normalizedId + ' {' ||
        trimmedLine === normalizedId + ':'
    );
};

export const isEdgeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    const arrowMatch = normalizedId.match(/([\w.]+)\s*->\s*([\w.]+)/);

    if (arrowMatch) {
        const [, fromNode, toNode] = arrowMatch;
        console.log('🔍 Edge matching - Looking for:', fromNode, '->', toNode);

        const edgePatterns = [
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*->\\s*${toNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*-->\\s*${toNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*--\\s*${toNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<-\\s*${toNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<--\\s*${toNode}[\\.\\w]*\\b`, 'i'),
        ];

        const hasExactMatch = edgePatterns.some(pattern => pattern.test(trimmedLine));

        if (hasExactMatch) {
            console.log('✅ Edge match found! (exact direction:', fromNode, '->', toNode, ')');
            return true;
        }

        const reversePatterns = [
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*->\\s*${fromNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*-->\\s*${fromNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*--\\s*${fromNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*<-\\s*${fromNode}[\\.\\w]*\\b`, 'i'),
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*<--\\s*${fromNode}[\\.\\w]*\\b`, 'i'),
        ];

        const hasReverseMatch = reversePatterns.some(pattern => pattern.test(trimmedLine));

        if (hasReverseMatch) {
            console.log('⚠️ Edge match found but REVERSED (', toNode, '->', fromNode, 'instead of', fromNode, '->', toNode, ')');
            return false;
        }
    }

    return (
        trimmedLine.includes(normalizedId) ||
        trimmedLine.startsWith(normalizedId + ':') ||
        trimmedLine.includes(normalizedId.replace(/ -> /g, '->').replace(/ <- /g, '<-').replace(/ -- /g, '--'))
    );
};

export const isLabelMatch = (trimmedLine: string, normalizedId: string): boolean => {
    if (normalizedId.length <= 2) return false;

    return (
        trimmedLine.includes('"' + normalizedId + '"') ||
        trimmedLine.includes("'" + normalizedId + "'") ||
        trimmedLine.includes(': "' + normalizedId) ||
        trimmedLine.includes(': \"' + normalizedId)
    );
};
