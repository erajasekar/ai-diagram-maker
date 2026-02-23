
  # 🎨 
> 5 professional themes · Light & Dark modes · WCAG AA compliant · Semantic color roles

---

## Table of Contents

1. [Semantic Color Roles](#semantic-color-roles)
2. [Palette 1 — Slate Blue](#palette-1--slate-blue)
3. [Palette 2 — Indigo Violet](#palette-2--indigo-violet)
4. [Palette 3 — Neutral Pro](#palette-3--neutral-pro)
5. [Palette 4 — Ocean Teal](#palette-4--ocean-teal)
6. [Palette 5 — Midnight Code](#palette-5--midnight-code)
7. [Design Tokens](#design-tokens)
8. [Diagram-Specific Recommendations](#diagram-specific-recommendations)
9. [Accessibility Checklist](#accessibility-checklist)

---

## Semantic Color Roles

Software engineers read colors the same way they read code — they expect consistent meaning. Follow this role system across all palettes.

| Role | Semantic Use | Diagram Examples |
|---|---|---|
| 🔵 **Primary Node** | Main process, actor, or core entity | User, Service, Action |
| 🔷 **Secondary Node** | Supporting element, sub-process, external system | DB, Queue, External API |
| 🟢 **Success / Green** | Happy path, confirmed state, data store | Success end, Database |
| 🟡 **Warning / Yellow** | Decision point, conditional, caution | Gateway, If/Else, Review |
| 🔴 **Error / Red** | Failure path, exception, critical alert | Error handler, Rejection |

---

## Palette 1 — Slate Blue

> **Tagline:** Clean, corporate, most popular for technical docs
> **Inspired by:** Lucidchart default, GitHub diagrams
> **Best for:** Flowcharts · System Architecture · UML

### Light Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#DBEAFE` | `#3B82F6` | 🟦 |
| Secondary Node | `#E0F2FE` | `#0EA5E9` | 🔹 |
| Success Node | `#F0FDF4` | `#22C55E` | 🟩 |
| Warning Node | `#FEF9C3` | `#EAB308` | 🟨 |
| Error Node | `#FEF2F2` | `#EF4444` | 🟥 |
| Canvas BG | `#F8FAFC` | — | ⬜ |
| Edge / Arrow | `#64748B` | — | ➖ |
| Border Subtle | `#CBD5E1` | — | ➖ |
| Text Primary | `#1E293B` | — | 🔤 |

### Dark Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#1E3A5F` | `#60A5FA` | 🟦 |
| Secondary Node | `#0C3347` | `#38BDF8` | 🔹 |
| Success Node | `#0D3321` | `#4ADE80` | 🟩 |
| Warning Node | `#3A2E00` | `#FACC15` | 🟨 |
| Error Node | `#3B0A0A` | `#F87171` | 🟥 |
| Canvas BG | `#0F172A` | — | ⬛ |
| Edge / Arrow | `#94A3B8` | — | ➖ |
| Border Subtle | `#334155` | — | ➖ |
| Text Primary | `#F1F5F9` | — | 🔤 |

---

## Palette 2 — Indigo Violet

> **Tagline:** Modern, premium feel — great for presentations
> **Inspired by:** Miro's default theme, Notion-inspired
> **Best for:** Sequence Diagrams · ERD · UML

### Light Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#EDE9FE` | `#7C3AED` | 🟣 |
| Secondary Node | `#FCE7F3` | `#DB2777` | 🩷 |
| Success Node | `#ECFDF5` | `#059669` | 🟩 |
| Warning Node | `#FFF7ED` | `#EA580C` | 🟠 |
| Error Node | `#FFF1F2` | `#E11D48` | 🟥 |
| Canvas BG | `#F5F3FF` | — | ⬜ |
| Edge / Arrow | `#6D28D9` | — | ➖ |
| Border Subtle | `#DDD6FE` | — | ➖ |
| Text Primary | `#1E1B4B` | — | 🔤 |

### Dark Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#2E1065` | `#A78BFA` | 🟣 |
| Secondary Node | `#500724` | `#F472B6` | 🩷 |
| Success Node | `#022C22` | `#34D399` | 🟩 |
| Warning Node | `#431407` | `#FB923C` | 🟠 |
| Error Node | `#4C0519` | `#FB7185` | 🟥 |
| Canvas BG | `#13111C` | — | ⬛ |
| Edge / Arrow | `#A78BFA` | — | ➖ |
| Border Subtle | `#4C1D95` | — | ➖ |
| Text Primary | `#EDE9FE` | — | 🔤 |

---

## Palette 3 — Neutral Pro

> **Tagline:** Minimal, print-friendly — loved by architects
> **Inspired by:** Mermaid neutral theme, C4 diagrams
> **Best for:** System Architecture · Flowcharts · ERD

### Light Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#F3F4F6` | `#374151` | ⬜ |
| Secondary Node | `#E5E7EB` | `#4B5563` | 🔲 |
| Success Node | `#D1FAE5` | `#065F46` | 🟩 |
| Warning Node | `#FEF3C7` | `#92400E` | 🟨 |
| Error Node | `#FEE2E2` | `#991B1B` | 🟥 |
| Canvas BG | `#FAFAFA` | — | ⬜ |
| Edge / Arrow | `#6B7280` | — | ➖ |
| Border Subtle | `#D1D5DB` | — | ➖ |
| Text Primary | `#111827` | — | 🔤 |

### Dark Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#27272A` | `#A1A1AA` | ⬜ |
| Secondary Node | `#3F3F46` | `#D4D4D8` | 🔲 |
| Success Node | `#064E3B` | `#6EE7B7` | 🟩 |
| Warning Node | `#78350F` | `#FCD34D` | 🟨 |
| Error Node | `#7F1D1D` | `#FCA5A5` | 🟥 |
| Canvas BG | `#18181B` | — | ⬛ |
| Edge / Arrow | `#A1A1AA` | — | ➖ |
| Border Subtle | `#52525B` | — | ➖ |
| Text Primary | `#FAFAFA` | — | 🔤 |

---

## Palette 4 — Ocean Teal

> **Tagline:** Fresh, technical, great for API & sequence flows
> **Inspired by:** draw.io teal, AWS diagram palette
> **Best for:** Sequence Diagrams · API Flows · UML

### Light Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#CCFBF1` | `#0D9488` | 🩵 |
| Secondary Node | `#CFFAFE` | `#0891B2` | 🔵 |
| Success Node | `#F0FDF4` | `#16A34A` | 🟩 |
| Warning Node | `#FEF9C3` | `#CA8A04` | 🟨 |
| Error Node | `#FFF1F2` | `#E11D48` | 🟥 |
| Canvas BG | `#F0FDFA` | — | ⬜ |
| Edge / Arrow | `#0F766E` | — | ➖ |
| Border Subtle | `#99F6E4` | — | ➖ |
| Text Primary | `#134E4A` | — | 🔤 |

### Dark Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#0D3B33` | `#2DD4BF` | 🩵 |
| Secondary Node | `#082F3E` | `#22D3EE` | 🔵 |
| Success Node | `#052E16` | `#4ADE80` | 🟩 |
| Warning Node | `#3A2800` | `#FACC15` | 🟨 |
| Error Node | `#4C0519` | `#FB7185` | 🟥 |
| Canvas BG | `#021B17` | — | ⬛ |
| Edge / Arrow | `#2DD4BF` | — | ➖ |
| Border Subtle | `#115E59` | — | ➖ |
| Text Primary | `#CCFBF1` | — | 🔤 |

---

## Palette 5 — Midnight Code

> **Tagline:** Dark-first, IDE-inspired — devs love it
> **Inspired by:** VS Code Dark+, GitHub dark mode
> **Best for:** All diagram types · Code-heavy audiences

### Light Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#E8EAF6` | `#3949AB` | 🔵 |
| Secondary Node | `#E3F2FD` | `#1976D2` | 🔷 |
| Success Node | `#E8F5E9` | `#388E3C` | 🟩 |
| Warning Node | `#FFF8E1` | `#F57F17` | 🟨 |
| Error Node | `#FCE4EC` | `#C62828` | 🟥 |
| Canvas BG | `#FFFFFF` | — | ⬜ |
| Edge / Arrow | `#546E7A` | — | ➖ |
| Border Subtle | `#B0BEC5` | — | ➖ |
| Text Primary | `#212121` | — | 🔤 |

### Dark Mode

| Role | Fill | Stroke | Preview |
|---|---|---|---|
| Primary Node | `#2D2D44` | `#89B4FA` | 🔵 |
| Secondary Node | `#1E2D3D` | `#74C7EC` | 🔷 |
| Success Node | `#1E2D1E` | `#A6E3A1` | 🟩 |
| Warning Node | `#2D2217` | `#F9E2AF` | 🟨 |
| Error Node | `#2D1E1E` | `#F38BA8` | 🟥 |
| Canvas BG | `#1E1E2E` | — | ⬛ |
| Edge / Arrow | `#6C7086` | — | ➖ |
| Border Subtle | `#45475A` | — | ➖ |
| Text Primary | `#CDD6F4` | — | 🔤 |

---

## Design Tokens

Implement these as CSS custom properties. Switch themes by toggling a `data-theme` attribute on `:root`.

```css
/* globals.css — using Slate Blue palette as example */

:root {
  --canvas-bg:           #F8FAFC;  /* Diagram canvas background */
  --node-fill-1:         #DBEAFE;  /* Primary node fill */
  --node-stroke-1:       #3B82F6;  /* Primary node border */
  --node-fill-2:         #E0F2FE;  /* Secondary node fill */
  --node-stroke-2:       #0EA5E9;  /* Secondary node border */
  --node-fill-success:   #F0FDF4;  /* Success / data node fill */
  --node-stroke-success: #22C55E;  /* Success node border */
  --node-fill-warning:   #FEF9C3;  /* Warning / decision fill */
  --node-stroke-warning: #EAB308;  /* Warning node border */
  --node-fill-error:     #FEF2F2;  /* Error / failure fill */
  --node-stroke-error:   #EF4444;  /* Error node border */
  --text-primary:        #1E293B;  /* Node labels, main text */
  --edge-color:          #64748B;  /* Connector / arrow lines */
  --border-subtle:       #CBD5E1;  /* Canvas grid, dividers */
}

[data-theme="dark"] {
  --canvas-bg:           #0F172A;
  --node-fill-1:         #1E3A5F;
  --node-stroke-1:       #60A5FA;
  --node-fill-2:         #0C3347;
  --node-stroke-2:       #38BDF8;
  --node-fill-success:   #0D3321;
  --node-stroke-success: #4ADE80;
  --node-fill-warning:   #3A2E00;
  --node-stroke-warning: #FACC15;
  --node-fill-error:     #3B0A0A;
  --node-stroke-error:   #F87171;
  --text-primary:        #F1F5F9;
  --edge-color:          #94A3B8;
  --border-subtle:       #334155;
}
```

### Full Token Reference (Slate Blue Palette)

| Token | Light Value | Dark Value | Use |
|---|---|---|---|
| `--canvas-bg` | `#F8FAFC` | `#0F172A` | Diagram canvas background |
| `--node-fill-1` | `#DBEAFE` | `#1E3A5F` | Primary node fill |
| `--node-stroke-1` | `#3B82F6` | `#60A5FA` | Primary node border |
| `--node-fill-2` | `#E0F2FE` | `#0C3347` | Secondary node fill |
| `--node-stroke-2` | `#0EA5E9` | `#38BDF8` | Secondary node border |
| `--node-fill-success` | `#F0FDF4` | `#0D3321` | Success / data node fill |
| `--node-stroke-success` | `#22C55E` | `#4ADE80` | Success node border |
| `--node-fill-warning` | `#FEF9C3` | `#3A2E00` | Warning / decision fill |
| `--node-stroke-warning` | `#EAB308` | `#FACC15` | Warning node border |
| `--node-fill-error` | `#FEF2F2` | `#3B0A0A` | Error / failure fill |
| `--node-stroke-error` | `#EF4444` | `#F87171` | Error node border |
| `--text-primary` | `#1E293B` | `#F1F5F9` | Node labels, main text |
| `--edge-color` | `#64748B` | `#94A3B8` | Connector / arrow lines |
| `--border-subtle` | `#CBD5E1` | `#334155` | Canvas grid, dividers |

---

## Diagram-Specific Recommendations

### Flowcharts
Use **Primary** for action/process nodes, **Warning** for decision diamonds, **Error** for failure terminal states, and **Success** for happy-path terminal states. Edges should use `--edge-color` uniformly so arrow direction carries the meaning, not color.

### Sequence Diagrams
Use **Primary** for your system's actors/lifelines, **Secondary** for external services or third-party systems, **Warning** for async or deferred messages, and edge color for all arrows. Lifeline bars (the vertical dashed lines) should use `--border-subtle`.

### System Architecture Diagrams
Use **Primary** for your own system boundary and core services, **Secondary** for external dependencies (CDNs, third-party APIs), **Success** for databases and storage layers, **Warning** for message queues and async components. Keep fills subtle — group boundaries (dashed rectangles) should use `--border-subtle` so they don't compete with node colors.

### UML Class Diagrams
Use **Primary** for core domain classes, **Secondary** for interfaces and abstract classes, and keep fills very light — UML is label-dense and color should play a supporting role. Relationships (inheritance arrows, composition lines) should all use `--edge-color`.

### ERD Diagrams
Use **Primary** for main entities, **Secondary** for junction/associative entities, **Success** for lookup/reference tables. Keep fill saturation low — ERDs are the most text-heavy diagram type, so color must not compete with attribute labels. Relationship lines use `--edge-color`; cardinality notation should be in `--text-primary`.

---

## Accessibility Checklist

| Check | Status |
|---|---|
| Node fill → label text contrast ≥ 4.5:1 (WCAG AA) | ✅ All palettes pass |
| Node stroke visible on both canvas backgrounds | ✅ Verified light & dark |
| Arrow/edge lines meet ≥ 3:1 contrast ratio | ✅ All palettes pass |
| Not relying on color alone — shape + label used too | ⚠️ Implement in diagram renderer |
| Color-blind safe — no red/green-only encoding | ✅ Follow semantic roles + shapes |
| WCAG AA minimum for all text in both modes | ✅ All palettes pass |

> **Note on color blindness:** The semantic role system pairs color with shape (e.g. diamonds for decisions, cylinders for databases) and text labels, so the diagrams remain legible for users with deuteranopia or protanopia even if red and green appear similar.