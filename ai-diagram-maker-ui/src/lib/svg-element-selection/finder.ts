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


    // Patch: For edge block clicks, try to extract label text from child <text> or <tspan> elements
    if (isClickingOnEdge && !isTextClick && target) {
        let labelText = null;
        // Search for <text> or <tspan> within the clicked edge group
        const labelElements = target.querySelectorAll('text, tspan');
        for (const el of Array.from(labelElements)) {
            const txt = el.textContent?.trim();
            if (txt && txt.length > 0) {
                labelText = txt;
                break;
            }
        }
        // If not found, try parent group
        if (!labelText && target.parentElement) {
            const parentLabels = target.parentElement.querySelectorAll('text, tspan');
            for (const el of Array.from(parentLabels)) {
                const txt = el.textContent?.trim();
                if (txt && txt.length > 0) {
                    labelText = txt;
                    break;
                }
            }
        }
        if (labelText) {
            textContent = labelText;
        }
    }
    return { id, textContent, isTextClick };
};
