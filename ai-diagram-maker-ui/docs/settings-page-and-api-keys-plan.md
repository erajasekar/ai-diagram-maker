# Settings Page and API Key Management

## Current state

- **ApiKey model** in [prisma/schema.prisma](../prisma/schema.prisma): `id`, `userId`, `name`, `keyHash`, `lastUsedAt`, `expiresAt`, `isActive`, `createdAt`, `updatedAt`.
- **API key logic** in [apiKeyFunctions.ts](../src/prisma/apiKeyFunctions.ts): `createApiKey(userId, name, expiresAt?)`, `listApiKeys(userId)`, `deleteApiKey(apiKeyId, userId)`. Create returns `{ apiKey, record }` (plain key shown only once). Script reference: [create-api-key.ts](../scripts/create-api-key.ts) uses `createApiKeyByEmail`; for UI we use `createApiKey` with session `userId`.
- **Dashboard sidebar** in [DashboardSidebar.tsx](../src/components/dashboard/sidebar/DashboardSidebar.tsx): contains `QuickAccessSection` and `WorkspacesSection` only. [UtilitiesSection.tsx](../src/components/dashboard/sidebar/UtilitiesSection.tsx) exists (Color Palette link) but is not currently rendered in the sidebar.
- **Auth in actions**: `getUserId()` from [unified-auth.ts](../src/lib/server/unified-auth.ts) is used in dashboard-actions, diagram-actions, source-control-actions, etc.
- **Page pattern**: [account/connections](../src/app/account/connections/page.tsx) uses `AuthenticatedLayout` with a client component for data and actions; [ConnectionsClient.tsx](../src/app/account/connections/ConnectionsClient.tsx) shows list + actions + server actions.

## Architecture

```mermaid
flowchart LR
  subgraph nav [Dashboard Sidebar]
    QuickAccess[Quick Access]
    Workspaces[Workspaces]
    SettingsNav[Settings]
  end
  subgraph settings [Settings Page]
    ListKeys[List API Keys]
    CreateKey[Create Key]
    DeleteKey[Delete Key]
  end
  subgraph server [Server]
    Actions[api-key-actions.ts]
    Prisma[apiKeyFunctions]
  end
  SettingsNav --> settings
  ListKeys --> Actions
  CreateKey --> Actions
  DeleteKey --> Actions
  Actions --> Prisma
```

## Implementation plan

### 1. Add Settings to the left nav (dashboard sidebar)

- Add a **Settings section** to the dashboard sidebar (same pattern as [QuickAccessSection](../src/components/dashboard/sidebar/QuickAccessSection.tsx) / [UtilitiesSection](../src/components/dashboard/sidebar/UtilitiesSection.tsx)): one item with a **Settings icon** (e.g. `Settings` from `lucide-react`) and label "Settings", linking to `/settings` via `Link` + `SidebarMenuButton asChild`.
- Render this section in [DashboardSidebar.tsx](../src/components/dashboard/sidebar/DashboardSidebar.tsx) (e.g. at the bottom of `SidebarContent`, after Workspaces). Optionally render `UtilitiesSection` as well so Color Palette and Settings are both in the sidebar.

### 2. Settings route and layout

- Create **`/settings`** route:
  - `app/settings/page.tsx`: server component using `AuthenticatedLayout` with `showBackButton`, `backHref="/dashboard"`, `hideNewDiagramButton={false}`. Render a client component for the settings content (e.g. `SettingsContent` or `SettingsClient`).
- No need for a separate `layout.tsx` unless you want a shared settings layout later (e.g. sub-pages like `/settings/api-keys`); a single page is enough for now.

### 3. Server actions for API keys

- Create **`app/actions/api-key-actions.ts`** (or add to an existing actions file; a dedicated file keeps settings-related actions together):
  - **listApiKeysAction()**: `getUserId()`; if missing throw or return `{ success: false }`. Call `listApiKeys(userId)` from `apiKeyFunctions`; return `{ success: true, data: keys }`. Return type matches the shape from `listApiKeys` (id, name, lastUsedAt, expiresAt, isActive, createdAt, updatedAt).
  - **createApiKeyAction(name: string)**: `getUserId()`; validate `name.trim()`. Call `createApiKey(userId, name.trim(), expiresAt)` with optional `expiresAt` (e.g. 5 years from now, same as [create-api-key.ts](../scripts/create-api-key.ts) behavior). Return `{ success: true, apiKey, record }` so the UI can show the plain key once; do not persist the plain key anywhere.
  - **deleteApiKeyAction(apiKeyId: string)**: `getUserId()`, then `deleteApiKey(apiKeyId, userId)`. Return `{ success: true }` or `{ success: false, error }`. Use `revalidatePath('/settings')` after success.

### 4. Settings page UI (API keys only for now)

- **Settings client component** (e.g. `app/settings/SettingsContent.tsx` or `SettingsClient.tsx`):
  - Page title and short description (e.g. "Settings" / "Manage your account settings and API keys").
  - **API Keys** section:
    - **List**: Call `listApiKeysAction()` on mount (and after create/delete). Display a table or card list with: name, created date, last used (if any), expiry (if any), status (active/inactive). Do not show the secret; the key is only shown once after create.
    - **Create**: Button "Create API key" that opens a dialog (shadcn `Dialog`). Form: single field "Name" (e.g. "MCP Server", "CLI"). Submit via `createApiKeyAction(name)`. On success: close the name dialog and show a second dialog or inline message that displays the new API key once (e.g. in a read-only input or pre/code with a "Copy" button) and a warning that it won't be shown again. Then refresh the list.
    - **Delete**: Per-key delete button with a confirmation dialog (shadcn `AlertDialog` or existing `DeleteConfirmDialog` pattern from dashboard). On confirm call `deleteApiKeyAction(id)` and refresh the list.
  - Use shadcn components (Card, Button, Dialog, Input, AlertDialog, Table or list) and existing theme; follow [AccountContent](../src/app/account/AccountContent.tsx) / [ConnectionsClient](../src/app/account/connections/ConnectionsClient.tsx) for layout and loading/error patterns.
  - Loading: skeleton or spinner while keys are loading. Empty state: message like "No API keys yet" with primary action "Create API key".
  - Errors: show toast (e.g. sonner) or inline Alert on action failure.

### 5. Security and UX notes

- **One-time secret**: After create, show the key only in the browser once; no server persistence of the plain key. Rely on existing `createApiKey` which stores only the hash (currently `keyHash` stores the raw key in your codebase; if that's intentional for lookup, keep as-is; otherwise consider hashing before storage in a future change).
- **Scoping**: All actions must use `getUserId()` and pass `userId` into `listApiKeys`, `createApiKey`, and `deleteApiKey` so users only see and manage their own keys.
- **Expiry**: Default new keys to 5 years (or null if you prefer no expiry) to align with the script; optional: add an optional expiry field in the create dialog later.

### 6. Documentation (optional)

- Add a short note in `docs/` (e.g. under existing API key docs like [API_KEYS_DOCUMENTATION.md](API_KEYS_DOCUMENTATION.md) or a new `docs/SETTINGS_API_KEYS.md`) that users can create and manage API keys from the Settings page for use with the MCP server or other integrations.

## Files to add/change (summary)

- **Add**: `ai-diagram-maker-ui/src/components/dashboard/sidebar/SettingsSection.tsx` (Settings link with icon)
- **Edit**: `ai-diagram-maker-ui/src/components/dashboard/sidebar/DashboardSidebar.tsx` (render SettingsSection)
- **Add**: `ai-diagram-maker-ui/src/app/settings/page.tsx` (AuthenticatedLayout + client content)
- **Add**: `ai-diagram-maker-ui/src/app/settings/SettingsContent.tsx` (or `SettingsClient.tsx`) (API keys list, create dialog, delete confirm)
- **Add**: `ai-diagram-maker-ui/src/app/actions/api-key-actions.ts` (listApiKeysAction, createApiKeyAction, deleteApiKeyAction)
- **Optional**: Update or add `docs/` doc for Settings API key management

## Out of scope (for later)

- Showing/editing expiry in the UI (default 5 years is enough for v1).
- Revoke (soft delete) vs delete: existing `deleteApiKey` is hard delete; `revokeApiKey` exists in apiKeyFunctions if you want to add "Revoke" later.
- Additional settings sections (e.g. profile, notifications) can be added on the same Settings page or as sub-routes under `/settings` later.
