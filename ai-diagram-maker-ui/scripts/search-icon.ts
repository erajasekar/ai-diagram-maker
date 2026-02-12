#!/usr/bin/env tsx

/**
 * Quick icon search script – calls the icon search API and optionally shows the icon in the terminal.
 *
 * Reads ICON_SEARCH_SERVER_URL and ICON_SEARCH_API_KEY from centralized config.
 *
 * Usage:
 *   npx tsx scripts/search-icon.ts "Application Load Balancer"
 *   npx tsx scripts/search-icon.ts "database" --limit 3
 *
 * Optional: install sharp and terminal-image for in-terminal icon preview:
 *   npm install -D sharp terminal-image
 */

import { execSync } from 'node:child_process';
import { config as loadEnv } from 'dotenv';

// Load .env.local first, then .env (needed before importing config)
loadEnv({ path: '.env.local' });
loadEnv();

// Import config after loading env vars
import { config } from '../src/lib/config.js';

function copyToClipboard(text: string): boolean {
  try {
    const platform = process.platform;
    if (platform === 'darwin') {
      execSync('pbcopy', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    }
    if (platform === 'win32') {
      execSync('clip', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    }
    // Linux: try xclip then xsel
    try {
      execSync('xclip -selection clipboard', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    } catch {
      execSync('xsel --clipboard --input', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    }
  } catch {
    return false;
  }
}

const ICON_SEARCH_URI = '/api/icons/search';

interface IconSearchResult {
  url: string;
  name: string;
  category?: string;
  subcategory?: string;
}

interface IconSearchApiResponse {
  icons?: IconSearchResult[];
  total?: number;
  query?: string;
  took?: number;
}

async function searchIcon(query: string, limit: number): Promise<IconSearchApiResponse> {
  const serverUrl = config.icon.serverUrl?.trim();
  const apiKey = config.icon.apiKey?.trim();

  if (!serverUrl) {
    throw new Error('ICON_SEARCH_SERVER_URL is not set. Set it in .env.local or the environment.');
  }
  if (!apiKey) {
    throw new Error('ICON_SEARCH_API_KEY is not set. Set it in .env.local or the environment.');
  }

  const url = `${serverUrl.replace(/\/$/, '')}${ICON_SEARCH_URI}`;
  const body = JSON.stringify({ query, limit });

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Icon search failed: ${res.status} ${res.statusText}\n${text}`);
  }

  return res.json() as Promise<IconSearchApiResponse>;
}

async function showIconInTerminal(iconUrl: string): Promise<boolean> {
  try {
    // Optional: sharp + terminal-image for in-terminal preview (npm install -D sharp terminal-image)
    const sharpMod = await import('sharp').catch(() => null);
    const termImgMod = await import('terminal-image').catch(() => null);
    if (!sharpMod?.default || !termImgMod?.default) return false;

    const sharp = sharpMod.default;
    const terminalImage = termImgMod.default as { buffer: (buf: Buffer, opts?: { width?: number; height?: number }) => Promise<string> };

    const imgRes = await fetch(iconUrl);
    if (!imgRes.ok) return false;

    const buf = Buffer.from(await imgRes.arrayBuffer());
    const pngBuf = await sharp(buf).resize(64, 64).png().toBuffer();
    console.log(await terminalImage.buffer(pngBuf, { width: 8, height: 8 }));
    return true;
  } catch {
    return false;
  }
}

function parseArgs(): { query: string; limit: number } {
  const args = process.argv.slice(2);
  const limitIdx = args.indexOf('--limit');
  const limit = limitIdx >= 0 && args[limitIdx + 1] ? parseInt(args[limitIdx + 1], 10) : 1;
  const query = args.filter((a, i) => a !== '--limit' && i !== limitIdx).join(' ').trim();

  if (!query) {
    console.error('Usage: npx tsx scripts/search-icon.ts "<keyword>" [--limit N]');
    console.error('Example: npx tsx scripts/search-icon.ts "Application Load Balancer" --limit 1');
    process.exit(1);
  }

  return { query, limit: Number.isFinite(limit) && limit > 0 ? limit : 1 };
}

async function main() {
  const { query, limit } = parseArgs();

  console.log(`\n🔍 Searching for icon: "${query}" (limit: ${limit})\n`);

  try {
    const data = await searchIcon(query, limit);
    const icons = data.icons ?? [];

    if (icons.length === 0) {
      console.log('❌ No icon found for this keyword.\n');
      return;
    }

    console.log(`✅ Found ${icons.length} icon(s):\n`);

    const firstUrl = icons[0].url;
    if (copyToClipboard(firstUrl)) {
      console.log('📋 Icon URL copied to clipboard.\n');
    }

    let terminalPreviewAvailable = true;
    for (let i = 0; i < icons.length; i++) {
      const icon = icons[i];
      console.log(`--- Result ${i + 1} ---`);
      console.log(`  Name:     ${icon.name}`);
      if (icon.category) console.log(`  Category: ${icon.category}`);
      if (icon.subcategory) console.log(`  Subcategory: ${icon.subcategory}`);
      console.log(`  URL:      ${icon.url}`);
      console.log('');

      const shown = await showIconInTerminal(icon.url);
      if (!shown) terminalPreviewAvailable = false;
    }
    if (!terminalPreviewAvailable) {
      console.log('(Install sharp + terminal-image for in-terminal icon preview: npm install -D sharp terminal-image)\n');
    }
  } catch (err) {
    console.error('❌', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();
