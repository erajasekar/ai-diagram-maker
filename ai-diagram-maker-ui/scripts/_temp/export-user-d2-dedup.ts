#!/usr/bin/env tsx

/**
 * Export a user's D2 code from Supabase Postgres as a single deduped Markdown document.
 *
 * NOTE: This lives in scripts/_temp/ on purpose so it's easy to remove later.
 *
 * Usage:
 *   npx tsx scripts/_temp/export-user-d2-dedup.ts --userId <USER_ID>
 *   npx tsx scripts/_temp/export-user-d2-dedup.ts --userId <USER_ID> --out exports/user.d2.md
 *
 * Env:
 *   SUPABASE_DIRECT_URL is recommended (postgresql://...). DATABASE_URL also works if it's direct.
 */

import * as dotenv from 'dotenv';
import { createHash } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Client } from 'pg';
import { d2ToMermaid } from '../../src/lib/d2-to-mermaid';
import { toMermaidLiveEditUrl } from '../../src/lib/mermaid-live-url';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

type Options = {
  userId: string;
  outPath: string | null;
  separator: string;
  maxTopLevelIds: number;
  skipInstall: boolean;
  appBaseUrl: string | null;
};

type D2Block = {
  title: string;
  code: string;
  workspaceId: string | null;
  diagramId: string | null;
  createdAtIso: string | null;
  appUrl: string | null;
  mermaidLiveUrl: string | null;
};

function normalizeTitleKey(title: string): string {
  return title
    .replace(/[*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function dedupeBlocksByTitle(blocks: D2Block[]): D2Block[] {
  // Blocks are expected to be in most-recent-first order.
  const seen = new Set<string>();
  const result: D2Block[] = [];

  for (const block of blocks) {
    const titleKey = normalizeTitleKey(block.title);
    if (seen.has(titleKey)) continue;
    seen.add(titleKey);
    result.push(block);
  }

  return result;
}

function normalizeCodeForHash(code: string): string {
  // Normalize line endings and ignore trailing whitespace differences.
  return code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function hashNormalizedCode(code: string): string {
  return createHash('sha256').update(normalizeCodeForHash(code), 'utf8').digest('hex');
}

function dedupeBlocksByExactCode(blocks: D2Block[]): D2Block[] {
  // Blocks are expected to be in most-recent-first order.
  const seen = new Set<string>();
  const result: D2Block[] = [];

  for (const block of blocks) {
    const key = hashNormalizedCode(block.code);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(block);
  }

  return result;
}

function parseArgs(argv: string[]): Options {
  const opts: Options = {
    userId: '',
    outPath: null,
    separator: '\n\n-----\n\n',
    maxTopLevelIds: 40,
    skipInstall: false,
    appBaseUrl: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--userId' && argv[i + 1]) opts.userId = argv[++i];
    else if (arg === '--out' && argv[i + 1]) opts.outPath = argv[++i];
    else if (arg === '--separator' && argv[i + 1]) opts.separator = argv[++i];
    else if (arg === '--maxTopLevelIds' && argv[i + 1]) opts.maxTopLevelIds = Number(argv[++i]);
    else if (arg === '--skip-install') opts.skipInstall = true;
    else if (arg === '--appBaseUrl' && argv[i + 1]) opts.appBaseUrl = argv[++i];
  }

  if (!opts.userId) {
    console.error('Missing required --userId');
    console.error('Example: npx tsx scripts/_temp/export-user-d2-dedup.ts --userId 9402...');
    process.exit(1);
  }

  if (!Number.isFinite(opts.maxTopLevelIds) || opts.maxTopLevelIds <= 0) {
    console.error('--maxTopLevelIds must be a positive number');
    process.exit(1);
  }

  return opts;
}

function getAppBaseUrl(explicit: string | null): string {
  const fromEnv =
    explicit ||
    process.env.APP_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null);

  return (fromEnv || 'http://localhost:3000').replace(/\/$/, '');
}

type RawDiagramRow = {
  workspaceId: string;
  diagramId: string;
  diagramTitle: string;
  createdAt: Date;
  version: number;
  code: string;
};

async function fetchLatestDiagramCodesForUser(userId: string): Promise<RawDiagramRow[]> {
  const client = await connectDb();
  try {
    const res = await client.query<{
      workspace_id: string;
      diagram_id: string;
      diagram_title: string;
      created_at: string;
      version: number;
      diagram_code: string;
    }>(
      `
      select distinct on (d.id)
        w.id as workspace_id,
        d.id as diagram_id,
        d.title as diagram_title,
        r."createdAt" as created_at,
        r.version as version,
        r."diagramCode" as diagram_code
      from public."Workspace" w
      join public."Diagram" d on d."workspaceId" = w.id
      join public."DiagramRevision" r on r."diagramId" = d.id
      where w."userId" = $1
        and r."storageType" = 'database'
        and r."diagramCode" is not null
      order by d.id, r.version desc, r."createdAt" desc;
      `,
      [userId],
    );

    return res.rows.map((row) => ({
      workspaceId: row.workspace_id,
      diagramId: row.diagram_id,
      diagramTitle: row.diagram_title,
      createdAt: new Date(row.created_at),
      version: row.version,
      code: row.diagram_code,
    }));
  } finally {
    await client.end();
  }
}

function splitD2IntoPastedBlocks(code: string): string[] {
  const normalized = code.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const titleMatches = Array.from(normalized.matchAll(/^\s*title\s*:\s*\{/gm));

  // If there is 0 or 1 title block, treat the whole text as a single diagram.
  // Splitting in this case can incorrectly separate global style/preamble from the actual diagram.
  if (titleMatches.length <= 1) return [normalized];

  // Multiple title blocks usually means the same diagram was pasted multiple times.
  // Keep any preamble (global styles) with each block so each exported block is self-contained.
  const firstIdx = titleMatches[0]?.index ?? 0;
  const preamble = normalized.slice(0, firstIdx).trim();
  const blocks: string[] = [];

  for (let i = 0; i < titleMatches.length; i++) {
    const start = titleMatches[i]?.index ?? 0;
    const end = i + 1 < titleMatches.length ? (titleMatches[i + 1]?.index ?? normalized.length) : normalized.length;
    const body = normalized.slice(start, end).trim();
    if (!body) continue;
    blocks.push(preamble ? `${preamble}\n\n${body}` : body);
  }

  return blocks.length > 0 ? blocks : [normalized];
}

function buildDiagramAppUrl(appBaseUrl: string, diagramId: string, workspaceId: string): string {
  return `${appBaseUrl}/diagram/${diagramId}?workspace=${workspaceId}`;
}

function safeMermaidLiveUrlFromD2(code: string): string | null {
  try {
    const result = d2ToMermaid(code);
    const mermaid = result.mermaid || '';
    if (!mermaid.trim()) return null;
    return toMermaidLiveEditUrl(mermaid, 'default');
  } catch {
    return null;
  }
}

function extractD2Title(code: string): string {
  const normalized = code.replace(/\r\n?/g, '\n');

  // Prefer markdown title inside: title: { label: |md ... | }
  const titleBlock = normalized.match(
    /^\s*title\s*:\s*\{[\s\S]*?\blabel\s*:\s*\|md\s*([\s\S]*?)^\s*\|\s*$/m,
  );
  if (titleBlock?.[1]) {
    const md = titleBlock[1];
    const h1 = md.match(/^\s*#\s+(.+?)\s*$/m);
    if (h1?.[1]) return h1[1].trim();
  }

  // If there's no explicit title block, prefer the first meaningful comment heading.
  const commentHeading = normalized.match(/^\s*#\s+(.+?)\s*$/m);
  if (commentHeading?.[1]) {
    const candidate = commentHeading[1].trim();
    const ignore = new Set(['Users table', 'Posts table', 'Comments table', 'Relationships', 'Relationship labels']);
    if (candidate.length >= 4 && !ignore.has(candidate)) return candidate;
  }

  // Fallback: first non-empty, non-comment line
  for (const raw of normalized.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#') || line.startsWith('//')) continue;
    return line.slice(0, 80);
  }

  return 'Untitled';
}

function chooseBestTitle(extracted: string, fallback: string): string {
  const cleaned = extracted.trim();
  if (!cleaned) return fallback;

  const tooWeird = cleaned.length < 4 || cleaned.includes('{') || cleaned.includes('}') || cleaned.includes(': {');
  if (tooWeird) return fallback;

  return cleaned;
}

function formatExportDocument(blocks: D2Block[], separator: string): string {
  const safeSeparator = separator.trim() || '---';
  const parts: string[] = [
    '# D2 Diagrams Export',
    '',
    `**Total Diagrams:** ${blocks.length}`,
    '',
  ];

  if (blocks.length === 0) {
    return `${parts.join('\n')}\n`;
  }

  parts.push(safeSeparator, '');

  blocks.forEach((block, index) => {
    const num = index + 1;
    parts.push(`## ${num}. ${block.title}`);
    parts.push('');
    if (block.appUrl) {
      parts.push(`**App URL:** ${block.appUrl}`);
      parts.push('');
    }
    if (block.mermaidLiveUrl) {
      parts.push(`**Mermaid Live URL:** ${block.mermaidLiveUrl}`);
      parts.push('');
    }

    const code = block.code.trim();
    // If code contains triple backticks, use a longer fence to keep Markdown valid.
    const fence = code.includes('```') ? '````' : '```';
    parts.push(`${fence}d2`);
    parts.push(code);
    parts.push(fence);
    parts.push('');
    if (num !== blocks.length) {
      parts.push(safeSeparator, '');
    }
  });

  return `${parts.join('\n')}\n`;
}

function defaultOutPath(userId: string): string {
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return resolve(process.cwd(), 'exports', `d2-user-${safeUserId}.md`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const appBaseUrl = getAppBaseUrl(opts.appBaseUrl);

  const rows = await fetchLatestDiagramCodesForUser(opts.userId);
  rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const expandedBlocks: D2Block[] = [];
  for (const row of rows) {
    const parts = splitD2IntoPastedBlocks(row.code);
    for (const part of parts) {
      const title = chooseBestTitle(extractD2Title(part), row.diagramTitle);
      const appUrl = buildDiagramAppUrl(appBaseUrl, row.diagramId, row.workspaceId);
      const mermaidLiveUrl = safeMermaidLiveUrlFromD2(part);
      expandedBlocks.push({
        title,
        code: part,
        workspaceId: row.workspaceId,
        diagramId: row.diagramId,
        createdAtIso: row.createdAt.toISOString(),
        appUrl,
        mermaidLiveUrl,
      });
    }
  }

  const byTitle = dedupeBlocksByTitle(expandedBlocks);
  const uniqueBlocks = dedupeBlocksByExactCode(byTitle);
  const doc = formatExportDocument(uniqueBlocks, opts.separator);

  const outPath = opts.outPath ? resolve(process.cwd(), opts.outPath) : defaultOutPath(opts.userId);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, doc, 'utf8');

  console.log(
    `[export-user-d2] ✅ Exported ${uniqueBlocks.length.toLocaleString()} unique diagrams (${doc.length.toLocaleString()} chars)`,
  );
  console.log(`[export-user-d2] Output: ${outPath}`);
}

function getDbUrl(): string {
  const direct = process.env.SUPABASE_DIRECT_URL;
  const url = direct || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'Missing DB connection string. Set SUPABASE_DIRECT_URL (recommended) or DATABASE_URL in .env/.env.local.',
    );
  }

  if (url.startsWith('prisma://') || url.startsWith('prisma+postgres://')) {
    throw new Error(
      'DATABASE_URL looks like a Prisma Accelerate/Data Proxy URL. For this CLI, set SUPABASE_DIRECT_URL to a direct Postgres URL (postgresql://...).',
    );
  }

  if (!url.startsWith('postgres://') && !url.startsWith('postgresql://')) {
    throw new Error('DB URL must start with postgresql:// (or postgres://).');
  }

  return url;
}

async function connectDb(): Promise<Client> {
  const client = new Client({ connectionString: getDbUrl() });
  await client.connect();
  return client;
}

main().catch((err) => {
  console.error('[export-user-d2] ❌ Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
