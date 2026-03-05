export { decodeHtmlEntities, tryAtob } from './utils';
export { isTextElement, isShapeElement, isEdgeElement } from './checks';
export { extractIdFromAttributes, tryDecodeBase64Class, extractIdsFromClasses, isEdgePattern, determineElementId } from './attrs';
export { initializeClickContext, walkDomTreeForIds, searchEdgeInParentGroups, findEdgeByProximity, aggressiveShapeSearch } from './domWalk';

export { findElementIdInDomTree } from './finder';
export {
  findMatchingShapeElements,
  findMatchingEdgeElements,
  findMatchingEdgeElementsExcluding,
  findShapeFromIcon,
  clearDiagramHighlights,
  clearDropTargetHighlight,
  applyShapeHighlight,
  applyEdgeHighlight,
  applyEdgeHoverHighlight,
  applyIconHighlight,
  applyDropTargetHighlight,
} from './highlight';
