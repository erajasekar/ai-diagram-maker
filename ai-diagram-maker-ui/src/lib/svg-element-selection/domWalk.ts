import { EDITOR_CONFIG } from '../editor-config';
import { isTextElement, isEdgeElement, isShapeElement } from './checks';
import { extractIdFromAttributes, extractIdsFromClasses, isEdgePattern, determineElementId } from './attrs';

const initializeClickContext = (target: HTMLElement, debugMode: boolean) => {
    const isTextClick = isTextElement(target);
    const isClickingOnEdge = isEdgeElement(target);
    const isClickingOnShape = isShapeElement(target);
    let textContent: string | null = null;

    

        if (isTextClick) {
        textContent = target.textContent?.trim() || null;
    }

    if (isClickingOnEdge) {
    } else if (isClickingOnShape) {
    }

    return { isTextClick, isClickingOnEdge, isClickingOnShape, textContent };
};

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
        const dataId = extractIdFromAttributes(el);
        if (dataId) {
            foundIds.push(dataId);
            return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
        }

        const decodedIds = extractIdsFromClasses(el);
        for (const id of decodedIds) {
            if (!foundIds.includes(id)) {
                foundIds.push(id);
                if (isTextClick && !isEdgePattern(id)) {
                    parentIds.push(id);
                }
            }
        }

        if (!isClickingOnEdge && isEdgeElement(el)) {
            isClickingOnEdge = true;
        }
        if (!isClickingOnShape && isShapeElement(el)) {
            isClickingOnShape = true;
        }

        el = el.parentElement;
    }

    

    return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
};

const searchEdgeInParentGroups = (
    target: HTMLElement,
    foundIds: string[],
    debugMode: boolean
): { ids: string[]; textContent: string | null } => {
    let textContent: string | null = null;
    let groupElement = target.parentElement;
    let maxLevels = EDITOR_CONFIG.MAX_EDGE_SEARCH_LEVELS;

    

    while (groupElement && maxLevels > 0) {
        

        const textElements = groupElement.querySelectorAll('text, tspan');
        for (const textEl of Array.from(textElements)) {
            const label = textEl.textContent?.trim();
            if (label) {
                textContent = label;
            }
        }

        const groupIds = extractIdsFromClasses(groupElement as HTMLElement);
        for (const gid of groupIds) {
            if (!foundIds.includes(gid)) {
                foundIds.push(gid);
            }
        }

        if (groupElement.parentElement) {
            const siblings = Array.from(groupElement.parentElement.children);
            for (const sibling of siblings) {
                if (sibling !== groupElement) {
                    const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                    for (const sid of siblingIds) {
                        if (!foundIds.includes(sid)) {
                            foundIds.push(sid);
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

const findEdgeByProximity = (target: HTMLElement, debugMode: boolean): string[] => {
    

    const clickedRect = target.getBoundingClientRect();
    const clickX = clickedRect.left + clickedRect.width / 2;
    const clickY = clickedRect.top + clickedRect.height / 2;
    

    const svgRoot = target.closest('svg');
    if (!svgRoot) {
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
            return closest.ids;
        }

        return [];
};

const aggressiveShapeSearch = (
    target: HTMLElement,
    wrapper: HTMLElement,
    foundIds: string[],
    debugMode: boolean
): string[] => {
    

    let currentElement = target.parentElement;
    let searchLevels = 0;

    while (currentElement && currentElement !== wrapper && searchLevels < EDITOR_CONFIG.MAX_SHAPE_SEARCH_LEVELS) {
        

        const currentIds = extractIdsFromClasses(currentElement);
        if (currentIds.length > 0) {
            foundIds.push(...currentIds);
        }

        if (currentElement.parentElement) {
            const allSiblings = Array.from(currentElement.parentElement.children);
            for (const sibling of allSiblings) {
                const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                    if (siblingIds.length > 0) {
                        foundIds.push(...siblingIds);
                        
                    }
            }
        }

        currentElement = currentElement.parentElement;
        searchLevels++;
    }

    
    return foundIds;
};

export {
    initializeClickContext,
    walkDomTreeForIds,
    searchEdgeInParentGroups,
    findEdgeByProximity,
    aggressiveShapeSearch
};
