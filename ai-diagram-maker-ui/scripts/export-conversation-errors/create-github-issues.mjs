#!/usr/bin/env node
/**
 * Create GitHub issues from conversation-errors JSON.
 * Requires: GITHUB_TOKEN env, and path to conversation-errors JSON.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_xxx node scripts/export-conversation-errors/create-github-issues.mjs data/export-conversation-errors/conversation-errors_03-12_to_03-14.json
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');

const OWNER = 'erajasekar';
const REPO = 'ai-diagram-maker';

function buildTitle(entry) {
  const promptPreview = (entry.prompt || '').slice(0, 50).replace(/\n/g, ' ').trim();
  const firstErr = (entry.errorMessage || '').match(/"errmsg":"([^"]+)"/);
  const errType = firstErr
    ? firstErr[1].replace(/^index:\d+:\d+:\s*/, '').slice(0, 55)
    : 'D2 compilation error';
  return (
    'D2 error: ' +
    errType +
    (promptPreview ? ' — ' + promptPreview + (promptPreview.length >= 50 ? '…' : '') : '')
  ).slice(0, 255);
}

function buildBody(entry) {
  const d2Code = (entry.d2Code || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return [
    '## diagramId',
    '`' + (entry.diagramId || '') + '`',
    '',
    '## userPrompt',
    entry.prompt || '',
    '',
    '## errorMessage',
    entry.errorMessage || '',
    '',
    '## D2 code',
    '```d2',
    d2Code,
    '```',
  ].join('\n');
}

async function createIssue(token, entry, existingIssueNumber = null) {
  const title = buildTitle(entry);
  const body = buildBody(entry);
  const url = existingIssueNumber
    ? `https://api.github.com/repos/${OWNER}/${REPO}/issues/${existingIssueNumber}`
    : `https://api.github.com/repos/${OWNER}/${REPO}/issues`;
  const method = existingIssueNumber ? 'PATCH' : 'POST';
  const payload = existingIssueNumber ? { body, title } : { title, body };
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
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
    console.error('Set GITHUB_TOKEN to create/update issues.');
    process.exit(1);
  }
  const jsonPath =
    process.argv[2] ||
    resolve(root, 'data/export-conversation-errors/conversation-errors_03-12_to_03-14.json');
  const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
  if (!Array.isArray(data) || data.length === 0) {
    console.error('No entries in JSON.');
    process.exit(1);
  }

  const first = data[0];
  console.log('Updating issue #53 with full body...');
  await createIssue(token, first, 53);
  console.log('Updated #53');

  for (let i = 1; i < data.length; i++) {
    const entry = data[i];
    const issue = await createIssue(token, entry);
    console.log(`Created #${issue.number}: ${issue.title.slice(0, 60)}...`);
  }
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
