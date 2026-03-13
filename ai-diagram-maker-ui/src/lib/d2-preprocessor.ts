/**
 * D2 code preprocessor — sanitizes special characters in D2 source before
 * it reaches the compiler. Both client-side and server-side compilers run
 * this before calling d2.compile().
 *
 * Rules are applied in order. New rules can be added to preprocessD2Code().
 */

// Characters/sequences that validly follow a closing double-quote in D2:
//   end-of-input, `{`, `#` (comment), `;`, `,`, or a connection arrow
const VALID_POST_QUOTE_RE = /^(\s*)(#|\{|;|,|->|<->|<-|$)/;

/**
 * Given a line and a start index (the position immediately after an opening `"`),
 * returns the index of the *real* closing `"` using context heuristics.
 *
 * A `"` is treated as the real closing quote only when what follows (after
 * optional whitespace) is a valid D2 post-value token: end-of-line, `{`, `#`,
 * `;`, `,`, or a connection arrow. A `"` followed by other characters is
 * treated as an inner quote that should be escaped.
 *
 * Returns -1 when no valid closing quote can be identified.
 */
function findContextualStringEnd(line: string, fromIdx: number): number {
  for (let i = fromIdx; i < line.length; i++) {
    if (line[i] === '\\') {
      i++; // skip escaped character
      continue;
    }
    if (line[i] === '"') {
      const after = line.slice(i + 1);
      if (VALID_POST_QUOTE_RE.test(after)) return i;
      // Not a valid post-quote context — this " is an inner quote; keep scanning
    }
  }
  return -1;
}

// Structural keywords that have special D2 meaning and must never be used as
// container/node IDs. Legitimate D2 use of these keywords is always of the
// form `keyword: {` (block only, no label string). If a label string follows
// the colon the LLM is treating the keyword as a regular container ID, which
// causes a compilation error or silently broken behaviour.
const STRUCTURAL_KEYWORDS = ['classes', 'layers', 'scenarios', 'steps', 'vars'] as const;
const STRUCTURAL_KEYWORDS_RE = new RegExp(
  `^(\\s*)(${STRUCTURAL_KEYWORDS.join('|')})(\\s*):(\\s*)(?!\\s*(?:\\{|$))`,
);

/**
 * Rule 1 — Rename structural D2 keywords used (wrongly) as container IDs.
 *
 * The keywords `classes`, `layers`, `scenarios`, `steps`, and `vars` are
 * reserved D2 directives. When the LLM uses them as regular container names
 * (e.g. `classes: Java Classes {`) D2 misinterprets the block. This rule
 * detects lines where one of those keywords appears as a node/container
 * declaration (keyword followed by a colon and then a label, not just `{`)
 * and renames the ID to `keyword_container` so it compiles cleanly.
 *
 * Legitimate D2 uses of these keywords are never followed by a label string
 * before `{`, so they are left untouched.
 *
 * Examples:
 *   classes: Java Classes {   →  classes_container: Java Classes {
 *   steps: Step-by-Step {     →  steps_container: Step-by-Step {
 *   layers: { base: { ... } } →  unchanged (legitimate D2)
 *   vars: { x: 10 }           →  unchanged (legitimate D2)
 */
function renameStructuralKeywordContainers(code: string): string {
  const lines = code.split('\n');

  // First pass: collect which structural keywords are used as node/container IDs.
  // A keyword used as a node ID has a quoted label (or other non-`{` content) after the colon.
  // The same keyword may appear in connection arrows — those references must also be renamed.
  const renamedKeywords = new Set<string>();
  for (const line of lines) {
    if (line.trimStart().startsWith('#')) continue;
    const m = line.match(STRUCTURAL_KEYWORDS_RE);
    if (m) renamedKeywords.add(m[2]); // capture group 2 is the keyword
  }

  if (renamedKeywords.size === 0) return code;

  // Pre-build word-boundary regexes for each renamed keyword so we can also fix
  // connection arrow lines where the bare keyword still appears as a node reference.
  const refRegexes = new Map<string, RegExp>();
  for (const kw of renamedKeywords) {
    // Negative lookbehind/lookahead ensures we match whole identifiers only,
    // not substrings like `layers_container` (the _ after `layers` stops the match).
    refRegexes.set(kw, new RegExp(`(?<![a-zA-Z0-9_])${kw}(?![a-zA-Z0-9_])`, 'g'));
  }

  // Second pass: rename container declarations and, on connection lines, fix references.
  return lines
    .map((line) => {
      if (line.trimStart().startsWith('#')) return line;

      // Rename the container declaration itself (e.g. `layers: "X" {` → `layers_container: "X" {`)
      let result = line.replace(STRUCTURAL_KEYWORDS_RE, (_, indent, keyword, space, valueSpace) => {
        return `${indent}${keyword}_container${space}:${valueSpace}`;
      });

      // For connection arrow lines, also rename bare keyword references
      // (e.g. `layers -> y` → `layers_container -> y`).
      // We only do this on connection lines to avoid accidentally touching quoted strings
      // on unrelated attribute lines.
      if (/->|<->|<-/.test(result)) {
        for (const [kw, re] of refRegexes) {
          re.lastIndex = 0; // reset global regex state before each use
          result = result.replace(re, `${kw}_container`);
        }
      }

      return result;
    })
    .join('\n');
}

/**
 * Rule 2 — Escape unescaped double quotes inside double-quoted label strings.
 *
 * Processes line by line. For each line it:
 *  1. Finds the first D2 key-value colon that is NOT inside a quoted string.
 *  2. Finds the opening `"` of the value.
 *  3. Uses context-aware scanning to locate the *real* closing `"` (i.e. the
 *     one followed by a valid D2 post-value token), skipping `"` characters
 *     that appear in the middle of the label content.
 *  4. Escapes any unescaped `"` found between the opening and real closing quotes.
 *
 * Examples:
 *   key: "The "fast" path" {  →  key: "The \"fast\" path" {
 *   key: "Already \"ok\""     →  unchanged
 *   style.fill: "#E8EAF6"     →  unchanged (no inner quotes)
 */
function escapeUnescapedInnerQuotes(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      if (line.trimStart().startsWith('#')) return line; // skip comment lines

      // Step 1: find the first colon that is NOT inside a double-quoted string
      let inString = false;
      let colonIdx = -1;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && inString) {
          i++; // skip escaped char
          continue;
        }
        if (line[i] === '"') {
          inString = !inString;
          continue;
        }
        if (!inString && line[i] === ':') {
          colonIdx = i;
          break;
        }
      }
      if (colonIdx === -1) return line;

      // Step 2: find the opening " of the value (skip whitespace after colon)
      let openQuoteIdx = -1;
      for (let i = colonIdx + 1; i < line.length; i++) {
        const ch = line[i];
        if (ch === ' ' || ch === '\t') continue;
        if (ch === '"') {
          openQuoteIdx = i;
          break;
        }
        break; // non-whitespace, non-quote — not a string value
      }
      if (openQuoteIdx === -1) return line;

      // Step 3: find the real closing " using post-quote context heuristics
      const closeQuoteIdx = findContextualStringEnd(line, openQuoteIdx + 1);
      if (closeQuoteIdx === -1) return line;

      // Step 4: escape any unescaped " within the string content
      const content = line.slice(openQuoteIdx + 1, closeQuoteIdx);
      // Negative lookbehind: match " not preceded by \
      const fixed = content.replace(/(?<!\\)"/g, '\\"');
      if (fixed === content) return line; // nothing to change

      return (
        line.slice(0, openQuoteIdx + 1) + // prefix up to and including opening "
        fixed +
        line.slice(closeQuoteIdx) // closing " and everything after
      );
    })
    .join('\n');
}

/**
 * Rule 3 — Replace bare `$` in double-quoted strings with "dollar ".
 *
 * D2 interprets `$` inside double-quoted strings as the start of a variable
 * substitution (`${varname}`), throwing "substitutions must begin on {" when
 * no `{` follows. Escaping `$` is not supported in D2.
 *
 * `$` followed by `{` is left untouched to preserve intentional substitutions.
 *
 * Examples:
 *   "CAPEX: $166.55M"   →  "CAPEX: dollar 166.55M"
 *   "Value: ${myVar}"   →  unchanged
 */
function sanitizeDollarSigns(code: string): string {
  // Match double-quoted strings, correctly handling already-escaped chars inside
  return code.replace(/"((?:[^"\\]|\\.)*)"/g, (match, content: string) => {
    if (!content.includes('$')) return match;
    const sanitized = content.replace(/\$(?!\{)/g, 'dollar ');
    return `"${sanitized}"`;
  });
}

/**
 * Runs all preprocessing rules against raw D2 source code in sequence.
 * Returns sanitized D2 code ready for compilation.
 */
export function preprocessD2Code(d2Code: string): string {
  let processed = d2Code;
  processed = renameStructuralKeywordContainers(processed);
  processed = escapeUnescapedInnerQuotes(processed);
  processed = sanitizeDollarSigns(processed);
  return processed;
}
