import { initializeClickContext, walkDomTreeForIds, searchEdgeInParentGroups, findEdgeByProximity, aggressiveShapeSearch } from './domWalk';
import { determineElementId, isEdgePattern } from './attrs';
export const findElementIdInDomTree = (
    target: HTMLElement,
    wrapper: HTMLElement
): { id: string | null; textContent: string | null; isTextClick: boolean } => {
    const context = initializeClickContext(target);
    const { isTextClick } = context;
    let { isClickingOnEdge, isClickingOnShape, textContent } = context;

    const domWalkResult = walkDomTreeForIds(target, wrapper, isTextClick);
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
        const edgeSearch = searchEdgeInParentGroups(target, foundIds);
        foundIds = edgeSearch.ids;
        textContent = edgeSearch.textContent || textContent;

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
        } else {
        }
    }

    if (isClickingOnEdge && !id) {
        const proximityIds = findEdgeByProximity(target);
        if (proximityIds.length > 0) {
            foundIds.push(...proximityIds);
            id = determineElementId(foundIds);
        }
    }

    if (isClickingOnShape && !id && foundIds.length > 0) {
        id = foundIds[0];
    }

    if (isClickingOnShape && !id) {
        foundIds = aggressiveShapeSearch(target, wrapper, foundIds);

        if (foundIds.length > 0) {
            id = determineElementId(foundIds);
        } else {
        }
    }


    if (isClickingOnEdge && !isTextClick && target) {
        // Collect all text/tspan nodes and join their content — some renderers split labels
        // across multiple <tspan> elements which can lead to only the first character
        // being picked up if we break early. Concatenate all pieces.
        let labelText: string | null = null;
        const labelElements = Array.from(target.querySelectorAll('text, tspan')) as HTMLElement[];
        const collected = labelElements.map(el => (el.textContent || '').trim()).filter(s => s.length > 0);
        if (collected.length > 0) {
            labelText = collected.join(' ');
        }

        if (!labelText && target.parentElement) {
            const parentLabels = Array.from(target.parentElement.querySelectorAll('text, tspan')) as HTMLElement[];
            const parentCollected = parentLabels.map(el => (el.textContent || '').trim()).filter(s => s.length > 0);
            if (parentCollected.length > 0) labelText = parentCollected.join(' ');
        }

        if (labelText) {
            textContent = labelText;
        }
    }
    return { id, textContent, isTextClick };
};
