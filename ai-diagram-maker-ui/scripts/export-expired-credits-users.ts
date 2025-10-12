#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

interface UserCreditStatus {
  userId: string;
  email: string;
  hasCredits: boolean;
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
 * Format date for filename
 */
function formatDateForFilename(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Convert array of objects to CSV string
 */
function convertToCSV(data: UserCreditStatus[]): string {
  const headers = ['userId', 'email', 'hasCredits'];
  const rows = data.map(item => [item.userId, item.email, item.hasCredits.toString()]);
  
  const csvLines = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ];
  
  return csvLines.join('\n');
}

/**
 * Main function
 */
async function main() {
  try {
    // Parse command line arguments
    const dateArg = process.argv[2];
    
    if (!dateArg) {
      console.error('❌ Error: Date argument is required');
      console.log('Usage: npm run db:export-expired-credits -- YYYY-MM-DD');
      console.log('Example: npm run db:export-expired-credits -- 2025-01-01');
      process.exit(1);
    }

    const filterDate = parseDate(dateArg);
    const now = new Date();

    console.log(`Fetching users with expired credits...`);
    console.log(`Filter: Users created after ${formatDateForFilename(filterDate)}`);
    console.log(`Current date: ${now.toISOString()}`);
    console.log('');

    // Fetch all users created after the specified date
    const users = await prisma.users.findMany({
      where: {
        createdAt: {
          gte: filterDate,
        },
      },
      include: {
        creditBalance: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    console.log(`Found ${users.length} users created after ${formatDateForFilename(filterDate)}`);

    if (users.length === 0) {
      console.log('No users found matching the criteria.');
      await prisma.$disconnect();
      return;
    }

    // Process users to determine credit status and filter for expired credits only
    const userCreditStatuses: UserCreditStatus[] = users
      .map(user => {
        let hasCredits = false;

        if (user.creditBalance) {
          // Check if billing cycle has expired
          const billingCycleEndDate = new Date(user.creditBalance.billingCycleEndDate);
          const hasExpired = billingCycleEndDate < now;

          if (!hasExpired) {
            // Billing cycle is still active, check if they have credits remaining
            const totalCreditsLimit = Number(user.creditBalance.totalCreditsLimit);
            const totalCreditsUsed = Number(user.creditBalance.totalCreditsUsed);
            const creditsRemaining = totalCreditsLimit - totalCreditsUsed;
            
            hasCredits = creditsRemaining > 0;
          } else {
            // Billing cycle has expired, no credits available
            hasCredits = false;
          }
        } else {
          // No credit balance record means no credits
          hasCredits = false;
        }

        return {
          userId: user.id,
          email: user.email,
          hasCredits,
        };
      })
      .filter(user => !user.hasCredits); // Only include users with expired/no credits

    // Generate CSV
    console.log('Generating CSV...');
    const csv = convertToCSV(userCreditStatuses);

    // Create diagram-exports directory if it doesn't exist
    const exportsDir = join(process.cwd(), 'diagram-exports');
    mkdirSync(exportsDir, { recursive: true });

    // Write to file
    const filename = `expired-credits-users-${formatDateForFilename(filterDate)}.csv`;
    const filepath = join(exportsDir, filename);
    writeFileSync(filepath, csv, 'utf-8');

    console.log('');
    console.log(`✅ Report generated successfully!`);
    console.log(`📄 File: ${filename}`);
    console.log(`📍 Path: ${filepath}`);
    console.log('');
    console.log(`📊 Statistics:`);
    console.log(`   - Total Users Checked: ${users.length}`);
    console.log(`   - Users with Expired/No Credits: ${userCreditStatuses.length}`);
    console.log(`   - Users with Active Credits: ${users.length - userCreditStatuses.length}`);
    console.log('');

  } catch (error) {
    console.error('Error generating report:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
main();
