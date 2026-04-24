# PostHog User Identity — Verifying in Production

This document is a **single checklist** for confirming that PostHog persons are linked to your real users after deploy. It assumes auth-linked `identify` is implemented in `src/components/providers/PostHogProvider.tsx` as described in [PostHog User Identity — Implementation Guide](./posthog-user-identity.md).

---

## What you are proving

1. **Person ID = canonical user ID** — PostHog’s person / `distinct_id` for a signed-in user matches `Users.id` (Supabase Auth `user.id`). No anonymous-only traffic for that session once identified.
2. **Sign-out isolation** — After sign-out and a different login, PostHog does **not** merge two real users into one person (thanks to `posthog.reset()` on sign-out).

---

## Prerequisites

| Requirement | Notes |
|---------------|--------|
| Deployed app URL | Production (or staging that runs with `NODE_ENV=production` and the same PostHog wiring). |
| PostHog project access | Same project as `NEXT_PUBLIC_POSTHOG_KEY` / host on that environment. |
| Test accounts | At least two users you can sign in as (e.g. two Google accounts). |
| Optional: DB or Supabase read access | To copy `Users.id` and compare to PostHog (strongest proof). |

Confirm the deployment has **`NEXT_PUBLIC_POSTHOG_KEY`** and **`NEXT_PUBLIC_POSTHOG_HOST`** set. Without them, the client never initialises PostHog.

---

## Checklist (production)

### 1. Baseline — PostHog receives traffic

1. Open your **live production URL** in a normal browser window (not blocked by ad blockers for the test, or use an allowlist).
2. In PostHog: **Activity** (or **Live events** / **Data pipeline** — exact label depends on your PostHog version).
3. Generate traffic: load a page, navigate once or twice.
4. Confirm **new events** appear within a minute or two for that project.

If nothing appears, stop here and fix env / ad block / wrong project before testing identify.

---

### 2. Identify — person matches `Users.id`

1. In the app, **sign in** with a test user (full OAuth / email flow until you are authenticated).
2. Open a few authenticated routes (e.g. dashboard) so pageviews or custom events fire.
3. In PostHog, open the **most recent event** from your session (or filter by URL / event name).
4. Open the linked **Person** (or inspect **distinct_id** on the event).

**Pass criteria:**

- **Person distinct ID** (or primary person identifier shown in the UI) is a **UUID string**.
- That UUID **equals** the row’s **`Users.id`** for that account (and equals Supabase **`auth.users.id`** for that user).

**How to get `Users.id` without guessing**

- Supabase Dashboard → **Authentication** → **Users** → select the user → copy **UUID**.
- Or your database / admin tool: `SELECT id, email FROM "Users" WHERE email = '<test email>';` (adjust table/casing to match your schema).

---

### 3. Person properties

Open the same **Person** record in PostHog.

**Pass criteria (when the provider sends them):**

- Properties include **email** aligned with the test account.
- **Name** may appear if Google / provider supplies `full_name` or `name` in user metadata; absence is not a failure if the provider did not send it.

---

### 4. Refresh and return visit

Still signed in as the same user:

1. **Hard refresh** the app (or close tab and reopen while session persists).
2. Trigger another pageview or action.

**Pass criteria:**

- New events still attach to the **same** person UUID (no second anonymous person for the same user).

---

### 5. Sign-out and second user (no merge)

1. **Sign out** completely in the app.
2. **Sign in** as a **different** test user.
3. In PostHog **Persons**, locate both users (search by UUID or email if indexed).

**Pass criteria:**

- **Two distinct persons**, each with `distinct_id` matching that user’s `Users.id`.
- The second user’s events are **not** attributed to the first user’s person.

---

### 6. Optional — browser confirmation

1. Open DevTools → **Network**.
2. Filter by your PostHog **ingest host** (e.g. `us.i.posthog.com` or your self-hosted domain).
3. Sign in again and watch for requests after load (captures / batch).

This does not replace PostHog UI checks but helps confirm the browser is talking to the expected project.

---

## Troubleshooting

| Symptom | Things to check |
|---------|------------------|
| No events at all | Env vars on the deployment; wrong PostHog project; ad blocker; CSP blocking ingest. |
| Events exist but person is still anonymous | Sign-in never completed; client error in console; `identify` not running (e.g. build missing latest `PostHogProvider`). |
| `distinct_id` is not a stable UUID | Compare implementation to `PostHogProvider.tsx`; identify should use `session.user.id`. |
| Two humans look like one person | Rare if `reset()` on sign-out runs; verify sign-out actually clears Supabase session and that you are not testing in two tabs with confusing session state. |

---

## Related docs

- [PostHog User Identity — Implementation Guide](./posthog-user-identity.md) — behaviour and code location.
- [PostHog Environment Variables](./environment-variables-posthog.md) — keys and host.
- [PostHog Analytics Guide](./posthog-analytics-guide.md) — broader tracking usage.
