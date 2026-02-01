# Feature Specification: Icon Search Tool

**Feature Branch**: `001-icon-search-tool`  
**Created**: February 1, 2026  
**Status**: Draft  
**Input**: User description: "Build an Icon Search Tool (icons.aidiagrammaker.com) that enables AI Diagram Maker to automatically include contextually appropriate icons when generating diagrams, while also supporting manual search for users and integration with LLM code generators."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - API-Based Icon Search (Priority: P1)

As AI Diagram Maker's diagram generation system, when I am generating a diagram with nodes like "userDatabase", "API Gateway", or "Admin User", I need to query an API with contextual keywords and receive relevant icon URLs so that I can automatically insert appropriate visual icons into the generated diagram code.

**Why this priority**: This is the core value proposition. Without fast, reliable icon search, AI Diagram Maker cannot automatically enhance diagrams with visual elements. This story delivers immediate value by enabling the primary use case.

**Independent Test**: Can be fully tested by making API calls with various keywords (e.g., "database", "server", "user") and verifying that relevant icon URLs are returned within 10ms. Delivers value by enabling any system to programmatically discover icons.

**Acceptance Scenarios**:

1. **Given** the icon library contains database icons, **When** I query the search API with keyword "database", **Then** I receive a list of relevant database icon URLs ranked by relevance
2. **Given** the icon library contains user-related icons, **When** I query with "user" or "customer", **Then** I receive user/person icons from the library
3. **Given** I query with multiple keywords like "cloud storage", **When** the search executes, **Then** I receive icons matching both concepts ranked by relevance
4. **Given** I query with a synonym like "db", **When** the search executes, **Then** I receive the same database icons as searching for "database"
5. **Given** I need to filter results, **When** I query with category filter "database", **Then** I receive only icons categorized as database
6. **Given** I need fast responses, **When** I make any search query, **Then** I receive results in under 10 milliseconds
7. **Given** I query with an unknown keyword, **When** no matches exist, **Then** I receive an empty result set with HTTP 200 status
8. **Given** I need authentication, **When** I include a valid API key in my request, **Then** my request is processed successfully
9. **Given** I use an invalid API key, **When** I make a request, **Then** I receive HTTP 401 with a clear error message

---

### User Story 2 - Icon Metadata Import and Management (Priority: P2)

As a system administrator, I need to import icons from Terrastruct's library and add custom branded icons so that the icon library contains a comprehensive, searchable collection that serves both general diagram needs and branded use cases.

**Why this priority**: Without a populated icon library, there's nothing to search. This story must be completed to enable P1, but is P2 because it's an administrative task rather than end-user functionality.

**Independent Test**: Can be tested by running the import process against Terrastruct's library and adding custom icons, then verifying the metadata is correctly stored and searchable. Delivers value by creating a usable icon repository.

**Acceptance Scenarios**:

1. **Given** Terrastruct hosts approximately 500+ icons, **When** I run the icon import process, **Then** all Terrastruct icons are catalogued with metadata (name, keywords, category, URL, storage source)
2. **Given** an icon named "database.svg" from Terrastruct, **When** metadata is generated, **Then** the system creates relevant search keywords including synonyms (e.g., "db", "storage", "data", "sql")
3. **Given** I have custom branded icons, **When** I add them to the local icon directory, **Then** the system generates metadata or accepts manual metadata input
4. **Given** icons from different sources, **When** storing metadata, **Then** each icon record includes a storage source field ("terrastruct" or "local")
5. **Given** icons should be categorized, **When** metadata is generated, **Then** each icon is assigned to appropriate categories (database, server, cloud, user, network, business, development, etc.)
6. **Given** icons need attribution, **When** metadata is stored, **Then** license and attribution information is included for each icon
7. **Given** I need to organize icons, **When** the import completes, **Then** a category index file is generated with category counts
8. **Given** AI-generated metadata may have errors, **When** manual corrections are needed, **Then** I can override auto-generated metadata for specific icons

---

### User Story 3 - Icon Retrieval by Identifier (Priority: P3)

As an application integrating with the icon service, when I have already identified a specific icon I want to use, I need to retrieve its full metadata and URL by identifier so that I can access the icon details without performing a new search.

**Why this priority**: This enables efficient icon reuse and caching strategies. While useful, it's not critical for the initial MVP since search alone can fulfill most needs.

**Independent Test**: Can be tested by requesting specific icon IDs and verifying the correct metadata is returned. Delivers value by enabling efficient icon lookups in scenarios where the icon ID is already known.

**Acceptance Scenarios**:

1. **Given** an icon exists with a specific identifier, **When** I request the icon by ID via the API, **Then** I receive the complete metadata including name, keywords, category, storage source, URL, and attribution
2. **Given** I request a non-existent icon ID, **When** the request is processed, **Then** I receive HTTP 404 with a clear error message
3. **Given** I need to see all available categories, **When** I request the categories endpoint, **Then** I receive a list of all categories with icon counts for each

---

### User Story 4 - Contextual Icon Discovery for Diagram Nodes (Priority: P1)

As AI Diagram Maker generating a diagram, when I create a node with a name like "userDatabase", "apiGateway", or "Admin Panel", I need to extract relevant keywords from the node context and discover the most appropriate icon so that the diagram is visually enhanced without manual intervention.

**Why this priority**: This is the primary business value. AI Diagram Maker should automatically make diagrams more readable and professional-looking. This story is P1 alongside the search API because it represents the complete end-to-end value.

**Independent Test**: Can be tested by generating diagrams with various node types and verifying that 70%+ of nodes receive contextually appropriate icons. Delivers value by automating visual enhancement of diagrams.

**Acceptance Scenarios**:

1. **Given** I am generating a diagram with a node named "userDB" or "database", **When** I analyze the node context, **Then** I identify "database" as the key concept and query the icon API
2. **Given** the icon API returns multiple database icons, **When** I select the best match, **Then** I choose the highest-ranked result and insert the icon URL into the diagram code
3. **Given** a node named "API Gateway" or "apiServer", **When** I extract keywords, **Then** I identify "api", "gateway", or "server" and retrieve appropriate gateway/server icons
4. **Given** a node with type metadata (e.g., type: "storage"), **When** node name is ambiguous, **Then** I use the type field to inform icon selection
5. **Given** no good icon match is found for a node, **When** search returns empty or low-confidence results, **Then** the diagram generates without an icon for that node (graceful degradation)
6. **Given** I successfully insert an icon, **When** generating diagram code, **Then** the icon URL is correctly formatted in the diagram syntax
7. **Given** I need to track success, **When** diagrams are generated over time, **Then** 70% or more of generated diagrams include at least one automatically selected icon

---

### Edge Cases

- What happens when Terrastruct's icon URLs become unavailable (CDN down, icons moved)?
  - System should detect URL availability issues during health checks
  - Consider fallback mechanisms or alerts for administrators
  
- How does the system handle icons with identical or very similar names from different sources?
  - Unique identifiers should prevent collisions
  - Search results should indicate storage source so integrators can choose preferred sources
  
- What happens when an icon has ambiguous search keywords that match multiple unrelated categories?
  - Ranking algorithm should prefer exact name matches over keyword matches
  - Category filtering should allow users to narrow results
  
- How does the system handle special characters or Unicode in icon names or search queries?
  - Search should normalize inputs (lowercase, remove special characters)
  - Support for common technical terms with special characters (e.g., "C++", "OAuth2")
  
- What happens when the icon metadata file grows very large (thousands of icons)?
  - Search must maintain sub-10ms performance even with large datasets
  - Consider pagination for API responses if result sets are large
  
- How does the system handle malformed or malicious SVG content in custom icons?
  - Validate SVG files during import process
  - Scan for common security issues (embedded scripts, external resource loads)
  
- What happens when multiple processes try to update icon metadata simultaneously?
  - Import process should use appropriate locking or versioning mechanisms
  - Define whether concurrent updates are supported or require serialization

## Requirements *(mandatory)*

### Functional Requirements

#### Icon Library and Metadata

- **FR-001**: System MUST maintain a searchable library containing two types of icons: referenced icons (from third-party sources like Terrastruct) and locally hosted custom icons
- **FR-002**: For referenced icons from Terrastruct, system MUST store metadata and CDN URLs without downloading or storing the actual icon files
- **FR-003**: For locally hosted custom icons, system MUST store both the icon files and associated metadata
- **FR-004**: Each icon record MUST include: unique identifier, human-readable display name, search keywords including synonyms, category classification, storage source indicator ("terrastruct" or "local"), icon URL, and attribution/license information
- **FR-005**: System MUST support the following category classifications at minimum: database, server, cloud, user, network, business, development
- **FR-006**: System MUST be designed generically to support adding additional third-party icon sources beyond Terrastruct in future versions

#### Icon Import Pipeline

- **FR-007**: System MUST provide an automated process to import icons from Terrastruct by extracting the complete icon list from icons.terrastruct.com
- **FR-008**: For each Terrastruct icon, system MUST generate rich metadata by analyzing icon name and context to create relevant search keywords, appropriate category assignments, and useful synonyms/aliases
- **FR-009**: System MUST support adding custom icons to a designated local directory
- **FR-010**: For custom icons, system MUST support either manual metadata specification or AI-generated metadata based on filename
- **FR-011**: Import pipeline MUST output a consolidated metadata file containing all icons from all sources
- **FR-012**: Import pipeline MUST generate a category index file with category counts
- **FR-013**: System MUST support manual overrides for icon metadata when AI-generated metadata is inaccurate

#### Search Functionality

- **FR-014**: System MUST provide search capability by icon name (exact or partial match), keywords and synonyms, category, and multiple terms simultaneously
- **FR-015**: Search MUST support synonym matching (e.g., "db" finds database icons, "customer" finds user icons)
- **FR-016**: Search results MUST be ranked by relevance with exact name matches ranking higher than partial matches, and keyword matches ranking higher than category-only matches
- **FR-017**: Search MUST support filtering by category and storage source
- **FR-018**: Search MUST support limiting the number of results returned
- **FR-019**: Search response time MUST be under 10 milliseconds for typical queries

#### REST API

- **FR-020**: System MUST provide a public REST API for programmatic icon discovery
- **FR-021**: API MUST provide a search endpoint that accepts keyword queries and returns matching icon metadata with URLs
- **FR-022**: API MUST provide an endpoint to retrieve specific icon metadata by unique identifier
- **FR-023**: API MUST provide an endpoint to list all available categories with icon counts
- **FR-024**: API MUST return JSON responses with clear error messages for error conditions
- **FR-025**: API MUST be stateless and follow RESTful design principles using standard HTTP methods
- **FR-026**: API MUST implement basic authentication using API keys stored in environment configuration
- **FR-027**: API MUST return HTTP 401 for requests with invalid or missing API keys
- **FR-028**: API MUST return HTTP 404 for requests for non-existent icons
- **FR-029**: API MUST return HTTP 200 with empty result set when search finds no matches

#### Integration Support

- **FR-030**: System MUST provide icon URLs in a format compatible with diagram code syntax (e.g., "database.icon: https://icons.terrastruct.com/essentials/database.svg")
- **FR-031**: For AI Diagram Maker integration, system MUST support querying icons based on diagram node context including node name, node type, and node description
- **FR-032**: System MUST implement graceful degradation where diagrams can be generated without icons when no suitable match is found

### Key Entities

- **Icon**: Represents a visual graphic that can be inserted into diagrams. Key attributes include:
  - Unique identifier for referencing
  - Display name (human-readable)
  - Search keywords (array of terms including synonyms)
  - Category (e.g., database, server, cloud)
  - Storage source ("terrastruct", "local", or other provider names)
  - URL (either CDN URL for referenced icons or local path for hosted icons)
  - Attribution and license information
  - Source metadata (where the icon came from, import timestamp)

- **Category**: Represents a classification grouping for icons. Key attributes include:
  - Category name (e.g., "database", "server")
  - Icon count (number of icons in this category)
  - Display label (human-readable category name)

- **Search Query**: Represents a request to find icons. Key attributes include:
  - Search terms (keywords to match)
  - Filters (category, storage source)
  - Result limit
  - Sort preference

- **Search Result**: Represents the output of an icon search. Key attributes include:
  - Matched icons (array of Icon entities)
  - Relevance scores (ranking information)
  - Total match count
  - Query metadata (what was searched)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: AI Diagram Maker successfully integrates with the Icon Search Tool and 70% or more of automatically generated diagrams include at least one contextually appropriate icon
- **SC-002**: Icon search API responds to queries in under 10 milliseconds for 95% of requests
- **SC-003**: System maintains 99.9% uptime, ensuring icons are available when needed
- **SC-004**: When users search for common concepts (database, server, user, cloud), relevant icons appear in the top 3 results at least 90% of the time
- **SC-005**: Synonym search works correctly, where searching "db" returns the same database icons as searching "database" 100% of the time
- **SC-006**: Icon import pipeline successfully imports and catalogues all 500+ icons from Terrastruct with properly generated metadata
- **SC-007**: Custom icons can be added and become searchable within the system with complete metadata
- **SC-008**: Search with multiple keywords (e.g., "cloud storage") returns icons matching both concepts with better relevance than single-keyword searches
- **SC-009**: System supports concurrent usage by at least 1,000 users without performance degradation
- **SC-010**: API provides clear, actionable error messages for common failure scenarios (invalid API key, icon not found, malformed query)

## Assumptions

- Terrastruct's icon URLs remain stable and available via their CDN
- Terrastruct's icons.terrastruct.com website structure allows programmatic extraction of icon lists
- Icon metadata (keywords, categories) can be reasonably inferred from icon names and context
- Keyword-based search is sufficient for V1; semantic search using embeddings not required initially
- API key authentication via environment variables is acceptable for V1 security model
- Single administrative user manages icon imports; no multi-user import coordination needed for V1
- SVG is the icon format for all sources
- Storage of icon metadata in a file-based format (JSON) is acceptable for V1; database not required
- Integration with AI Diagram Maker will be handled by AI Diagram Maker's codebase, not within the Icon Search Tool itself

## Dependencies

- Availability and accessibility of icons.terrastruct.com for icon import
- Hosting infrastructure for the REST API (server, domain configuration)
- Hosting infrastructure for locally stored custom icons (CDN or file server)
- Environment configuration system for storing API keys

## Out of Scope for V1

The following features are explicitly excluded from the initial version and may be considered for future releases:

- Web interface for browsing and searching icons
- User authentication beyond basic API key validation
- User-uploaded custom icons via web interface (admin-only process in V1)
- AI semantic search using embeddings (keyword search sufficient for V1)
- MCP server protocol integration
- Rate limiting and usage analytics
- Icon customization features (colors, sizes, styles)
- Support for multiple diagram formats beyond current AI Diagram Maker needs
- Advanced features: icon collections, user favorites, search history
- Social features: sharing, commenting, ratings
- Multiple third-party icon sources (Terrastruct only for V1, but designed to support more)
- Interactive API documentation beyond static documentation
- Automated health monitoring and alerting systems
- Icon preview thumbnails or image optimization
