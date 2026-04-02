import { COMMENT_PREFIXES } from './mermaid-constants';
import {
    CLOSE_BRACE_REGEX,
    OPEN_BRACE_REGEX,
    TRAILING_BLANK_LINES_REGEX,
    WHITESPACE_RUN_REGEX,
} from './mermaid-regex';

export function braceDepthDelta(line: string): number {
    return (line.match(OPEN_BRACE_REGEX) || []).length - (line.match(CLOSE_BRACE_REGEX) || []).length;
}

export function collapseWhitespace(s: string): string {
    return s.replace(WHITESPACE_RUN_REGEX, ' ');
}

export function trimTrailingBlankLines(s: string): string {
    return s.replace(TRAILING_BLANK_LINES_REGEX, '\n');
}

export function isBlankOrCommentLine(line: string): boolean {
    const t = line.trim();
    if (!t) return true;
    return COMMENT_PREFIXES.some((p) => t.startsWith(p));
}
