export const normalizeElementId = (id: string): string => {
    let normalized = id
        .replace(/^node-/, '')
        .replace(/^edge-/, '')
        .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

   
    const parenMatch = normalized.match(/^\((.+)\)$/);
    if (parenMatch) {
        normalized = parenMatch[1];
    }
    return normalized;
};

export const extractParentContext = (id: string): string | null => {
    const normalized = normalizeElementId(id);

    if (normalized.includes('.')) {
        return normalized;
    }

    if (/^[A-Z][a-z]+$/.test(normalized) || /^[a-z]+s?$/.test(normalized)) {
        return normalized;
    }
    return null;
};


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


export const isLabelMatch = (trimmedLine: string, normalizedId: string): boolean => {
    if (normalizedId.length <= 2) return false;

    return (
        trimmedLine.includes('"' + normalizedId + '"') ||
        trimmedLine.includes("'" + normalizedId + "'") ||
        trimmedLine.includes(': "' + normalizedId) ||
        trimmedLine.includes(': \"' + normalizedId)
    );
};

export const isEdgeContext = (parentContext: string): boolean => {
    return parentContext.includes('->') || parentContext.includes('<-') || parentContext.includes('--');
};


export const isSequenceDiagram = (lines: string[]): boolean => {
    return lines.some(line => line.trim() === 'shape: sequence_diagram');
};
