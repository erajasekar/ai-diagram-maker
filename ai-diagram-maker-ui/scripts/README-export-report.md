# Diagram Export Report Script

This script generates a comprehensive markdown report of all diagram conversations and revisions for a specific date.

## Usage

### Export for today's date
```bash
npm run db:export-report
```

### Export for a specific date
```bash
npm run db:export-report 2025-01-15
```

The date should be in `YYYY-MM-DD` format.

## Output

The script generates a markdown file named `diagram-export-<date>.md` in the project root directory.

### Report Structure

The report includes:

1. **Header Section**
   - Report date
   - Generation timestamp

2. **Summary Section**
   - Total users
   - Total diagrams
   - Total conversations
   - Total revisions

3. **User Sections** (one per user)
   - User full name and email
   - User ID
   
   For each diagram:
   - **Diagram title and ID**
   
   - **Conversations** (chronologically ordered)
     - Timestamp
     - Model used
     - Token usage (input, output, total)
     - Credits used and cost
     - User prompt (in code block)
     - LLM response (in code block)
     - Error message (if any)
   
   - **Diagram Revisions** (ordered by version)
     - Revision version number
     - Timestamp
     - Change comment (if any)
     - Diagram code (in code block with ``` backticks)
     - Compilation error (if any)

### Example Output Structure

```markdown
# Diagram Export Report
**Report Date:** January 15, 2025
**Generated:** January 15, 2025, 10:30:00 AM EST

---

## Summary

- **Total Users:** 3
- **Total Diagrams:** 5
- **Total Conversations:** 12
- **Total Revisions:** 8

---

## User: John Doe
**Email:** john@example.com
**User ID:** user_123

### Diagram: System Architecture
**Diagram ID:** diagram_abc

#### Conversations (2)

##### Conversation 1
**Time:** January 15, 2025, 09:00:00 AM EST
**Model:** claude-3-5-sonnet-20241022
**Tokens:** 1500 (Input: 500, Output: 1000)
**Credits Used:** 0.0150
**Cost:** $0.0225

**User Prompt:**
```
Create a system architecture diagram
```

**LLM Response:**
```
I'll create a system architecture diagram for you...
```

#### Diagram Revisions (2)

##### Revision 1
**Time:** January 15, 2025, 09:00:15 AM EST
**Change Comment:** Initial diagram creation

**Diagram Code:**
```
direction: right
User -> API: Request
API -> Database: Query
```

---

## User: Jane Smith
...

---
```

## What Gets Exported

The script queries the database for:

1. **All DiagramConversation records** created on the specified date
   - Groups by user and diagram
   - Includes prompt, LLM response, token usage, credits, cost, model info
   - Includes error messages if any occurred

2. **All DiagramRevision records** for each diagram found
   - Includes all versions of the diagram code
   - Shows compilation errors if any
   - Displays change comments

## Database Tables Used

- `DiagramConversation` - User prompts and LLM responses
- `DiagramRevision` - Diagram code versions and compilation status
- `Diagram` - Diagram metadata (title)
- `Users` - User information (name, email)

## Notes

- The script only exports conversations that occurred on the specified date
- All revisions for diagrams with conversations on that date are included (regardless of revision date)
- Users without diagrams on the specified date are not included in the report
- Conversations without an associated diagram are skipped
- All diagram code is properly wrapped in triple backticks for markdown formatting
- The report is organized by user email (alphabetically)
