export const createEdgePatterns = (fromNode: string, toNode: string): RegExp[] => [
    new RegExp(`\\b${fromNode}[\\.\\w]*\\s*->\\s*${toNode}[\\.\\w]*\\b`, 'i'),
    new RegExp(`\\b${fromNode}[\\.\\w]*\\s*-->\\s*${toNode}[\\.\\w]*\\b`, 'i'),
    new RegExp(`\\b${fromNode}[\\.\\w]*\\s*--\\s*${toNode}[\\.\\w]*\\b`, 'i'),
    new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<-\\s*${toNode}[\\.\\w]*\\b`, 'i'),
    new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<--\\s*${toNode}[\\.\\w]*\\b`, 'i'),
];

export const hasExactEdgeMatch = (trimmedLine: string, fromNode: string, toNode: string): boolean => {
    const patterns = createEdgePatterns(fromNode, toNode);
    return patterns.some(pattern => pattern.test(trimmedLine));
};

export const hasReverseEdgeMatch = (trimmedLine: string, fromNode: string, toNode: string): boolean => {
    const patterns = createEdgePatterns(toNode, fromNode);
    return patterns.some(pattern => pattern.test(trimmedLine));
};

export const isEdgeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    const arrowMatch = normalizedId.match(/([\w.]+)\s*->\s*([\w.]+)/);

    if (arrowMatch) {
        const [, fromNode, toNode] = arrowMatch;

        if (hasExactEdgeMatch(trimmedLine, fromNode, toNode)) {
            return true;
        }

        if (hasReverseEdgeMatch(trimmedLine, fromNode, toNode)) {
            return false; // Prefer exact matches over reversed
        }
    }

    return (
        trimmedLine.includes(normalizedId) ||
        trimmedLine.startsWith(normalizedId + ':') ||
        trimmedLine.includes(normalizedId.replace(/ -> /g, '->').replace(/ <- /g, '<-').replace(/ -- /g, '--'))
    );
};
