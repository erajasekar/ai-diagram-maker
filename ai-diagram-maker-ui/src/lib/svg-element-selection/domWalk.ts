import { EDITOR_CONFIG } from '../editor-config';
import { isTextElement, isEdgeElement, isShapeElement } from './checks';
import { extractIdFromAttributes, extractIdsFromClasses, isEdgePattern, determineElementId } from './attrs';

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
            if (debugMode) console.log('Found direct ID:', dataId);
            foundIds.push(dataId);
            return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
        }

        const decodedIds = extractIdsFromClasses(el);
        for (const id of decodedIds) {
            if (!foundIds.includes(id)) {
                foundIds.push(id);
                if (debugMode) console.log('Decoded ID from class:', id);

                if (isTextClick && !isEdgePattern(id)) {
                    parentIds.push(id);
                    console.log('👪 Parent ID tracked:', id, '| Total parents:', parentIds.length);
                    if (debugMode) console.log('Tracking parent ID for text click:', id);
                }
            }
        }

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

        const textElements = groupElement.querySelectorAll('text, tspan');
        for (const textEl of Array.from(textElements)) {
            const label = textEl.textContent?.trim();
            if (label) {
                textContent = label;
                console.log('   Found edge label:', label);
                if (debugMode) console.log('Found edge label:', label);
            }
        }

        const groupIds = extractIdsFromClasses(groupElement as HTMLElement);
        for (const gid of groupIds) {
            if (!foundIds.includes(gid)) {
                foundIds.push(gid);
                console.log('   ✅ Found edge ID from group:', gid);
                if (debugMode) console.log('Found ID from group:', gid);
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

        const currentIds = extractIdsFromClasses(currentElement);
        if (currentIds.length > 0) {
            foundIds.push(...currentIds);
            console.log('   ✅ Found IDs at this level:', currentIds);
        }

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

export {
    initializeClickContext,
    walkDomTreeForIds,
    searchEdgeInParentGroups,
    findEdgeByProximity,
    aggressiveShapeSearch
};
