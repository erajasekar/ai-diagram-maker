#!/usr/bin/env tsx

/**
 * Script to automate icon availability checking for D2 nodes
 * 
 * This script:
 * 1. Reads the markdown file with D2 node names
 * 2. Searches for icons using the icon search API
 * 3. Updates the Present column with checkboxes (checked if icon found)
 * 4. Updates the Image URL column with the found icon URL
 * 5. Sets Matched column to unchecked checkbox for manual verification
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const MARKDOWN_FILE = path.join(__dirname, 'sortlisted-icons-phase1.md');
const API_BASE_URL = 'http://localhost:3000'; // Adjust if your Next.js server runs on a different port
const BACKUP_FILE = path.join(__dirname, `sortlisted-icons-phase1.backup.${Date.now()}.md`);

interface IconSearchResult {
    url: string;
    library: string;
    id: string;
}

interface ApiResponse {
    results?: IconSearchResult[];
    icons?: IconSearchResult[];
    total?: number;
    query?: string;
    took?: number;
}

interface TableRow {
    node: string;
    present: string;
    url: string;
    matched: string;
}

/**
 * Search for an icon using the Next.js API
 */
async function searchIconAPI(query: string): Promise<string | null> {
    try {
        const url = `${API_BASE_URL}/api/icons/search?q=${encodeURIComponent(query)}&limit=1`;
        console.log(`RAJA: Searching for: "${query}"`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            console.warn(`RAJA: Search failed for "${query}": ${response.statusText}`);
            return null;
        }

        const data: ApiResponse = await response.json();
        const results = data.results || data.icons || [];

        if (!results || results.length === 0) {
            console.log(`RAJA: ❌ No icon found for "${query}"`);
            return null;
        }

        const iconUrl = results[0].url;
        console.log(`RAJA: ✅ Icon found for "${query}": ${iconUrl}`);
        return iconUrl;
    } catch (error) {
        if (error instanceof Error) {
            if (error.name === 'AbortError' || error.name === 'TimeoutError') {
                console.warn(`RAJA: Timeout searching for "${query}"`);
            } else {
                console.error(`RAJA: Error searching for "${query}":`, error.message);
            }
        }
        return null;
    }
}

/**
 * Parse a markdown table row
 */
function parseTableRow(line: string): TableRow | null {
    // Remove leading/trailing pipes and split
    const parts = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim());
    
    if (parts.length < 4) {
        return null;
    }

    return {
        node: parts[0],
        present: parts[1],
        url: parts[2],
        matched: parts[3]
    };
}

/**
 * Format table row with checkboxes and URL
 */
function formatTableRow(node: string, iconUrl: string | null): string {
    const presentCheckbox = iconUrl ? '- [x]' : '- [ ]';
    const matchedCheckbox = '- [ ]'; // Always unchecked for manual verification
    const urlColumn = iconUrl 
        ? `<img src="${iconUrl}" width="24" height="24" />`
        : '';

    return `| ${node} | ${presentCheckbox} | ${urlColumn} | ${matchedCheckbox} |`;
}

/**
 * Add delay between requests to avoid rate limiting
 */
function delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Main function to process the markdown file
 */
async function processMarkdownFile(): Promise<void> {
    console.log('RAJA: Starting icon availability check...');
    console.log(`RAJA: Reading file: ${MARKDOWN_FILE}`);

    // Read the markdown file
    const content = fs.readFileSync(MARKDOWN_FILE, 'utf-8');
    const lines = content.split('\n');

    // Create backup
    fs.writeFileSync(BACKUP_FILE, content, 'utf-8');
    console.log(`RAJA: Backup created: ${BACKUP_FILE}`);

    // Find the table
    let tableStart = -1;
    let headerLine = -1;
    let separatorLine = -1;

    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('| Nodes | Present |')) {
            headerLine = i;
            separatorLine = i + 1;
            tableStart = i + 2;
            break;
        }
    }

    if (tableStart === -1) {
        console.error('RAJA: Table not found in markdown file');
        process.exit(1);
    }

    console.log(`RAJA: Table found at line ${tableStart}`);

    // Process each row
    const newLines = [...lines.slice(0, tableStart)];
    let processedCount = 0;
    let foundCount = 0;
    let notFoundCount = 0;

    for (let i = tableStart; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Skip empty lines or non-table lines
        if (!line.startsWith('|') || line === '') {
            break;
        }

        const row = parseTableRow(line);
        if (!row || !row.node) {
            continue;
        }

        processedCount++;
        console.log(`\nRAJA: [${processedCount}] Processing: "${row.node}"`);

        // Search for icon
        const iconUrl = await searchIconAPI(row.node);
        
        if (iconUrl) {
            foundCount++;
        } else {
            notFoundCount++;
        }

        // Format and add new row
        const newRow = formatTableRow(row.node, iconUrl);
        newLines.push(newRow);

        // Add delay to avoid rate limiting (500ms between requests)
        if (i < lines.length - 1) {
            await delay(500);
        }
    }

    // Write updated content back to file
    const updatedContent = newLines.join('\n');
    fs.writeFileSync(MARKDOWN_FILE, updatedContent, 'utf-8');

    console.log('\n' + '='.repeat(60));
    console.log('RAJA: Icon availability check completed!');
    console.log('='.repeat(60));
    console.log(`Total nodes processed: ${processedCount}`);
    console.log(`Icons found: ${foundCount}`);
    console.log(`Icons not found: ${notFoundCount}`);
    console.log(`Updated file: ${MARKDOWN_FILE}`);
    console.log(`Backup file: ${BACKUP_FILE}`);
    console.log('='.repeat(60));
}

/**
 * Check if Next.js server is running by testing the icon search endpoint
 */
async function checkServerHealth(): Promise<boolean> {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(`${API_BASE_URL}/api/icons/search?q=test&limit=1`, {
            signal: controller.signal
        });

        clearTimeout(timeoutId);
        return response.ok || response.status === 404; // 404 is ok, means server is running
    } catch (error) {
        return false;
    }
}

/**
 * Main execution
 */
async function main(): Promise<void> {
    try {
        console.log('RAJA: Checking if Next.js server is running...');
        const isHealthy = await checkServerHealth();
        
        if (!isHealthy) {
            console.error('\n⚠️  ERROR: Next.js server is not running or not accessible!');
            console.error(`Please start the Next.js server first: npm run dev`);
            console.error(`Expected server at: ${API_BASE_URL}\n`);
            process.exit(1);
        }

        console.log('RAJA: ✅ Server is running\n');
        await processMarkdownFile();
    } catch (error) {
        if (error instanceof Error) {
            console.error('RAJA: Fatal error:', error.message);
        } else {
            console.error('RAJA: Fatal error:', error);
        }
        process.exit(1);
    }
}

main();
