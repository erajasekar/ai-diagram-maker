# Billing Cycle Credit Reset — Test Cases

Covers the two functions that determine what credits a user sees and whether they can generate diagrams when a billing cycle has expired: `getRemainingCreditsCount` (display) and `hasCreditsRemaining` (gate).

Related fix: commit `685b2ad` (followed by the corrective fix in this branch).  
File under test: `src/prisma/creditFunctions.ts`

---

## Credit System Requirements

### Two Independent Credit Buckets

Every user has a single `UserCreditBalance` row with two separate credit buckets that work together:

```
UserCreditBalance
├── Plan Credits        (planCreditsLimit / planCreditsUsed)
└── Topup Credits       (topupCreditsAvailable / topupCreditsUsed)
    └── Totals          (totalCreditsLimit / totalCreditsUsed)
```

**Plan credits** are the monthly allocation included with the user's subscription plan. They are granted at the start of every billing cycle and expire at the end of it — any unused plan credits are **not carried forward**.

**Topup credits** are purchased separately (one-time packs via PAYG). They are not tied to the billing cycle and **do carry forward** indefinitely until consumed. When a user buys a topup pack, `topupCreditsAvailable` increases.

**Total credits** are a convenience sum kept in sync: `totalCreditsLimit = planCreditsLimit + topupCreditsAvailable` and `totalCreditsUsed = planCreditsUsed + topupCreditsUsed`.

---

### How Credits Are Consumed

Credits are always consumed from the **plan bucket first**, then overflow into the topup bucket.

```
creditsNeeded = X

planRemaining = planCreditsLimit − planCreditsUsed
planToUse     = min(X, planRemaining)
topupToUse    = max(0, X − planRemaining)

planCreditsUsed  += planToUse
topupCreditsUsed += topupToUse
totalCreditsUsed += X
```

This means plan credits act as a "free" monthly allowance, and topup credits are only drawn down once the plan allowance for the cycle is exhausted.

---

### Remaining Credits (During Active Cycle)

While the billing cycle is active (`now <= billingCycleEndDate`), remaining credits are simply:

```
remaining = totalCreditsLimit − totalCreditsUsed
          = (planCreditsLimit + topupCreditsAvailable)
            − (planCreditsUsed + topupCreditsUsed)
```

---

### Billing Cycle Reset Rules

The reset is **lazy**: it is not triggered by a scheduler or a payment webhook. It fires automatically inside `updateUserCreditBalance` the **first time** a user consumes credits after `billingCycleEndDate` has passed.

When the reset fires:

| Field | What happens | Why |
|-------|-------------|-----|
| `planCreditsLimit` | Stays the same (set by current plan) | User keeps their plan entitlement |
| `planCreditsUsed` | Reset to 0 | New cycle = fresh plan allocation |
| `planCostUsd` | Reset to 0 | Fresh cost tracking |
| `topupCreditsAvailable` | Set to carry-over = `old topupAvailable − old topupUsed` | Only unused topup survives |
| `topupCreditsUsed` | Reset to 0 | Fresh tracking against the carry-over pool |
| `topupCostUsd` | Reset to 0 | Fresh cost tracking |
| `totalCreditsLimit` | Recalculated: `planCreditsLimit + carry-over topup` | Reflects new combined pool |
| `totalCreditsUsed` | Set to credits consumed by the triggering request | Starts fresh |
| `billingCycleStartDate` | Set to today | New 30-day window begins |
| `billingCycleEndDate` | Set to today + 30 days | New 30-day window ends |

**Key rule**: unused plan credits from the old cycle are **discarded**, not carried over. The user always starts a new cycle with a full fresh `planCreditsLimit`.

---

### What the Display Should Show for an Expired (Not Yet Reset) Cycle

Between the moment `billingCycleEndDate` passes and the moment the user's next diagram generation triggers the lazy reset, the database row still holds the old cycle's values. The display must show what the user **will actually have after the reset**:

```
displayRemaining = planCreditsLimit + max(0, topupCreditsAvailable − topupCreditsUsed)
                 = fresh plan allocation + unused topup carry-over
```

It must NOT return `totalCreditsLimit − totalCreditsUsed` (stale pre-reset total, includes old plan credit leftovers that will be discarded and replaced) nor just `planCreditsLimit` (misses topup carry-over).

---

### Visual Example

```
BEFORE reset (cycle expired, row not yet updated):
  planCreditsLimit    = 50
  planCreditsUsed     = 20   ← will be discarded (NOT carried forward)
  topupCreditsAvailable = 300
  topupCreditsUsed    = 100
  totalCreditsLimit   = 350
  totalCreditsUsed    = 120

  storedRemaining (wrong) = 350 − 120 = 230   ← includes 30 stale plan leftovers
  planCreditsLimit only (wrong) = 50           ← misses 200 topup carryover
  CORRECT display = 50 + (300 − 100) = 250    ← fresh plan + unused topup

AFTER reset (triggered by next diagram generation):
  planCreditsLimit    = 50   (unchanged — set by plan)
  planCreditsUsed     = 1    (only this request)
  topupCreditsAvailable = 200  (= 300 − 100 carry-over)
  topupCreditsUsed    = 0
  totalCreditsLimit   = 250  (= 50 + 200)
  totalCreditsUsed    = 1
  billingCycleEndDate = today + 30 days
```

---

## Background: How the Reset Works (Summary)

The billing cycle reset is **lazy** — it only fires inside `updateUserCreditBalance` the first time a user consumes credits after `billingCycleEndDate` has passed. Until that happens, the `UserCreditBalance` row still holds the previous cycle's numbers.

Rules after reset:
- `planCreditsUsed` → reset to 0; user receives a fresh `planCreditsLimit` allocation
- `topupCreditsAvailable` → set to carry-over only (`old topupAvailable − old topupUsed`)
- `topupCreditsUsed` → reset to 0
- `billingCycleStartDate / EndDate` → new 30-day window from today

The display function must reflect what the user **will have after the reset**, not stale pre-reset totals.

---

## Test Groups

### Group A — Active Billing Cycle (cycle NOT expired)

The row is current; display must equal `totalCreditsLimit − totalCreditsUsed`.

| ID | planLimit | planUsed | topupAvail | topupUsed | totalLimit | totalUsed | cycleExpired | getRemainingCreditsCount | hasCreditsRemaining |
|----|-----------|----------|------------|-----------|------------|-----------|--------------|--------------------------|---------------------|
| A1 | 50 | 0 | 0 | 0 | 50 | 0 | No | **50** | **true** |
| A2 | 50 | 20 | 0 | 0 | 50 | 20 | No | **30** | **true** |
| A3 | 50 | 50 | 0 | 0 | 50 | 50 | No | **0** | **false** |
| A4 | 50 | 50 | 200 | 100 | 250 | 150 | No | **100** | **true** |
| A5 | 50 | 20 | 200 | 100 | 250 | 120 | No | **130** | **true** |
| A6 | 50 | 50 | 200 | 200 | 250 | 250 | No | **0** | **false** |

---

### Group B — Expired Cycle, Plan Credits Only (no topup)

`getRemainingCreditsCount` must return `planCreditsLimit` (fresh allocation). `hasCreditsRemaining` must return `true` if `planCreditsLimit > 0`.

| ID | planLimit | planUsed | topupAvail | topupUsed | totalLimit | totalUsed | cycleExpired | getRemainingCreditsCount | hasCreditsRemaining |
|----|-----------|----------|------------|-----------|------------|-----------|--------------|--------------------------|---------------------|
| B1 | 50 | 0 | 0 | 0 | 50 | 0 | **Yes** | **50** | **true** |
| B2 | 50 | 20 | 0 | 0 | 50 | 20 | **Yes** | **50** | **true** |
| B3 | 50 | 50 | 0 | 0 | 50 | 50 | **Yes** | **50** | **true** |
| B4 | 0 | 0 | 0 | 0 | 0 | 0 | **Yes** | **0** | **false** |

> **B2 regression check**: The old commit 685b2ad would return `30` (storedRemaining) here instead of `50`. The corrected formula returns `50`.

---

### Group C — Expired Cycle, Topup Credits Present

`getRemainingCreditsCount` must return `planCreditsLimit + max(0, topupAvail − topupUsed)`. Plan credits are NOT carried from old cycle.

| ID | planLimit | planUsed | topupAvail | topupUsed | totalLimit | totalUsed | cycleExpired | getRemainingCreditsCount | hasCreditsRemaining |
|----|-----------|----------|------------|-----------|------------|-----------|--------------|--------------------------|---------------------|
| C1 | 50 | 50 | 200 | 100 | 250 | 150 | **Yes** | **150** (50 + 100) | **true** |
| C2 | 50 | 20 | 200 | 100 | 250 | 120 | **Yes** | **150** (50 + 100) | **true** |
| C3 | 50 | 0 | 200 | 100 | 250 | 100 | **Yes** | **150** (50 + 100) | **true** |
| C4 | 50 | 50 | 200 | 200 | 250 | 250 | **Yes** | **50** (50 + 0) | **true** |
| C5 | 50 | 50 | 1300 | 1050 | 1350 | 1100 | **Yes** | **300** (50 + 250) | **true** |
| C6 | 50 | 50 | 1300 | 1300 | 1350 | 1350 | **Yes** | **50** (50 + 0) | **true** |

> **C5 is the original bug case**: 1300 topup, 1050 used. The pre-fix code returned `50` (planCreditsLimit only). Commit 685b2ad returned `250` (storedRemaining). The corrected fix returns `300` (50 plan + 250 topup carryover), which is what the user actually receives after reset.

> **C2 regression check**: Old commit 685b2ad returned `130` (storedRemaining = 250−120). Corrected fix returns `150`.

---

### Group D — Edge Cases

| ID | Scenario | planLimit | planUsed | topupAvail | topupUsed | cycleExpired | getRemainingCreditsCount | hasCreditsRemaining |
|----|----------|-----------|----------|------------|-----------|--------------|--------------------------|---------------------|
| D1 | No balance row exists | — | — | — | — | — | **0** | **false** |
| D2 | Cycle expires at exact `billingCycleEndDate` boundary | 50 | 25 | 0 | 0 | boundary | **50** | **true** |
| D3 | topupCreditsUsed > topupCreditsAvailable (data anomaly) | 50 | 0 | 100 | 150 | **Yes** | **50** (50 + max(0,−50)) | **true** |
| D4 | planCreditsLimit = 0, no topup, expired | 0 | 0 | 0 | 0 | **Yes** | **0** | **false** |
| D5 | planCreditsLimit = 0, has topup, expired | 0 | 0 | 200 | 80 | **Yes** | **120** (0 + 120) | **true** (planCreditsLimit = 0, but `hasCreditsRemaining` only checks planCreditsLimit) |

> **D3**: The `max(0, ...)` guard in the formula prevents a negative topup contribution from a data anomaly.

> **D5 note**: `hasCreditsRemaining` currently returns `Number(result.planCreditsLimit) > 0` for expired cycles, which would return `false` even though topup credits are available. This is a pre-existing limitation of `hasCreditsRemaining` and is **outside the scope of this fix** but worth noting for a follow-up.

---

## Manual Test Procedure

### Setup
You need a user account with a `UserCreditBalance` row. Directly update the row via SQL or Prisma Studio to set up each test scenario.

```sql
-- Example: set up scenario C5 with an expired cycle
UPDATE "UserCreditBalance"
SET
  "planCreditsLimit"    = 50,
  "planCreditsUsed"     = 50,
  "topupCreditsAvailable" = 1300,
  "topupCreditsUsed"    = 1050,
  "totalCreditsLimit"   = 1350,
  "totalCreditsUsed"    = 1100,
  "billingCycleEndDate" = NOW() - INTERVAL '1 day'
WHERE "userId" = '<your-test-user-id>';
```

### Verify Display (getRemainingCreditsCount)
Call the credits details API and check `remainingCredits`:
```bash
curl -H "Cookie: <session-cookie>" https://localhost:3000/api/credits/details
```
Expected response for C5:
```json
{ "remainingCredits": 300, "hasCredits": true, ... }
```

### Verify Gate (hasCreditsRemaining)
Call the credit check API:
```bash
curl -H "Cookie: <session-cookie>" https://localhost:3000/api/credits/check
```
Expected for all scenarios except A3, A6, B4, D1, D4:
```json
{ "hasCredits": true }
```

### Verify Actual Reset (updateUserCreditBalance)
After setting up an expired cycle (e.g., C5), generate a diagram. Then re-query the balance:
```sql
SELECT
  "planCreditsLimit", "planCreditsUsed",
  "topupCreditsAvailable", "topupCreditsUsed",
  "totalCreditsLimit", "totalCreditsUsed",
  "billingCycleStartDate", "billingCycleEndDate"
FROM "UserCreditBalance"
WHERE "userId" = '<your-test-user-id>';
```
Expected after one diagram generation (costs ~1 credit) for C5:
- `planCreditsUsed` = 1 (only the current request, not carried from old cycle)
- `topupCreditsAvailable` = 250 (carryover: 1300 − 1050)
- `topupCreditsUsed` = 0
- `totalCreditsLimit` = 300 (50 + 250)
- `billingCycleEndDate` ≈ today + 30 days

---

## Regression Summary

| Scenario | Pre-fix (original) | Commit 685b2ad | Corrected fix | Expected |
|----------|-------------------|----------------|---------------|----------|
| B2: expired, partial plan only | 30 (storedRemaining) | 30 (storedRemaining) | **50** | **50** |
| C2: expired, partial plan + topup | 50 (planLimit only) | 130 (storedRemaining) | **150** | **150** |
| C5: expired, large topup pool | 50 (planLimit only) | 250 (storedRemaining) | **300** | **300** |
| A4: active, plan+topup | 100 (correct) | 100 (correct) | **100** | **100** |
| B3: expired, plan exhausted, no topup | 50 (correct) | 0 (storedRemaining=0 → planLimit) | **50** | **50** |
