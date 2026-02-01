# Spec Kit Prompts for Icon Search Tool

This document contains all the prompts needed to build the Icon Search Tool (icons.aidiagrammaker.com) using Spec Kit's Spec-Driven Development methodology.

## Spec Kit Philosophy

Spec Kit follows a structured three-phase approach:

1. **Constitution**: Establish coding principles and architecture guidelines (done once)
2. **Specify**: Define WHAT to build and WHY in natural language (requirements, user stories, features - no technical details)
3. **Plan**: Define HOW to build with technical stack and architecture (technical decisions - no implementation code)
4. **Tasks**: Break down the plan into actionable implementation tasks
5. **Implement**: AI agent generates actual code based on spec, plan, and tasks

## Product Context

**Primary Goal**: Support AI Diagram Maker in generating diagrams with contextually relevant icons.

**Key Integration Points**:
- AI Diagram Maker uses this tool when generating diagram code
- LLM code generators (Claude Code, Cursor) can query the API
- Seamless icon discovery based on node names and types

## Key Simplifications for V1

- **Icon Sources**: Two sources only
  - Third-party icons (e.g., Terrastruct ~500 icons) - referenced via their URLs
  - Custom local icons - hosted in public/icons/ directory
  - **Extensible for future**: Architecture supports adding more third-party sources
- **Hybrid Storage**: Referenced (third-party) + Hosted (custom icons)
- **No Database**: JSON files with in-memory search for simplicity
- **No Auth**: Public API access to start
- **Minimal Features**: Search, browse, copy - nothing more until validated

## Setup Instructions

1. **Initialize Spec Kit** in your project directory:
   ```bash
   cd /path/to/icons-project
   specify init . --ai claude
   ```

2. **Start your AI agent** (Claude Code, Cursor, etc.) in the project directory

3. **Follow the steps below** in sequence

---

## Step 1: Constitution (`/speckit.constitution`)

Establish project principles and governance that will guide all development decisions.

### Prompt:

```
/speckit.constitution Create a constitution for the Icon Search Tool (icons.aidiagrammaker.com) project with the following principles:

**Product Vision:**

Build an icon search and hosting platform that enables AI Diagram Maker to automatically include contextually appropriate icons when generating diagram code. The tool will serve as a centralized icon repository that:
- Hosts custom icons locally for full control and branding
- References third-party icon libraries (like Terrastruct) for breadth
- Provides searchable API for LLM code generators (Claude Code, Cursor) to discover relevant icons
- Integrates seamlessly with AI Diagram Maker as the primary consumer

The goal is to transform text-only diagrams into visual, professional diagrams by intelligently suggesting and inserting icons based on node context.

**Core Development Principles:**
1. Understand Before Modifying - Always examine existing code structure and follow established patterns
2. Reuse Over Reinvent - Check for existing utilities and components before writing new code, maximize code reuse
3. Service-Oriented Architecture - Maintain clear separation between layers: UI → API Routes → Services → Data Layer
4. Simplicity First - Prioritize simple, fast solutions over complex architectures (no database, JSON-based storage, in-memory search)
5. Performance & Speed - Target <10ms in-memory search response time, optimize for fast startup and search operations
6. UI Consistency - All UI components MUST use shadcn/ui and follow the application's color palette strictly
7. Documentation Organization - All documentation, guides, and markdown files MUST be saved in the `docs/` folder

**Architecture Standards:**
- Data Storage: JSON files only (icons.json, categories.json) - no database
- Search: In-memory keyword index built at application startup
- Icon Storage: Hybrid strategy
  - Referenced: icons.terrastruct.com (~500 icons)
  - Hosted: Custom icons in public/icons/ directory
  - NO other third-party sources (no Lucide, Heroicons, etc.)
- API Design: Simple RESTful endpoints with Next.js 15 API routes, stateless and horizontally scalable
- Configuration: Use centralized configuration with lazy loading, never hardcode environment variables
- TypeScript: Strict mode enabled, no `any` types without justification

2. **Modular & Maintainable Code**
   - Write code that is easy to understand, modify, and extend
   - Create small, focused functions and components with single responsibilities
   - Use clear, descriptive names for variables, functions, and components
   - Organize code logically by feature or domain, not by technical type

3. **Understand Before Modifying**
   - Always examine existing code structure before making changes
   - Follow established patterns and conventions in the codebase
   - Reuse existing utilities and components before writing new ones
   - Respect the architectural decisions already in place

4. **Clear Separation of Concerns**
   - Maintain distinct layers: UI Layer → API Layer → Business Logic → Data Layer
   - UI components should not contain business logic
   - API routes should handle HTTP concerns, not business rules
   - Keep data access isolated and abstracted

5. **Code Quality Standards**
   - Write clean, readable code with self-documenting variable and function names
   - Use TypeScript for type safety and better developer experience
   - Prefer functional and declarative programming patterns
   - Comments should explain "why", not "what" (code should be self-explanatory)

6. **UI Consistency**
   - Use consistent component library throughout (Shadcn UI)
   - Follow established design patterns and color palette
   - Ensure responsive design and accessibility standards
   - Keep UI clean, polished, and professional

7. **Documentation & Organization**
   - Keep all technical documentation in the `docs/` folder
   - Write clear README files for complex features
   - Document API endpoints and data models
   - Include setup instructions and development guidelines

**Architecture Guidelines:**

- **Favor Simplicity**: Choose simple solutions over complex ones (e.g., JSON files over database if data is small and static)
- **Stateless Design**: Build stateless APIs that can scale horizontally without session management
- **Performance Mindset**: Optimize for fast response times and minimal resource usage
- **Error Handling**: Provide clear, actionable error messages; fail gracefully
- **Security Basics**: Validate all inputs, sanitize data, use secure practices
- **Testability**: Write code that is easy to test; critical paths should have tests

**Development Workflow:**

- Start with the simplest implementation that works
- Iterate and improve based on real usage, not speculation
- Test critical functionality (search, API, import pipeline)
- Use debug logs with "RAJA" identifier for easy cleanup
- Validate configuration and environment setup early
- Review code for clarity and maintainability before committing

This constitution should guide all development decisions to ensure we build a simple, maintainable, and effective icon search platform that serves AI Diagram Maker's needs.
```

---

##c (`/speckit.specify`)

Define WHAT you want to build and WHY, focusing on requirements and user stories. Use natural language, avoid technical implementation details.

### Prompt:

```
/speckit.specify Build an Icon Search Tool (icons.aidiagrammaker.com) that enables AI Diagram Maker to automatically include contextually appropriate icons when generating diagrams, while also supporting manual search for users and integration with LLM code generators.

**Product Vision:**

Create a centralized icon repository and search platform that serves as the icon intelligence layer for AI Diagram Maker. When AI Diagram Maker generates diagram code, it needs to automatically suggest and insert relevant icons based on node context (e.g., "database" nodes get database icons, "user service" nodes get user icons). 

This tool will:
- Host custom branded icons with full control
- Reference third-party icon libraries (starting with Terrastruct) for breadth
- Provide searchable API for programmatic access by AI systems
- Support manual browsing for users creating diagrams by hand
- Enable LLM code generators (Claude Code, Cursor) to discover icons

**Why This Matters:**
- AI-generated diagrams are text-only by default, making them harder to scan and understand
- Icons significantly improve diagram readability and visual appeal
- AI systems need programmatic access to discover contextually relevant icons
- Manual icon search from 500+ options is time-consuming without intelligent search
- Centralized repository ensures consistency across all AI-generated diagrams
- Custom icon hosting enables branding and specialized diagram use cases

**Primary Consumer:**

**AI Diagram Maker** (the product itself)
- Role: Automatically enhances generated diagram code with contextually appropriate icons
- Need: Fast, reliable API to query icons based on node names, types, and context
- Usage: When generating diagram code, AI Diagram Maker queries the API with node context (e.g., "userDatabase", "API Gateway") and receives relevant icon URLs to insert
- Success Metric: 70%+ of generated diagrams include appropriate icons automatically
- Integration: Direct API integration within diagram generation pipeline

**Secondary Users:**

1. **Manual Diagram Creators**
   - Goal: Browse and select the perfect icon for each node when creating diagrams manually
   - Pain Point: Difficult to find the right icon from large collections without intelligent search
   - Need: Web interface with smart search (synonyms, categories), visual preview, one-click copy
   - Success: Find relevant icon within 3 queries, 85% of the time

2. **LLM Code Generators (Claude Code, Cursor, etc.)**
   - Goal: Enable AI coding assistants to suggest icons when generating diagram code
   - Pain Point: No programmatic access to icon discovery
   - Need: Clean REST API with keyword search and category filtering
   - Success: Seamless integration into AI coding workflows

3. **Developers & Integrators**
   - Goal: Build custom tools or integrations that need diagram icons
   - Pain Point: Managing icons across different projects and sources
   - Need: Stable API with good documentation and examples
   - Success: Easy integration with clear API contracts

**Core Functional Requirements:**

**1. Icon Library**

REQUIREMENT: Maintain a searchable library with two types of icons

**Icon Sources (Two Only):**

A. **Referenced Icons from icons.terrastruct.com**
- Import all icons from https://icons.terrastruct.com/ (approximately 500+ icons)
- Store only metadata and URLs, not the actual icon files
- Icons served directly from Terrastruct's CDN
- Example URL: https://icons.terrastruct.com/essentials/database.svg

B. **Hosted Custom Icons**
- Store custom/branded icons locally in our application
- Serve from our own CDN (e.g., https://icons.aidiagrammaker.com/icons/custom-icon.svg)
- Full control over these icons (can modify, optimize, etc.)
- Example: Company logos, specialized diagram icons not in Terrastruct

**NO other third-party sources**: No Lucide, Heroicons, Simple Icons, Material Design Icons, etc.

**Icon Metadata (for both types):**
- Unique identifier for referencing
- Human-readable display name
- Search keywords including synonyms and common aliases (e.g., "database" also matches "db", "storage", "data")
- Category classification (database, server, cloud, user, network, business, development, etc.)
- Storage type indicator: "hosted" (local) or "referenced" (Terrastruct)
- Icon URL (local or Terrastruct based on storage type)
- Attribution and license information

Example icon metadata:
- **Terrastruct icon**: Name: "Database", Keywords: [database, db, storage, data, sql], Category: database, Storage: referenced, URL: https://icons.terrastruct.com/essentials/database.svg
- **Custom icon**: Name: "AI Assistant", Keywords: [ai, assistant, bot, chatbot], Category: business, Storage: hosted, URL: https://icons.aidiagrammaker.com/icons/ai-assistant.svg

**2. Icon Import Pipeline**

REQUIREMENT: Automated process to import and manage icons from both sources

**For Terrastruct Icons (Referenced):**
- Extract complete icon list from icons.terrastruct.com
- For each icon, generate rich metadata:
  - Analyze icon name and context to generate relevant search keywords
  - Assign appropriate category
  - Generate synonyms and aliases that users might search for
  - Use AI to improve keyword quality (e.g., GPT-4 to suggest additional search terms)
- Store metadata with storageType: "referenced" and Terrastruct URL
- Do NOT download or store the actual SVG files

**For Custom Icons (Hosted):**
- Support adding custom icons to public/icons/ directory
- For each custom icon, either:
  - Manually specify metadata (keywords, category, name)
  - Or use AI to generate metadata based on filename and visual analysis
- Store metadata with storageType: "hosted" and local URL
- Actual SVG files stored in public/icons/ directory

**Pipeline Output:**
- Single consolidated icons.json file with all icons from both sources
- Each icon record includes storageType field to distinguish hosted vs. referenced
- categories.json file with category index and counts
- Support manual overrides for special cases where AI-generated metadata isn't accurate

**3. Fast Icon Search**

REQUIREMENT: Search that feels instant (sub-10ms response time)

- Users should be able to search by:
  - Icon name (exact or partial match)
  - Keywords and synonyms
  - Category
  - Multiple terms (e.g., "cloud database" matches icons with both concepts)

- Search quality requirements:
  - "database" should find all database-related icons (from both Terrastruct and custom)
  - "db" should also find database icons (synonym matching)
  - "aws" should find AWS-branded icons from Terrastruct
  - Exact name matches should rank higher than partial matches
  - Keyword matches should rank higher than category-only matches

- Search should support filters:
  - Filter by category
  - Filter by storage type (hosted, referenced, or all)
  - Limit number of results
  - Sort by relevance

**4. REST API**

REQUIREMENT: Public API for programmatic icon discovery

- Search endpoint: Query by keyword, get back list of matching icons with URLs
- Get icon by ID: Retrieve specific icon metadata
- List categories: Get all available categories with icon counts

- API should be:
  - Stateless and fast
  - RESTful with standard HTTP methods
  - Return JSON responses
  - Use clear error messages
  - No authentication required for V1 (public access)

- Performance requirement: <10ms response time for search queries
- Scalability requirement: Support 1,000+ concurrent users

**5. Web Interface**

REQUIREMENT: User-friendly website for manual icon browsing and search

- **Homepage**: Welcome users with search bar, show popular icons and categories, display storage type badges
- **Search page**: Real-time search with instant results, category filters, storage type filter (All/Terrastruct/Custom), grid of icon previews with visual badges
- **Icon details**: Click any icon to see large preview, copy button for URL, copy button for D2 syntax, attribution info, storage type indicator
- **Browse by category**: See all categories, click to view all icons in that category
- **API documentation**: Show developers how to use the API with code examples

Storage type badges should clearly distinguish:
- "Terrastruct" badge for referenced icons from icons.terrastruct.com
- "Custom" badge for hosted icons from our CDN

Key user flows:
1. User types "database" → sees icons from both sources with badges → clicks icon → copies D2 syntax
2. User filters by "Custom" → sees only hosted icons → finds branded icon → copies URL
3. User browses "Cloud" category → finds AWS icon (Terrastruct badge) → copies URL
4. Developer reads API docs → makes API call with storageType filter → receives JSON with icon URLs

**6. AI Diagram Maker Integration**

REQUIREMENT: Seamless integration with AI Diagram Maker for automatic icon insertion

- **API Integration**: AI Diagram Maker calls the search API when generating diagram code
- **Context-Based Suggestions**: 
  - Node named "userDB" or "database" → suggest database icon
  - Node named "API Gateway" or "apiServer" → suggest server/gateway icon
  - Node named "Admin User" or "customer" → suggest user icon
  - Node type "storage" → suggest storage/disk icons
  - Node type "service" → suggest server/cloud icons

- **Icon Service Client**: Create a dedicated service in AI Diagram Maker that:
  - Extracts node context (name, type, description)
  - Queries icon API with relevant keywords
  - Selects best match from results
  - Inserts icon URL into generated diagram code

- **Diagram Code Syntax Support**:
  - Provide one-click copy of diagram syntax for both icon types
  - Referenced: "database.icon: https://icons.terrastruct.com/essentials/database.svg"
  - Hosted: "aiAssistant.icon: https://icons.aidiagrammaker.com/icons/ai-assistant.svg"
  - Support for various diagram formats (starting with D2)

- **Fallback Behavior**: If no good match found, diagram generates without icon (graceful degradation)

**Success Metrics:**

Launch goals (3 months):
- **Primary Goal**: 70% of AI Diagram Maker generated diagrams automatically include appropriate icons
- All 500+ icons from third-party source searchable with rich metadata
- 50+ custom hosted icons for AI Diagram Maker branding and specialized needs
- 85% of searches (API + manual) return relevant icon in top 3 results
- <10ms API response time for icon searches
- 99.9% API uptime (critical for AI Diagram Maker integration)

Long-term goals (12 months):
- 80%+ of AI Diagram Maker diagrams include icons
- 1,000+ total icons (third-party + custom)
- 10,000+ API requests per day
- Support multiple diagram formats beyond current implementation
- Rich library of custom diagram-specific icons
- Integration with multiple LLM code generators

**Non-Functional Requirements:**

- **Performance**: Search must feel instant, icon loading must be fast
- **Reliability**: Icons must always be available (99.9% uptime target)
- **Usability**: Non-technical users should be able to find icons easily
- **Accessibility**: Web interface should work with screen readers and keyboard navigation
- **Security**: Prevent malicious SVG content, validate all user inputs
- **Legal**: Properly attribute icon sources, respect licenses

**Out of Scope for V1:**

- User authentication and API keys (public API for simplicity)
- User-uploaded custom icons via web interface (admin-only process)
- AI semantic search using embeddings (keyword search sufficient for V1)
- MCP server protocol integration (planned for V2)
- Rate limiting and usage analytics (add when needed)
- Icon customization features (colors, sizes, styles)
- Multiple diagram format support (focus on current needs first)
- Advanced features: icon collections, favorites, history
- Social features: sharing, commenting, ratings
- Multiple third-party icon sources (start with one, add more as needed)
```

---

## Step 3: Clarification (Optional but Recommended)

Before creating the technical plan, run structured clarification to reduce rework:

```
/speckit.clarify
```

Follow up with any additional refinements based on the clarification questions.

---

## Step 4: Technical Plan (`/speckit.plan`)

Define HOW to build it with specific technology choices and architecture decisions. Focus on tech stack and design approach, not implementation details.

### Prompt:

```
/speckit.plan Build the Icon Search Tool using the following technical stack and architecture:

**Core Technology Stack:**

**Frontend Framework:**
- Next.js 15 with App Router for server and client components
- TypeScript with strict mode enabled
- React 19 for UI components
- Shadcn UI component library (consistent with main AI Diagram Maker app)
- Tailwind CSS for styling
- Radix UI primitives for accessible components
- nuqs for URL-based state management

**Backend:**
- Next.js 15 API routes as the backend
- Stateless RESTful API design
- No database required - use JSON files for data storage
- Server-side rendering where beneficial

**Data Storage Strategy:**
- Store all icon metadata in JSON files (icons.json, categories.json)
- Load JSON into memory at application startup
- Build in-memory search index for fast lookups
- No need for database since data is read-only and small (< 10MB for thousands of icons)

**Icon Storage Strategy:**

Two-tier storage approach:

1. **Referenced Icons (Terrastruct)**
   - Store only metadata and URLs in JSON files
   - Icons served directly from icons.terrastruct.com CDN
   - No local copies of these SVG files
   - Benefits: Zero storage cost, always up-to-date, reliable Terrastruct CDN

2. **Hosted Icons (Custom)**
   - Store SVG files in public/icons/ directory
   - Serve from our own Vercel CDN
   - Full control over these icons (optimization, modification)
   - Benefits: Custom branding, diagram-specific icons, full ownership

Each icon record includes storageType field ("hosted" or "referenced") to distinguish between the two.

**Architecture Decisions:**

**1. Import Pipeline Architecture**

Two import workflows:

**A. Terrastruct Import (Referenced Icons)**
- Build TypeScript scripts to scrape/import from icons.terrastruct.com
- Use web scraping or API calls to extract complete icon list
- Enrich each icon with AI-generated metadata:
  - Use OpenAI GPT-4 API for keyword and category generation
  - Fall back to rule-based generator if AI unavailable
- Set storageType: "referenced" with Terrastruct URL
- Do NOT download SVG files

**B. Custom Icon Import (Hosted Icons)**
- Scan public/icons/ directory for SVG files
- Generate metadata for each custom icon:
  - Manual metadata via configuration file, OR
  - AI-generated metadata based on filename
- Copy SVG files to public/icons/ if not already there
- Set storageType: "hosted" with local URL path

**Output:**
- Single consolidated icons.json with both icon types
- categories.json with category counts
- Support manual overrides via configuration file

**2. Search Architecture**

- In-memory search using JavaScript Map data structures
- Build keyword index at startup: Map<keyword, Icon[]>
- Search algorithm priorities:
  1. Exact name matches (highest relevance)
  2. Keyword matches (high relevance)
  3. Partial matches (medium relevance)
- Support multi-term queries
- Filter by category and other attributes
- No database queries - everything in memory for speed

**3. API Design**

RESTful API endpoints:
- `GET /api/v1/icons/search` - Search with query parameters
- `GET /api/v1/icons/:id` - Get single icon
- `GET /api/v1/categories` - List all categories

API characteristics:
- Stateless design (no sessions)
- JSON request/response format
- Standard HTTP status codes (200, 400, 404, 500)
- No authentication for V1
- CORS enabled for aidiagrammaker.com domains

**4. Web Interface Architecture**

Page structure:
- `/` - Homepage (Server component with search)
- `/search` - Search page (Client component for interactivity)
- `/categories` - Browse categories (Server component)
- `/docs` - API documentation (Static page)

Component architecture:
- Use Shadcn UI components throughout
- Server Components for static content
- Client Components for interactive search
- Shared layout with navigation

**5. Performance Strategy**

- In-memory search (no database I/O)
- Server-side rendering for initial page loads
- Client-side search for instant results
- Minimal JavaScript bundle (only interactive components)
- Static asset optimization via Vercel CDN
- Icon images served directly from Terrastruct (their CDN)

**6. Integration with AI Diagram Maker**

- Create icon service client library
- Auto-suggest icons based on node name patterns
- Update D2 language instructions to include icon usage
- Provide one-click D2 syntax copy

**Deployment Architecture:**

- Deploy to Vercel on icons.aidiagrammaker.com subdomain
- Vercel Edge Network for global CDN
- Serverless functions for API routes
- Environment variables for API keys (OpenAI)
- Zero-downtime deployments

**Data Model:**

Icon object structure:
- id: string (unique identifier, e.g., "terrastruct-database" or "custom-ai-assistant")
- name: string (display name)
- keywords: string[] (search terms including synonyms)
- category: string (primary category)
- storageType: "hosted" | "referenced" (storage strategy)
- url: string (icon URL - Terrastruct or local based on storageType)
- source: string (attribution - "Terrastruct" or "Custom")
- sourceUrl?: string (original source URL if applicable)
- license: string (license info)

Category object structure:
- name: string
- count: number (icon count)

**Technology Rationale:**

- **Next.js 15**: Unified frontend/backend, excellent performance, easy deployment
- **No Database**: Data is static and small enough for in-memory storage
- **JSON files**: Simple, version-controllable, fast to load
- **In-memory search**: Sub-10ms response time, no database overhead
- **Shadcn UI**: Consistent with main app, accessible, customizable
- **TypeScript**: Type safety, better developer experience
- **Vercel**: Simple deployment, global CDN, serverless scaling

**Security Considerations:**

- Input validation on all search queries
- SVG sanitization during import process
- CORS configuration to limit origins
- Content Security Policy headers
- No user data storage (no GDPR concerns)

**Scalability Approach:**

- Stateless API (horizontal scaling)
- In-memory data (no database bottleneck)
- CDN for static assets
- Serverless functions scale automatically
- Can handle 1,000+ concurrent users with this architecture

**Development Workflow:**

**For Terrastruct Icons:**
- Import scripts run offline to scrape and generate JSON metadata
- No SVG files downloaded (only URLs stored)
- JSON files committed to git repository

**For Custom Icons:**
- Place SVG files in public/icons/ directory
- Run import script to generate metadata
- Both SVG files and JSON metadata committed to git

**Application Runtime:**
- Application loads JSON at build time
- Serves hosted icons from public/icons/ via Vercel CDN
- References Terrastruct icons via their URLs
- Updates require re-running import scripts and redeploying

**Performance Targets:**

- Search API response: <10ms
- Page load time: <1s
- Time to Interactive: <2s
- Memory usage: <100MB for 1,000+ icons
- Startup time: <500ms to build search index
- Hosted icon delivery: <50ms p95 (via Vercel CDN)
- Referenced icon delivery: Depends on Terrastruct CDN (typically <100ms)

This architecture prioritizes simplicity, speed, and maintainability. No database means no scaling issues, no connection pooling, no query optimization. JSON files are simple, debuggable, and version-controlled. In-memory search is the fastest possible approach for this data size. Hybrid storage gives us flexibility: reference third-party icons to minimize storage costs, host custom icons for full control.
```

---

## Step 5: Task Breakdown (`/speckit.tasks`)

Generate actionable task breakdown from the implementation plan:

```
/speckit.tasks
```

This will create a tasks.md file with:
- Tasks organized by user story
- Dependency management
- Parallel execution markers
- File path specifications
- Checkpoint validation

---

## Step 6: Implementation (`/speckit.implement`)

Execute all tasks systematically:

```
/speckit.implement
```

The AI agent will:
- Validate prerequisites
- Parse task breakdown
- Execute tasks in correct order
- Respect dependencies and parallel execution
- Provide progress updates

---

## Notes

### Key Approach

- **Specification Phase**: Focus on WHAT to build and WHY in natural language, no technical details
- **Plan Phase**: Focus on technical stack and architecture decisions, but avoid implementation code
- **Implementation Phase**: AI agent generates the actual code based on spec and plan

### Primary Integration Focus

- **AI Diagram Maker is the primary consumer** of this tool
- The tool exists to enable automatic icon insertion in AI-generated diagrams
- All design decisions should prioritize API reliability and speed for programmatic access
- Web interface is secondary - primarily for manual diagram creators and testing

### Icon Source Strategy

- **V1 uses one third-party source** (e.g., Terrastruct ~500 icons) + custom hosted icons
- Architecture is extensible for adding more third-party sources in future
- This simplification speeds development and validates the concept
- Custom hosted icons enable AI Diagram Maker branding

### Important Reminders

- **Verify each step**: After each command, review the generated artifacts before proceeding
- **Cross-check with constitution**: Ensure plans align with established principles
- **Use /speckit.clarify**: Run this after specify to catch underspecified requirements
- **Ask for clarifications**: If anything is unclear, prompt the AI agent to clarify
- **Review checklist**: Use the built-in checklists to validate completeness
- **Create PR**: After implementation, create a GitHub PR to track the work

---

## Reference Documents

- Full PRD: `docs/PRD-Icon-Search-Tool.md`
- Main App Constitution: `.specify/memory/constitution.md`
- Spec Kit Documentation: https://github.com/github/spec-kit
- Example Icon Source: https://icons.terrastruct.com/
- AI Diagram Maker: https://aidiagrammaker.com

## Success Criteria

The Icon Search Tool will be considered successful when:

1. **Integration Complete**: AI Diagram Maker successfully calls the API and inserts icons
2. **Coverage**: 70%+ of generated diagrams include contextually appropriate icons
3. **Performance**: API responds in <10ms for search queries
4. **Reliability**: 99.9% uptime for API endpoints
5. **Usability**: Manual users find relevant icons within 3 searches
6. **Extensibility**: Architecture supports adding new icon sources easily

---

**Last Updated**: 2026-01-31
