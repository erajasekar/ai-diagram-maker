import { EDITOR_CONFIG, PATTERNS } from '../editor-config';
import { decodeHtmlEntities, tryAtob } from './utils';

export const extractIdFromAttributes = (element: HTMLElement): string | null => {
    return (
        element.getAttribute("data-node-id") ||
        element.getAttribute("data-elem-id") ||
        element.getAttribute("id")
    );
};

export const tryDecodeBase64Class = (className: string): string | null => {
    if (PATTERNS.BASE64.test(className) && className.length > EDITOR_CONFIG.MIN_BASE64_LENGTH) {
        const decodedRaw = tryAtob(className);
        if (!decodedRaw) return null;
        try {
            return decodeHtmlEntities(decodedRaw);
        } catch {
            return null;
        }
    }
    return null;
};

export const extractIdsFromClasses = (element: HTMLElement): string[] => {
    let className: string | null = null;

    if (element instanceof SVGElement && typeof element.className === 'object' && 'baseVal' in element.className) {
        className = (element.className as SVGAnimatedString).baseVal;
    } else {
        className = element.getAttribute('class');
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

export const isEdgePattern = (id: string): boolean => {
    return PATTERNS.EDGE.test(id);
};

export const determineElementId = (foundIds: string[]): string | null => {
    if (foundIds.length === 0) return null;

    const hasEdgePattern = foundIds.some(id => isEdgePattern(id));

    if (hasEdgePattern) {
        return foundIds.find(id => isEdgePattern(id)) || foundIds[0];
    }

    if (foundIds.length === 1) return foundIds[0];

    if (foundIds.length === 2 && foundIds[0] !== foundIds[1]) return foundIds.join(' -> ');

    return foundIds[0];
};
