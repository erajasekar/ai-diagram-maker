import { EDITOR_CONFIG } from '../editor-config';

export const normalizeElementId = (id: string): string => {
    

    let normalized = id
        .replace(/^node-/, '')
        .replace(/^edge-/, '')
        .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

    const nestedEdgeMatch = normalized.match(/^(\w+)\.\(([^)]+)\)$/);
    if (nestedEdgeMatch) {
        const parent = nestedEdgeMatch[1];
        const edge = nestedEdgeMatch[2]; // e.g., auth -> rules
        const edgeParts = edge.split(/\s*->\s*/);
        if (edgeParts.length === 2) {
            normalized = `${parent}.${edgeParts[0]} -> ${parent}.${edgeParts[1]}`;
            
        }
    } else {
        const parenMatch = normalized.match(/^\((.+)\)$/);
        if (parenMatch) {
            normalized = parenMatch[1];
            
        }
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

export { EDITOR_CONFIG };
