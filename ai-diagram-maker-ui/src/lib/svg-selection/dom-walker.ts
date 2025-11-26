

import { ClickContext, DomWalkResult } from './types';
import {
    isTextElement,
    isEdgeElement,
    isShapeElement,
    extractIdFromAttributes,
    extractIdsFromClasses,
    isEdgePattern
} from './element-utils';

export const initializeClickContext = (target: HTMLElement, debugMode: boolean): ClickContext => {
    const isTextClick = isTextElement(target);
    const isClickingOnEdge = isEdgeElement(target);
    const isClickingOnShape = isShapeElement(target);
    let textContent: string | null = null;

    if (debugMode) console.log('🎯 CLICK DETECTED on element:', target.tagName);

    if (isTextClick) {
        textContent = target.textContent?.trim() || null;
        if (debugMode) console.log('📝 Text element clicked, content:', textContent);
    }

    if (isClickingOnEdge) {
        if (debugMode) console.log('🔗 Edge element detected:', target.tagName);
    } else if (isClickingOnShape) {
        if (debugMode) console.log('🔲 Shape element detected:', target.tagName);
    }

    return { isTextClick, isClickingOnEdge, isClickingOnShape, textContent };
};

export const walkDomTreeForIds = (
    startElement: HTMLElement,
    wrapper: HTMLElement,
    isTextClick: boolean,
    debugMode: boolean
): DomWalkResult => {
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
                    if (debugMode) console.log('👪 Parent ID tracked:', id, '| Total parents:', parentIds.length);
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

    if (debugMode) {
        console.log('📋 All found IDs:', foundIds);
        console.log('👪 Parent IDs:', parentIds);
    }

    return { foundIds, parentIds, textContent, isClickingOnEdge, isClickingOnShape };
};
