#!/usr/bin/env tsx
/**
 * Parses DiagramConversation D2 errors CSV and outputs a markdown file
 * with one heading per error, details (error message), and d2 code in ```d2 blocks.
 *
 * Usage: npx tsx scripts/d2-quality-analysis/csv-errors-to-markdown.ts
 * Input: data/d2-quality-analysis/2026-03-11/DiagramConversation_d2_errors_03_11_2026.csv
 * Output: data/d2-quality-analysis/2026-03-11/d2_errors_details.md
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const CSV_PATH = join(
  process.cwd(),
  'data/d2-quality-analysis/2026-03-11/DiagramConversation_d2_errors_03_11_2026.csv'
);
const OUT_PATH = join(
  process.cwd(),
  'data/d2-quality-analysis/2026-03-11/d2_errors_details.md'
);

const ERROR_MESSAGE_COLUMN = 9;
const LLM_RESPONSE_COLUMN = 14;

/**
 * Parse CSV with quoted fields that may contain newlines and escaped quotes ("")
 */
function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    const next = content[i + 1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes) {
      if (c === ',') {
        row.push(field);
        field = '';
        continue;
      }
      if (c === '\n' || c === '\r') {
        if (c === '\r' && next === '\n') i++;
        row.push(field);
        if (row.length > 0 && row.some((cell) => cell.trim() !== '')) {
          rows.push(row);
        }
        row = [];
        field = '';
        continue;
      }
    }

    field += c;
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    if (row.length > 0) rows.push(row);
  }

  return rows;
}

function extractD2Block(llmResponse: string): string {
  const startMarker = '```d2';
  const endMarker = '```';
  const startIdx = llmResponse.indexOf(startMarker);
  if (startIdx === -1) return '';
  const afterStart = startIdx + startMarker.length;
  const contentStart = llmResponse.slice(afterStart).match(/^\s*\n?/)?.[0].length ?? 0;
  const from = afterStart + contentStart;
  const endIdx = llmResponse.indexOf(endMarker, from);
  if (endIdx === -1) return llmResponse.slice(from).trim();
  return llmResponse.slice(from, endIdx).trim();
}

function main() {
  const content = readFileSync(CSV_PATH, 'utf-8');
  const rows = parseCsv(content);
  const header = rows[0];
  if (
    header[ERROR_MESSAGE_COLUMN] !== 'errorMessage' ||
    header[LLM_RESPONSE_COLUMN] !== 'llmResponse'
  ) {
    throw new Error(
      `Expected columns errorMessage (${ERROR_MESSAGE_COLUMN}) and llmResponse (${LLM_RESPONSE_COLUMN}). Got: ${header.join(', ')}`
    );
  }

  const dataRows = rows.slice(1);
  const sections: string[] = [
    '# D2 compilation errors — details and code',
    '',
    `Generated from \`DiagramConversation_d2_errors_03_11_2026.csv\`. ${dataRows.length} error(s).`,
    '',
  ];

  dataRows.forEach((row, index) => {
    const errorMessage = row[ERROR_MESSAGE_COLUMN] ?? '';
    const llmResponse = row[LLM_RESPONSE_COLUMN] ?? '';
    const d2Code = extractD2Block(llmResponse);

    const heading = `## Error ${index + 1}`;
    sections.push(heading);
    sections.push('');
    sections.push('### Details');
    sections.push('');
    sections.push(errorMessage.trim());
    sections.push('');
    if (d2Code) {
      sections.push('### D2 code');
      sections.push('');
      sections.push('```d2');
      sections.push(d2Code);
      sections.push('```');
    } else {
      sections.push('### D2 code');
      sections.push('');
      sections.push('*(No \`\`\`d2\`\`\` block found in response)*');
    }
    sections.push('');
  });

  const markdown = sections.join('\n');
  writeFileSync(OUT_PATH, markdown, 'utf-8');
  console.log(`Wrote ${dataRows.length} error(s) to ${OUT_PATH}`);
}

main();
