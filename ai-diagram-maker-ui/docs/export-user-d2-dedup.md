# Export + Deduplicate a User’s D2 Code (Supabase SQL)

This repo stores D2 source code in Postgres (Supabase) in `public."DiagramRevision"."diagramCode"` when `storageType = 'database'`.

This guide helps you export **all** D2 code for a user, remove duplicates / minor-tweak copies, and get one combined “document” output with separators.

## What counts as a duplicate?

In practice, users often have:
- exact duplicates (same D2 pasted twice)
- minor edits (labels/colors changed) but the diagram is “the same”

The export function dedupes by comparing:
1) **Title signature** from the `title: { label: |md ... | }` block (uses the first `# Heading` line)
2) **Structure signature** from one other stable block:
   - global `shape:` (useful for sequence diagrams)
   - `direction:` (layout)
   - the set of **top-level object IDs** (`users: {`, `posts: {`, `Start: {`, etc.)

If both match, the diagrams are treated as the same and only the **newest** one is kept.

## Step-by-step (Supabase)

### 1) Create the function (run once)

Open Supabase → **SQL Editor** and run:
- `docs/sql/export-user-d2-dedup.sql`

This creates:
- `public.export_user_d2_unique_document(userId, separator, maxTopLevelIds)`

### 2) Export a user’s unique D2 “document”

```sql
select public.export_user_d2_unique_document(
  'YOUR_USER_ID_HERE',
  E'\n\n====================\n\n',
  40
) as d2_document;
```

Copy the returned `d2_document` field and save it as a `.d2` file or a text document.

## Run via npm / npx (connects to DB)

If you prefer running exports locally from the terminal (instead of copying from Supabase SQL Editor), use the CLI script:

Prerequisites:
- `SUPABASE_DIRECT_URL` is set in `ai-diagram-maker-ui/.env` or `ai-diagram-maker-ui/.env.local`
  (this must be a direct Postgres connection string: `postgresql://...`).

Notes:
- If your `DATABASE_URL` is a Prisma Accelerate/Data Proxy URL (`prisma://...`), the CLI will ignore it and require `SUPABASE_DIRECT_URL`.

The script calls the DB function created by `docs/sql/export-user-d2-dedup.sql`.
If the function is missing, it will try to install it automatically from that SQL file.

### Export a user's deduped D2 document

From `ai-diagram-maker-ui/`:

```bash
npm run db:export-user-d2 -- --userId YOUR_USER_ID
```

Output is written to:
- `ai-diagram-maker-ui/exports/d2-user-<USER_ID>.txt`

### Custom output path

```bash
npm run db:export-user-d2 -- --userId YOUR_USER_ID --out exports/my-user.d2.txt
```

### Tune dedupe sensitivity

Increase the number of top-level IDs included in the structure signature:

```bash
npm run db:export-user-d2 -- --userId YOUR_USER_ID --maxTopLevelIds 80
```

### Skip auto-install (require function already exists)

```bash
npm run db:export-user-d2 -- --userId YOUR_USER_ID --skip-install
```

## Tuning

### Change the separator

```sql
select public.export_user_d2_unique_document(
  'YOUR_USER_ID_HERE',
  E'\n\n----- DIAGRAM -----\n\n'
);
```

### If different diagrams share the same title

If two separate diagrams have the same title, dedupe might collapse them.
In that case, increase `maxTopLevelIds` (it’s part of the structure signature):

```sql
select public.export_user_d2_unique_document('YOUR_USER_ID_HERE', E'\n\n-----\n\n', 80);
```

## Notes / limitations

- Only revisions stored in DB are exported (`storageType = 'database'`).
  If you use source control storage, `diagramCode` can be `NULL` and won’t be exported by this function.
- If a single stored code string accidentally contains multiple diagrams pasted back-to-back (repeated `title:` blocks), the function splits them before deduping.
