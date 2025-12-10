/**
 * Extractor module - re-exports all extraction functionality
 */

export { extractHighlightedBlock } from './block-extraction';
export type { ExtractedBlock } from './block-extraction';
export { findMatchingLineIndex } from './line-matching';
export { normalizeWhitespace, sanitizeForCompare } from './utilities';
