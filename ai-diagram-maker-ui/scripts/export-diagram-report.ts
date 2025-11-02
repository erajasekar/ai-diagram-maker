#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

interface UserReport {
  userId: string;
  fullName: string | null;
  email: string;
  diagrams: DiagramReport[];
}

interface DiagramReport {
  diagramId: string;
  diagramTitle: string;
  conversations: ConversationData[];
  revisions: RevisionData[];
}

interface ConversationData {
  id: string;
  prompt: string;
  llmResponse: string | null;
  createdAt: Date;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  creditsUsed: string;
  costUsd: string | null;
  modelUsed: string;
  errorMessage: string | null;
}

interface RevisionData {
  id: string;
  version: number;
  diagramCode: string | null;
  changeComment: string | null;
  compilationError: string | null;
  createdAt: Date;
}

/**
 * Parse date string or use today's date
 */
function parseDate(dateStr?: string): Date {
  if (!dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }
  
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) {
    throw new Error(`Invalid date format: ${dateStr}. Use YYYY-MM-DD format.`);
  }
  
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

/**
 * Get end of day for a given date
 */
function getEndOfDay(date: Date): Date {
  const endDate = new Date(date);
  endDate.setHours(23, 59, 59, 999);
  return endDate;
}

/**
 * Format date for filename
 */
function formatDateForFilename(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Format date for display
 */
function formatDateForDisplay(date: Date): string {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });
}

/**
 * Fetch all diagram conversations for a specific date
 */
async function fetchDiagramConversations(startDate: Date, endDate: Date) {
  return await prisma.diagramConversation.findMany({
    where: {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
        },
      },
      diagram: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: [
      { userId: 'asc' },
      { diagramId: 'asc' },
      { createdAt: 'asc' },
    ],
  });
}

/**
 * Fetch diagram revisions for a specific diagram
 */
async function fetchDiagramRevisions(diagramId: string) {
  return await prisma.diagramRevision.findMany({
    where: {
      diagramId,
    },
    orderBy: {
      version: 'asc',
    },
  });
}

/**
 * Generate markdown content
 */
function generateMarkdown(userReports: UserReport[], reportDate: Date): string {
  const lines: string[] = [];
  
  // Header
  lines.push(`# Diagram Export Report`);
  lines.push(`**Report Date:** ${formatDateForDisplay(reportDate)}`);
  lines.push(`**Generated:** ${formatDateForDisplay(new Date())}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // Summary
  const totalUsers = userReports.length;
  const totalDiagrams = userReports.reduce((sum, user) => sum + user.diagrams.length, 0);
  const totalConversations = userReports.reduce(
    (sum, user) => sum + user.diagrams.reduce((s, d) => s + d.conversations.length, 0),
    0
  );
  const totalRevisions = userReports.reduce(
    (sum, user) => sum + user.diagrams.reduce((s, d) => s + d.revisions.length, 0),
    0
  );

  lines.push(`## Summary`);
  lines.push('');
  lines.push(`- **Total Users:** ${totalUsers}`);
  lines.push(`- **Total Diagrams:** ${totalDiagrams}`);
  lines.push(`- **Total Conversations:** ${totalConversations}`);
  lines.push(`- **Total Revisions:** ${totalRevisions}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // User reports
  for (const userReport of userReports) {
    lines.push(`## User: ${userReport.fullName || 'Unknown'}`);
    lines.push(`**Email:** ${userReport.email}`);
    lines.push(`**User ID:** ${userReport.userId}`);
    lines.push('');

    if (userReport.diagrams.length === 0) {
      lines.push('*No diagrams found for this user on this date.*');
      lines.push('');
      lines.push('---');
      lines.push('');
      continue;
    }

    for (const diagram of userReport.diagrams) {
      lines.push(`### Diagram: ${diagram.diagramTitle}`);
      lines.push(`**Diagram ID:** ${diagram.diagramId}`);
      lines.push('');

      // Conversations
      if (diagram.conversations.length > 0) {
        lines.push(`#### Conversations (${diagram.conversations.length})`);
        lines.push('');

        for (let i = 0; i < diagram.conversations.length; i++) {
          const conv = diagram.conversations[i];
          lines.push(`##### Conversation ${i + 1}`);
          lines.push(`**Time:** ${formatDateForDisplay(conv.createdAt)}`);
          lines.push(`**Model:** ${conv.modelUsed}`);
          lines.push(`**Tokens:** ${conv.totalTokens} (Input: ${conv.inputTokens}, Output: ${conv.outputTokens})`);
          lines.push(`**Credits Used:** ${conv.creditsUsed}`);
          if (conv.costUsd) {
            lines.push(`**Cost:** $${conv.costUsd}`);
          }
          lines.push('');

          lines.push(`**User Prompt:**`);
          lines.push('```');
          lines.push(conv.prompt);
          lines.push('```');
          lines.push('');

          if (conv.llmResponse) {
            lines.push(`**LLM Response:**`);
            lines.push('```');
            lines.push(conv.llmResponse);
            lines.push('```');
            lines.push('');
          }

          if (conv.errorMessage) {
            lines.push(`**Error:**`);
            lines.push('```');
            lines.push(conv.errorMessage);
            lines.push('```');
            lines.push('');
          }
        }
      } else {
        lines.push(`*No conversations found for this diagram.*`);
        lines.push('');
      }

      // Revisions
      if (diagram.revisions.length > 0) {
        lines.push(`#### Diagram Revisions (${diagram.revisions.length})`);
        lines.push('');

        for (const revision of diagram.revisions) {
          lines.push(`##### Revision ${revision.version}`);
          lines.push(`**Time:** ${formatDateForDisplay(revision.createdAt)}`);
          if (revision.changeComment) {
            lines.push(`**Change Comment:** ${revision.changeComment}`);
          }
          lines.push('');

          lines.push(`**Diagram Code:**`);
          lines.push('```d2');
          lines.push(revision.diagramCode || '(No diagram code available)');
          lines.push('```');
          lines.push('');

          if (revision.compilationError) {
            lines.push(`**Compilation Error:**`);
            lines.push('```');
            lines.push(revision.compilationError);
            lines.push('```');
            lines.push('');
          }
        }
      } else {
        lines.push(`*No revisions found for this diagram.*`);
        lines.push('');
      }

      lines.push('---');
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Main function
 */
async function main() {
  try {
    // Parse command line arguments
    const dateArg = process.argv[2];
    const reportDate = parseDate(dateArg);
    const startDate = reportDate;
    const endDate = getEndOfDay(reportDate);

    console.log(`Generating diagram export report for ${formatDateForFilename(reportDate)}...`);
    console.log(`Date range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
    console.log('');

    // Fetch all conversations for the date
    const conversations = await fetchDiagramConversations(startDate, endDate);
    console.log(`Found ${conversations.length} conversations`);

    if (conversations.length === 0) {
      console.log('No conversations found for this date.');
      await prisma.$disconnect();
      return;
    }

    // Group by user and diagram
    const userMap = new Map<string, UserReport>();

    for (const conv of conversations) {
      const userId = conv.userId;
      const diagramId = conv.diagramId;

      // Skip conversations without diagram
      if (!diagramId || !conv.diagram) {
        continue;
      }

      // Get or create user report
      if (!userMap.has(userId)) {
        userMap.set(userId, {
          userId,
          fullName: conv.user.fullName,
          email: conv.user.email,
          diagrams: [],
        });
      }

      const userReport = userMap.get(userId)!;

      // Get or create diagram report
      let diagramReport = userReport.diagrams.find(d => d.diagramId === diagramId);
      if (!diagramReport) {
        diagramReport = {
          diagramId,
          diagramTitle: conv.diagram.title,
          conversations: [],
          revisions: [],
        };
        userReport.diagrams.push(diagramReport);
      }

      // Add conversation
      diagramReport.conversations.push({
        id: conv.id,
        prompt: conv.prompt,
        llmResponse: conv.llmResponse,
        createdAt: conv.createdAt,
        inputTokens: conv.inputTokens,
        outputTokens: conv.outputTokens,
        totalTokens: conv.totalTokens,
        creditsUsed: conv.creditsUsed.toString(),
        costUsd: conv.costUsd?.toString() || null,
        modelUsed: conv.modelUsed,
        errorMessage: conv.errorMessage,
      });
    }

    // Fetch revisions for each diagram
    console.log('Fetching diagram revisions...');
    for (const userReport of userMap.values()) {
      for (const diagramReport of userReport.diagrams) {
        const revisions = await fetchDiagramRevisions(diagramReport.diagramId);
        diagramReport.revisions = revisions.map(rev => ({
          id: rev.id,
          version: rev.version,
          diagramCode: rev.diagramCode,
          changeComment: rev.changeComment,
          compilationError: rev.compilationError,
          createdAt: rev.createdAt,
        }));
      }
    }

    // Convert to array and sort by user email
    const userReports = Array.from(userMap.values()).sort((a, b) => 
      a.email.localeCompare(b.email)
    );

    // Generate markdown
    console.log('Generating markdown...');
    const markdown = generateMarkdown(userReports, reportDate);

    // Create diagram-exports directory if it doesn't exist
    const exportsDir = join(process.cwd(), 'diagram-exports');
    mkdirSync(exportsDir, { recursive: true });

    // Write to file
    const filename = `diagram-export-${formatDateForFilename(reportDate)}.md`;
    const filepath = join(exportsDir, filename);
    writeFileSync(filepath, markdown, 'utf-8');

    console.log('');
    console.log(`✅ Report generated successfully!`);
    console.log(`📄 File: ${filename}`);
    console.log(`📍 Path: ${filepath}`);
    console.log('');
    console.log(`📊 Statistics:`);
    console.log(`   - Users: ${userReports.length}`);
    console.log(`   - Diagrams: ${userReports.reduce((sum, u) => sum + u.diagrams.length, 0)}`);
    console.log(`   - Conversations: ${userReports.reduce((sum, u) => sum + u.diagrams.reduce((s, d) => s + d.conversations.length, 0), 0)}`);
    console.log(`   - Revisions: ${userReports.reduce((sum, u) => sum + u.diagrams.reduce((s, d) => s + d.revisions.length, 0), 0)}`);

  } catch (error) {
    console.error('Error generating report:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
main();
