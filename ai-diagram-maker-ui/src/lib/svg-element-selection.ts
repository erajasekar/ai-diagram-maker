/**
 * Utilities for handling SVG element selection and ID extraction
 * Used by SvgRenderer for identifying clicked diagram elements
 */

// Constants
const BASE64_PATTERN = /^[A-Za-z0-9+/]+=*$/;
const MIN_BASE64_LENGTH = 3;
const SVG_TEXT_TAGS = ['text', 'TEXT', 'tspan', 'TSPAN'];
const EDGE_PATTERN = /(?:->|<-|--)|\[\d+\]$/;

/**
 * Decode HTML entities in text
 */
export const decodeHtmlEntities = (text: string): string => {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
};

/**
 * Check if an element is a text element
 */
export const isTextElement = (element: HTMLElement): boolean => {
    return SVG_TEXT_TAGS.includes(element.tagName);
};

/**
 * Extract ID from element attributes
 */
export const extractIdFromAttributes = (element: HTMLElement): string | null => {
    return (
        element.getAttribute("data-node-id") ||
        element.getAttribute("data-elem-id") ||
        element.getAttribute("id")
    );
};

/**
 * Try to decode a base64 class name
 * D2 encodes node names as base64 in class attributes
 */
export const tryDecodeBase64Class = (className: string): string | null => {
    if (BASE64_PATTERN.test(className) && className.length > MIN_BASE64_LENGTH) {
        try {
            const decoded = atob(className);
            return decodeHtmlEntities(decoded);
        } catch (e) {
            // Not valid base64
            return null;
        }
    }
    return null;
};

/**
 * Extract all possible IDs from base64-encoded class names
 */
export const extractIdsFromClasses = (element: HTMLElement): string[] => {
    const className = element.getAttribute("class");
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

/**
 * Check if an ID looks like an edge pattern
 */
export const isEdgePattern = (id: string): boolean => {
    return EDGE_PATTERN.test(id);
};

/**
 * Determine element type from found IDs
 * Returns the most appropriate ID to use
 */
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

/**
 * Walk up the DOM tree to find diagram element IDs
 */
export const findElementIdInDomTree = (
    target: HTMLElement,
    wrapper: HTMLElement
): { id: string | null; textContent: string | null } => {
    let el: HTMLElement | null = target;
    const foundIds: string[] = [];
    let textContent: string | null = null;

    // If clicking on text element, capture its content for fallback
    if (isTextElement(target)) {
        textContent = target.textContent?.trim() || null;
    }

    while (el && el !== wrapper) {
        // Check for direct ID attributes
        const dataId = extractIdFromAttributes(el);
        if (dataId) {
            return { id: dataId, textContent };
        }

        // Try to decode base64 class names
        const decodedIds = extractIdsFromClasses(el);
        for (const id of decodedIds) {
            if (!foundIds.includes(id)) {
                foundIds.push(id);
            }
        }

        el = el.parentElement;
    }

    // Determine the best ID from what we found
    const id = determineElementId(foundIds);
    return { id, textContent };
};
