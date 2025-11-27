import { EDITOR_CONFIG } from '../editor-config';

export const normalizeElementId = (id: string): string => {
    console.log('🔧 Normalizing ID:', id);

    let normalized = id
        .replace(/^node-/, '')
        .replace(/^edge-/, '')
        .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

    // Handle nested edge IDs like business.(auth -> rules)
    const nestedEdgeMatch = normalized.match(/^(\w+)\.\(([^)]+)\)$/);
    if (nestedEdgeMatch) {
        const parent = nestedEdgeMatch[1];
        const edge = nestedEdgeMatch[2]; // e.g., auth -> rules
        const edgeParts = edge.split(/\s*->\s*/);
        if (edgeParts.length === 2) {
            normalized = `${parent}.${edgeParts[0]} -> ${parent}.${edgeParts[1]}`;
            console.log('   Normalized nested edge:', normalized);
        }
    } else {
        // If ID has parentheses like "(Decision -> End)", extract the content
        const parenMatch = normalized.match(/^\((.+)\)$/);
        if (parenMatch) {
            normalized = parenMatch[1];
            console.log('   Extracted from parentheses:', normalized);
        }
    }

    console.log('   Normalized result:', normalized);
    return normalized;
};

export const extractParentContext = (id: string): string | null => {
    const normalized = normalizeElementId(id);

    console.log('🔍 extractParentContext - input:', id, 'normalized:', normalized);

    // Handle nested paths (e.g., "presentation.ui" or "business.auth")
    if (normalized.includes('.')) {
        console.log('   Found nested path:', normalized);
        return normalized;
    }

    // Check if this looks like a parent container ID
    if (/^[A-Z][a-z]+$/.test(normalized) || /^[a-z]+s?$/.test(normalized)) {
        console.log('   Found simple parent:', normalized);
        return normalized;
    }

    console.log('   No parent context extracted');
    return null;
};

// Re-export editor config for modules that need it
export { EDITOR_CONFIG };
