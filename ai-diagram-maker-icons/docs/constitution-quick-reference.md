# Constitution Quick Reference

> **Full Constitution:** See `.specify/memory/constitution.md` for complete details

## 7 Core Principles

1. **Understand Before Modifying** - Examine existing code, follow established patterns
2. **Reuse Over Reinvent** - Check for existing solutions before writing new code
3. **Service-Oriented Architecture** - UI → API → Services → Data Layer separation
4. **Simplicity First** - Simple solutions over complex architectures (JSON, not DB)
5. **Performance & Speed** - Target <10ms search, in-memory operations
6. **UI Consistency** - shadcn/ui only, strict color palette adherence
7. **Documentation Organization** - All docs in `docs/` folder

## Architecture Standards Quick View

| Component | Standard |
|-----------|----------|
| **Data Storage** | JSON files only (`icons.json`, `categories.json`) |
| **Search** | In-memory keyword index at startup |
| **Icons** | Hybrid: Referenced (Terrastruct) + Hosted (`public/icons/`) |
| **API** | Next.js 15 API routes, stateless, RESTful |
| **Config** | Centralized, lazy-loaded, no hardcoded env vars |
| **TypeScript** | Strict mode, no `any` without justification |

## Performance Targets

- Search response: **<10ms**
- App startup: **<2s**
- Icon metadata load: **<100ms**
- API response (p95): **<50ms**

## Layer Responsibilities

```
┌─────────────────────────────────────┐
│  UI Layer (Components)              │  ← Display only
├─────────────────────────────────────┤
│  API Routes (Next.js)               │  ← HTTP concerns
├─────────────────────────────────────┤
│  Services (Business Logic)          │  ← Core logic
├─────────────────────────────────────┤
│  Data Layer (JSON access)           │  ← Data operations
└─────────────────────────────────────┘
```

## Code Review Checklist

- [ ] Follows existing patterns
- [ ] Reuses existing utilities
- [ ] Maintains layer separation
- [ ] Includes error handling
- [ ] Performance optimized (if critical path)
- [ ] Uses shadcn/ui consistently
- [ ] Documentation updated
- [ ] No hardcoded config
- [ ] TypeScript strict mode compliant

## When in Doubt

**Default Tiebreaker:** Favor **Simplicity First** (Principle 4)

## Version

**Current Version:** 1.0.0  
**Last Updated:** 2026-02-01
