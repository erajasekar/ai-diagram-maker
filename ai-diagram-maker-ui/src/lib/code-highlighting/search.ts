import { isNodeMatch, isEdgeMatch, isLabelMatch } from './matchers';
import { searchWithinParentContext } from './parentBlock';
import { SEQUENCE_EDGE_REGEX, SEQUENCE_LINE_EDGE_REGEX } from '@/lib/d2-parser/parser/regex-constants';

export const findMatchingLine = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null,
    occurrenceIndex: number = 0
): number => {
    if (parentContext && textToMatch) {
        const result = searchWithinParentContext(lines, textToMatch, parentContext);
        if (result !== -1) return result;
    }

    const isSequenceDiagram = lines.some(line => line.trim() === 'shape: sequence_diagram');

    const isEdge = normalizedId.includes('->') || normalizedId.includes('<-') || normalizedId.includes('--');

    if (isSequenceDiagram) {
        if (isEdge) {
            // Handle edge patterns in sequence diagrams (e.g., "Alice -> Bob")
            const edgeMatch = normalizedId.match(SEQUENCE_EDGE_REGEX);
            if (edgeMatch) {
                const sourceNode = edgeMatch[1].trim();
                const targetNode = edgeMatch[2].trim();

                for (let i = 0; i < lines.length; i++) {
                    const trimmed = lines[i].trimStart();
                    // Match the edge pattern with any arrow type
                    if (trimmed.includes('->') || trimmed.includes('<-') || trimmed.includes('--')) {
                        const lineEdgeMatch = trimmed.match(SEQUENCE_LINE_EDGE_REGEX);
                        if (lineEdgeMatch) {
                            const lineSource = lineEdgeMatch[1].trim();
                            const lineTarget = lineEdgeMatch[2].trim().replace(/:\s*.*$/, '');

                            if (lineSource === sourceNode && lineTarget === targetNode) {
                                return i;
                            }
                        }
                    }
                }
            }
        } else {
            // Handle node patterns in sequence diagrams (e.g., "Alice")
            // First, check if the node has an explicit block declaration
            for (let i = 0; i < lines.length; i++) {
                const trimmed = lines[i].trimStart();
                // Match explicit node declarations like "Alice: {" or "Alice: label {"
                if ((trimmed.startsWith(normalizedId + ':') || trimmed.startsWith(normalizedId + ' {')) &&
                    !trimmed.includes('->') && !trimmed.includes('<-') && !trimmed.includes('--')) {
                    return i;
                }
            }

            // If no explicit declaration found, look for the node appearing in edges
            const senderPatterns = [
                normalizedId + ' ->',
                normalizedId + ' -->',
                normalizedId + ' --',
                normalizedId + ' <-',
                normalizedId + ' <--',
            ];
            for (let i = 0; i < lines.length; i++) {
                const trimmed = lines[i].trimStart();
                if (senderPatterns.some(pattern => trimmed.startsWith(pattern))) {
                    return i;
                }
            }

            // If still not found, check if the node appears as a target in edges
            const targetPatterns = [
                '-> ' + normalizedId,
                '--> ' + normalizedId,
                '-- ' + normalizedId,
                '<- ' + normalizedId,
                '<-- ' + normalizedId,
            ];
            for (let i = 0; i < lines.length; i++) {
                const trimmed = lines[i].trimStart();
                if (targetPatterns.some(pattern => trimmed.includes(pattern))) {
                    return i;
                }
            }
        }
        return -1;
    }

    if (normalizedId.includes('.') && !isEdge) {
        const parts = normalizedId.split('.');
        const lastPart = parts[parts.length - 1];


        const nodeDefIndex = lines.findIndex((line) => {
            const trimmed = line.trimStart();
            if ((trimmed.startsWith(lastPart + ':') || trimmed.startsWith(lastPart + ' {')) &&
                !trimmed.includes('->') && !trimmed.includes('<-') && !trimmed.includes('--')) {
                return true;
            }
            return false;
        });

        if (nodeDefIndex !== -1) {
            return nodeDefIndex;
        }
    }

    let matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const nodeMatch = isNodeMatch(trimmed, normalizedId);

        if (nodeMatch) {
            if (matchCount === occurrenceIndex) {
                return i;
            }
            matchCount++;

        }
    }

    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const edgeMatch = isEdgeMatch(trimmed, normalizedId);

        if (edgeMatch) {
            if (matchCount === occurrenceIndex) {
                return i;
            }
            matchCount++;

        }
    }

    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const labelMatch = isLabelMatch(trimmed, normalizedId);

        if (labelMatch) {
            if (matchCount === occurrenceIndex) {
                return i;
            }
            matchCount++;

        }
    }
    return -1;
};

export const findFuzzyMatch = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null
): number => {
    if (parentContext && textToMatch) {
        const parentIndex = lines.findIndex((line) => {
            const lower = line.toLowerCase();
            const contextLower = parentContext.toLowerCase();
            return lower.includes(contextLower + ':') || lower.includes(contextLower + ' {');
        });

        if (parentIndex !== -1) {
            let braceCount = 0;
            let inBlock = false;

            for (let i = parentIndex; i < lines.length; i++) {
                const line = lines[i];
                for (const char of line) {
                    if (char === '{') { braceCount++; inBlock = true; }
                    else if (char === '}') braceCount--;
                }

                if (line.toLowerCase().includes(textToMatch.toLowerCase())) {
                    return i;
                }

                if (inBlock && braceCount === 0) break;
            }
        }
    }

    return lines.findIndex((line) => {
        const lower = line.toLowerCase();
        const idLower = normalizedId.toLowerCase();
        return lower.includes(idLower) ||
            lower.includes('"' + idLower + '"') ||
            lower.includes("'" + idLower + "'");
    });
};
