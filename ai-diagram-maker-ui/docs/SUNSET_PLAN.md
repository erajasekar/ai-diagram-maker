# AI Diagram Maker: Sunset Implementation Plan (Option B)

**Status:** Approved, Option B (banner + retrospective page) · **Written:** 2026-12-04 · **Shutdown date:** 2026-12-31

> **For the Claude session implementing this plan:** this document is the full spec. It covers two repos (paths in §2). Work in phases: do **Phase 1** (§4 and §5) now, and **Phase 2** (§7) only on or after **Jan 1, 2027**. Items marked 🧑 are manual dashboard steps for the owner. Don't try to do them; list them in your summary. Follow each repo's `CLAUDE.md`. Use "RAJA" in any temporary debug logs. Don't commit or push unless asked.

> **Phase 1 implementation session (Claude Code):** `36f67012-c3ed-468b-97b7-d14e1a48631b` (2026-12-05).
> Resume it for Phase 2 from this repo's folder: `cd ai-diagram-maker-ui && claude --resume 36f67012-c3ed-468b-97b7-d14e1a48631b`.
> The transcript lives only on the machine that ran it and may be cleaned up, so §10 below records what Phase 1 changed. A fresh session can work from this document alone.

---

## 1. Context and final decisions

AI Diagram Maker (`www.aidiagrammaker.com` marketing site, `app.aidiagrammaker.com` app) was a working SaaS from **Aug 2025 to Dec 2026**. It is being retired because general AI assistants now produce diagrams, especially Mermaid, inside the tools people already use.

Paid users have already been emailed. All subscriptions were cancelled by the owner. The email promised:
- full access and export (SVG, PNG, D2) until **Dec 31, 2026**
- after that, "the site will go offline and all account data will be permanently deleted."

### Decisions (final)

| # | Decision | Choice |
|---|---|---|
| D1 | Landing approach | **Option B:** a site-wide banner, every CTA disabled or redirected, and a new **`/about-this-project`** retrospective page that every former "Get Started" button points to. All existing content stays. |
| D2 | Rollout | Two phases, switched by env var: `sunsetting` now, `retired` on Jan 1, 2027. |
| D3 | Free Tools pages (6) | Keep them online. Freeze the demo with static example output. Mark them **`noindex, follow`**. |
| D4 | Pricing page | Keep it as a historical record. Every button becomes a disabled "Retired" button. Add the note "Pricing as of 2026". Mark it **`noindex`**. |
| D5 | `/img/*` embedded diagrams after Jan 1 | Let them break, which matches the email ("all data deleted"). The app domain redirects to the retrospective page (§7). |
| D6 | Dates shown | **Aug 2025 to Dec 2026** (first commits: app 2025-08-28, landing 2025-09-17). |
| D7 | Blog and glossary | Keep them indexed. Change product CTAs to the retrospective page. |
| D8 | Open source | Not decided. The retrospective page has an optional "Source code" link that stays hidden until a URL is set. |
| D9 | Existing users in Phase 1 | Keep full access: login, create, export, API and MCP. Only **new** sign-ups, **new** purchases and **new** API keys are blocked. |

---

## 2. Repositories

| Repo | Path | Stack | Domain |
|---|---|---|---|
| Landing | `/Users/raja/Documents/Raja/projects/ai-diagram-maker-landing-page/website-frontend` | Astro 5, `output: 'static'`, Vercel adapter, Tailwind | `www.aidiagrammaker.com` |
| App | `/Users/raja/Documents/Raja/projects/ai-diagram-maker/ai-diagram-maker-ui` | Next.js (App Router), Supabase auth, Prisma, Lemon Squeezy | `app.aidiagrammaker.com` |
| Icons service | `/Users/raja/Documents/Raja/projects/ai-diagram-maker/ai-diagram-maker-icons` | Next.js | `icons.aidiagrammaker.com` |
| MCP server | Not confirmed. Find it in Vercel, or in `ai-diagram-maker/ai-diagram-maker-api` | n/a | `mcp.aidiagrammaker.com` |
| Payments | Lemon Squeezy store `aidiagrammaker` | n/a | `aidiagrammaker.lemonsqueezy.com` |

---

## 3. Copy (use these exact strings)

| Key | Text |
|---|---|
| `BANNER_SUNSETTING` | **AI Diagram Maker is shutting down on Dec 31, 2026.** New sign-ups and purchases are closed. · *Read the story →* |
| `BANNER_RETIRED` | **AI Diagram Maker was a working product from Aug 2025 to Dec 2026 and is now retired.** This site is kept as an archive of the project. · *Read the story →* |
| `CTA_PRIMARY` (replaces every "Start Diagramming", "Get Started" and similar button) | **Read the project story** → `/about-this-project` |
| `HERO_BADGE` (above the hero title on the home page) | sunsetting: `Shutting down Dec 31, 2026` · retired: `Retired · Aug 2025 – Dec 2026` |
| `TOOL_NOTICE` (Free Tools pages) | **This tool is no longer available.** AI Diagram Maker was retired at the end of 2026. Below is an example of what it generated when it was live. |
| `PRICING_NOTICE` | **Pricing as of 2026, when AI Diagram Maker was live.** The product was retired on Dec 31, 2026 and plans can no longer be purchased. |
| `MCP_NOTICE` | sunsetting: **The MCP server will go offline on Dec 31, 2026.** · retired: **The AI Diagram Maker MCP server is offline.** This page documents how it worked. |
| `BUTTON_RETIRED` | `Retired` (disabled) |
| `APP_LOGIN_NOTICE` | **AI Diagram Maker is shutting down on Dec 31, 2026.** New sign-ups are closed. If you already have an account, sign in to export your diagrams (SVG, PNG or D2) before then. |
| `APP_BANNER` | **AI Diagram Maker shuts down on Dec 31, 2026, and all data will be deleted.** Export the diagrams you want to keep: open a diagram and use **Export**. |
| `APP_PURCHASE_CLOSED` | **Purchases are closed.** AI Diagram Maker is shutting down on Dec 31, 2026. |
| `APP_SIGNUP_CLOSED` | **New sign-ups are closed.** AI Diagram Maker is shutting down on Dec 31, 2026. Learn more at www.aidiagrammaker.com/about-this-project |
| `META_SUFFIX` | ` (Retired)` |

---

## 4. Phase 1, landing site (`website-frontend`)

### 4.1 The product status switch

1. Add `PUBLIC_PRODUCT_STATUS` to `src/env.d.ts` `ImportMetaEnv`. While there, add the missing `CHECKOUT_URL_MAX_MONTHLY` and `CHECKOUT_URL_MAX_YEARLY` too, then remove all `CHECKOUT_URL_*` in Phase 2.
2. Create `src/utils/product-status.ts`:
   ```ts
   export type ProductStatus = 'sunsetting' | 'retired';
   const raw = import.meta.env.PUBLIC_PRODUCT_STATUS;
   export const PRODUCT_STATUS: ProductStatus = raw === 'retired' ? 'retired' : 'sunsetting';
   export const IS_RETIRED = PRODUCT_STATUS === 'retired';
   export const RETROSPECTIVE_PATH = '/about-this-project';
   export const PRODUCT_DATES = 'Aug 2025 – Dec 2026';
   export const SHUTDOWN_DATE = 'Dec 31, 2026';
   ```
3. 🧑 Set `PUBLIC_PRODUCT_STATUS=sunsetting` in the Vercel project env (Production), and in `.env` and `.env.prod`. The site is static, so a change only takes effect after a **redeploy**.

### 4.2 Site-wide banner

- Create `src/components/widgets/SunsetBanner.astro`. It shows `BANNER_SUNSETTING` or `BANNER_RETIRED` depending on `PRODUCT_STATUS`, linking to `RETROSPECTIVE_PATH`.
  - Visible on **all breakpoints**. Don't copy the `hidden md:flex` from `Announcement.astro`.
  - Use the site's brand colors and Tailwind tokens, and support dark mode. No dismiss button: the status must always be visible.
  - Add `data-ph-label="sunset-banner-story"` on the link (PostHog tracking convention).
- Render it in `src/layouts/PageLayout.astro` directly **above** `<slot name="header">`. This covers 20 pages, the blog, the glossary and `MarkdownLayout` (privacy and terms).
- Also render it in `src/pages/404.astro`, which uses `Layout.astro` directly.
- Remove the unused `Announcement` import from `PageLayout.astro`. You may delete `Announcement.astro`, which is still AstroWind template content.

### 4.3 Replace every app and checkout CTA

| File | Location | Change |
|---|---|---|
| `src/navigation.ts` | `headerData.actions` | `text: 'Project story'`, `href: getPermalink('/about-this-project')`. Remove `target: '_blank'`. `data-ph-label: 'header-project-story'`. |
| `src/navigation.ts` | `footerData` | Remove the `Affiliate - Earn 30%` link from `secondaryLinks`. Add `{ text: 'Project story', href: getPermalink('/about-this-project') }` to the Product column. Remove `'#'` placeholder links (Security, Team, Enterprise, Customer stories, Community Forum, Professional Services, About, Careers, Press, Inclusion, Social Impact, Shop). Change the AstroWind `footNote` to `Built by Rajasekar Elango · Aug 2025 – Dec 2026`. |
| `src/pages/index.astro` | Hero `actions` (~line 105) | First action becomes `CTA_PRIMARY` (`href: '/about-this-project'`, `data-ph-label: 'hero-cta-project-story'`). Keep "Watch Demo" (`#demo`): the video is the best showcase. Add `HERO_BADGE` above the title. Hero slots: `title`, `heroTagline`, `subtitle`. Put the badge in `heroTagline` or as a pill before the title. Keep the existing headline. |
| `src/pages/index.astro` | Bottom `CallToAction` (~line 270) | Title: `Want to see how it was built?`. Action: `CTA_PRIMARY` (`data-ph-label: 'bottom-cta-project-story'`). Fix the stray `subtitle` and `bg` fragments that sit **outside** `<CallToAction>` (lines ~284–294). Move them inside, with subtitle `A look back at the product, the architecture and what I learned.` |
| `src/pages/index.astro` | Metadata (line ~26) | `title: 'AI Diagram Maker (Retired): AI Diagram Generator, Aug 2025 – Dec 2026'`. `description: 'AI Diagram Maker turned plain-English prompts, sketches and GitHub repos into software diagrams. It ran from Aug 2025 to Dec 2026 and is now retired. This site is an archive of the project.'` |
| `src/pages/contact.astro` | Commented-out CTA (~line 82) | Delete the commented block. Add a short note at the top of the page: before Dec 31, it points existing users to email for help exporting; after that, it explains that the product is retired. |
| `src/utils/diagram-generator/alerts.ts` | `redirectToApp()` (line ~41) | Point it to `/about-this-project`. Better, remove it and its callers, since the demo is frozen (§4.5). |
| `src/config.yaml` | `metadata.title.default`, `metadata.description`, `openGraph.site_name` | Use the same retired wording as the home page. Change `title.template` to `'%s — AI Diagram Maker (Retired)'`. |

After editing, run `grep -rnE "DIAGRAM_APP_BASE_URL|CHECKOUT_URL|app\.aidiagrammaker|lemonsqueezy\.com/checkout" src`. Only `src/env.d.ts` and `src/pages/api/generate-diagram.ts` should remain. The API route is removed in Phase 2.

### 4.4 Pricing page (`src/pages/pricing.astro`, `src/components/widgets/PricingWithToggle.astro`)

- Show `PRICING_NOTICE` as a callout above the plan cards. Pass `showEarlyAccessNotice={false}` or replace that notice.
- In `PricingWithToggle.astro`, remove the `checkoutUrls` object (lines ~54–61). Render each plan's call-to-action as a **disabled** `<button disabled aria-disabled="true">` labelled `BUTTON_RETIRED`, with no `href` and no `data-monthly-url` or `data-yearly-url`. Keep the monthly/yearly toggle so prices can still be viewed.
- In `pricing.astro`, change the three `callToAction.text` values ("Get Started Free", "Get Plus", "Get Max") to `Retired`.
- Metadata: add `META_SUFFIX` to the title, and set `robots: { index: false, follow: true }`.
- Remove `offers` from `<SoftwareApplicationSchema>` (line ~169).

### 4.5 Free Tools pages (6)

Pages:
- `src/pages/ai-flowchart-generator.astro`
- `src/pages/ai-sequence-diagram-generator.astro`
- `src/pages/ai-erd-diagram-generator.astro`
- `src/pages/ai-uml-diagram-generator.astro`
- `src/pages/ai-mermaid-to-diagram-generator.astro`
- `src/pages/ai-ascii-to-diagram-generator.astro`

All six render `src/components/DiagramGenerator.astro`. That component is built from `src/components/diagram-generator/*` and calls `/api/generate-diagram` through `src/utils/diagram-generator/api.ts`.

1. Create `src/components/diagram-generator/DiagramGeneratorArchived.astro`. It takes props `{ title, description, examplePrompt, exampleSvg | exampleImage }` and renders:
   - `TOOL_NOTICE` in a callout, with a link to `/about-this-project`
   - a read-only, disabled textarea showing `examplePrompt`
   - the example output image under the caption "Example output from when the tool was live"
2. Change `DiagramGenerator.astro` to render `DiagramGeneratorArchived` instead of the interactive parts (`Input`, `LoadingState`, `OutputSection`, `PremiumFeatures`, `UnlockPremium`, `SignUpPrompt`), and **stop including `DiagramGeneratorScript`**, so no client JS calls the API. Keep the interactive components in the repo until Phase 2 cleanup, or delete them now if that's simpler.
3. Example outputs:
   - Create `src/assets/images/tool-examples/` with one image per tool: `flowchart.svg`, `sequence.svg`, `erd.svg`, `uml.svg`, `mermaid.svg`, `ascii.svg`.
   - Use each page's existing placeholder prompt (e.g. flowchart: "Explain the user login process with authentication and error handling") as the `examplePrompt`.
   - 🧑 The owner generates these images in the live app **before Dec 31**. Until then, use the existing per-tool OG image (e.g. `flowchart-generator-og-image.png`) as the fallback.
4. On each page:
   - add `META_SUFFIX` to the title
   - remove "Free", "No signup required" and "start creating now" from `description`, and describe it as a retired tool
   - set `robots: { index: false, follow: true }`
5. In the header **"Free Tools"** menu in `navigation.ts`, rename the menu to **"Tools (archived)"**. Keep the links.

### 4.6 MCP pages

- `src/pages/mcp.astro` and `src/pages/mcp/setup.astro`: add an `MCP_NOTICE` callout at the top. Keep all explanatory content.
- `src/pages/mcp/setup.constants.ts`: keep the `https://mcp.aidiagrammaker.com/mcp` value; it's documentation. In Phase 2, add a line under it on the page: "(server offline)".

### 4.7 Structured data (`src/components/schema/SoftwareApplicationSchema.astro`)

- **Remove the hard-coded `aggregateRating`** (4.8 from 150 ratings). It isn't backed by real reviews and shouldn't stay on a retired product.
- Remove support for the `offers` prop. Delete the prop and the spread.
- In `retired` status, use `IS_RETIRED` to add `"description": "<existing> Retired in Dec 2026."`.

  Optionally add the following, which Google ignores but which is accurate:
  ```json
  "offers": { "@type": "Offer", "availability": "https://schema.org/Discontinued", "price": "0", "priceCurrency": "USD" }
  ```
- Used in: `index.astro`, `pricing.astro`, and the 6 tool pages. Check that none still pass `offers`.

### 4.8 Remove third-party commerce scripts

- `src/layouts/Layout.astro`: remove `<LemonSqueezyAffiliate />` and its import. You may delete `src/components/common/LemonSqueezyAffiliate.astro`.
- Keep PostHog and Vercel Analytics. They show how much traffic the showcase gets.

### 4.9 Blog and glossary CTAs

- In `src/data/post/*.mdx|md`, find links that ask readers to *use* the product: "try", "sign up", "get started", `](https://aidiagrammaker.com)` (12 occurrences), `](https://www.aidiagrammaker.com/)` (3) and `user-guide#manage-api-mcp-server` (2). Rewrite only clear call-to-action sentences so they point to `/about-this-project`, e.g. "AI Diagram Maker (now retired) generated …".
- Don't rewrite whole articles. The banner already covers status.
- `https://discord.gg/aidiagrammaker` and `https://discord.gg/jadEKsDY` (footer): 🧑 the owner decides whether the Discord server stays. If not, remove the links.

### 4.10 Retrospective page (new): `src/pages/about-this-project.astro`

Uses `PageLayout`, existing widgets (`Hero`/`HeroText`, `Content`, `Features`, `Stats`, `Steps`, `CallToAction`) and site styling. It is indexed. Metadata:
- `title: 'About This Project: AI Diagram Maker (Aug 2025 – Dec 2026)'`
- `description: 'The story of AI Diagram Maker, an AI diagram generator I built and ran from Aug 2025 to Dec 2026: what it did, how it was built, why it was retired and what I learned.'`
- Add `BreadcrumbListSchema` (Home → About this project). Don't add `SoftwareApplicationSchema`.

Sections, in this order:

1. **Header (`HeroText`):** title "AI Diagram Maker", tagline `Aug 2025 – Dec 2026 · Retired`, subtitle "An AI diagram generator I designed, built and ran as a solo founder. It turned plain-English prompts, whiteboard sketches, documents and GitHub repositories into professional software diagrams."
2. **See it in action:** embed the existing YouTube demo (`https://www.youtube.com/embed/k6237JOLgOY`, also used in `index.astro` `VideoObjectSchema`) and/or the hero video `~/assets/images/product-animation1.mp4`. Reuse the `Demo` or `ProductShowcase` widget if it fits.
3. **What it did (`Features`, 6 items):**
   - conversational diagram creation and refinement
   - live D2 compile with code view
   - Code-to-Diagram from public and private GitHub repos
   - export to SVG, PNG, PDF and Mermaid, plus published image links
   - public REST API with API keys
   - MCP server for Claude, ChatGPT and other AI assistants
4. **How it was built (`Content`):** a short paragraph plus a bullet list:
   - Next.js App Router, React 19, TypeScript, Tailwind and shadcn/ui
   - Supabase auth (Google, GitHub, magic link) and Postgres through Prisma
   - streaming AI responses (Anthropic or OpenAI through the Vercel AI SDK), with D2 code extracted mid-stream and compiled in the browser with D2 WASM
   - cost-based credit metering (1 credit = $0.003 of model cost, including cache-read and output-token pricing)
   - workspaces and immutable diagram revisions
   - Lemon Squeezy subscriptions and pay-as-you-go
   - a separate icons service, an MCP server, and an Astro marketing site with free tools

   Include **one architecture diagram**. Render it at build time with `astro-d2`, which is already configured (layout `elk`, theme `4`; see `src/data/post/diagram-as-code-explained.mdx` for usage). Use this D2 as the starting point:
   ```d2
   direction: right
   user: User {shape: person}
   landing: Marketing site (Astro) {shape: rectangle}
   app: Web app (Next.js) {
     chat: Chat + streaming
     wasm: D2 WASM compiler
   }
   api: Public API + MCP server
   ai: Anthropic / OpenAI
   db: Postgres (Supabase) {shape: cylinder}
   pay: Lemon Squeezy
   icons: Icons service
   gh: GitHub
   user -> landing
   user -> app.chat
   app.chat -> ai: stream
   app.chat -> app.wasm: D2 code
   app -> db: diagrams, revisions, credits
   app -> pay: subscriptions
   pay -> app: webhooks
   app -> icons
   app -> gh: code to diagram
   api -> app
   ```
   Note: `astro-d2` has `skipGeneration: !!process.env['VERCEL']`, so the SVG must be **generated locally and committed** (run `npm run build` locally first). Check how existing posts handle this before relying on it.
5. **By the numbers (`Stats`):** placeholder values in a `const stats = [...]` at the top of the file, each marked `// TODO(owner)`. Suggested metrics: users signed up, diagrams generated, countries, MCP and API calls, months live (17). If any value is still a placeholder at build time, hide the whole section rather than showing fake numbers. **Don't invent numbers.**
6. **Why it was retired:** "Since I started AI Diagram Maker, general AI assistants have become very good at producing diagrams, especially Mermaid diagrams, right inside the tools people already use. Most people no longer need a separate diagramming tool, and I couldn't keep maintaining it in a sustainable way. I shut it down on Dec 31, 2026. All user accounts and data were permanently deleted." In `sunsetting` status, use future tense: "will be shut down … will be deleted".
7. **What I learned (`Steps` or a list):** 4–6 placeholder bullets marked `// TODO(owner)`. Suggested themes, which the owner rewrites: shipping a full SaaS solo end to end; pricing by real AI cost rather than by tokens; distribution and SEO were harder than building; the market moved quickly as general AI assistants added diagramming; knowing when to stop.
8. **Explore the archive:** links to Features (`/#features`), the User Guide (`/user-guide`), MCP (`/mcp`), the Blog (`/blog`) and the Glossary (`/glossary`).
9. **Footer CTA (`CallToAction`):** "Built by Rajasekar Elango". Buttons: "Contact" (`/contact`), plus "Source code" (only if `const SOURCE_URL` is non-empty; D8).

Add `/about-this-project` to the sitemap. `@astrojs/sitemap` picks it up automatically, so you only need to check it.

### 4.11 Landing acceptance checks (Phase 1)

- [ ] `npm run check` and `npm run build` pass.
- [ ] Every page shows the banner, including on mobile widths and in dark mode.
- [ ] No link or button anywhere goes to `app.aidiagrammaker.com` or `lemonsqueezy.com` (grep `dist/` after the build: `grep -rlE "app\.aidiagrammaker|lemonsqueezy" dist/`).
- [ ] The 6 tool pages and `/pricing` contain `<meta name="robots" content="noindex, follow">`. The home page, blog, glossary, MCP pages and `/about-this-project` are still `index`.
- [ ] No page's JSON-LD contains `aggregateRating`, and none contains a priced `offers`.
- [ ] The tool pages make no network calls to `/api/generate-diagram` (check the DevTools network tab).
- [ ] With `PUBLIC_PRODUCT_STATUS=retired`, the banner, hero badge, MCP notice and retrospective tense all switch. Verify locally before Jan 1.

---

## 5. Phase 1, app (`ai-diagram-maker-ui`)

### 5.1 Manual steps (owner) 🧑

1. **Lemon Squeezy dashboard: archive or unpublish every product and variant**: Plus monthly and yearly, Max monthly and yearly, and every pay-as-you-go tier. This makes every old checkout URL (cached by Google, linked from blog posts, saved in browsers) fail at the source.
   - Keep the store and the webhook (`/api/webhook/lemonsqueezy`) live until Phase 2, so refund and cancellation events are still recorded.
   - Disable the affiliate program.
2. **Supabase dashboard (Authentication → Sign In / Providers): turn off "Allow new users to sign up."** This blocks new accounts for Google, GitHub and email magic link. Existing users can still sign in.
3. Set `NEXT_PUBLIC_SUNSET_MODE=true` in the app's Vercel env (Production), then redeploy.

### 5.2 Code changes

All changes are gated on one flag, so they can be reverted in one step.

1. **Config.** Add `NEXT_PUBLIC_SUNSET_MODE` to `src/lib/config.ts`, following the existing lazy-config pattern. Expose it as `config.sunset.enabled` (boolean, default `false`) and `config.sunset.shutdownDate = 'Dec 31, 2026'`. Add it to the `validate-config` script if that script lists optional variables.
2. **Block new users in the auth callback** (`src/app/api/auth/callback/route.ts`). This is a backup to the Supabase setting.
   - Before calling `findOrCreateUser(authenticatedUser)` (line ~40), when `config.sunset.enabled` is true, look up the user with the existing `findUserById(authenticatedUser.id)` from `src/prisma/userFunctions.ts`. First check that the Prisma user id equals the Supabase auth id by reading `findOrCreateUser`.
   - If no user is found: call `supabase.auth.signOut()`, and redirect to `${origin}/login?closed=1` without creating the user, workspace, tracking data or Loops contact.
   - Existing users go through unchanged.
3. **Login page** (`src/app/login/page.tsx`).
   - When sunset mode is on, show `APP_LOGIN_NOTICE` in a shadcn `Alert` above the sign-in buttons.
   - Change the heading "Get Started" to "Sign in", and the subtitle "Sign in to start creating amazing diagrams" to "Existing accounts only".
   - If the URL has `?closed=1`, also show `APP_SIGNUP_CLOSED` in an error-style alert.
   - The page is `'use client'`. Read the flag through `process.env.NEXT_PUBLIC_SUNSET_MODE` or the client-safe config accessor, following existing usage, and read the query with `useSearchParams` (wrap it in `Suspense` if Next requires it).
4. **Auth error page** (`src/app/auth/auth-code-error/page.tsx`). A new user blocked by Supabase ends up here ("Signups not allowed"). When sunset mode is on, add the `APP_SIGNUP_CLOSED` text.
5. **App-wide banner.**
   - Create `src/components/SunsetBanner.tsx`: a shadcn `Alert` or a slim bar showing `APP_BANNER`, using the app's theme colors.
   - Render it in `src/app/layout.tsx` at the top of `<body>`, only when sunset mode is on and the route isn't `/login` (the login page has its own notice).
   - It must not cover the diagram canvas layout. Check `DiagramChatPage` full-height layouts and adjust with a CSS variable or flex if needed.
6. **Purchases.**
   - `src/components/pricing/PricingModal.tsx`: when sunset mode is on, render only `APP_PURCHASE_CLOSED` plus a line saying existing plan features stay active until Dec 31. No plan cards, no pay-as-you-go tiers and no checkout buttons, so the `window.open(...)` calls at lines ~58 and ~66 can't be reached.
     - The modal is opened from `DiagramChatPage.tsx` `openPricingModal(...)` (Mermaid convert and export, publish image, PNG and PDF export) and from `ChatInterface.tsx` and `ModernChatInput.tsx`. That's fine: those users see the closed message.
   - `src/lib/pricing/pricing-plans.ts` `getCheckoutUrl()`: no change needed once the modal is gated. If any other caller exists (grep it), gate that too.
   - `src/app/account/AccountContent.tsx` (~line 251), the "Upgrade Plan" button linking to `config.pricing.pricingPageUrl`: hide it in sunset mode. Also change "Upgrade to continue creating diagrams" (~line 568) to `Purchases are closed. The product shuts down on Dec 31, 2026.`
   - Grep for any other `lemonsqueezy` or checkout links in components: `grep -rnE "lemonsqueezy|checkout|Upgrade" src/components src/app --include=*.tsx`.
7. **API keys** (`src/app/actions/api-key-actions.ts` `createApiKeyAction`, ~line 52).
   - When sunset mode is on, return the existing `ActionResult` error shape with "New API keys can't be created because AI Diagram Maker is shutting down on Dec 31, 2026."
   - Disable the create button in `src/app/settings/ApiKeysSection.tsx` and/or `src/app/settings/api-keys`.
   - Listing, revoking and deleting keep working, and existing keys keep working.
8. **Don't change** credit logic, export, diagram CRUD, the public API (`/api/v1`, `/api/v2`) or the Lemon Squeezy webhook.

### 5.3 App acceptance checks (Phase 1)

- [ ] `npm run lint`, `npm run build` and `npm run test:vitest` pass.
- [ ] Existing user: can sign in, create and edit a diagram, and export SVG, PNG and D2. The banner is visible.
- [ ] New Google, GitHub or email identity: cannot get in. Ends on the login page with `APP_SIGNUP_CLOSED` or on the auth-code-error page. No `Users` row is created.
- [ ] Every path into `PricingModal` shows only `APP_PURCHASE_CLOSED`, with no checkout link.
- [ ] Creating an API key fails with the sunset message. Existing keys still authenticate against `/api/v2/diagrams`.
- [ ] With `NEXT_PUBLIC_SUNSET_MODE` unset, the app behaves exactly as before.

---

## 6. Before Dec 31 (owner) 🧑

- [ ] Export **aggregate** stats for §4.10 (counts only, no personal data): total users, diagrams, revisions, API calls, MCP calls, countries, peak monthly active users.
- [ ] Record a short screen capture and take screenshots: chat, live compile, code view, export, workspace dashboard, GitHub-to-diagram.
- [ ] Generate the 6 Free Tools example SVGs (§4.5) and 10–20 gallery diagrams from **your own** prompts, not from user data.
- [ ] Write the "What I learned" bullets and fill in the stats on `/about-this-project`.
- [ ] Reply to any pending export-help emails from paid users.
- [ ] Note the final Lemon Squeezy revenue and payout figures for your own records.
- [ ] Find which repo and Vercel project serves `mcp.aidiagrammaker.com`.

---

## 7. Phase 2, Jan 1, 2027 (retire)

### 7.1 Landing site

1. 🧑 Set `PUBLIC_PRODUCT_STATUS=retired` in Vercel, then redeploy.
2. Code cleanup (one PR):
   - Delete `src/pages/api/generate-diagram.ts`. With no remaining `prerender = false` routes, consider whether the Vercel adapter is still needed. Keep it if Vercel Web Analytics depends on it (`webAnalytics.enabled`).
   - Delete the unused interactive generator components and scripts: `src/components/diagram-generator/*` except `DiagramGeneratorArchived` and the header, and `src/utils/diagram-generator/*`.
   - Remove `DIAGRAM_APP_BASE_URL`, `DIAGRAM_APP_API_TOKEN`, `USE_MOCK` and every `CHECKOUT_URL_*` from `src/env.d.ts`, `.env` and `.env.prod`. 🧑 Remove them from Vercel too.
   - `/mcp/setup`: add "(server offline)" next to the server URL.
   - Update `src/pages/privacy.md` and `src/pages/terms.md` with a dated note at the top: "AI Diagram Maker was discontinued on Dec 31, 2026. All user accounts and associated data were permanently deleted on `<date>`. This policy is kept for reference."
3. 🧑 Google Search Console: resubmit `sitemap-index.xml`, and use URL inspection to request re-indexing of `/` and `/about-this-project`.

### 7.2 App domain and backends

1. 🧑 **Redirect `app.aidiagrammaker.com/*` → `https://www.aidiagrammaker.com/about-this-project` (301).**
   - Easiest: in the Vercel dashboard, move the `app.aidiagrammaker.com` domain to the **landing** project, and add a host-based redirect there.
   - Or, in the app project, replace `vercel.json` with a catch-all redirect:
     ```json
     { "redirects": [{ "source": "/(.*)", "destination": "https://www.aidiagrammaker.com/about-this-project", "permanent": true }] }
     ```
     Then deploy that as the final deployment. Make sure no other route or middleware runs first.
   - `/img/*` links break by design (D5).
2. 🧑 `mcp.aidiagrammaker.com`: redirect to `https://www.aidiagrammaker.com/mcp`, or return 410. Then delete the project.
3. 🧑 `icons.aidiagrammaker.com`: shut it down the same way. Check that the landing site doesn't depend on it first: `grep -rn "icons.aidiagrammaker" src`.
4. 🧑 Remove the old app Vercel project's env vars and deployments once the redirect works.

### 7.3 Delete data (as promised in the email) 🧑

Before you delete anything, check that §6 stats and screenshots are captured.
- [ ] Supabase: delete the project, or at least drop all app tables, delete all Auth users and empty Storage buckets.
- [ ] Image storage: local, Vercel Blob or Cloudflare R2 (`IMAGE_STORAGE_PROVIDER`). Delete the buckets.
- [ ] Redis (if `CACHE_PROVIDER=redis`): delete the database.
- [ ] PostHog: delete person profiles tied to app users (the app's `PostHogProvider` identifies users). Keep anonymous landing-site analytics.
- [ ] Loops: delete all contacts and the audience.
- [ ] Lemon Squeezy: once the final payout and refund window closes, export your own records and close or deactivate the store.
- [ ] Delete local copies of user data in this repo: `data/`, `diagram-exports/`, `reports/`, `sql-queries/` output, `*.log` files with user info. Check each folder before deleting.

### 7.4 Revoke secrets 🧑

Anthropic and OpenAI API keys · Lemon Squeezy API key and webhook secret · GitHub App (uninstall and delete the app, revoke the client secret) · Supabase service keys (deleted with the project) · the `DIAGRAM_APP_API_TOKEN` used by the landing site · Loops API key · any `BLOB_READ_WRITE_TOKEN` or R2 keys.

### 7.5 Repos 🧑

Archive the app, icons, API and MCP repos on GitHub (read-only). Keep the landing repo active. Decide D8 (open source); if yes, set `SOURCE_URL` on `/about-this-project`.

### 7.6 Phase 2 acceptance checks

- [ ] `https://app.aidiagrammaker.com/` and `https://app.aidiagrammaker.com/diagram/new` return 301 to `/about-this-project`.
- [ ] The landing banner and badges show retired wording. The retrospective page uses past tense.
- [ ] `grep -rnE "DIAGRAM_APP|CHECKOUT_URL|generate-diagram" src` returns nothing.
- [ ] Supabase project, storage and Redis are gone. Keys are revoked.

---

## 8. Rollback

- Landing: set `PUBLIC_PRODUCT_STATUS` back and redeploy, or redeploy the previous Vercel deployment.
- App (Phase 1 only): unset `NEXT_PUBLIC_SUNSET_MODE`, re-enable Supabase sign-ups and unarchive the Lemon Squeezy products.
- Phase 2 data deletion is **irreversible** by design.

## 9. Suggested work order for the implementing session

1. Landing §4.1 → §4.2 → §4.3 → §4.7 → §4.8 (the status switch, banner, CTAs, schema and script removal). Build and check.
2. Landing §4.10 (retrospective page with TODO placeholders) → §4.4 → §4.5 → §4.6 → §4.9.
3. Landing §4.11 checks, with both `sunsetting` and `retired`.
4. App §5.2 steps 1–8, then §5.3 checks.
5. Summarize the changed files, and list every 🧑 manual step still open for the owner.

## 10. Phase 1 implementation notes (2026-12-05)

- **Branches:** `sunset-phase1` in both repos (the app branch was cut from `sunset`). **Tag:** `final-live-2026-12` on each repo's pre-sunset `main` (app `8e2f161`, landing `1e0c31d`), pushed to GitHub.
- **Env vars:** landing `PUBLIC_PRODUCT_STATUS` defaults to `sunsetting` when unset. App `NEXT_PUBLIC_SUNSET_MODE` defaults to off and must be `true` in Vercel **before** the deploy, because `NEXT_PUBLIC_*` values are baked in at build time.
- **Deviations from the spec:**
  - The landing site shows a **"Sign in" link for existing users** (header, banner, contact note) while `sunsetting`. It is `APP_LOGIN_URL` in `src/utils/product-status.ts` and turns `null` when `retired`. So the §4.11 "no link to `app.aidiagrammaker.com`" check only holds for a `retired` build.
  - Titles: the site-wide template ends in "(Retired)". The tool and pricing pages use full titles with `ignoreTitleTemplate: true`, so the suffix isn't doubled.
  - The architecture diagram is rendered with the d2 CLI into `src/assets/images/about-this-project/architecture.svg`. Its source is `src/data/about-this-project/architecture.d2`, with the regenerate command at the top of that file. It can't live in `public/d2`, because astro-d2 deletes that folder on every local build.
  - The tool pages pick up `src/assets/images/tool-examples/<key>.svg` automatically. Until each file exists, they fall back to that tool's OG image.
  - `/about-this-project`: the Stats section stays hidden until every `stats` value is filled in, and "What I learned" stays hidden until `LEARNINGS_READY = true`.
  - App: client components read the flag through `src/lib/sunset.ts` (which also holds all the copy). Server code uses `config.sunset`. The app banner height is the CSS variable `--sunset-banner-height`, which the header, diagram page, fullscreen viewer and dashboard sidebar subtract.
- **Known issues, not fixed:**
  - Basic-plan users can't export PNG (plan capability). The owner hasn't decided whether to enable it in sunset mode.
  - App `npm run lint` crashes in the ESLint config loader.
  - The app has no Vitest test files, and `test-simple.mjs` is missing.
  - Landing `astro check` has 10 type errors, the same as on `main`.
- **Phase 2 cleanup hints:**
  - Delete `APP_LOGIN_URL` and its three uses.
  - Delete `src/components/diagram-generator/*` except `DiagramGeneratorArchived` and `DiagramGeneratorHeader`.
  - Delete `src/utils/diagram-generator/*`.
  - Delete `src/pages/api/generate-diagram.ts`.
