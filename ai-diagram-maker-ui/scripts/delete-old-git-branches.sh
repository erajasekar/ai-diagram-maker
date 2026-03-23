#!/usr/bin/env bash
#
# Delete local and remote Git branches that:
# - are "yours" (author email of the reference commit matches git user.email; see --age-by),
# - have that reference commit older than N days,
# - do not contain the substring "delete" in the branch name (case-insensitive).
#
# Usage:
#   ./scripts/delete-old-git-branches.sh --days 30 --dry-run
#   ./scripts/delete-old-git-branches.sh --days 30
#
# See docs/delete-old-git-branches.md for details.

set -uo pipefail

DRY_RUN=false
DAYS=""
REMOTE="origin"
AUTHOR_EMAIL=""
SKIP_AUTHOR=false
INCLUDE_REMOTE_ONLY=false
FORCE_LOCAL_DELETE=false
# first-unique: age/author from first commit on branch after merge-base (default).
# tip: age/author from the latest commit on the branch (stale = no activity in N days).
AGE_BY="first-unique"
VERBOSE=false

usage() {
  sed -n '2,30p' "$0" | sed 's/^# \{0,1\}//'
  cat <<'EOF'

Options:
  --days N                 Required. Delete branches whose reference commit (see --age-by) is
                           older than N days.
  --age-by MODE            first-unique | tip (default: first-unique).
                           first-unique = first commit after merge-base with default (branch
                           "start"); often many branches are years old here, so --days may not
                           change the count until N is huge. tip = latest commit on the branch
                           (no activity in N days).
  --verbose                Print age in whole days for the reference commit per selected branch.
  --dry-run                List branches that would be deleted; no git changes.
  --remote NAME            Remote name (default: origin).
  --email ADDR             Match this email instead of `git config user.email`.
  --skip-author-check      Do not filter by author (use with care).
  --include-remote-only    Also consider remote branches that have no local branch.
  --force-local-delete     Use `git branch -D` instead of `git branch -d` for local deletion.

EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --days)
      DAYS="${2:-}"
      shift 2
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --remote)
      REMOTE="${2:-}"
      shift 2
      ;;
    --email)
      AUTHOR_EMAIL="${2:-}"
      shift 2
      ;;
    --skip-author-check)
      SKIP_AUTHOR=true
      shift
      ;;
    --include-remote-only)
      INCLUDE_REMOTE_ONLY=true
      shift
      ;;
    --force-local-delete)
      FORCE_LOCAL_DELETE=true
      shift
      ;;
    --age-by)
      AGE_BY="${2:-}"
      shift 2
      ;;
    --verbose)
      VERBOSE=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ -z "$DAYS" ]] || ! [[ "$DAYS" =~ ^[0-9]+$ ]]; then
  echo "Error: --days N is required and must be a non-negative integer." >&2
  exit 1
fi

case "$AGE_BY" in
  first-unique|tip) ;;
  *)
    echo "Error: --age-by must be first-unique or tip (got: ${AGE_BY})." >&2
    exit 1
    ;;
esac

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is not installed or not on PATH." >&2
  exit 1
fi

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "Error: not inside a git repository." >&2
  exit 1
fi

if [[ -z "$AUTHOR_EMAIL" ]]; then
  AUTHOR_EMAIL="$(git config user.email 2>/dev/null || true)"
fi

if [[ "$SKIP_AUTHOR" != true && -z "$AUTHOR_EMAIL" ]]; then
  echo "Error: git user.email is not set. Set it, pass --email, or use --skip-author-check." >&2
  exit 1
fi

author_matches() {
  local commit_email="$1"
  if [[ "$SKIP_AUTHOR" == true ]]; then
    return 0
  fi
  local a
  local b
  a="$(printf '%s' "$AUTHOR_EMAIL" | tr '[:upper:]' '[:lower:]')"
  b="$(printf '%s' "$commit_email" | tr '[:upper:]' '[:lower:]')"
  [[ "$a" == "$b" ]]
}

name_contains_delete() {
  printf '%s' "$1" | grep -qi 'delete'
}

is_protected_name() {
  local b="$1"
  case "$b" in
    main|master|develop|trunk) return 0 ;;
    *) return 1 ;;
  esac
}

detect_default_branch() {
  local sym
  if sym="$(git symbolic-ref -q refs/remotes/"$REMOTE"/HEAD 2>/dev/null)"; then
    echo "$sym" | sed "s@^refs/remotes/${REMOTE}/@@"
    return
  fi
  local cand
  for cand in main master develop trunk; do
    if git show-ref --verify --quiet "refs/remotes/${REMOTE}/${cand}"; then
      echo "$cand"
      return
    fi
  done
  for cand in main master develop trunk; do
    if git show-ref --verify --quiet "refs/heads/${cand}"; then
      echo "$cand"
      return
    fi
  done
  echo ""
}

resolve_default_ref() {
  local default_branch="$1"
  if git show-ref --verify --quiet "refs/heads/${default_branch}"; then
    echo "refs/heads/${default_branch}"
    return
  fi
  if git show-ref --verify --quiet "refs/remotes/${REMOTE}/${default_branch}"; then
    echo "refs/remotes/${REMOTE}/${default_branch}"
    return
  fi
  echo ""
}

current_branch() {
  git symbolic-ref -q --short HEAD 2>/dev/null || echo ""
}

cutoff_epoch() {
  local now
  now="$(date +%s)"
  echo $((now - DAYS * 86400))
}

CUTOFF="$(cutoff_epoch)"
NOW="$(date +%s)"
DEFAULT_BRANCH="$(detect_default_branch)"
DEFAULT_REF="$(resolve_default_ref "$DEFAULT_BRANCH")"
CUR="$(current_branch)"

if [[ -z "$DEFAULT_BRANCH" || -z "$DEFAULT_REF" ]]; then
  echo "Error: could not determine default branch (tried ${REMOTE}/HEAD, main, master, develop, trunk)." >&2
  exit 1
fi

echo "Remote:          ${REMOTE}"
echo "Default branch:  ${DEFAULT_BRANCH} (${DEFAULT_REF})"
echo "Current branch:  ${CUR:-'(detached or unknown)'}"
echo "Age by:          ${AGE_BY}"
echo "Delete if ref:   older than ${DAYS} days (reference commit time strictly before $(date -r "$CUTOFF" '+%Y-%m-%d %H:%M:%S %z' 2>/dev/null || date -d "@$CUTOFF" '+%Y-%m-%d %H:%M:%S %z' 2>/dev/null || echo "epoch $CUTOFF"))"
if [[ "$SKIP_AUTHOR" == true ]]; then
  echo "Author filter:   (disabled)"
else
  echo "Author email:    ${AUTHOR_EMAIL}"
fi
echo "Dry run:         ${DRY_RUN}"
if [[ "$AGE_BY" == "first-unique" ]]; then
  echo ""
  echo "Why --days may not change the count: with first-unique, the clock is the first commit on the"
  echo "branch after it diverged from the default branch. If every candidate diverged years ago, then"
  echo "any --days from 1 up to ~that age still selects the same branches. Use --age-by tip to use the"
  echo "latest commit on the branch instead, or check the AGE_DAYS column below."
fi
if [[ "$VERBOSE" == true ]]; then
  echo ""
  echo "Verbose: CUTOFF_EPOCH=${CUTOFF} NOW_EPOCH=${NOW} (branch kept if ref_ts >= cutoff)"
fi
echo ""

candidates=()

evaluate_branch() {
  local branch="$1"
  local side="$2" # local | remote
  local head_ref="$3"

  if [[ -z "$branch" ]]; then
    return 1
  fi
  if is_protected_name "$branch"; then
    return 1
  fi
  if [[ "$branch" == "$CUR" ]]; then
    return 1
  fi
  if [[ "$branch" == "$DEFAULT_BRANCH" ]]; then
    return 1
  fi
  if name_contains_delete "$branch"; then
    return 1
  fi

  local mb
  if ! mb="$(git merge-base "$DEFAULT_REF" "$head_ref" 2>/dev/null)"; then
    return 1
  fi

  local ref_sha ref_ts ref_email
  if [[ "$AGE_BY" == "tip" ]]; then
    ref_sha="$(git log -1 --format=%H "$head_ref" 2>/dev/null || true)"
  else
    ref_sha="$(git log "${mb}..${head_ref}" --reverse --format=%H 2>/dev/null | head -1)"
  fi
  if [[ -z "$ref_sha" ]]; then
    return 1
  fi

  ref_ts="$(git log -1 --format=%ct "$ref_sha" 2>/dev/null || true)"
  ref_email="$(git log -1 --format=%ae "$ref_sha" 2>/dev/null || true)"
  if [[ -z "$ref_ts" ]]; then
    return 1
  fi

  if [[ "$ref_ts" -ge "$CUTOFF" ]]; then
    return 1
  fi

  if ! author_matches "$ref_email"; then
    return 1
  fi

  local iso age_days
  iso="$(date -r "$ref_ts" '+%Y-%m-%d' 2>/dev/null || date -d "@$ref_ts" '+%Y-%m-%d' 2>/dev/null || echo "$ref_ts")"
  age_days=$(( (NOW - ref_ts) / 86400 ))
  printf -v __EVAL_RESULT '%s\t%s\t%s\t%s\t%s\t%s' "$branch" "$side" "$iso" "$ref_email" "$ref_sha" "$age_days"
  return 0
}

collect_local() {
  local b
  while IFS= read -r b; do
    [[ -z "$b" ]] && continue
    if evaluate_branch "$b" "local" "refs/heads/${b}"; then
      candidates+=("$__EVAL_RESULT")
    fi
  done < <(git for-each-ref refs/heads/ --format='%(refname:short)')
}

collect_remote_only() {
  local full short
  while IFS= read -r full; do
    [[ -z "$full" ]] && continue
    short="${full#"${REMOTE}/"}"
    [[ "$short" == "HEAD" ]] && continue
    if git show-ref --verify --quiet "refs/heads/${short}"; then
      continue
    fi
    if evaluate_branch "$short" "remote-only" "refs/remotes/${REMOTE}/${short}"; then
      candidates+=("$__EVAL_RESULT")
    fi
  done < <(git for-each-ref "refs/remotes/${REMOTE}/" --format='%(refname:short)')
}

collect_local
if [[ "$INCLUDE_REMOTE_ONLY" == true ]]; then
  collect_remote_only
fi

if [[ "${#candidates[@]}" -eq 0 ]]; then
  echo "No matching branches."
  exit 0
fi

echo "Branches selected (${#candidates[@]}):"
printf '%s\t%s\t%s\t%s\t%s\t%s\n' BRANCH SIDE REF_COMMIT_DATE AUTHOR_EMAIL REF_COMMIT_SHA "AGE_DAYS (~)"
printf '%s\n' "${candidates[@]}" | column -t -s $'\t' 2>/dev/null || printf '%s\n' "${candidates[@]}"
echo ""

if [[ "$DRY_RUN" == true ]]; then
  echo "Dry run: no branches were deleted."
  exit 0
fi

local_delete_flag="-d"
if [[ "$FORCE_LOCAL_DELETE" == true ]]; then
  local_delete_flag="-D"
fi

failed=0
for row in "${candidates[@]}"; do
  IFS=$'\t' read -r branch side _date _email _sha _age_days <<<"$row"

  if git show-ref --verify --quiet "refs/remotes/${REMOTE}/${branch}"; then
    echo "Deleting remote ${REMOTE}/${branch} ..."
    if ! git push "$REMOTE" --delete "$branch"; then
      echo "  Warning: failed to delete remote branch ${branch}." >&2
      failed=1
    fi
  else
    echo "No remote branch ${REMOTE}/${branch} (skip remote delete)."
  fi

  if [[ "$side" == "local" ]]; then
    echo "Deleting local ${branch} ..."
    if ! git branch $local_delete_flag "$branch"; then
      echo "  Warning: failed to delete local branch ${branch} (try --force-local-delete if unmerged)." >&2
      failed=1
    fi
  else
    echo "Remote-only ${branch}: local branch not present (nothing to delete locally)."
  fi
done

if [[ "$failed" -ne 0 ]]; then
  exit 1
fi

echo "Done."
