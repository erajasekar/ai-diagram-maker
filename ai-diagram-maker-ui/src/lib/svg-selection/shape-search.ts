import { EDITOR_CONFIG } from '../editor-config';
import { extractIdsFromClasses } from './element-utils';


export const aggressiveShapeSearch = (
    target: HTMLElement,
    wrapper: HTMLElement,
    foundIds: string[],
    debugMode: boolean
): string[] => {
    if (debugMode) console.log('🔍 Shape click with no ID - searching more aggressively...');

    let currentElement = target.parentElement;
    let searchLevels = 0;

    while (currentElement && currentElement !== wrapper && searchLevels < EDITOR_CONFIG.MAX_SHAPE_SEARCH_LEVELS) {
        if (debugMode) console.log(`   Level ${searchLevels}: Checking element:`, currentElement.tagName, 'class:', currentElement.className);

        // Check current element
        const currentIds = extractIdsFromClasses(currentElement);
        if (currentIds.length > 0) {
            foundIds.push(...currentIds);
            if (debugMode) console.log('   ✅ Found IDs at this level:', currentIds);
        }

        // Check ALL siblings
        if (currentElement.parentElement) {
            const allSiblings = Array.from(currentElement.parentElement.children);
            if (debugMode) console.log(`   Checking ${allSiblings.length} siblings...`);
            for (const sibling of allSiblings) {
                const siblingIds = extractIdsFromClasses(sibling as HTMLElement);
                if (siblingIds.length > 0) {
                    foundIds.push(...siblingIds);
                    if (debugMode) console.log('   ✅ Found IDs in sibling:', sibling.tagName, ':', siblingIds);
                }
            }
        }

        currentElement = currentElement.parentElement;
        searchLevels++;
    }

    if (debugMode) console.log('   Total IDs found after aggressive search:', foundIds);
    return foundIds;
};
