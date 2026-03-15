#!/usr/bin/env node
/**
 * Add full D2 code as comments to existing GitHub issues (#53–#60).
 * Run after issues have been created; requires GITHUB_TOKEN.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_xxx node scripts/export-conversation-errors/add-d2-comments.mjs
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpDir = resolve(root, 'tmp-issues');

const OWNER = 'erajasekar';
const REPO = 'ai-diagram-maker';

// Issue #60 already has its D2 comment added via MCP
const ISSUE_NUMBERS = [53, 54, 55, 56, 57, 58, 59];

async function addComment(token, issueNumber, body) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/issues/${issueNumber}/comments`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return res.json();
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error('Set GITHUB_TOKEN to add comments.');
    process.exit(1);
  }
  // ISSUE_NUMBERS are 53..59; d2 files are d2-0.txt .. d2-6.txt
  for (let i = 0; i < ISSUE_NUMBERS.length; i++) {
    const issueNum = ISSUE_NUMBERS[i];
    const d2Path = resolve(tmpDir, `d2-${i}.txt`);
    if (!existsSync(d2Path)) {
      console.warn(`Skip #${issueNum}: ${d2Path} not found`);
      continue;
    }
    const d2Code = readFileSync(d2Path, 'utf8');
    const body = `## Full D2 code\n\n\`\`\`d2\n${d2Code}\n\`\`\``;
    await addComment(token, issueNum, body);
    console.log(`Added D2 comment to #${issueNum}`);
  }
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
