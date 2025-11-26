

import { EDITOR_CONFIG, SVG_ELEMENTS, PATTERNS } from '../editor-config';

export const decodeHtmlEntities = (text: string): string => {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
};

export const isTextElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.TEXT_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.TEXT_TAGS[number]);
};


export const isShapeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.SHAPE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.SHAPE_TAGS[number]);
};


export const isEdgeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.EDGE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.EDGE_TAGS[number]);
};


export const extractIdFromAttributes = (element: HTMLElement): string | null => {
    return (
        element.getAttribute("data-node-id") ||
        element.getAttribute("data-elem-id") ||
        element.getAttribute("id")
    );
};


export const tryDecodeBase64Class = (className: string): string | null => {
    if (PATTERNS.BASE64.test(className) && className.length > EDITOR_CONFIG.MIN_BASE64_LENGTH) {
        try {
            const decoded = atob(className);
            return decodeHtmlEntities(decoded);
        } catch {
            // Not valid base64
            return null;
        }
    }
    return null;
};


export const extractIdsFromClasses = (element: HTMLElement): string[] => {
    // For SVG elements, className might be an SVGAnimatedString object
    let className: string | null = null;

    if (element instanceof SVGElement && typeof element.className === 'object' && 'baseVal' in element.className) {
        // SVG element - get baseVal
        className = (element.className as SVGAnimatedString).baseVal;
    } else {
        // Regular HTML element
        className = element.getAttribute("class");
    }

    if (!className) return [];

    const foundIds: string[] = [];
    const classes = className.split(' ');

    for (const cls of classes) {
        const decoded = tryDecodeBase64Class(cls);
        if (decoded && !foundIds.includes(decoded)) {
            foundIds.push(decoded);
        }
    }

    return foundIds;
};


export const isEdgePattern = (id: string): boolean => {
    return PATTERNS.EDGE.test(id);
};

export const determineElementId = (foundIds: string[]): string | null => {
    if (foundIds.length === 0) return null;

    // Check if any ID looks like an edge pattern
    const hasEdgePattern = foundIds.some(id => isEdgePattern(id));

    if (hasEdgePattern) {
        // It's an edge - use the first ID that matches the pattern
        return foundIds.find(id => isEdgePattern(id)) || foundIds[0];
    }

    // If we only have one unique ID, it's likely a node (box)
    if (foundIds.length === 1) {
        return foundIds[0];
    }

    // If we have exactly 2 different IDs, it's likely an edge/arrow
    if (foundIds.length === 2 && foundIds[0] !== foundIds[1]) {
        return foundIds.join(' -> ');
    }

    // If we have more than 2 IDs or duplicates, use the first one (likely a node)
    return foundIds[0];
};
