# Scripts Directory

This directory contains utility scripts for managing the AI Diagram Maker application.

## Getting Help

To see usage information for all available scripts:

```bash
npm run help
```

This will display a categorized list of all scripts with their descriptions and usage examples.

## Available Scripts

### Development
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Database
- `npm run db:create-migration` - Create new Prisma migration
- `npm run db:run-migration` - Apply pending migrations
- `npm run db:seed-plans` - Seed subscription plans
- `npm run db:cleanup-diagrams` - Clean up orphaned diagrams
- `npm run db:export-report -- YYYY-MM-DD` - Export diagram report for a date
- `npm run db:export-expired-credits -- YYYY-MM-DD` - Export users with expired credits
- `npx tsx scripts/normalize-user-emails.ts` - Normalize all user emails to lowercase (one-time migration)

### Git
- `npm run git:delete-old-branches -- --days N [--dry-run]` - Delete stale local/remote branches (see `docs/delete-old-git-branches.md`)

### Configuration
- `npm run validate-config` - Validate environment variables

### Testing
- `npm test` - Run simple tests
- `npm run test:vitest` - Run Vitest tests
- `npm run test:watch` - Run Vitest in watch mode
- `npm run test:ui` - Run Vitest with UI

## Detailed Documentation

For detailed documentation on specific scripts, see:
- [README-export-report.md](./README-export-report.md) - Diagram export report documentation
- [README-export-expired-credits.md](./README-export-expired-credits.md) - Expired credits export documentation

## Creating New Scripts

When creating new scripts:
1. Add the TypeScript file to this directory
2. Add the npm script to `package.json`
3. Update `scripts/help.ts` with the new script information
4. Create a README-*.md file if the script has complex usage
