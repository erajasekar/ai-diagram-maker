/**
 * Utilities for handling SVG element selection and ID extraction
 * Used by SvgRenderer for identifying clicked diagram elements
 */

import { EDITOR_CONFIG, SVG_ELEMENTS, PATTERNS } from './editor-config';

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
    return SVG_ELEMENTS.TEXT_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.TEXT_TAGS[number]);
};

/**
 * Check if an element is an SVG shape element (rect, circle, path, etc.)
 */
export const isShapeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.SHAPE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.SHAPE_TAGS[number]);
};

/**
 * Check if an element is likely an edge/connection element (path or line)
 */
export const isEdgeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.EDGE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.EDGE_TAGS[number]);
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

/**
 * Extract all possible IDs from base64-encoded class names
 */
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

/**
 * Check if an ID looks like an edge pattern
 */
export const isEdgePattern = (id: string): boolean => {
    return PATTERNS.EDGE.test(id);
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
 * Initialize click context from target element
 */
const initializeClickContext = (target: HTMLElement, debugMode: boolean) => {
    const isTextClick = isTextElement(target);
    const isClickingOnEdge = isEdgeElement(target);
    const isClickingOnShape = isShapeElement(target);
    let textContent: string | null = null;

    console.log('🎯 CLICK DETECTED on element:', target.tagName);

    if (isTextClick) {
        textContent = target.textContent?.trim() || null;
        console.log('📝 Text element clicked, content:', textContent);
        if (debugMode) console.log('Clicked on text element:', textContent);
    }

    if (isClickingOnEdge) {
        console.log('🔗 Edge element detected:', target.tagName);
        if (debugMode) console.log('Clicked on edge element:', target.tagName);
    } else if (isClickingOnShape) {
        console.log('🔲 Shape element detected:', target.tagName);
        if (debugMode) console.log('Clicked on shape element:', target.tagName);
    }

    return { isTextClick, isClickingOnEdge, isClickingOnShape, textContent };
};

/**
 * Walk up DOM tree collecting IDs from elements
 */
const walkDomTreeForIds = (
    startElement: HTMLElement,
    wrapper: HTMLElement,
    isTextClick: boolean,
    debugMode: boolean
): { foundIds: string[]; parentIds: string[]; textContent: string | null; isClickingOnEdge: boolean; isClickingOnShape: boolean } => {
    let el: HTMLElement | null = startElement;
    const foundIds: string[] = [];
    const parentIds: string[] = [];
    let textContent: string | null = null;
    let isClickingOnEdge = isEdgeElement(startElement);
    let isClickingOnShape = isShapeElement(startElement);

    if (isTextClick) {
        textContent = startElement.textContent?.trim() || null;
    }

    while (el && el !== wrapper) {
        // Check for direct ID attributes
        const dataId = extractIdFromAttributes(el);
        if (dataId) {
            if (debugMode) console.log('Found direct ID:', dataId);
            foundIds.push(dataId);
            return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
        }

        // Try to decode base64 class names
        const decodedIds = extractIdsFromClasses(el);
        for (const id of decodedIds) {
            if (!foundIds.includes(id)) {
                foundIds.push(id);
                if (debugMode) console.log('Decoded ID from class:', id);

                // Track parent IDs for text clicks
                if (isTextClick && !isEdgePattern(id)) {
                    parentIds.push(id);
                    console.log('👪 Parent ID tracked:', id, '| Total parents:', parentIds.length);
                    if (debugMode) console.log('Tracking parent ID for text click:', id);
                }
            }
        }

        // Update edge/shape flags while walking up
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

    console.log('📋 All found IDs:', foundIds);
    console.log('👪 Parent IDs:', parentIds);
    if (debugMode) console.log('All found IDs:', foundIds);
    if (debugMode) console.log('Parent IDs:', parentIds);

    return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
};

/**
 * Search for edge IDs by walking up parent groups
 */
const searchEdgeInParentGroups = (
    target: HTMLElement,
    foundIds: string[],
    debugMode: boolean
): { ids: string[]; textContent: string | null } => {
    let textContent: string | null = null;
    let groupElement = target.parentElement;
    let maxLevels = EDITOR_CONFIG.MAX_EDGE_SEARCH_LEVELS;

    console.log('🔍 Edge clicked but no ID found - searching more thoroughly...');
    if (debugMode) console.log('Searching for edge information...');

    while (groupElement && maxLevels > 0) {
        console.log('   🔗 Edge search level', (EDITOR_CONFIG.MAX_EDGE_SEARCH_LEVELS - maxLevels), ':', groupElement.tagName);

        // Look for text elements in this group that might be the edge label
        const textElements = groupElement.querySelectorAll('text, tspan');
        for (const textEl of Array.from(textElements)) {
            const label = textEl.textContent?.trim();
            if (label) {
                textContent = label;
                console.log('   Found edge label:', label);
                if (debugMode) console.log('Found edge label:', label);
            }
        }

        // Try to extract IDs from this group and its children
        const groupIds = extractIdsFromClasses(groupElement as HTMLElement);
        for (const gid of groupIds) {
            if (!foundIds.includes(gid)) {
                foundIds.push(gid);
                console.log('   ✅ Found edge ID from group:', gid);
                if (debugMode) console.log('Found ID from group:', gid);
            }
        }

        // Also check ALL siblings at this level
        if (groupElement.parentElement) {
            const siblings = Array.from(groupElement.parentElement.children);
            for (const sibling of siblings) {
                if (sibling !== groupElement) {
                    const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                    for (const sid of siblingIds) {
                        if (!foundIds.includes(sid)) {
                            foundIds.push(sid);
                            console.log('   ✅ Found edge ID from sibling:', sid);
                            if (debugMode) console.log('Found ID from sibling:', sid);
                        }
                    }
                }
            }
        }

        groupElement = groupElement.parentElement;
        maxLevels--;
    }

    return { ids: foundIds, textContent };
};

/**
 * Find closest edge by proximity when other methods fail
 */
const findEdgeByProximity = (target: HTMLElement, debugMode: boolean): string[] => {
    console.log('🎯 Using proximity-based edge detection fallback...');
    if (debugMode) console.log('Attempting proximity-based edge detection...');

    const clickedRect = target.getBoundingClientRect();
    const clickX = clickedRect.left + clickedRect.width / 2;
    const clickY = clickedRect.top + clickedRect.height / 2;
    console.log('   Click position:', { x: clickX, y: clickY });

    const svgRoot = target.closest('svg');
    if (!svgRoot) {
        console.log('   ❌ No SVG root found');
        return [];
    }

    const allElements = svgRoot.querySelectorAll('*');
    const edgeCandidates: Array<{ element: HTMLElement; ids: string[]; distance: number }> = [];

    for (const elem of Array.from(allElements)) {
        const ids = extractIdsFromClasses(elem as HTMLElement);
        const hasEdgeId = ids.some(id => isEdgePattern(id));

        if (hasEdgeId) {
            const rect = (elem as HTMLElement).getBoundingClientRect();
            const elemX = rect.left + rect.width / 2;
            const elemY = rect.top + rect.height / 2;
            const distance = Math.sqrt(Math.pow(clickX - elemX, 2) + Math.pow(clickY - elemY, 2));

            edgeCandidates.push({
                element: elem as HTMLElement,
                ids: ids.filter(id => isEdgePattern(id)),
                distance
            });
        }
    }

    if (edgeCandidates.length > 0) {
        edgeCandidates.sort((a, b) => a.distance - b.distance);
        const closest = edgeCandidates[0];
        console.log(`   ✅ Found ${edgeCandidates.length} edge candidates, closest at ${closest.distance.toFixed(2)}px:`, closest.ids);
        if (debugMode) console.log('Closest edge by proximity:', closest.ids);
        return closest.ids;
    }

    console.log('   ❌ No edge candidates found with proximity search');
    return [];
};

/**
 * Aggressively search for shape IDs by checking all ancestors and siblings
 */
const aggressiveShapeSearch = (
    target: HTMLElement,
    wrapper: HTMLElement,
    foundIds: string[]
): string[] => {
    console.log('🔍 Shape click with no ID - searching more aggressively...');

    let currentElement = target.parentElement;
    let searchLevels = 0;

    while (currentElement && currentElement !== wrapper && searchLevels < EDITOR_CONFIG.MAX_SHAPE_SEARCH_LEVELS) {
        console.log(`   Level ${searchLevels}: Checking element:`, currentElement.tagName, 'class:', currentElement.className);

        // Check current element
        const currentIds = extractIdsFromClasses(currentElement);
        if (currentIds.length > 0) {
            foundIds.push(...currentIds);
            console.log('   ✅ Found IDs at this level:', currentIds);
        }

        // Check ALL siblings
        if (currentElement.parentElement) {
            const allSiblings = Array.from(currentElement.parentElement.children);
            console.log(`   Checking ${allSiblings.length} siblings...`);
            for (const sibling of allSiblings) {
                const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                if (siblingIds.length > 0) {
                    foundIds.push(...siblingIds);
                    console.log('   ✅ Found IDs in sibling:', sibling.tagName, ':', siblingIds);
                }
            }
        }

        currentElement = currentElement.parentElement;
        searchLevels++;
    }

    console.log('   Total IDs found after aggressive search:', foundIds);
    return foundIds;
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
    // Initialize click context
    const context = initializeClickContext(target, debugMode);
    const { isTextClick } = context;
    let { isClickingOnEdge, isClickingOnShape, textContent } = context;

    // Walk DOM tree to collect IDs
    const domWalkResult = walkDomTreeForIds(target, wrapper, isTextClick, debugMode);
    let { foundIds } = domWalkResult;
    const { parentIds } = domWalkResult;
    textContent = domWalkResult.textContent || textContent;
    isClickingOnEdge = domWalkResult.isClickingOnEdge;
    isClickingOnShape = domWalkResult.isClickingOnShape;

    // For text clicks, use the most specific parent ID
    if (isTextClick && parentIds.length > 0) {
        const id = parentIds[parentIds.length - 1];
        console.log('✅ Using most specific parent ID for text:', id, '| Text:', textContent);
        console.log('   (Selected from', parentIds.length, 'parents:', parentIds.join(' > '), ')');
        if (debugMode) console.log('Using most specific parent ID for text:', id);
        return { id, textContent, isTextClick };
    }

    // Determine the best ID from what we found
    let id = determineElementId(foundIds);
    if (debugMode) console.log('Determined ID:', id);

    // If we clicked on an edge element but got a node ID, try to find edge pattern
    if (isClickingOnEdge && id && !isEdgePattern(id)) {
        const edgeId = foundIds.find(fid => isEdgePattern(fid));
        if (edgeId) {
            id = edgeId;
            if (debugMode) console.log('Adjusted to edge pattern ID:', id);
        } else if (foundIds.length >= 2) {
            id = foundIds[0] + ' -> ' + foundIds[1];
            if (debugMode) console.log('Constructed edge ID from nodes:', id);
        }
    }

    // Edge-specific searches
    if (isClickingOnEdge && !id) {
        const edgeSearch = searchEdgeInParentGroups(target, foundIds, debugMode);
        foundIds = edgeSearch.ids;
        textContent = edgeSearch.textContent || textContent;

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
            console.log('✅ Re-determined edge ID:', id);
            if (debugMode) console.log('Re-determined ID from groups:', id);
        } else {
            console.log('❌ Still no edge ID found after thorough search');
        }
    }

    // Proximity-based fallback for edges
    if (isClickingOnEdge && !id) {
        const proximityIds = findEdgeByProximity(target, debugMode);
        if (proximityIds.length > 0) {
            foundIds.push(...proximityIds);
            id = determineElementId(foundIds);
            console.log('   ✅ Using proximity-detected edge ID:', id);
        }
    }

    // Shape-specific handling
    if (isClickingOnShape && !id && foundIds.length > 0) {
        id = foundIds[0];
        if (debugMode) console.log('Using first ID for shape:', id);
    }

    // Aggressive shape search
    if (isClickingOnShape && !id) {
        foundIds = aggressiveShapeSearch(target, wrapper, foundIds);

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
            console.log('✅ Found ID after aggressive search:', id);
        } else {
            console.log('❌ No IDs found even after aggressive search');
        }
    }

    console.log('🎬 FINAL RESULT:', { id, textContent, isClickingOnEdge, isClickingOnShape, isTextClick });
    if (debugMode) {
        console.log('Final result:', { id, textContent, isClickingOnEdge, isClickingOnShape, isTextClick });
    }

    return { id, textContent, isTextClick };
};
