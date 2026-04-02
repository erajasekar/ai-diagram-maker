#!/usr/bin/env tsx

/**
 * Display usage information for all available npm scripts
 */

const scripts = [
  {
    name: 'dev',
    command: 'npm run dev',
    description: 'Start the development server with Turbopack',
    usage: 'npm run dev',
  },
  {
    name: 'build',
    command: 'npm run build',
    description: 'Build the application for production',
    usage: 'npm run build',
  },
  {
    name: 'start',
    command: 'npm start',
    description: 'Start the production server',
    usage: 'npm start',
  },
  {
    name: 'lint',
    command: 'npm run lint',
    description: 'Run ESLint to check code quality',
    usage: 'npm run lint',
  },
  {
    name: 'db:create-migration',
    command: 'npm run db:create-migration',
    description: 'Create a new Prisma migration (without applying it)',
    usage: 'npm run db:create-migration',
  },
  {
    name: 'db:run-migration',
    command: 'npm run db:run-migration',
    description: 'Apply pending Prisma migrations to the database',
    usage: 'npm run db:run-migration',
  },
  {
    name: 'db:seed-plans',
    command: 'npm run db:seed-plans',
    description: 'Seed the database with subscription plans',
    usage: 'npm run db:seed-plans',
  },
  {
    name: 'db:cleanup-diagrams',
    command: 'npm run db:cleanup-diagrams',
    description: 'Clean up orphaned diagrams and revisions',
    usage: 'npm run db:cleanup-diagrams',
  },
  {
    name: 'db:export-report',
    command: 'npm run db:export-report',
    description: 'Export diagram conversations and revisions for a specific date',
    usage: 'npm run db:export-report [YYYY-MM-DD]\n       Example: npm run db:export-report -- 2025-01-15\n       (Defaults to today if no date provided)',
  },
  {
    name: 'db:export-expired-credits',
    command: 'npm run db:export-expired-credits',
    description: 'Export users with expired/no credits (created after specified date)',
    usage: 'npm run db:export-expired-credits -- YYYY-MM-DD\n       Example: npm run db:export-expired-credits -- 2025-01-01\n       Output: CSV file with userId, email, and hasCredits (only false values)',
  },
  {
    name: 'db:export-user-d2',
    command: 'npm run db:export-user-d2',
    description: 'Export a user\'s D2 code (deduped) to a single document file',
    usage:
      'npm run db:export-user-d2 -- --userId <USER_ID>\n' +
      '       Optional: --out exports/my-user.d2.txt --maxTopLevelIds 80\n' +
      '       Requires: SUPABASE_DIRECT_URL (postgresql://...) in .env/.env.local',
  },
  {
    name: 'validate-config',
    command: 'npm run validate-config',
    description: 'Validate environment configuration and required variables',
    usage: 'npm run validate-config',
  },
  {
    name: 'test',
    command: 'npm test',
    description: 'Run simple tests',
    usage: 'npm test',
  },
  {
    name: 'test:vitest',
    command: 'npm run test:vitest',
    description: 'Run Vitest tests',
    usage: 'npm run test:vitest',
  },
  {
    name: 'test:watch',
    command: 'npm run test:watch',
    description: 'Run Vitest in watch mode',
    usage: 'npm run test:watch',
  },
  {
    name: 'test:ui',
    command: 'npm run test:ui',
    description: 'Run Vitest with UI interface',
    usage: 'npm run test:ui',
  },
  {
    name: 'mock:list',
    command: 'npm run mock:list',
    description: 'List all available mock prompts for testing without LLM costs',
    usage: 'npm run mock:list',
  },
  {
    name: 'help',
    command: 'npm run help',
    description: 'Display this help information',
    usage: 'npm run help',
  },
  {
    name: 'git:delete-old-branches',
    command: 'npm run git:delete-old-branches',
    description:
      'Delete local and remote branches older than N days (yours, name without "delete"); use --dry-run first',
    usage:
      'npm run git:delete-old-branches -- --days 90 --dry-run\n       npm run git:delete-old-branches -- --days 90 --age-by tip --dry-run\n       See docs/delete-old-git-branches.md (why count may not change with --days)',
  },
];

function displayHelp() {
  console.log('\n📚 AI Diagram Maker - Available Scripts\n');
  console.log('═'.repeat(80));
  console.log('\n');

  // Group scripts by category
  const categories = {
    'Development': ['dev', 'build', 'start', 'lint'],
    'Database': ['db:create-migration', 'db:run-migration', 'db:seed-plans', 'db:cleanup-diagrams', 'db:export-report', 'db:export-expired-credits', 'db:export-user-d2'],
    'Configuration': ['validate-config'],
    'Testing': ['test', 'test:vitest', 'test:watch', 'test:ui'],
    'Mock / Testing': ['mock:list'],
    'Git utilities': ['git:delete-old-branches'],
    'Help': ['help'],
  };

  for (const [category, scriptNames] of Object.entries(categories)) {
    console.log(`\n${category}`);
    console.log('─'.repeat(80));

    const categoryScripts = scripts.filter(s => scriptNames.includes(s.name));

    for (const script of categoryScripts) {
      console.log(`\n  ${script.name}`);
      console.log(`  ${script.description}`);
      console.log(`  Usage: ${script.usage.split('\n').join('\n         ')}`);
    }

    console.log('');
  }

  console.log('═'.repeat(80));
  console.log('\n💡 Tip: For detailed documentation, check the scripts/README-*.md files\n');
}

// Run the help display
displayHelp();
