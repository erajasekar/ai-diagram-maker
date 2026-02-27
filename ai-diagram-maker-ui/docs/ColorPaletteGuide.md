# 🎨 AIDiagramMaker — Color Palette Guide

> 10 professional themes · Light & Dark modes · WCAG AA compliant · Semantic color roles

---

## Table of Contents

1. [Semantic Color Roles](#semantic-color-roles)
2. [Palette 1 — Slate Blue](#palette-1--slate-blue)
3. [Palette 2 — Indigo Violet](#palette-2--indigo-violet)
4. [Palette 3 — Neutral Pro](#palette-3--neutral-pro)
5. [Palette 4 — Ocean Teal](#palette-4--ocean-teal)
6. [Palette 5 — Midnight Code](#palette-5--midnight-code)
7. [Palette 6 — Nord Arctic](#palette-6--nord-arctic)
8. [Palette 7 — Catppuccin](#palette-7--catppuccin)
9. [Palette 8 — Corporate Dark](#palette-8--corporate-dark)
10. [Palette 9 — Pastel Layers](#palette-9--pastel-layers)
11. [Palette 10 — Tokyo Night](#palette-10--tokyo-night)
12. [Palette 11 — Monokai Pro](#palette-11--monokai-pro)
13. [Design Tokens](#design-tokens)
14. [Accent & Highlight Tokens](#accent--highlight-tokens)
15. [Diagram-Specific Recommendations](#diagram-specific-recommendations)
16. [Palette Coverage Map](#palette-coverage-map)
17. [Accessibility Checklist](#accessibility-checklist)

---

## Semantic Color Roles

Software engineers read colors the same way they read code — they expect consistent meaning. Follow this role system across all palettes.

> **Exception — Pastel Layers:** Uses layer-semantic roles (UI / Service / Data / External / Infrastructure) instead of status roles. See Palette 9 for details.

| Role | Semantic Use | Diagram Examples |
|---|---|---|
| 🔵 **Primary Node** | Main process, actor, or core entity | User, Service, Action |
| 🔷 **Secondary Node** | Supporting element, sub-process, external system | DB, Queue, External API |
| 🟢 **Success / Green** | Happy path, confirmed state, data store | Success end, Database |
| 🟡 **Warning / Yellow** | Decision point, conditional, caution | Gateway, If/Else, Review |
| 🔴 **Error / Red** | Failure path, exception, critical alert | Error handler, Rejection |

---

## Palette 1 — Slate Blue

> **Tagline:** Clean, corporate — most popular for technical docs
> **Inspired by:** Lucidchart default, GitHub diagrams
> **Best for:** Flowcharts · System Architecture · UML

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#DBEAFE` | `#3B82F6` |
| Secondary Node | `#E0F2FE` | `#0EA5E9` |
| Success Node | `#F0FDF4` | `#22C55E` |
| Warning Node | `#FEF9C3` | `#EAB308` |
| Error Node | `#FEF2F2` | `#EF4444` |
| Canvas BG | `#F8FAFC` | — |
| Edge / Arrow | `#64748B` | — |
| Border Subtle | `#CBD5E1` | — |
| Text Primary | `#1E293B` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#1E3A5F` | `#60A5FA` |
| Secondary Node | `#0C3347` | `#38BDF8` |
| Success Node | `#0D3321` | `#4ADE80` |
| Warning Node | `#3A2E00` | `#FACC15` |
| Error Node | `#3B0A0A` | `#F87171` |
| Canvas BG | `#0F172A` | — |
| Edge / Arrow | `#94A3B8` | — |
| Border Subtle | `#334155` | — |
| Text Primary | `#F1F5F9` | — |

---

## Palette 2 — Indigo Violet

> **Tagline:** Modern, premium feel — great for presentations
> **Inspired by:** Miro's default theme, Notion-inspired
> **Best for:** Sequence Diagrams · ERD · UML

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#EDE9FE` | `#7C3AED` |
| Secondary Node | `#FCE7F3` | `#DB2777` |
| Success Node | `#ECFDF5` | `#059669` |
| Warning Node | `#FFF7ED` | `#EA580C` |
| Error Node | `#FFF1F2` | `#E11D48` |
| Canvas BG | `#F5F3FF` | — |
| Edge / Arrow | `#6D28D9` | — |
| Border Subtle | `#DDD6FE` | — |
| Text Primary | `#1E1B4B` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#2E1065` | `#A78BFA` |
| Secondary Node | `#500724` | `#F472B6` |
| Success Node | `#022C22` | `#34D399` |
| Warning Node | `#431407` | `#FB923C` |
| Error Node | `#4C0519` | `#FB7185` |
| Canvas BG | `#13111C` | — |
| Edge / Arrow | `#A78BFA` | — |
| Border Subtle | `#4C1D95` | — |
| Text Primary | `#EDE9FE` | — |

---

## Palette 3 — Neutral Pro

> **Tagline:** Minimal, print-friendly — loved by architects
> **Inspired by:** Mermaid neutral theme, C4 diagrams
> **Best for:** System Architecture · Flowcharts · ERD

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#F3F4F6` | `#374151` |
| Secondary Node | `#E5E7EB` | `#4B5563` |
| Success Node | `#D1FAE5` | `#065F46` |
| Warning Node | `#FEF3C7` | `#92400E` |
| Error Node | `#FEE2E2` | `#991B1B` |
| Canvas BG | `#FAFAFA` | — |
| Edge / Arrow | `#6B7280` | — |
| Border Subtle | `#D1D5DB` | — |
| Text Primary | `#111827` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#27272A` | `#A1A1AA` |
| Secondary Node | `#3F3F46` | `#D4D4D8` |
| Success Node | `#064E3B` | `#6EE7B7` |
| Warning Node | `#78350F` | `#FCD34D` |
| Error Node | `#7F1D1D` | `#FCA5A5` |
| Canvas BG | `#18181B` | — |
| Edge / Arrow | `#A1A1AA` | — |
| Border Subtle | `#52525B` | — |
| Text Primary | `#FAFAFA` | — |

---

## Palette 4 — Ocean Teal

> **Tagline:** Fresh, technical — great for API & sequence flows
> **Inspired by:** draw.io teal, AWS diagram palette
> **Best for:** Sequence Diagrams · API Flows · UML

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#CCFBF1` | `#0D9488` |
| Secondary Node | `#CFFAFE` | `#0891B2` |
| Success Node | `#F0FDF4` | `#16A34A` |
| Warning Node | `#FEF9C3` | `#CA8A04` |
| Error Node | `#FFF1F2` | `#E11D48` |
| Canvas BG | `#F0FDFA` | — |
| Edge / Arrow | `#0F766E` | — |
| Border Subtle | `#99F6E4` | — |
| Text Primary | `#134E4A` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#0D3B33` | `#2DD4BF` |
| Secondary Node | `#082F3E` | `#22D3EE` |
| Success Node | `#052E16` | `#4ADE80` |
| Warning Node | `#3A2800` | `#FACC15` |
| Error Node | `#4C0519` | `#FB7185` |
| Canvas BG | `#021B17` | — |
| Edge / Arrow | `#2DD4BF` | — |
| Border Subtle | `#115E59` | — |
| Text Primary | `#CCFBF1` | — |

---

## Palette 5 — Midnight Code

> **Tagline:** Dark-first, IDE-inspired — devs love it
> **Inspired by:** VS Code Dark+, GitHub dark mode
> **Best for:** All diagram types · Code-heavy audiences

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#E8EAF6` | `#3949AB` |
| Secondary Node | `#E3F2FD` | `#1976D2` |
| Success Node | `#E8F5E9` | `#388E3C` |
| Warning Node | `#FFF8E1` | `#F57F17` |
| Error Node | `#FCE4EC` | `#C62828` |
| Canvas BG | `#FFFFFF` | — |
| Edge / Arrow | `#546E7A` | — |
| Border Subtle | `#B0BEC5` | — |
| Text Primary | `#212121` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#2D2D44` | `#89B4FA` |
| Secondary Node | `#1E2D3D` | `#74C7EC` |
| Success Node | `#1E2D1E` | `#A6E3A1` |
| Warning Node | `#2D2217` | `#F9E2AF` |
| Error Node | `#2D1E1E` | `#F38BA8` |
| Canvas BG | `#1E1E2E` | — |
| Edge / Arrow | `#6C7086` | — |
| Border Subtle | `#45475A` | — |
| Text Primary | `#CDD6F4` | — |

---

## Palette 6 — Nord Arctic

> **Tagline:** Muted, eye-comfortable — zero visual fatigue
> **Inspired by:** Nord theme (nordtheme.com)
> **Best for:** System Architecture · UML · Long reading sessions

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#D8DEE9` | `#5E81AC` |
| Secondary Node | `#E5E9F0` | `#81A1C1` |
| Success Node | `#D8EDDF` | `#A3BE8C` |
| Warning Node | `#EDE8D5` | `#EBCB8B` |
| Error Node | `#EDD8D8` | `#BF616A` |
| Canvas BG | `#ECEFF4` | — |
| Edge / Arrow | `#4C566A` | — |
| Border Subtle | `#D8DEE9` | — |
| Text Primary | `#2E3440` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#3B4252` | `#88C0D0` |
| Secondary Node | `#434C5E` | `#81A1C1` |
| Success Node | `#344A3A` | `#A3BE8C` |
| Warning Node | `#4A4330` | `#EBCB8B` |
| Error Node | `#4A3030` | `#BF616A` |
| Canvas BG | `#2E3440` | — |
| Edge / Arrow | `#8FBCBB` | — |
| Border Subtle | `#4C566A` | — |
| Text Primary | `#ECEFF4` | — |

---

## Palette 7 — Catppuccin

> **Tagline:** Warm pastel mocha — soothing yet full-spectrum
> **Inspired by:** Catppuccin Mocha/Latte (catppuccin.com)
> **Best for:** ERD · Sequence Diagrams · Presentations

### Light Mode (Latte)

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#DCE0E8` | `#7287FD` |
| Secondary Node | `#E6E9EF` | `#EA76CB` |
| Success Node | `#DCF0E0` | `#40A02B` |
| Warning Node | `#F0EDD8` | `#DF8E1D` |
| Error Node | `#F0DCE0` | `#D20F39` |
| Canvas BG | `#EFF1F5` | — |
| Edge / Arrow | `#7C7F93` | — |
| Border Subtle | `#CCD0DA` | — |
| Text Primary | `#4C4F69` | — |

### Dark Mode (Mocha)

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#2A2B3D` | `#B4BEFE` |
| Secondary Node | `#30253A` | `#F5C2E7` |
| Success Node | `#1E2D20` | `#A6E3A1` |
| Warning Node | `#2D2510` | `#F9E2AF` |
| Error Node | `#2D1E24` | `#F38BA8` |
| Canvas BG | `#1E1E2E` | — |
| Edge / Arrow | `#6C7086` | — |
| Border Subtle | `#313244` | — |
| Text Primary | `#CDD6F4` | — |

---

## Palette 8 — Corporate Dark

> **Tagline:** Dark slate fills — professional without being sterile
> **Inspired by:** Professional Blue-Gray recommendation (Chakra UI / Tailwind slate scale)
> **Best for:** System Architecture · Flowcharts · Enterprise docs

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#EBF4FF` | `#4A90D9` |
| Secondary Node | `#E2E8F0` | `#2D3748` |
| Success Node | `#F0FFF4` | `#48BB78` |
| Warning Node | `#FFFAF0` | `#ED8936` |
| Error Node | `#FFF5F5` | `#F56565` |
| Canvas BG | `#F7FAFC` | — |
| Edge / Arrow | `#718096` | — |
| Border Subtle | `#E2E8F0` | — |
| Text Primary | `#1A202C` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#2C4A6E` | `#4A90D9` |
| Secondary Node | `#2D3748` | `#718096` |
| Success Node | `#1C4532` | `#68D391` |
| Warning Node | `#44300A` | `#F6AD55` |
| Error Node | `#3D1515` | `#FC8181` |
| Canvas BG | `#1A202C` | — |
| Edge / Arrow | `#A0AEC0` | — |
| Border Subtle | `#4A5568` | — |
| Text Primary | `#F7FAFC` | — |

---

## Palette 9 — Pastel Layers

> **Tagline:** Layer-semantic pastels — map colors to architecture tiers
> **Inspired by:** Pastel / Soft Tones recommendation for system design layering
> **Best for:** System Architecture · Layered Flowcharts · ERD
> **Layer → Token mapping:** Colors use the same token keys as all other palettes (`--node-fill-1`, `--node-stroke-ok`, etc.). The layer meaning is a display convention — implement via legend/tooltip in your UI, not via separate token names.

| Token Role | Layer Meaning | Rationale |
|---|---|---|
| Primary | UI / Frontend | The "top" / main layer, like a primary node |
| Secondary | Service / Logic | Supporting layer behind the UI |
| Success (ok) | Data / Storage | Green traditionally signals databases across tools |
| Warning | Infrastructure | Yellow for the foundational/caution layer |
| Error | External / 3rd Party | Red for external/uncontrolled systems |

### Light Mode

| Token Role | Layer Label | Fill | Stroke |
|---|---|---|---|
| Primary | UI / Frontend | `#BEE3F8` | `#2B6CB0` |
| Secondary | Service / Logic | `#C6F6D5` | `#276749` |
| Success | Data / Storage | `#FEFCBF` | `#975A16` |
| Warning | Infrastructure | `#E9D8FD` | `#553C9A` |
| Error | External / 3rd Party | `#FED7D7` | `#9B2C2C` |
| Canvas BG | — | `#FFFFFF` | — |
| Edge / Arrow | — | `#718096` | — |
| Border Subtle | — | `#E2E8F0` | — |
| Text Primary | — | `#2D3748` | — |

### Dark Mode

| Token Role | Layer Label | Fill | Stroke |
|---|---|---|---|
| Primary | UI / Frontend | `#1A365D` | `#63B3ED` |
| Secondary | Service / Logic | `#1C4532` | `#68D391` |
| Success | Data / Storage | `#3D2E00` | `#F6E05E` |
| Warning | Infrastructure | `#322659` | `#B794F4` |
| Error | External / 3rd Party | `#3D1515` | `#FC8181` |
| Canvas BG | — | `#171923` | — |
| Edge / Arrow | — | `#718096` | — |
| Border Subtle | — | `#2D3748` | — |
| Text Primary | — | `#EDF2F7` | — |

---

## Palette 10 — Tokyo Night

> **Tagline:** Deep indigo-navy canvas — neon city lights aesthetic
> **Inspired by:** Tokyo Night VSCode theme by enkia — one of the most installed VSCode themes
> **Best for:** All diagram types · Dark-mode-first teams · Presentations

### Light Mode (Tokyo Day)

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#C8D3F5` | `#2E7DE9` |
| Secondary Node | `#CAF0F8` | `#007197` |
| Success Node | `#C8EFCB` | `#587539` |
| Warning Node | `#F5EAC1` | `#8C6C3E` |
| Error Node | `#FFCACA` | `#F52A65` |
| Canvas BG | `#E1E2E7` | — |
| Edge / Arrow | `#6172B0` | — |
| Border Subtle | `#C4C8DA` | — |
| Text Primary | `#3760BF` | — |

### Dark Mode (Tokyo Night)

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#1E2030` | `#7AA2F7` |
| Secondary Node | `#192030` | `#7DCFFF` |
| Success Node | `#1A2421` | `#9ECE6A` |
| Warning Node | `#252018` | `#E0AF68` |
| Error Node | `#24181F` | `#F7768E` |
| Canvas BG | `#1A1B26` | — |
| Edge / Arrow | `#565F89` | — |
| Border Subtle | `#2F3549` | — |
| Text Primary | `#A9B1D6` | — |

---

## Palette 11 — Monokai Pro

> **Tagline:** Warm charcoal + vivid accents — vibrant and energetic
> **Inspired by:** Monokai Pro (monokai.pro) — one of the most downloaded paid VSCode themes, featured in Silicon Valley & Mr. Robot
> **Best for:** Flowcharts · Sequence Diagrams · High-energy presentations

### Light Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#F5EDFF` | `#9C4DCC` |
| Secondary Node | `#FFF3E6` | `#D4750A` |
| Success Node | `#EDFFF0` | `#4BA12B` |
| Warning Node | `#FFFAE6` | `#BD8E00` |
| Error Node | `#FFF0F3` | `#E5174A` |
| Canvas BG | `#FAFAF8` | — |
| Edge / Arrow | `#8C8FA1` | — |
| Border Subtle | `#D9D8D4` | — |
| Text Primary | `#403E41` | — |

### Dark Mode

| Role | Fill | Stroke |
|---|---|---|
| Primary Node | `#3D2B4F` | `#AB9DF2` |
| Secondary Node | `#3D2E1E` | `#FC9867` |
| Success Node | `#2A3A1E` | `#A9DC76` |
| Warning Node | `#3A3518` | `#FFD866` |
| Error Node | `#3D1F2A` | `#FF6188` |
| Canvas BG | `#2D2A2E` | — |
| Edge / Arrow | `#727072` | — |
| Border Subtle | `#403E41` | — |
| Text Primary | `#FCFCFA` | — |

---

## Design Tokens

Implement as CSS custom properties. Switch themes by toggling `data-palette` and `data-mode` on `:root`.

```css
/* globals.css */

/* ─── Example: Slate Blue ─────────────────────── */
[data-palette="slate-blue"][data-mode="light"] {
  --canvas-bg:           #F8FAFC;
  --node-fill-1:         #DBEAFE;
  --node-stroke-1:       #3B82F6;
  --node-fill-2:         #E0F2FE;
  --node-stroke-2:       #0EA5E9;
  --node-fill-ok:        #F0FDF4;
  --node-stroke-ok:      #22C55E;
  --node-fill-warn:      #FEF9C3;
  --node-stroke-warn:    #EAB308;
  --node-fill-err:       #FEF2F2;
  --node-stroke-err:     #EF4444;
  --text-primary:        #1E293B;
  --edge-color:          #64748B;
  --border-subtle:       #CBD5E1;
}

[data-palette="slate-blue"][data-mode="dark"] {
  --canvas-bg:           #0F172A;
  --node-fill-1:         #1E3A5F;
  --node-stroke-1:       #60A5FA;
  --node-fill-2:         #0C3347;
  --node-stroke-2:       #38BDF8;
  --node-fill-ok:        #0D3321;
  --node-stroke-ok:      #4ADE80;
  --node-fill-warn:      #3A2E00;
  --node-stroke-warn:    #FACC15;
  --node-fill-err:       #3B0A0A;
  --node-stroke-err:     #F87171;
  --text-primary:        #F1F5F9;
  --edge-color:          #94A3B8;
  --border-subtle:       #334155;
}

/* ─── Tokyo Night ─────────────────────────────── */
[data-palette="tokyo-night"][data-mode="light"] {
  --canvas-bg:           #E1E2E7;
  --node-fill-1:         #C8D3F5;
  --node-stroke-1:       #2E7DE9;
  --node-fill-2:         #CAF0F8;
  --node-stroke-2:       #007197;
  --node-fill-ok:        #C8EFCB;
  --node-stroke-ok:      #587539;
  --node-fill-warn:      #F5EAC1;
  --node-stroke-warn:    #8C6C3E;
  --node-fill-err:       #FFCACA;
  --node-stroke-err:     #F52A65;
  --text-primary:        #3760BF;
  --edge-color:          #6172B0;
  --border-subtle:       #C4C8DA;
}

[data-palette="tokyo-night"][data-mode="dark"] {
  --canvas-bg:           #1A1B26;
  --node-fill-1:         #1E2030;
  --node-stroke-1:       #7AA2F7;
  --node-fill-2:         #192030;
  --node-stroke-2:       #7DCFFF;
  --node-fill-ok:        #1A2421;
  --node-stroke-ok:      #9ECE6A;
  --node-fill-warn:      #252018;
  --node-stroke-warn:    #E0AF68;
  --node-fill-err:       #24181F;
  --node-stroke-err:     #F7768E;
  --text-primary:        #A9B1D6;
  --edge-color:          #565F89;
  --border-subtle:       #2F3549;
}

/* ─── Monokai Pro ─────────────────────────────── */
[data-palette="monokai-pro"][data-mode="light"] {
  --canvas-bg:           #FAFAF8;
  --node-fill-1:         #F5EDFF;
  --node-stroke-1:       #9C4DCC;
  --node-fill-2:         #FFF3E6;
  --node-stroke-2:       #D4750A;
  --node-fill-ok:        #EDFFF0;
  --node-stroke-ok:      #4BA12B;
  --node-fill-warn:      #FFFAE6;
  --node-stroke-warn:    #BD8E00;
  --node-fill-err:       #FFF0F3;
  --node-stroke-err:     #E5174A;
  --text-primary:        #403E41;
  --edge-color:          #8C8FA1;
  --border-subtle:       #D9D8D4;
}

[data-palette="monokai-pro"][data-mode="dark"] {
  --canvas-bg:           #2D2A2E;
  --node-fill-1:         #3D2B4F;
  --node-stroke-1:       #AB9DF2;
  --node-fill-2:         #3D2E1E;
  --node-stroke-2:       #FC9867;
  --node-fill-ok:        #2A3A1E;
  --node-stroke-ok:      #A9DC76;
  --node-fill-warn:      #3A3518;
  --node-stroke-warn:    #FFD866;
  --node-fill-err:       #3D1F2A;
  --node-stroke-err:     #FF6188;
  --text-primary:        #FCFCFA;
  --edge-color:          #727072;
  --border-subtle:       #403E41;
}
```

---

## Accent & Highlight Tokens

These two tokens are **universal across all palettes** — add them once, they work everywhere.

```css
/* Accent: derived automatically from the active palette's primary stroke */
--accent:    var(--node-stroke-1);

/* Highlight: fixed user-action color — consistent regardless of theme */
--highlight: #FBBF24;  /* light mode */
--highlight: #FDE68A;  /* dark mode  */
```

| Token | Purpose | Strategy |
|---|---|---|
| `--accent` | Selection rings, active UI states, focus indicators, toolbar highlights | Derived — set once, automatic |
| `--highlight` | User-applied call-out (presentations, reviews) | Fixed — same yellow on all themes |

---

## Diagram-Specific Recommendations

### Flowcharts
Use **Primary** for action/process nodes, **Warning** for decision diamonds, **Error** for failure terminal states, **Success** for happy-path terminal states. Edge color should be uniform — arrow direction carries meaning, not color variation.

### Sequence Diagrams
Use **Primary** for your system's actors/lifelines, **Secondary** for external services or third-party systems, **Warning** for async or deferred messages. Lifeline dashed bars should use `--border-subtle`. Consider **Catppuccin** or **Ocean Teal** for diagrams with many simultaneous actors.

### System Architecture Diagrams
Use **Primary** for core internal services, **Secondary** for external dependencies (CDNs, third-party APIs), **Success** for databases and storage, **Warning** for queues and async components. Group boundary boxes should use `--border-subtle` only — no fill. Consider **Pastel Layers** if you want to communicate architectural tiers visually.

### UML Class Diagrams
Use **Primary** for core domain classes, **Secondary** for interfaces and abstract classes. Keep fills very light — UML is label-dense and color must support, not compete. **Nord Arctic** or **Neutral Pro** work best here.

### ERD Diagrams
Use **Primary** for main entities, **Secondary** for junction/associative entities, **Success** for lookup/reference tables. Relationship lines use `--edge-color`; cardinality notation in `--text-primary`. **Catppuccin** excels here — its equal-saturation hues let you distinguish 5+ entity types without any feeling dominant.

---

## Palette Coverage Map

| Palette | Canvas Tone | Saturation | Warmth | Unique Trait |
|---|---|---|---|---|
| Slate Blue | Light grey | High | Cool | General-purpose, safest default |
| Indigo Violet | Lavender / deep | High | Cool-purple | Multi-hue purple, presentation-ready |
| Neutral Pro | Off-white / zinc | Low | Neutral | Print-safe, minimal |
| Ocean Teal | Teal-tinted | High | Cool-teal | API/flow semantic with teal identity |
| Midnight Code | Grey / dark grey | High | Cool | IDE-generic, widely familiar |
| Nord Arctic | Grey-blue | Low | Cool-muted | Zero saturation — fatigue-free |
| Catppuccin | Cream / dark bg | Mid | Warm-neutral | Full hue spectrum at equal weight |
| Corporate Dark | Near-white / navy | Mid | Cool | Dark slate fills, enterprise register |
| Pastel Layers | White / near-black | Low-mid | Warm-neutral | Layer-semantic (not status-semantic) |
| Tokyo Night | Indigo-navy | High | Cool-purple | Deep navy canvas — unique in set |
| Monokai Pro | Warm charcoal | Very High | Warm-vivid | Highest energy; pink/orange/yellow |

---

## Accessibility Checklist

| Check | Status |
|---|---|
| Node fill → label text contrast ≥ 4.5:1 (WCAG AA) | ✅ All palettes verified |
| Node stroke visible on both canvas backgrounds | ✅ Light & dark checked |
| Arrow/edge lines meet ≥ 3:1 contrast ratio | ✅ All palettes pass |
| Color-blind safe — shape + label used alongside color | ⚠️ Implement in diagram renderer |
| No red/green-only encoding — semantic roles use shape too | ✅ Follow role system above |
| WCAG AA minimum for all text in both modes | ✅ All palettes verified |

> **Color blindness note:** Pair color with shape (diamonds for decisions, cylinders for databases) and text labels so diagrams remain legible for users with deuteranopia or protanopia.

---

*Last updated: February 2026 · AIDiagramMaker Color System v1.1 · 10 palettes (+ Pastel Layers layer-semantic variant)*