import { initializeClickContext, walkDomTreeForIds, searchEdgeInParentGroups, findEdgeByProximity, aggressiveShapeSearch } from './domWalk';
import { determineElementId, isEdgePattern } from './attrs';
export const findElementIdInDomTree = (
    target: HTMLElement,
    wrapper: HTMLElement,
    debugMode: boolean = false
): { id: string | null; textContent: string | null; isTextClick: boolean } => {
    const context = initializeClickContext(target, debugMode);
    const { isTextClick } = context;
    let { isClickingOnEdge, isClickingOnShape, textContent } = context;

    const domWalkResult = walkDomTreeForIds(target, wrapper, isTextClick, debugMode);
    let { foundIds } = domWalkResult;
    const { parentIds } = domWalkResult;
    textContent = domWalkResult.textContent || textContent;
    isClickingOnEdge = domWalkResult.isClickingOnEdge;
    isClickingOnShape = domWalkResult.isClickingOnShape;

    if (isTextClick && parentIds.length > 0) {
        const id = parentIds[parentIds.length - 1];
        return { id, textContent, isTextClick };
    }

    let id = determineElementId(foundIds);

    if (isClickingOnEdge && id && !isEdgePattern(id)) {
        const edgeId = foundIds.find(fid => isEdgePattern(fid));
        if (edgeId) {
            id = edgeId;
        } else if (foundIds.length >= 2) {
            id = foundIds[0] + ' -> ' + foundIds[1];
        }
    }

    if (isClickingOnEdge && !id) {
        const edgeSearch = searchEdgeInParentGroups(target, foundIds, debugMode);
        foundIds = edgeSearch.ids;
        textContent = edgeSearch.textContent || textContent;

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
        } else {
        }
    }

    if (isClickingOnEdge && !id) {
        const proximityIds = findEdgeByProximity(target, debugMode);
        if (proximityIds.length > 0) {
            foundIds.push(...proximityIds);
            id = determineElementId(foundIds);
        }
    }

    if (isClickingOnShape && !id && foundIds.length > 0) {
        id = foundIds[0];
    }

    if (isClickingOnShape && !id) {
        foundIds = aggressiveShapeSearch(target, wrapper, foundIds, debugMode);

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
        } else {
        }
    }


    return { id, textContent, isTextClick };
};
