export { decodeHtmlEntities, tryAtob } from './utils';
export { isTextElement, isShapeElement, isEdgeElement } from './checks';
export { extractIdFromAttributes, tryDecodeBase64Class, extractIdsFromClasses, isEdgePattern, determineElementId } from './attrs';
export { initializeClickContext, walkDomTreeForIds, searchEdgeInParentGroups, findEdgeByProximity, aggressiveShapeSearch } from './domWalk';

// Primary exported function (keeps same name as before)
export { findElementIdInDomTree } from './finder';
