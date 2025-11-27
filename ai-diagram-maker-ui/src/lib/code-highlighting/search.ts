import { isNodeMatch, isEdgeMatch, isLabelMatch } from './matchers';
import { searchWithinParentContext } from './parentBlock';

export const findMatchingLine = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null,
    occurrenceIndex: number = 0
): number => {
    console.log('🔎 findMatchingLine called with:', { normalizedId, textToMatch, parentContext, occurrenceIndex });

    // If we have both parent context and text to match, search within parent block
    if (parentContext && textToMatch) {
        const result = searchWithinParentContext(lines, textToMatch, parentContext);
        if (result !== -1) return result;
    }

    // Fall back to standard search
    console.log('🔍 Standard search for:', normalizedId);

    // Check if this is a sequence diagram
    const isSequenceDiagram = lines.some(line => line.trim() === 'shape: sequence_diagram');
    console.log('   Is sequence diagram:', isSequenceDiagram);

    const isEdge = normalizedId.includes('->') || normalizedId.includes('<-') || normalizedId.includes('--');

    // In sequence diagrams, participants don't have definitions
    // Instead, highlight the first message sent by the participant (sender)
    if (isSequenceDiagram && !isEdge) {
        console.log('   ⚠️ Sequence diagram participant clicked - highlight first message sent by participant');
        // Look for the first line where the sender is the participant
        const senderPatterns = [
            normalizedId + ' ->',
            normalizedId + ' -->',
            normalizedId + ' --',
        ];
        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trimStart();
            if (senderPatterns.some(pattern => trimmed.startsWith(pattern))) {
                console.log('✅ Found first message sent by participant at line:', trimmed);
                return i;
            }
        }
        // If not found, fallback to fuzzy match (old behavior)
        return -1;
    }

    if (normalizedId.includes('.') && !isEdge) {
        const parts = normalizedId.split('.');
        const lastPart = parts[parts.length - 1];
        console.log('   Searching for nested element:', lastPart);

        // First try to find the node definition (e.g., "ui: User Interface {")
        const nodeDefIndex = lines.findIndex((line) => {
            const trimmed = line.trimStart();
            // Look for "ui:" not followed by an arrow (to avoid matching edges)
            if ((trimmed.startsWith(lastPart + ':') || trimmed.startsWith(lastPart + ' {')) &&
                !trimmed.includes('->') && !trimmed.includes('<-') && !trimmed.includes('--')) {
                console.log('✅ Found node definition at line:', trimmed);
                return true;
            }
            return false;
        });

        if (nodeDefIndex !== -1) {
            return nodeDefIndex;
        }
    }

    // Standard search for all patterns
    // Priority: 1) Node definitions 2) Edges 3) Labels
    // For sequence diagrams with array notation like (Alice -> Bob)[1],
    // we need to find the Nth occurrence based on occurrenceIndex

    // First pass: Look for node definitions only
    let matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const nodeMatch = isNodeMatch(trimmed, normalizedId);

        if (nodeMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Node match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found node match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    // Second pass: Look for edges
    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const edgeMatch = isEdgeMatch(trimmed, normalizedId);

        if (edgeMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Edge match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found edge match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    // Third pass: Look for labels (fallback)
    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const labelMatch = isLabelMatch(trimmed, normalizedId);

        if (labelMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Label match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found label match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    console.log('❌ No match found in standard search');
    return -1;
};

export const findFuzzyMatch = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null
): number => {
    // If we have parent context and text, try within parent block first
    if (parentContext && textToMatch) {
        const parentIndex = lines.findIndex((line) => {
            const lower = line.toLowerCase();
            const contextLower = parentContext.toLowerCase();
            return lower.includes(contextLower + ':') || lower.includes(contextLower + ' {');
        });

        if (parentIndex !== -1) {
            // Find closing brace
            let braceCount = 0;
            let inBlock = false;

            for (let i = parentIndex; i < lines.length; i++) {
                const line = lines[i];
                for (const char of line) {
                    if (char === '{') { braceCount++; inBlock = true; }
                    else if (char === '}') braceCount--;
                }

                // Check if line contains text
                if (line.toLowerCase().includes(textToMatch.toLowerCase())) {
                    return i;
                }

                if (inBlock && braceCount === 0) break;
            }
        }
    }

    // Standard fuzzy search
    return lines.findIndex((line) => {
        const lower = line.toLowerCase();
        const idLower = normalizedId.toLowerCase();
        return lower.includes(idLower) ||
            lower.includes('"' + idLower + '"') ||
            lower.includes("'" + idLower + "'");
    });
};
