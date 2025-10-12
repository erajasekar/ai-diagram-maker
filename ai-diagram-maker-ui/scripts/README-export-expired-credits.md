# Export Expired Credits Users Script

## Overview

This script queries the database to find all users who have expired credits, filtered by users created after a specified date. The results are exported to a CSV file.

## Usage

```bash
npm run db:export-expired-credits -- YYYY-MM-DD
```

### Example

```bash
npm run db:export-expired-credits -- 2025-01-01
```

This will export all users created on or after January 1, 2025, along with their credit status.

## Output

The script generates a CSV file in the `diagram-exports` directory with the following format:

```csv
userId,email,hasCredits
user-id-1,user1@example.com,true
user-id-2,user2@example.com,false
user-id-3,user3@example.com,false
```

### Output Fields

- **userId**: The unique identifier for the user
- **email**: The user's email address
- **hasCredits**: Boolean value indicating whether the user has active credits
  - `true`: User has credits remaining in their current billing cycle
  - `false`: User's credits have expired or they have no credits

## Credit Expiration Logic

The script determines if a user has credits based on the following criteria:

1. **No Credit Balance Record**: If the user has no `UserCreditBalance` record, `hasCredits = false`

2. **Billing Cycle Expired**: If the user's `billingCycleEndDate` is in the past, `hasCredits = false`

3. **Active Billing Cycle**: If the billing cycle is still active:
   - Calculates remaining credits: `totalCreditsLimit - totalCreditsUsed`
   - If remaining credits > 0, then `hasCredits = true`
   - Otherwise, `hasCredits = false`

## Output File Location

Files are saved to: `diagram-exports/expired-credits-users-YYYY-MM-DD.csv`

## Statistics

The script outputs statistics including:
- Total number of users found
- Number of users with active credits
- Number of users without credits (expired)

## Example Output

```
Fetching users with expired credits...
Filter: Users created after 2025-01-01
Current date: 2025-10-11T21:19:00.000Z

Found 150 users created after 2025-01-01
Generating CSV...

✅ Report generated successfully!
📄 File: expired-credits-users-2025-01-01.csv
📍 Path: /path/to/project/diagram-exports/expired-credits-users-2025-01-01.csv

📊 Statistics:
   - Total Users: 150
   - Users with Credits: 45
   - Users without Credits (Expired): 105
```

## Requirements

- Node.js and npm installed
- Database connection configured in `.env`
- Prisma client generated (`npm run postinstall`)

## Error Handling

The script will exit with an error if:
- No date argument is provided
- Invalid date format is provided (must be YYYY-MM-DD)
- Database connection fails
- File write permissions are insufficient
