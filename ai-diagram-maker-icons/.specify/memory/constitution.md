<!--
=============================================================================
SYNC IMPACT REPORT
=============================================================================
Version Change: N/A → 1.0.0
Rationale: Initial constitution ratification for Icon Search Tool project

Modified Principles: N/A (initial version)
Added Sections:
  - Product Vision
  - Core Principles (7 principles)
  - Architecture Standards
  - Architecture Guidelines
  - Development Workflow
  - Governance

Removed Sections: N/A

Templates Status:
  - .specify/templates/plan-template.md: ⚠ pending (template not yet created)
  - .specify/templates/spec-template.md: ⚠ pending (template not yet created)
  - .specify/templates/tasks-template.md: ⚠ pending (template not yet created)
  - .specify/templates/commands/*.md: ⚠ pending (templates not yet created)

Follow-up TODOs:
  - Create supporting Speckit templates aligned with constitution principles
  - Establish code review checklist based on constitution standards
  - Set up automated linting rules for architecture compliance
=============================================================================
-->

# Icon Search Tool - Project Constitution

**Version:** 1.0.0  
**Ratified:** 2026-02-01  
**Last Amended:** 2026-02-01  
**Project:** Icon Search Tool  
**Domain:** icons.aidiagrammaker.com

---

## Product Vision

Build an icon search and hosting platform that enables AI Diagram Maker to automatically include contextually appropriate icons when generating diagram code. The tool will serve as a centralized icon repository that:

- **Hosts custom icons locally** for full control and branding
- **References third-party icon libraries** (like Terrastruct) for breadth
- **Provides searchable API** for LLM code generators (Claude Code, Cursor) to discover relevant icons
- **Integrates seamlessly** with AI Diagram Maker as the primary consumer

**Goal:** Transform text-only diagrams into visual, professional diagrams by intelligently suggesting and inserting icons based on node context.

---

## Core Principles

### Principle 1: Understand Before Modifying

**Statement:** Always examine existing code structure and follow established patterns before making any changes.

**Rules:**
- MUST review related code files before implementing changes
- MUST follow existing naming conventions, folder structures, and architectural patterns
- MUST reuse existing utilities and components before writing new code
- MUST respect architectural decisions already in place unless explicitly refactoring

**Rationale:** Consistency and maintainability require understanding context. Arbitrary changes create technical debt and confusion. Pattern adherence reduces cognitive load and onboarding time.

---

### Principle 2: Reuse Over Reinvent

**Statement:** Maximize code reuse by checking for existing utilities and components before writing new code.

**Rules:**
- MUST search codebase for existing solutions before creating new implementations
- MUST extract reusable logic into shared utilities or services
- MUST prefer composition over duplication
- MUST document reusable components for discoverability

**Rationale:** Code duplication multiplies maintenance burden and increases bug surface area. Reuse promotes consistency, reduces codebase size, and accelerates development velocity.

---

### Principle 3: Service-Oriented Architecture

**Statement:** Maintain clear separation between layers with distinct responsibilities.

**Architecture Layers:**
```
UI Layer → API Routes → Services → Data Layer
```

**Rules:**
- UI components MUST NOT contain business logic
- API routes MUST handle HTTP concerns only (request/response, validation, error codes)
- Services MUST encapsulate business logic and orchestration
- Data layer MUST abstract data access (JSON file operations, icon retrieval)
- Each layer MUST depend only on the layer directly below it

**Rationale:** Layer separation enables independent testing, reduces coupling, allows horizontal scaling, and simplifies reasoning about system behavior.

---

### Principle 4: Simplicity First

**Statement:** Prioritize simple, fast solutions over complex architectures.

**Rules:**
- MUST choose the simplest implementation that satisfies requirements
- MUST use JSON-based storage (no database) for static/semi-static data
- MUST implement in-memory search for fast response times
- MUST avoid premature optimization and over-engineering
- MUST validate complexity trade-offs against actual requirements

**Rationale:** Complexity is a liability. Simple systems are easier to understand, debug, deploy, and modify. Avoid solving problems you don't have. Start simple, iterate based on real needs.

---

### Principle 5: Performance & Speed

**Statement:** Optimize for fast startup and search operations with measurable performance targets.

**Performance Targets:**
- Search response time: <10ms (in-memory)
- Application startup: <2 seconds (cold start)
- Icon metadata load: <100ms
- API endpoint response: <50ms (95th percentile)

**Rules:**
- MUST build search index in memory at application startup
- MUST cache icon metadata and avoid repeated file system reads
- MUST use lazy loading for configuration and heavy resources
- MUST profile performance-critical paths and optimize bottlenecks
- MUST log performance metrics for monitoring

**Rationale:** Speed is a feature. Fast search enables better LLM integration and user experience. In-memory operations vastly outperform database queries for small datasets.

---

### Principle 6: UI Consistency

**Statement:** All UI components MUST use shadcn/ui and follow the application's color palette strictly.

**Rules:**
- MUST use shadcn/ui components exclusively (no custom component libraries)
- MUST follow the defined color palette and design tokens
- MUST ensure responsive design across all screen sizes
- MUST meet WCAG 2.1 Level AA accessibility standards
- MUST maintain consistent spacing, typography, and interaction patterns

**Rationale:** Visual consistency builds trust and professionalism. Design system adherence reduces decision fatigue and accelerates UI development. Accessibility is non-negotiable.

---

### Principle 7: Documentation Organization

**Statement:** All documentation, guides, and markdown files MUST be saved in the `docs/` folder.

**Rules:**
- MUST place all `.md` files (except README.md at root) in `docs/` directory
- MUST organize documentation by topic (architecture, api, deployment, development)
- MUST keep documentation up-to-date with code changes
- MUST include clear examples and diagrams where appropriate
- MUST use consistent markdown formatting and structure

**Rationale:** Centralized documentation improves discoverability and maintenance. Scattered docs become stale and ignored. Convention over chaos.

---

## Architecture Standards

### Data Storage
- **Format:** JSON files only (`icons.json`, `categories.json`)
- **Rationale:** No database overhead, simple deployment, version-controllable data
- **Constraints:** Suitable for datasets <10,000 icons; reevaluate if scale exceeds threshold

### Search Implementation
- **Approach:** In-memory keyword index built at application startup
- **Index Structure:** Map of keywords → icon IDs, optimized for O(1) lookups
- **Constraints:** Index rebuild required on data changes; memory footprint must stay <50MB

### Icon Storage Strategy
- **Referenced Icons:** icons.terrastruct.com (~500 icons) via URL references
- **Hosted Icons:** Custom icons stored in `public/icons/` directory
- **Format:** SVG preferred for scalability and customization
- **Constraints:** Hosted icons must include metadata (name, tags, category)

### API Design
- **Framework:** Next.js 15 API routes (App Router)
- **Style:** RESTful endpoints with predictable URL patterns
- **Authentication:** Public read access; write operations (if added) require API key
- **Constraints:** Stateless design, horizontally scalable, no session management

### Configuration Management
- **Approach:** Centralized configuration with lazy loading
- **Rules:**
  - MUST use environment variables for deployment-specific config
  - MUST use config files (`config.json`) for static application config
  - MUST NOT hardcode environment variables throughout codebase
  - MUST document all configuration options

### TypeScript Standards
- **Mode:** Strict mode enabled (`strict: true` in `tsconfig.json`)
- **Rules:**
  - MUST use explicit types for function parameters and return values
  - MUST avoid `any` type without documented justification
  - MUST prefer `interface` over `type` for object shapes
  - MUST use `satisfies` operator for type validation where appropriate

---

## Architecture Guidelines

### Favor Simplicity
Choose simple solutions over complex ones. If data is small and static, use JSON files over a database. If search dataset fits in memory, skip Elasticsearch. Complexity must be justified.

### Stateless Design
Build stateless APIs that can scale horizontally without session management. No server-side session state. Use JWT or API keys for authentication if needed.

### Performance Mindset
Optimize for fast response times and minimal resource usage. Measure before optimizing. Focus on hot paths. Cache aggressively where appropriate.

### Error Handling
Provide clear, actionable error messages. Include error codes, descriptions, and suggested fixes. Fail gracefully with fallbacks. Log errors with context for debugging.

### Security Basics
- Validate all inputs (API parameters, search queries, file uploads)
- Sanitize data before rendering (prevent XSS)
- Use HTTPS in production
- Implement rate limiting on public APIs
- Follow OWASP security best practices

### Testability
Write code that is easy to test. Critical paths MUST have tests:
- Search functionality (unit + integration tests)
- API endpoints (contract tests)
- Icon import pipeline (integration tests)
- Configuration loading (unit tests)

---

## Development Workflow

### Implementation Process
1. **Start Simple:** Implement the simplest solution that works
2. **Iterate:** Improve based on real usage, not speculation
3. **Test Critical Paths:** Search, API, import pipeline must have tests
4. **Debug Wisely:** Use debug logs with "RAJA" identifier for easy cleanup
5. **Validate Early:** Check configuration and environment setup at startup
6. **Review for Clarity:** Ensure code is readable and maintainable before committing

### Code Review Checklist
- [ ] Follows existing patterns and conventions
- [ ] Reuses existing utilities where applicable
- [ ] Maintains layer separation (UI → API → Services → Data)
- [ ] Includes appropriate error handling
- [ ] Performance-critical paths are optimized
- [ ] UI components use shadcn/ui consistently
- [ ] Documentation updated if behavior changed
- [ ] No hardcoded configuration or environment variables
- [ ] TypeScript strict mode compliance

### Commit Standards
- Use conventional commits format: `type(scope): description`
- Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`
- Keep commits atomic and focused
- Reference issues/tickets where applicable

---

## Governance

### Amendment Procedure
1. **Proposal:** Amendments must be proposed with clear rationale and impact analysis
2. **Review:** Constitution amendments require review by project maintainer(s)
3. **Approval:** Amendments are approved if they improve clarity, consistency, or address new requirements
4. **Documentation:** Approved amendments must update version number and Sync Impact Report

### Versioning Policy
- **MAJOR (X.0.0):** Backward-incompatible governance changes or principle removals/redefinitions
- **MINOR (x.Y.0):** New principles added or materially expanded guidance
- **PATCH (x.y.Z):** Clarifications, wording improvements, typo fixes, non-semantic refinements

### Compliance Review
- Constitution compliance should be checked during code reviews
- Architecture decisions should reference relevant constitutional principles
- Deviations from constitution must be documented with justification
- Quarterly reviews to assess if constitution needs updates based on project evolution

### Conflict Resolution
If principles conflict in a specific scenario:
1. Favor **Simplicity First** as the tiebreaker
2. Document the decision and rationale
3. Consider amending constitution if conflict is recurring

---

## Appendix

### Key Technology Stack
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict mode)
- **UI Library:** shadcn/ui + Radix UI
- **Styling:** Tailwind CSS
- **Deployment:** Vercel (recommended)
- **Version Control:** Git

### Contact & Governance
- **Maintainer:** Raja
- **Repository:** ai-diagram-maker-icons
- **License:** TBD

---

*This constitution guides all development decisions to ensure we build a simple, maintainable, and effective icon search platform that serves AI Diagram Maker's needs.*
