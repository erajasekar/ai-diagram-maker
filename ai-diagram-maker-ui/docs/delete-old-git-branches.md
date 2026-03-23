# Delete old Git branches (local + remote)

Utility script: `scripts/delete-old-git-branches.sh`

Deletes branches that match **all** of:

1. **Yours** — the **author email** of the **reference commit** (see `--age-by`) matches `git config user.email` (or `--email`).
2. **Old enough** — that reference commit’s **timestamp** is strictly **older** than `--days N` (i.e. the commit time is before `now - N days`).
3. **Name filter** — the branch name does **not** contain the substring `delete` (case-insensitive).
4. **Never the default or current branch** — `main`, `master`, `develop`, `trunk`, the repo default branch, and your current checkout are always skipped.

For each match, the script deletes the branch on **`origin`** (or `--remote`) when it exists, then deletes the **local** branch when the match came from a local branch.

## Why does the branch count stay the same when I change `--days`?

With the default **`--age-by first-unique`**, the “clock” is the **first commit on the branch after it diverged** from the default branch (`merge-base` … `branch`). Many feature branches **diverged years ago**, so their first unique commit is already ancient.

The script deletes a branch only when that reference time is **before** `now - N days`. If **every** candidate’s first-unique commit is older than, say, two years, then **any** `--days` from `1` up to ~`730` still matches **the same set** — so the count barely moves until `N` is large enough that the cutoff moves **earlier** than those commit dates (which requires very large `N`).

**What to do:**

- Use **`--age-by tip`** so age is based on the **latest commit on the branch** (stale = no commits in N days). Then changing `--days` usually changes the list in the way you expect.
- Check the **`AGE_DAYS (~)`** column in the script output to see how old the reference commit is for each branch.
- Use **`--verbose`** to print cutoff / now epochs for debugging.

## Usage

```bash
# Preview (recommended first step)
./scripts/delete-old-git-branches.sh --days 90 --dry-run

# Stale by last activity on the branch
./scripts/delete-old-git-branches.sh --days 90 --age-by tip --dry-run

# Actually delete
./scripts/delete-old-git-branches.sh --days 90
```

From the package root via npm:

```bash
npm run git:delete-old-branches -- --days 90 --dry-run
npm run git:delete-old-branches -- --days 90 --age-by tip --dry-run
```

## Options

| Option | Description |
|--------|-------------|
| `--days N` | **Required.** Reference commit must be older than N days. |
| `--age-by MODE` | `first-unique` (default) = first commit after merge-base with default. `tip` = latest commit on the branch. |
| `--verbose` | Print `CUTOFF_EPOCH` / `NOW_EPOCH` after the settings block. |
| `--dry-run` | Print which branches would be removed; no `git push` or `git branch` deletes. |
| `--remote NAME` | Remote to delete from (default: `origin`). |
| `--email ADDR` | Match this author email instead of `git config user.email`. |
| `--skip-author-check` | Do not filter by author (dangerous on shared repos; use only if you understand the risk). |
| `--include-remote-only` | Also evaluate **remote** branches that have **no** local branch with the same name. |
| `--force-local-delete` | Use `git branch -D` instead of `git branch -d` (needed if Git considers the branch not fully merged). |

## Requirements

- Run from a **git clone** of the repository (not a bare repo required).
- **Push** access to the remote for remote deletes.
- `git config user.email` must match the email you use on commits unless you pass `--email` or `--skip-author-check`.

## Caveats

- **`first-unique`** approximates “branch you started”; **`tip`** approximates “last activity by that author on the branch.”
- Rebases, cherry-picks, or different emails may change what gets selected.
- **Protected names** are only the short list above plus default/current; add more protection in the script if you use other long-lived branch names.
- Remote delete runs **`git push <remote> --delete <branch>`**; ensure `remote` points at GitHub (or your host) as intended.
