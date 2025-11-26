

import { EDITOR_CONFIG } from '../editor-config';
import { EdgeSearchResult, EdgeCandidate } from './types';
import { extractIdsFromClasses, isEdgePattern } from './element-utils';

export const searchEdgeInParentGroups = (
    target: HTMLElement,
    foundIds: string[],
    debugMode: boolean
): EdgeSearchResult => {
    let textContent: string | null = null;
    let groupElement = target.parentElement;
    let maxLevels = EDITOR_CONFIG.MAX_EDGE_SEARCH_LEVELS;

    if (debugMode) console.log('🔍 Edge clicked but no ID found - searching more thoroughly...');

    while (groupElement && maxLevels > 0) {
        if (debugMode) console.log('   🔗 Edge search level', (EDITOR_CONFIG.MAX_EDGE_SEARCH_LEVELS - maxLevels), ':', groupElement.tagName);

        // Look for text elements in this group that might be the edge label
        const textElements = groupElement.querySelectorAll('text, tspan');
        for (const textEl of Array.from(textElements)) {
            const label = textEl.textContent?.trim();
            if (label) {
                textContent = label;
                if (debugMode) console.log('   Found edge label:', label);
            }
        }

        // Try to extract IDs from this group and its children
        const groupIds = extractIdsFromClasses(groupElement as HTMLElement);
        for (const gid of groupIds) {
            if (!foundIds.includes(gid)) {
                foundIds.push(gid);
                if (debugMode) console.log('   ✅ Found edge ID from group:', gid);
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
                            if (debugMode) console.log('   ✅ Found edge ID from sibling:', sid);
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

export const findEdgeByProximity = (target: HTMLElement, debugMode: boolean): string[] => {
    if (debugMode) console.log('🎯 Using proximity-based edge detection fallback...');

    const clickedRect = target.getBoundingClientRect();
    const clickX = clickedRect.left + clickedRect.width / 2;
    const clickY = clickedRect.top + clickedRect.height / 2;
    if (debugMode) console.log('   Click position:', { x: clickX, y: clickY });

    const svgRoot = target.closest('svg');
    if (!svgRoot) {
        if (debugMode) console.log('   ❌ No SVG root found');
        return [];
    }

    const allElements = svgRoot.querySelectorAll('*');
    const edgeCandidates: EdgeCandidate[] = [];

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
        if (debugMode) console.log(`   ✅ Found ${edgeCandidates.length} edge candidates, closest at ${closest.distance.toFixed(2)}px:`, closest.ids);
        return closest.ids;
    }

    if (debugMode) console.log('   ❌ No edge candidates found with proximity search');
    return [];
};
