/**
 * Utilities for handling SVG element selection and ID extraction
 * Used by SvgRenderer for identifying clicked diagram elements
 */

// Constants
const BASE64_PATTERN = /^[A-Za-z0-9+/]+=*$/;
const MIN_BASE64_LENGTH = 3;
const SVG_TEXT_TAGS = ['text', 'TEXT', 'tspan', 'TSPAN'];
const EDGE_PATTERN = /(?:->|<-|--)|\[\d+\]$/;
const SVG_SHAPE_TAGS = ['rect', 'RECT', 'circle', 'CIRCLE', 'ellipse', 'ELLIPSE', 'polygon', 'POLYGON', 'path', 'PATH', 'line', 'LINE'];
const SVG_EDGE_TAGS = ['path', 'PATH', 'line', 'LINE', 'polyline', 'POLYLINE'];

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
 * Check if an element is an SVG shape element (rect, circle, path, etc.)
 */
export const isShapeElement = (element: HTMLElement): boolean => {
    return SVG_SHAPE_TAGS.includes(element.tagName);
};

/**
 * Check if an element is likely an edge/connection element (path or line)
 */
export const isEdgeElement = (element: HTMLElement): boolean => {
    return SVG_EDGE_TAGS.includes(element.tagName);
};/**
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
 * Set debugMode to true to log detection details to console
 */
export const findElementIdInDomTree = (
    target: HTMLElement,
    wrapper: HTMLElement,
    debugMode: boolean = false
): { id: string | null; textContent: string | null; isTextClick: boolean } => {
    let el: HTMLElement | null = target;
    const foundIds: string[] = [];
    let textContent: string | null = null;
    let isClickingOnEdge = false;
    let isClickingOnShape = false;
    const isTextClick = isTextElement(target);

    // If clicking on text element, capture its content for fallback
    if (isTextClick) {
        textContent = target.textContent?.trim() || null;
        if (debugMode) console.log('Clicked on text element:', textContent);
    }

    // Detect if clicking on an edge (line/path) or shape (rect/circle/etc)
    if (isEdgeElement(target)) {
        isClickingOnEdge = true;
        if (debugMode) console.log('Clicked on edge element:', target.tagName);
    } else if (isShapeElement(target)) {
        isClickingOnShape = true;
        if (debugMode) console.log('Clicked on shape element:', target.tagName);
    }

    while (el && el !== wrapper) {
        // Check for direct ID attributes
        const dataId = extractIdFromAttributes(el);
        if (dataId) {
            if (debugMode) console.log('Found direct ID:', dataId);
            return { id: dataId, textContent, isTextClick };
        }

        // Try to decode base64 class names
        const decodedIds = extractIdsFromClasses(el);
        for (const id of decodedIds) {
            if (!foundIds.includes(id)) {
                foundIds.push(id);
                if (debugMode) console.log('Decoded ID from class:', id);

                // If we're clicking on text and found a non-edge parent ID, use it immediately
                // This ensures we get the closest parent (e.g., "posts" when clicking "id" in posts table)
                if (isTextClick && !isEdgePattern(id)) {
                    if (debugMode) console.log('Using closest parent ID for text click:', id);
                    return { id, textContent, isTextClick };
                }
            }
        }        // Also check if we're now on an edge or shape element while walking up
        if (!isClickingOnEdge && isEdgeElement(el)) {
            isClickingOnEdge = true;
            if (debugMode) console.log('Found edge element while walking up:', el.tagName);
        }
        if (!isClickingOnShape && isShapeElement(el)) {
            isClickingOnShape = true;
            if (debugMode) console.log('Found shape element while walking up:', el.tagName);
        }

        el = el.parentElement;
    }

    if (debugMode) console.log('All found IDs:', foundIds);

    // Determine the best ID from what we found
    let id = determineElementId(foundIds);

    if (debugMode) console.log('Determined ID:', id);

    // If we clicked on an edge element but got a node ID, try to find edge pattern
    if (isClickingOnEdge && id && !isEdgePattern(id)) {
        // Look for edge patterns in foundIds
        const edgeId = foundIds.find(fid => isEdgePattern(fid));
        if (edgeId) {
            id = edgeId;
            if (debugMode) console.log('Adjusted to edge pattern ID:', id);
        } else if (foundIds.length >= 2) {
            // Try to construct edge from multiple node IDs
            id = foundIds[0] + ' -> ' + foundIds[1];
            if (debugMode) console.log('Constructed edge ID from nodes:', id);
        }
    }

    // If we clicked on an edge but still have no ID, try to find edge label in siblings
    if (isClickingOnEdge && !id) {
        // Look for text elements in the parent container that might be the edge label
        const parent = target.parentElement;
        if (parent) {
            const textElements = parent.querySelectorAll('text, tspan');
            for (const textEl of Array.from(textElements)) {
                const label = textEl.textContent?.trim();
                if (label) {
                    textContent = label;
                    if (debugMode) console.log('Found edge label from sibling:', label);
                    break;
                }
            }

            // Also try to extract IDs from parent's siblings
            if (parent.parentElement) {
                const siblings = Array.from(parent.parentElement.children);
                for (const sibling of siblings) {
                    if (sibling !== parent) {
                        const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                        for (const sid of siblingIds) {
                            if (!foundIds.includes(sid)) {
                                foundIds.push(sid);
                                if (debugMode) console.log('Found ID from sibling:', sid);
                            }
                        }
                    }
                }

                // Re-determine ID after collecting from siblings
                if (foundIds.length > 0) {
                    id = determineElementId(foundIds);
                    if (debugMode) console.log('Re-determined ID from siblings:', id);
                }
            }
        }
    }

    // If we clicked on a shape and only have text, use the first ID we found
    if (isClickingOnShape && !id && foundIds.length > 0) {
        id = foundIds[0];
        if (debugMode) console.log('Using first ID for shape:', id);
    }

    if (debugMode) {
        console.log('Final result:', { id, textContent, isClickingOnEdge, isClickingOnShape, isTextClick });
    }

    return { id, textContent, isTextClick };
};