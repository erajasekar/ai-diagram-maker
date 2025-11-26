import { ElementSelectionResult } from './types';
import {
    determineElementId,
    isEdgePattern
} from './element-utils';
import {
    initializeClickContext,
    walkDomTreeForIds
} from './dom-walker';
import {
    searchEdgeInParentGroups,
    findEdgeByProximity
} from './edge-search';
import { aggressiveShapeSearch } from './shape-search';


export const findElementIdInDomTree = (
    target: HTMLElement,
    wrapper: HTMLElement,
    debugMode: boolean = false
): ElementSelectionResult => {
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
        if (debugMode) console.log('✅ Using most specific parent ID for text:', id, '| Text:', textContent);
        if (debugMode) console.log('   (Selected from', parentIds.length, 'parents:', parentIds.join(' > '), ')');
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
            if (debugMode) console.log('✅ Re-determined edge ID:', id);
        } else {
            if (debugMode) console.log('❌ Still no edge ID found after thorough search');
        }
    }

    // Proximity-based fallback for edges
    if (isClickingOnEdge && !id) {
        const proximityIds = findEdgeByProximity(target, debugMode);
        if (proximityIds.length > 0) {
            foundIds.push(...proximityIds);
            id = determineElementId(foundIds);
            if (debugMode) console.log('   ✅ Using proximity-detected edge ID:', id);
        }
    }

    // Shape-specific handling
    if (isClickingOnShape && !id && foundIds.length > 0) {
        id = foundIds[0];
        if (debugMode) console.log('Using first ID for shape:', id);
    }

    // Aggressive shape search
    if (isClickingOnShape && !id) {
        foundIds = aggressiveShapeSearch(target, wrapper, foundIds, debugMode);

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
            if (debugMode) console.log('✅ Found ID after aggressive search:', id);
        } else {
            if (debugMode) console.log('❌ No IDs found even after aggressive search');
        }
    }

    if (debugMode) console.log('🎬 FINAL RESULT:', { id, textContent, isClickingOnEdge, isClickingOnShape, isTextClick });

    return { id, textContent, isTextClick };
};

export * from './types';
export * from './element-utils';
