/**
 * Token Tracking Validation Script
 * 
 * This script compares token usage and costs between:
 * 1. Database (DiagramConversation records)
 * 2. Claude API exports
 * 
 * Usage:
 *   npm run tsx scripts/validate-token-tracking.ts [date]
 * 
 * Example:
 *   npm run tsx scripts/validate-token-tracking.ts 2025-11-01
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface ClaudeAPITokenRow {
  usage_date_utc: string;
  model_version: string;
  api_key: string;
  workspace: string;
  usage_type: string;
  context_window: string;
  usage_input_tokens_no_cache: number;
  usage_input_tokens_cache_write_5m: number;
  usage_input_tokens_cache_write_1h: number;
  usage_input_tokens_cache_read: number;
  usage_output_tokens: number;
  web_search_count: number;
}

interface ClaudeAPICostRow {
  usage_date_utc: string;
  model: string;
  workspace: string;
  api_key: string;
  usage_type: string;
  context_window: string;
  token_type: string;
  cost_usd: number;
  cost_type: string;
}

interface DatabaseSummary {
  date: string;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  totalTokens: number;
  totalCost: number;
  conversationCount: number;
}

interface ClaudeAPISummary {
  date: string;
  inputTokensNoCache: number;
  inputTokensCacheWrite5m: number;
  inputTokensCacheWrite1h: number;
  inputTokensCacheRead: number;
  outputTokens: number;
  totalInputTokens: number;
  totalTokens: number;
  totalCost: number;
}

interface ComparisonResult {
  date: string;
  database: DatabaseSummary;
  claudeAPI: ClaudeAPISummary;
  differences: {
    inputTokensDiff: number;
    inputTokensDiffPercent: number;
    outputTokensDiff: number;
    outputTokensDiffPercent: number;
    totalTokensDiff: number;
    totalTokensDiffPercent: number;
    costDiff: number;
    costDiffPercent: number;
  };
  status: 'MATCH' | 'MINOR_DIFF' | 'MAJOR_DIFF';
}

/**
 * Query database for token usage on a specific date
 */
async function getDatabaseSummary(date: string): Promise<DatabaseSummary> {
  const startOfDay = new Date(date);
  startOfDay.setUTCHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const conversations = await prisma.diagramConversation.findMany({
    where: {
      createdAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    select: {
      inputTokens: true,
      cachedInputTokens: true,
      outputTokens: true,
      totalTokens: true,
      costUsd: true,
    },
  });

  const summary: DatabaseSummary = {
    date,
    inputTokens: 0,
    cachedInputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    totalCost: 0,
    conversationCount: conversations.length,
  };

  for (const conv of conversations) {
    summary.inputTokens += conv.inputTokens;
    summary.cachedInputTokens += conv.cachedInputTokens;
    summary.outputTokens += conv.outputTokens;
    summary.totalTokens += conv.totalTokens;
    summary.totalCost += Number(conv.costUsd || 0);
  }

  return summary;
}

/**
 * Parse Claude API token export CSV
 */
function parseClaudeAPITokens(filePath: string, targetDate: string): ClaudeAPISummary | null {
  if (!fs.existsSync(filePath)) {
    console.warn(`Token CSV file not found: ${filePath}`);
    return null;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  
  if (lines.length < 2) {
    console.warn('Token CSV file is empty or invalid');
    return null;
  }

  const headers = lines[0].split(',');
  const summary: ClaudeAPISummary = {
    date: targetDate,
    inputTokensNoCache: 0,
    inputTokensCacheWrite5m: 0,
    inputTokensCacheWrite1h: 0,
    inputTokensCacheRead: 0,
    outputTokens: 0,
    totalInputTokens: 0,
    totalTokens: 0,
    totalCost: 0,
  };

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length < headers.length) continue;

    const row: any = {};
    headers.forEach((header, index) => {
      row[header] = values[index];
    });

    // Check if this row matches our target date
    const rowDate = row.usage_date_utc?.split(' ')[0];
    if (rowDate !== targetDate) continue;

    // Aggregate token counts
    summary.inputTokensNoCache += Number(row.usage_input_tokens_no_cache || 0);
    summary.inputTokensCacheWrite5m += Number(row.usage_input_tokens_cache_write_5m || 0);
    summary.inputTokensCacheWrite1h += Number(row.usage_input_tokens_cache_write_1h || 0);
    summary.inputTokensCacheRead += Number(row.usage_input_tokens_cache_read || 0);
    summary.outputTokens += Number(row.usage_output_tokens || 0);
  }

  summary.totalInputTokens = 
    summary.inputTokensNoCache + 
    summary.inputTokensCacheWrite5m + 
    summary.inputTokensCacheWrite1h + 
    summary.inputTokensCacheRead;
  
  summary.totalTokens = summary.totalInputTokens + summary.outputTokens;

  return summary;
}

/**
 * Parse Claude API cost export CSV
 */
function parseClaudeAPICosts(filePath: string, targetDate: string): number {
  if (!fs.existsSync(filePath)) {
    console.warn(`Cost CSV file not found: ${filePath}`);
    return 0;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  
  if (lines.length < 2) {
    console.warn('Cost CSV file is empty or invalid');
    return 0;
  }

  const headers = lines[0].split(',');
  let totalCost = 0;

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length < headers.length) continue;

    const row: any = {};
    headers.forEach((header, index) => {
      row[header] = values[index];
    });

    // Check if this row matches our target date
    if (row.usage_date_utc !== targetDate) continue;

    totalCost += Number(row.cost_usd || 0);
  }

  return totalCost;
}

/**
 * Compare database and Claude API data
 */
function compareData(database: DatabaseSummary, claudeAPI: ClaudeAPISummary): ComparisonResult {
  const inputTokensDiff = database.inputTokens - claudeAPI.inputTokensNoCache;
  const inputTokensDiffPercent = (inputTokensDiff / claudeAPI.inputTokensNoCache) * 100;

  const outputTokensDiff = database.outputTokens - claudeAPI.outputTokens;
  const outputTokensDiffPercent = (outputTokensDiff / claudeAPI.outputTokens) * 100;

  const totalTokensDiff = database.totalTokens - claudeAPI.totalTokens;
  const totalTokensDiffPercent = (totalTokensDiff / claudeAPI.totalTokens) * 100;

  const costDiff = database.totalCost - claudeAPI.totalCost;
  const costDiffPercent = (costDiff / claudeAPI.totalCost) * 100;

  // Determine status
  let status: 'MATCH' | 'MINOR_DIFF' | 'MAJOR_DIFF' = 'MATCH';
  if (Math.abs(totalTokensDiffPercent) > 10 || Math.abs(costDiffPercent) > 10) {
    status = 'MAJOR_DIFF';
  } else if (Math.abs(totalTokensDiffPercent) > 5 || Math.abs(costDiffPercent) > 5) {
    status = 'MINOR_DIFF';
  }

  return {
    date: database.date,
    database,
    claudeAPI,
    differences: {
      inputTokensDiff,
      inputTokensDiffPercent,
      outputTokensDiff,
      outputTokensDiffPercent,
      totalTokensDiff,
      totalTokensDiffPercent,
      costDiff,
      costDiffPercent,
    },
    status,
  };
}

/**
 * Print comparison results
 */
function printResults(result: ComparisonResult) {
  console.log('\n' + '='.repeat(80));
  console.log(`Token Tracking Validation Report - ${result.date}`);
  console.log('='.repeat(80));

  console.log('\n📊 DATABASE SUMMARY:');
  console.log(`   Conversations: ${result.database.conversationCount}`);
  console.log(`   Input tokens (no cache): ${result.database.inputTokens.toLocaleString()}`);
  console.log(`   Cached input tokens: ${result.database.cachedInputTokens.toLocaleString()}`);
  console.log(`   Output tokens: ${result.database.outputTokens.toLocaleString()}`);
  console.log(`   Total tokens: ${result.database.totalTokens.toLocaleString()}`);
  console.log(`   Total cost: $${result.database.totalCost.toFixed(2)}`);

  console.log('\n☁️  CLAUDE API SUMMARY:');
  console.log(`   Input tokens (no cache): ${result.claudeAPI.inputTokensNoCache.toLocaleString()}`);
  console.log(`   Input tokens (cache write 5m): ${result.claudeAPI.inputTokensCacheWrite5m.toLocaleString()}`);
  console.log(`   Input tokens (cache read): ${result.claudeAPI.inputTokensCacheRead.toLocaleString()}`);
  console.log(`   Total input tokens: ${result.claudeAPI.totalInputTokens.toLocaleString()}`);
  console.log(`   Output tokens: ${result.claudeAPI.outputTokens.toLocaleString()}`);
  console.log(`   Total tokens: ${result.claudeAPI.totalTokens.toLocaleString()}`);
  console.log(`   Total cost: $${result.claudeAPI.totalCost.toFixed(2)}`);

  console.log('\n📈 DIFFERENCES:');
  console.log(`   Input tokens: ${result.differences.inputTokensDiff > 0 ? '+' : ''}${result.differences.inputTokensDiff.toLocaleString()} (${result.differences.inputTokensDiffPercent > 0 ? '+' : ''}${result.differences.inputTokensDiffPercent.toFixed(1)}%)`);
  console.log(`   Output tokens: ${result.differences.outputTokensDiff > 0 ? '+' : ''}${result.differences.outputTokensDiff.toLocaleString()} (${result.differences.outputTokensDiffPercent > 0 ? '+' : ''}${result.differences.outputTokensDiffPercent.toFixed(1)}%)`);
  console.log(`   Total tokens: ${result.differences.totalTokensDiff > 0 ? '+' : ''}${result.differences.totalTokensDiff.toLocaleString()} (${result.differences.totalTokensDiffPercent > 0 ? '+' : ''}${result.differences.totalTokensDiffPercent.toFixed(1)}%)`);
  console.log(`   Cost: ${result.differences.costDiff > 0 ? '+' : ''}$${result.differences.costDiff.toFixed(2)} (${result.differences.costDiffPercent > 0 ? '+' : ''}${result.differences.costDiffPercent.toFixed(1)}%)`);

  console.log('\n🎯 STATUS:', result.status);
  
  if (result.status === 'MATCH') {
    console.log('   ✅ Token tracking is accurate!');
  } else if (result.status === 'MINOR_DIFF') {
    console.log('   ⚠️  Minor discrepancies detected (5-10%). Review recommended.');
  } else {
    console.log('   🚨 Major discrepancies detected (>10%). Investigation required!');
  }

  console.log('\n' + '='.repeat(80));
}

/**
 * Main execution
 */
async function main() {
  const targetDate = process.argv[2] || new Date().toISOString().split('T')[0];
  
  console.log(`\n🔍 Validating token tracking for ${targetDate}...\n`);

  try {
    // Get database summary
    const dbSummary = await getDatabaseSummary(targetDate);
    
    // Get Claude API data
    const scriptsDir = path.join(__dirname);
    const tokenFilePath = path.join(scriptsDir, 'claude_api_tokens_' + targetDate.substring(0, 10).replace(/-/g, '_') + '.csv');
    const costFilePath = path.join(scriptsDir, 'claude_api_cost_' + targetDate.substring(0, 10).replace(/-/g, '_') + '.csv');
    
    const claudeTokens = parseClaudeAPITokens(tokenFilePath, targetDate);
    if (!claudeTokens) {
      console.error('❌ Could not parse Claude API token data');
      process.exit(1);
    }

    claudeTokens.totalCost = parseClaudeAPICosts(costFilePath, targetDate);
    
    // Compare and print results
    const comparison = compareData(dbSummary, claudeTokens);
    printResults(comparison);

    // Exit with appropriate code
    process.exit(comparison.status === 'MAJOR_DIFF' ? 1 : 0);

  } catch (error) {
    console.error('❌ Error during validation:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

