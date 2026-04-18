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
 * Keywords that are valid D2 style keys or shape names but must not be used as
 * standalone node/container IDs. Unlike STRUCTURAL_KEYWORDS, legitimate uses
 * include lines like `stroke: red` inside a style map — those must stay untouched.
 */
const RESERVED_STYLE_SHAPE_NODE_IDS = ['stroke', 'step'] as const;

/**
 * For `stroke: … {` / `step: … {` on one line: rename unless the value before `{` is
 * clearly a stroke color literal (hex or one lowercase word). Empty value means
 * `stroke: {` / `step: {` — a nested map using a reserved id (must rename).
 */
function shouldRenameStrokeStepNodeValue(betweenColonAndBrace: string): boolean {
  const inner = betweenColonAndBrace.trim();
  if (inner === '') return true;
  if (/^#[0-9a-fA-F]{3,8}$/i.test(inner)) return false;
  if (/^[a-z]+$/.test(inner)) return false;
  return true;
}

/** Content of the first `"..."` after `keyword:` at line start (handles `\"` escapes). */
function extractQuotedValueAfterStrokeStepKey(line: string, keyword: string): string | null {
  const prefix = new RegExp(`^\\s*${keyword}\\s*:\\s*"`);
  const m = line.match(prefix);
  if (!m || m.index === undefined) return null;
  let i = m.index + m[0].length;
  let out = '';
  while (i < line.length) {
    const c = line[i];
    if (c === '\\' && i + 1 < line.length) {
      out += line[i + 1];
      i += 2;
      continue;
    }
    if (c === '"') return out;
    out += c;
    i++;
  }
  return null;
}

/**
 * `stroke: "#RRGGBB"` / `stroke: "red"` inside `style: { }` are valid — not node IDs.
 */
function isQuotedStrokeOrStepStyleColorLine(line: string, keyword: string): boolean {
  const inner = extractQuotedValueAfterStrokeStepKey(line, keyword);
  if (inner === null) return false;
  const t = inner.trim();
  if (t === '') return false;
  if (/^#[0-9a-fA-F]{3,8}$/i.test(t)) return true;
  if (/^[a-z]+$/.test(t)) return true;
  return false;
}

/**
 * True when `keyword` is used as a node/container ID on this line (not as a style value).
 */
function lineUsesKeywordAsNodeId(line: string, keyword: string): boolean {
  if (line.trimStart().startsWith('#')) return false;
  const idStart = new RegExp(`^\\s*${keyword}\\s*:`);
  if (!idStart.test(line)) return false;
  // Quoted value — node label mistake unless it is clearly a stroke color literal
  if (new RegExp(`^\\s*${keyword}\\s*:\\s*"`).test(line)) {
    return !isQuotedStrokeOrStepStyleColorLine(line, keyword);
  }
  const braceIdx = line.indexOf('{');
  if (braceIdx === -1) return false;
  const colonIdx = line.indexOf(':');
  const afterColon = line.slice(colonIdx + 1, braceIdx);
  return shouldRenameStrokeStepNodeValue(afterColon);
}

/**
 * Rule 1b — Rename `stroke` and `step` when used as node/container IDs.
 *
 * `stroke` and `step` are reserved as style property and shape names. When the LLM
 * declares `stroke: "Something" {` or `step: "Phase 1" {`, D2 mis-parses or fails.
 * One-line `stroke: <color> {` is left unchanged when `<color>` is hex or a single
 * lowercase word. Bare `stroke: {` / `step: {` (nested container) is always renamed.
 * Quoted colors `stroke: "#RRGGBB"` / `stroke: "navy"` (e.g. inside `style: { }`) are
 * left unchanged.
 */
function renameReservedStyleShapeNodeIds(code: string): string {
  const lines = code.split('\n');

  const renamedKeywords = new Set<string>();
  for (const line of lines) {
    for (const kw of RESERVED_STYLE_SHAPE_NODE_IDS) {
      if (lineUsesKeywordAsNodeId(line, kw)) renamedKeywords.add(kw);
    }
  }

  if (renamedKeywords.size === 0) return code;

  const refRegexes = new Map<string, RegExp>();
  for (const kw of renamedKeywords) {
    refRegexes.set(kw, new RegExp(`(?<![a-zA-Z0-9_])${kw}(?![a-zA-Z0-9_])`, 'g'));
  }

  return lines
    .map((line) => {
      if (line.trimStart().startsWith('#')) return line;

      let result = line;
      for (const kw of RESERVED_STYLE_SHAPE_NODE_IDS) {
        if (!lineUsesKeywordAsNodeId(line, kw)) continue;
        const declRe = new RegExp(`^(\\s*)${kw}(\\s*):`);
        result = result.replace(declRe, (_, indent: string, space: string) => `${indent}${kw}_container${space}:`);
      }

      if (/->|<->|<-/.test(result)) {
        for (const [kw, re] of refRegexes) {
          re.lastIndex = 0;
          result = result.replace(re, `${kw}_container`);
        }
      }

      return result;
    })
    .join('\n');
}

// Matches `class` (any capitalisation) at the start of a line (possibly indented) as a node ID.
// `shape: class` is safe — starts with `shape:`, not `class:`.
// `class_id: ...` is safe — `_` follows `class`, failing the `(\s*):` portion.
const CLASS_KEYWORD_NODE_ID_RE = /^(\s*)(class)(\s*):/i;

// Word-boundary regex for renaming `class` references on connection lines (case-insensitive).
const CLASS_REF_RE = /(?<![a-zA-Z0-9_])class(?![a-zA-Z0-9_])/gi;

/**
 * Rule 1c — Rename `class` / `CLASS` (any capitalisation) when used as a node/container ID.
 *
 * `class` is a reserved D2 shape name. The LLM sometimes generates it in ALL-CAPS
 * (e.g. `CLASS: { shape: sql_table ... }`), treating it as a regular container ID.
 * This causes compilation errors because D2 interprets `class` case-insensitively
 * as its built-in shape keyword.
 *
 * Detection: a line that starts (after optional indentation) with `class` in any
 * capitalisation followed immediately by `:` is a node/container declaration.
 *
 * Examples:
 *   CLASS: {            →  class_container: {
 *   CLASS: "My Class" { →  class_container: "My Class" {
 *   class: {            →  class_container: {
 *   shape: class        →  unchanged  (value position, not ID)
 *   class_id: "INT [PK]"→  unchanged  (`_` breaks the match)
 *   Student -> CLASS    →  Student -> class_container  (connection reference)
 */
function renameClassKeywordNodeId(code: string): string {
  const lines = code.split('\n');

  // First pass: check if any line uses `class` (any case) as a node ID.
  const hasClassNodeId = lines.some(
    (line) => !line.trimStart().startsWith('#') && CLASS_KEYWORD_NODE_ID_RE.test(line),
  );

  if (!hasClassNodeId) return code;

  return lines
    .map((line) => {
      if (line.trimStart().startsWith('#')) return line;

      // Rename the declaration (e.g. `CLASS: ...` → `class_container: ...`)
      let result = line.replace(CLASS_KEYWORD_NODE_ID_RE, (_, indent, _kw, space) => {
        return `${indent}class_container${space}:`;
      });

      // On connection lines, also rename bare `class`/`CLASS` references.
      if (/->|<->|<-/.test(result)) {
        CLASS_REF_RE.lastIndex = 0;
        result = result.replace(CLASS_REF_RE, 'class_container');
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
 * Rule 4 — Escape unescaped square brackets inside quoted strings within
 * UML method parameter lists (class shape).
 *
 * In D2 `shape: class` method signatures, quoted type strings inside the
 * parameter parentheses require `[` and `]` to be escaped as `\[` and `\]`.
 * Without escaping, patterns like `(items "CartItem[]")` or
 * `(data "map[string]string")` cause compilation errors.
 *
 * Field-value types (`: "Type[]"`) and return types (after `)`) do NOT need
 * this escaping — only quoted types within `(...)` do.
 *
 * Examples:
 *   +placeOrder(items "CartItem[]"): "Order"
 *     →  +placeOrder(items "CartItem\[\]"): "Order"
 *   +sendEmail(to string, data "map[string]string"): void
 *     →  +sendEmail(to string, data "map\[string\]string"): void
 *   +getItems(): "Item[]"
 *     →  unchanged (return type, outside parens)
 *   +items: "Item[]"
 *     →  unchanged (field declaration, no parens)
 *   +method(ids "uint64\[\]"): void
 *     →  unchanged (already escaped)
 */
function escapeSquareBracketsInMethodParams(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const trimmed = line.trimStart();
      // Only process lines that look like UML method signatures:
      // must start with a visibility modifier (+, -, #, ~) and contain parens.
      if (!/^[+\-#~]/.test(trimmed)) return line;

      const parenStart = line.indexOf('(');
      if (parenStart === -1) return line; // no parens → field declaration, skip

      // Find the matching closing paren by tracking nesting depth
      let depth = 0;
      let parenEnd = -1;
      for (let i = parenStart; i < line.length; i++) {
        if (line[i] === '(') depth++;
        else if (line[i] === ')') {
          depth--;
          if (depth === 0) {
            parenEnd = i;
            break;
          }
        }
      }
      if (parenEnd === -1) return line;

      const prefix = line.slice(0, parenStart + 1);
      const params = line.slice(parenStart + 1, parenEnd);
      const suffix = line.slice(parenEnd); // includes ')' and the rest (return type)

      // Within the param list, escape unescaped [ and ] inside quoted strings only
      const escapedParams = params.replace(/"((?:[^"\\]|\\.)*)"/g, (match, content: string) => {
        if (!content.includes('[') && !content.includes(']')) return match;
        const escaped = content
          .replace(/(?<!\\)\[/g, '\\[')
          .replace(/(?<!\\)\]/g, '\\]');
        return `"${escaped}"`;
      });

      if (escapedParams === params) return line;
      return prefix + escapedParams + suffix;
    })
    .join('\n');
}

// D2 attribute keys that may appear inside sql_table blocks but are NOT field
// declarations. We must never quote their values.
const SQL_TABLE_RESERVED_KEYS = new Set([
  'shape',
  'label',
  'near',
  'tooltip',
  'icon',
  'direction',
  'width',
  'height',
  'link',
  'constraint',
]);

// Matches an unquoted square-bracket annotation in a sql_table field value,
// e.g. the `[PK]` in `id: INT [PK]`. Only brackets that are NOT already inside
// a quoted string (i.e. not preceded by `"`) are targeted.
const UNQUOTED_BRACKET_RE = /\[([^\]]*)\]/g;

/**
 * Rule 4b — Escape unquoted square-bracket annotations inside `sql_table` field values.
 *
 * LLMs frequently generate `id: INT [PK]` or `supplier_id: INT [FK]` inside D2
 * `sql_table` blocks. The bare `[...]` causes "unexpected text after unquoted
 * string" compilation errors. The correct D2 form keeps the type unquoted and
 * wraps only the bracket annotation in an escaped quoted string:
 *   `id: INT "\[PK\]"`
 *
 * Only square brackets are targeted — other characters (parens, pipes, etc.)
 * are left untouched.
 *
 * Algorithm:
 *  1. Two-pass: first pass identifies which line ranges are inside an
 *     `sql_table` block (depth-tracked via brace counting).
 *  2. Second pass rewrites only field lines in those ranges: any bare `[...]`
 *     in the unquoted portion of the RHS is replaced with `"\[...\]"`.
 *
 * Safety properties:
 *  - Only touches lines inside detected sql_table blocks.
 *  - Brackets already inside a quoted string are left unchanged.
 *  - Map-value constraint syntax (`id: int {constraint: primary_key}`) is left unchanged.
 *  - Reserved D2 attribute keys (shape, label, near, style.*, etc.) are skipped.
 *  - Streaming-safe: idempotent on correct input.
 *
 * Examples:
 *   id: INT [PK]            →  id: INT "\[PK\]"
 *   supplier_id: INT [FK]   →  supplier_id: INT "\[FK\]"
 *   id: int {constraint: primary_key}  →  unchanged (map-value form)
 *   id: INT "\[PK\]"        →  unchanged (already escaped)
 *   shape: sql_table        →  unchanged (reserved key)
 *   style.fill: "#0A0F25"   →  unchanged (style key)
 */
function quoteSqlTableBracketFields(code: string): string {
  const lines = code.split('\n');

  // --- Pass 1: find line index ranges that are inside an sql_table block ---
  // We track depth with a stack; when we see `shape: sql_table` inside a block
  // we mark the block's line range as needing field-quote treatment.

  // Each entry: { startLine, depth } — the depth at which the block opened.
  interface BlockFrame {
    startLine: number;
    depth: number;
    isSqlTable: boolean;
  }

  // Collect [startLine, endLine] ranges that belong to sql_table blocks.
  const sqlTableRanges: Array<[number, number]> = [];

  const stack: BlockFrame[] = [];
  let depth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trimStart();

    // Skip comment lines
    if (trimmed.startsWith('#')) continue;

    // Count brace opens/closes on this line (outside of quoted strings)
    let inStr = false;
    for (let ci = 0; ci < line.length; ci++) {
      const ch = line[ci];
      if (ch === '\\' && inStr) { ci++; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') {
        depth++;
        stack.push({ startLine: i, depth, isSqlTable: false });
      } else if (ch === '}') {
        if (stack.length > 0) {
          const frame = stack.pop()!;
          if (frame.isSqlTable) {
            sqlTableRanges.push([frame.startLine, i]);
          }
        }
        depth--;
      }
    }

    // Mark the current top-of-stack frame as sql_table when we see `shape: sql_table`
    if (stack.length > 0 && /^\s*shape\s*:\s*sql_table\s*$/.test(line)) {
      stack[stack.length - 1].isSqlTable = true;
    }
  }

  if (sqlTableRanges.length === 0) return code; // no sql_table blocks found

  // Build a fast Set<number> of lines that are inside at least one sql_table block
  const sqlTableLines = new Set<number>();
  for (const [start, end] of sqlTableRanges) {
    for (let li = start + 1; li < end; li++) {
      sqlTableLines.add(li);
    }
  }

  // --- Pass 2: rewrite field lines inside sql_table blocks ---
  return lines
    .map((line, idx) => {
      if (!sqlTableLines.has(idx)) return line;

      const trimmed = line.trimStart();
      if (trimmed.startsWith('#')) return line;

      // Must be a key: value line (not a bare `}` or empty line)
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) return line;

      const key = line.slice(0, colonIdx).trim();
      const afterColon = line.slice(colonIdx + 1);
      const rhs = afterColon.trim();

      // Skip reserved D2 attribute keys and style.* / dot-path keys
      if (SQL_TABLE_RESERVED_KEYS.has(key) || key.includes('.')) return line;

      // Skip map-value form: value contains { (constraint block)
      if (rhs.includes('{')) return line;

      // Only act when the RHS contains at least one `[` (quoted or unquoted)
      if (!rhs.includes('[')) return line;

      // Walk the RHS character-by-character and fix brackets in two scenarios:
      //  • Unquoted [content]  →  wrap as  "\[content\]"
      //  • "[content]" (quoted but unescaped brackets)  →  escape to  "\[content\]"
      // Already-escaped sequences (\[ \]) inside quoted strings are passed through.
      let result = '';
      let inQ = false;
      let i = 0;
      while (i < rhs.length) {
        const ch = rhs[i];

        // Inside a quoted string, pass through already-escaped chars unchanged
        if (ch === '\\' && inQ) {
          result += ch + (rhs[i + 1] ?? '');
          i += 2;
          continue;
        }

        if (ch === '"') {
          inQ = !inQ;
          result += ch;
          i++;
          continue;
        }

        if (!inQ && ch === '[') {
          // Unquoted [ — wrap the whole [content] as "\[content\]"
          const closeIdx = rhs.indexOf(']', i + 1);
          if (closeIdx === -1) {
            result += rhs.slice(i);
            i = rhs.length;
            continue;
          }
          const content = rhs.slice(i + 1, closeIdx);
          result += `"\\[${content}\\]"`;
          i = closeIdx + 1;
          continue;
        }

        if (inQ && ch === '[') {
          // Unescaped [ inside a quoted string — escape it in-place
          result += '\\[';
          i++;
          continue;
        }

        if (inQ && ch === ']') {
          // Unescaped ] inside a quoted string — escape it in-place
          result += '\\]';
          i++;
          continue;
        }

        result += ch;
        i++;
      }

      if (result === rhs) return line; // nothing changed

      // Reconstruct line preserving original indentation
      const indent = line.slice(0, line.length - line.trimStart().length);
      return `${indent}${key}: ${result}`;
    })
    .join('\n');
}

/**
 * Rule 5 — Auto-upgrade `|md` block string pipe delimiters when content contains pipes.
 *
 * D2 block strings (`|md\ncontent\n|`) are terminated by the FIRST occurrence
 * of the same pipe sequence anywhere in the code after the opening. Any `|` in
 * the content — even inline (e.g. `1.0 | 1.5 | 2.0`) — causes premature
 * termination and a compilation error.
 *
 * This rule targets only `|md` blocks (markdown). The closing delimiter is
 * located by scanning line-by-line for a line whose ENTIRE trimmed content is
 * exactly the closing pipe sequence (e.g. `  |` trims to `|`). This means pipe
 * characters embedded mid-line in the content (e.g. `1.0 | 1.5`) are safely
 * skipped — they never trim to a bare `|`. If the content pipe count is >=
 * the delimiter count, both opening and closing delimiters are upgraded.
 *
 * Examples:
 *   label: |md\n  1.0 | 1.5\n  |   →  label: ||md\n  1.0 | 1.5\n  ||
 *   label: ||md\n  a || b\n  ||     →  label: |||md\n  a || b\n  |||
 *   label: |md\n  plain text\n  |   →  unchanged
 *   code: |python\n  a | b\n  |     →  unchanged (only md is handled here)
 */
function upgradeBlockStringDelimiters(code: string): string {
  const lines = code.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Detect a markdown block string opener only: a line ending with one-or-more
    // `|` followed by exactly `md`, preceded by a colon-style assignment.
    // e.g. `  label: |md`, `node: ||md`
    const openMatch = line.match(/^(.*?:\s*)(\|+)(md)(\s*)$/);
    if (openMatch) {
      const [, linePrefix, openPipes, langTag, trailingSpace] = openMatch;
      const pipeCount = openPipes.length;
      const closingSeq = '|'.repeat(pipeCount);

      // Find the closing delimiter: first subsequent line whose trimmed content
      // is exactly the closing pipe sequence (handles indented closings like `  |`).
      let closingIdx = -1;
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].trim() === closingSeq) {
          closingIdx = j;
          break;
        }
      }

      if (closingIdx !== -1) {
        const contentLines = lines.slice(i + 1, closingIdx);
        const contentText = contentLines.join('\n');

        // Count the maximum number of consecutive `|` characters in the content.
        let maxPipes = 0;
        let cur = 0;
        for (const ch of contentText) {
          cur = ch === '|' ? cur + 1 : 0;
          if (cur > maxPipes) maxPipes = cur;
        }

        if (maxPipes >= pipeCount) {
          // Upgrade: the new delimiter must strictly exceed the max pipes in content.
          const newCount = maxPipes + 1;
          const newPipes = '|'.repeat(newCount);

          result.push(`${linePrefix}${newPipes}${langTag}${trailingSpace}`);
          result.push(...contentLines);

          // Reconstruct the closing line, preserving its original indentation and
          // any trailing whitespace that followed the old closing pipes.
          const closingLine = lines[closingIdx];
          const closingIndent = /^(\s*)/.exec(closingLine)?.[1] ?? '';
          const closingTrail = /\|+(\s*)$/.exec(closingLine)?.[1] ?? '';
          result.push(`${closingIndent}${newPipes}${closingTrail}`);

          i = closingIdx + 1;
          continue;
        }

        // No upgrade needed — emit the block unchanged.
        result.push(line);
        result.push(...contentLines);
        result.push(lines[closingIdx]);
        i = closingIdx + 1;
        continue;
      }
    }

    result.push(line);
    i++;
  }

  return result.join('\n');
}

/**
 * Rule 7 (skipped during streaming) — Close unclosed structural braces at the end of truncated D2 code.
 *
 * When the LLM hits its output token limit mid-generation, the D2 code is cut
 * off with one or more unclosed `{` blocks, producing "maps must be terminated
 * with }" compilation errors. This rule detects that condition and appends the
 * missing `}` characters so the code at least compiles (the last partial node
 * may be empty, but the diagram renders).
 *
 * SAFETY GUARANTEES
 * - Valid, balanced code    → depth 0 at end  → returned unchanged (no-op)
 * - Extra `}` in code       → depth goes negative → returned unchanged
 * - `{`/`}` inside "..." strings, |...| block strings, or # comments are
 *   skipped — they never affect the depth counter.
 *
 * This rule MUST NOT run on streaming (partial) code — pass isStreaming=true
 * to preprocessD2Code to skip it during streaming compilation.
 */
function balanceUnclosedBraces(code: string): string {
  let depth = 0;
  let i = 0;
  const len = code.length;

  while (i < len) {
    const ch = code[i];

    // Line comment: skip to end of line
    if (ch === '#') {
      while (i < len && code[i] !== '\n') i++;
      continue;
    }

    // Double-quoted string: skip contents respecting \ escapes
    if (ch === '"') {
      i++; // skip opening "
      while (i < len) {
        if (code[i] === '\\') { i += 2; continue; } // escaped char
        if (code[i] === '"') { i++; break; }         // closing "
        i++;
      }
      continue;
    }

    // Block string: |...|  ||...||  |||...|||  etc.
    // Count leading pipes to know how many are needed to close.
    if (ch === '|') {
      let pipeCount = 0;
      while (i + pipeCount < len && code[i + pipeCount] === '|') pipeCount++;

      // Skip optional language tag after the opening pipes (e.g. |md, |python)
      let j = i + pipeCount;
      while (j < len && code[j] !== '\n' && code[j] !== '|') j++;

      // Advance past the opening pipes + language tag
      i = j;

      // Now scan for the matching closing sequence of the same pipe count
      const closingSeq = '|'.repeat(pipeCount);
      const closeIdx = code.indexOf(closingSeq, i);
      if (closeIdx === -1) {
        // Unclosed block string — skip to end
        i = len;
      } else {
        i = closeIdx + pipeCount;
      }
      continue;
    }

    // Structural braces
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      // Extra closing brace — not a truncation scenario; leave code unchanged
      if (depth < 0) return code;
    }

    i++;
  }

  if (depth === 0) return code; // already balanced

  // Append missing closing braces, one per line
  const suffix = '\n' + '}'.repeat(depth).split('').join('\n');
  return code + suffix;
}

// Maps common LLM-generated direction aliases to valid D2 direction values.
const DIRECTION_ALIAS_MAP: Record<string, string> = {
  'top-down': 'down',
  'top_down': 'down',
  'bottom-up': 'up',
  'bottom_up': 'up',
  'left-right': 'right',
  'left_right': 'right',
  'right-left': 'left',
  'right_left': 'left',
  'top': 'up',
  'bottom': 'down',
  'horizontal': 'right',
  'vertical': 'down',
  'TD': 'down',
  'LR': 'right',
  'RL': 'left',
  'BT': 'up',
};

const DIRECTION_LINE_RE = /^(\s*(?:[\w.]+\.)?direction\s*:\s*)(\S+)(\s*(?:#.*)?)$/;

/**
 * Rule 8 — Correct invalid direction values to valid D2 direction values.
 *
 * D2 only accepts `up`, `down`, `left`, `right` as direction values.
 * LLMs frequently generate invalid values like `top-down`, `bottom-up`,
 * `left-right`, `top`, `horizontal`, etc. This rule maps those aliases
 * to the correct D2 values so the diagram compiles cleanly.
 */
function fixInvalidDirectionValues(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const match = DIRECTION_LINE_RE.exec(line);
      if (!match) return line;
      const [, prefix, value, suffix] = match;
      const corrected = DIRECTION_ALIAS_MAP[value];
      if (!corrected) return line;
      return `${prefix}${corrected}${suffix}`;
    })
    .join('\n');
}

/**
 * Runs all preprocessing rules against raw D2 source code in sequence.
 * Returns sanitized D2 code ready for compilation.
 *
 * @param isStreaming - When true, skips Rule 6 (brace balancing). Partial code
 *   during streaming compilation is intentionally incomplete and must not be
 *   modified by the truncation-repair rule.
 */
export function preprocessD2Code(d2Code: string, isStreaming = false): string {
  let processed = d2Code;
  processed = renameStructuralKeywordContainers(processed);
  processed = renameReservedStyleShapeNodeIds(processed);
  processed = renameClassKeywordNodeId(processed);
  processed = escapeUnescapedInnerQuotes(processed);
  processed = sanitizeDollarSigns(processed);
  processed = escapeSquareBracketsInMethodParams(processed);
  processed = quoteSqlTableBracketFields(processed);
  processed = upgradeBlockStringDelimiters(processed);
  processed = fixInvalidDirectionValues(processed);
  if (!isStreaming) {
    processed = balanceUnclosedBraces(processed);
  }
  return processed;
}
