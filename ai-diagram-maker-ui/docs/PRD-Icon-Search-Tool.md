# Product Requirements Document: Icon Search Tool
## icons.aidiagrammaker.com

**Version**: 1.1  
**Date**: January 31, 2026  
**Status**: Planning Phase

### Key Simplifications (v1.1)

This simplified version focuses on speed and ease of implementation:

- **No Database**: All data stored in JSON files (`icons.json`, `categories.json`)
- **In-Memory Search**: Lightning-fast keyword search with index built at startup
- **Minimal Metadata**: 
  - Single `name` field (no duplicate slug)
  - Single `keywords` array (combines aliases + tags)
  - No `variants`, `analytics`, or `SVG metadata` fields
- **No SVG Storage**: Only URLs stored
  - Hosted icons: Point to `public/icons/{id}.svg`
  - Referenced icons: Point to external CDNs directly
- **Stateless API**: Simple REST endpoints with no authentication required
- **Fast Development**: 2 weeks to MVP instead of 4 weeks

---

## 1. Executive Summary

### Vision
Create a dedicated icon search and hosting platform that enables users to easily discover and integrate contextually appropriate icons into their D2 diagrams through both manual search and programmatic APIs.

### Strategic Context
- **Market Gap**: D2's existing icons.terrastruct.com provides static browsing but lacks search API and semantic discovery
- **Competitive Advantage**: First-to-market with searchable, API-driven icon library specifically for diagram use cases
- **Integration**: Seamless integration with existing AI Diagram Maker via D2's native `icon` property

### Success Metrics
- **V1 Goal**: 5,000-10,000 curated icons across major categories
- **Usage Target**: Enable 70%+ of generated diagrams to use contextually relevant icons
- **API Performance**: <10ms in-memory search response time
- **User Satisfaction**: Manual search finds relevant icon within 3 queries 85%+ of the time
- **Simplicity**: Zero database maintenance, simple JSON updates

---

## 2. Product Overview

### Core Value Proposition
**For AI Diagram Maker users** who need to enhance their diagrams with visual elements, **icons.aidiagrammaker.com** is an icon search and hosting service **that provides intelligent search and seamless URL-based integration**, unlike static icon libraries that require manual browsing.

### User Personas

#### Primary: AI Diagram Maker Users (via API)
- **Goal**: Automatically include appropriate icons in AI-generated diagrams
- **Pain Point**: Generic text-only diagrams lack visual appeal and quick comprehension
- **Solution**: REST API automatically suggests and inserts icons based on node context

#### Secondary: Manual Diagram Creators
- **Goal**: Browse and select perfect icon for each node type
- **Pain Point**: Difficult to find the right icon from large collections
- **Solution**: Smart search with synonyms, categories, and visual preview

#### Tertiary: Power Users (Future MCP Integration)
- **Goal**: Use AI agents to intelligently select icons during diagram creation
- **Pain Point**: Manual icon selection breaks AI workflow
- **Solution**: MCP protocol allows AI agents to query and select icons contextually

---

## 3. Functional Requirements

### 3.1 Icon Library Management

#### Hybrid Storage Strategy

**Mixed Storage Architecture**:
- **Locally Hosted Icons**: Custom icons and critical icons
  - Stored as static files in `public/icons/` directory
  - Served from `https://icons.aidiagrammaker.com/icons/{icon-id}.svg`
  - Full control over availability
  
- **Third-Party Referenced Icons**: Open-source library icons
  - Metadata stored in JSON file for search
  - SVG accessed via external CDN URLs directly
  - Examples: jsdelivr CDN for Lucide/Heroicons, icons.terrastruct.com
  - Zero storage cost for rarely used icons

**Storage Decision Logic**:
```typescript
enum IconStorageType {
  HOSTED = 'hosted',      // We host the SVG
  REFERENCED = 'referenced' // External URL reference
}

// Decision criteria for storage type
function determineStorageType(icon: IconSource): IconStorageType {
  if (icon.isCustom) return IconStorageType.HOSTED;
  return IconStorageType.REFERENCED; // Default for third-party
}
```

**Benefits of Hybrid Approach**:
- **Cost Efficiency**: No storage costs for 10,000+ third-party icons
- **Simplicity**: No database required, just JSON files
- **Speed**: In-memory search, no database queries
- **Reliability**: Host only critical custom icons
- **Updates**: Third-party icons auto-update at source

#### Icon Sources (Hybrid Strategy)

**Phase 1: Curated Open-Source** (Launch - Month 3)

| Library | Icons | License | Storage Strategy |
|---------|-------|---------|------------------|
| Lucide Icons | 1,400+ | MIT | Referenced via jsdelivr |
| Heroicons | 292 | MIT | Referenced via jsdelivr |
| Material Design Icons | 2,000 subset | Apache 2.0 | Referenced via Google Fonts |
| Simple Icons | 2,900+ | CC0 | Referenced via jsdelivr |
| icons.terrastruct.com | 500+ | Free use | Referenced directly |

**Target**: 5,000-7,000 curated icons with metadata

**Phase 2: Custom Icons** (Month 4+)
- Domain-specific diagram icons (database types, cloud services, network equipment)
- Style-matched icon families
- **Storage**: All custom icons HOSTED locally
- **Target**: +1,000-2,000 custom icons

#### Icon Metadata Schema (Simplified)

```typescript
interface Icon {
  id: string;                    // Unique identifier (e.g., "lucide-database")
  name: string;                  // Display name ("Database")
  keywords: string[];            // Search terms including synonyms (["db", "storage", "sql", "data", "persistence"])
  
  category: string;              // Primary category ("database")
  
  source: string;                // Attribution (e.g., "Lucide Icons")
  sourceUrl?: string;            // Original source URL
  license: string;               // License identifier (e.g., "MIT")
  
  storageType: 'hosted' | 'referenced';  // Storage strategy
  url: string;                   // Icon URL - local or external based on storageType
                                 // hosted: https://icons.aidiagrammaker.com/icons/lucide-database.svg
                                 // referenced: https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/database.svg
}
```

**Example Icon Records**:

```typescript
// Hosted custom icon
{
  id: "custom-aws-rds",
  name: "AWS RDS Database",
  keywords: ["aws", "rds", "database", "relational", "cloud", "amazon", "postgres", "mysql", "managed"],
  category: "cloud",
  source: "AI Diagram Maker Custom",
  license: "Proprietary",
  storageType: "hosted",
  url: "https://icons.aidiagrammaker.com/icons/custom-aws-rds.svg"
}

// Referenced third-party icon
{
  id: "lucide-database",
  name: "Database",
  keywords: ["database", "db", "storage", "sql", "data", "persistence", "rdbms", "server"],
  category: "database",
  source: "Lucide Icons",
  sourceUrl: "https://lucide.dev/icons/database",
  license: "MIT",
  storageType: "referenced",
  url: "https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/database.svg"
}
```

---

### 3.2 Batch Icon Import Pipeline

#### Architecture Overview

```
Third-Party Sources → Import Scripts → Metadata Generator → JSON Files → Local Storage (hosted only)
```

#### Import Script Structure

**Location**: `scripts/icon-import/`

```
scripts/icon-import/
├── import-lucide.ts          # Lucide Icons importer
├── import-heroicons.ts       # Heroicons importer
├── import-material.ts        # Material Design Icons
├── import-simple-icons.ts    # Simple Icons (brands)
├── import-terrastruct.ts     # Terrastruct icons
├── lib/
│   ├── metadata-generator.ts # AI-powered metadata generation
│   ├── icon-processor.ts     # SVG processing utilities
│   └── json-writer.ts        # Write icons.json file
├── config/
│   ├── category-mappings.ts  # Category mapping rules
│   └── keyword-templates.ts  # Keyword generation templates
└── data/
    ├── manual-overrides.json # Manual corrections
    ├── icons.json            # Generated icon index
    └── import-logs/          # Import history logs
```

#### Step 1: Source Data Acquisition

**Method A: NPM Package Import** (Lucide, Heroicons)

```typescript
// scripts/icon-import/import-lucide.ts

import { promises as fs } from 'fs';
import path from 'path';

interface LucideIconSource {
  name: string;
  svgPath: string;
  category?: string;
}

async function importLucideIcons() {
  console.log('Starting Lucide Icons import...');
  
  // Step 1: Install package temporarily
  // npm install lucide-static --no-save
  
  const lucideIconsPath = path.join(
    process.cwd(), 
    'node_modules/lucide-static/icons'
  );
  
  const iconFiles = await fs.readdir(lucideIconsPath);
  const svgFiles = iconFiles.filter(f => f.endsWith('.svg'));
  
  console.log(`Found ${svgFiles.length} Lucide icons`);
  
  const icons: IconImportData[] = [];
  
  for (const filename of svgFiles) {
    // Extract name from filename: "database.svg" -> "database"
    const name = filename.replace('.svg', '');
    
    // Generate external URL (jsdelivr CDN)
    const url = `https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/${filename}`;
    
    icons.push({
      filename,
      name: toTitleCase(name.replace(/-/g, ' ')),
      url,
      source: 'Lucide Icons',
      sourceUrl: `https://lucide.dev/icons/${name}`,
      license: 'MIT',
      storageType: 'referenced'
    });
  }
  
  // Step 2: Generate metadata (keywords and category)
  await generateMetadataForIcons(icons);
  
  // Step 3: Write to JSON file
  await writeIconsToJSON(icons);
  
  console.log(`✓ Imported ${icons.length} Lucide icons`);
}

interface IconImportData {
  filename: string;
  name: string;
  url: string;
  source: string;
  sourceUrl: string;
  license: string;
  storageType: 'hosted' | 'referenced';
  
  // Generated by metadata generator
  keywords?: string[];
  category?: string;
}
```

**Method B: GitHub Repository Scraping** (Terrastruct, others)

```typescript
// scripts/icon-import/import-terrastruct.ts

import { Octokit } from '@octokit/rest';

async function importTerrastructIcons() {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  
  const { data: files } = await octokit.rest.repos.getContent({
    owner: 'terrastruct',
    repo: 'icons',
    path: 'icons'
  });
  
  const icons: IconImportData[] = [];
  
  for (const file of files) {
    if (file.type === 'file' && file.name.endsWith('.svg')) {
      icons.push({
        filename: file.name,
        name: toTitleCase(file.name.replace('.svg', '').replace(/-/g, ' ')),
        url: `https://icons.terrastruct.com/${file.name}`,
        source: 'Terrastruct Icons',
        sourceUrl: 'https://icons.terrastruct.com',
        license: 'Free Use',
        storageType: 'referenced'
      });
    }
  }
  
  await generateMetadataForIcons(icons);
  await writeIconsToJSON(icons);
}
```

**Method C: CDN URL List Import** (Simple Icons)

```typescript
// scripts/icon-import/import-simple-icons.ts

import simpleIcons from 'simple-icons';

async function importSimpleIcons() {
  const icons: IconImportData[] = [];
  
  // Simple Icons provides a JSON index
  for (const [key, icon] of Object.entries(simpleIcons)) {
    const slug = icon.slug;
    const url = `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${slug}.svg`;
    
    icons.push({
      filename: `${slug}.svg`,
      name: icon.title,
      url,
      source: 'Simple Icons',
      sourceUrl: `https://simpleicons.org/?q=${slug}`,
      license: 'CC0',
      storageType: 'referenced',
      category: 'brand' // All Simple Icons are brands
    });
  }
  
  await generateMetadataForIcons(icons);
  await writeIconsToJSON(icons);
}
```

#### Step 2: AI-Powered Metadata Generation

```typescript
// scripts/icon-import/lib/metadata-generator.ts

import { OpenAI } from 'openai';

interface MetadataGenerationInput {
  name: string;
  source: string;
  existingCategory?: string;
}

interface GeneratedMetadata {
  keywords: string[];  // Combined search terms (aliases + tags)
  category: string;
}

export class MetadataGenerator {
  private openai: OpenAI;
  private categoryMapping: Record<string, string[]>;
  
  constructor() {
    this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    this.categoryMapping = loadCategoryMappings();
  }
  
  async generateMetadata(input: MetadataGenerationInput): Promise<GeneratedMetadata> {
    // Use GPT-4 to generate semantic metadata
    const prompt = `You are an expert at categorizing and tagging icons for a diagram tool.
    
Icon: ${input.name}
Source: ${input.source}

Analyze this icon and generate:
1. Keywords: 5-10 searchable terms including synonyms, aliases, and tags (e.g., for "Database": ["database", "db", "storage", "sql", "data", "persistence"])
2. Primary category: One of [database, server, cloud, user, network, security, data, business, device, development, brand]

Respond in JSON format:
{
  "keywords": ["..."],
  "category": "..."
}`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3
    });
    
    const metadata = JSON.parse(response.choices[0].message.content);
    
    // Apply manual overrides if they exist
    const override = this.getManualOverride(input.slug);
    if (override) {
      return { ...metadata, ...override };
    }
    
    return metadata;
  }
  
  async generateMetadataBatch(inputs: MetadataGenerationInput[]): Promise<GeneratedMetadata[]> {
    // Batch process with rate limiting
    const batchSize = 20;
    const results: GeneratedMetadata[] = [];
    
    for (let i = 0; i < inputs.length; i += batchSize) {
      const batch = inputs.slice(i, i + batchSize);
      
      console.log(`Processing metadata batch ${i / batchSize + 1}/${Math.ceil(inputs.length / batchSize)}`);
      
      const batchResults = await Promise.all(
        batch.map(input => this.generateMetadata(input))
      );
      
      results.push(...batchResults);
      
      // Rate limiting: wait 1 second between batches
      if (i + batchSize < inputs.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return results;
  }
  
  private getManualOverride(slug: string): Partial<GeneratedMetadata> | null {
    // Load from scripts/icon-import/data/manual-overrides.json
    const overrides = loadManualOverrides();
    return overrides[slug] || null;
  }
}

// Alternative: Rule-Based Metadata Generation (No AI, faster, free)
export class RuleBasedMetadataGenerator {
  private synonymDictionary: Record<string, string[]>;
  
  constructor() {
    this.synonymDictionary = loadSynonymDictionary();
  }
  
  generateMetadata(input: MetadataGenerationInput): GeneratedMetadata {
    const name = input.name.toLowerCase();
    
    // Rule-based category detection
    const category = this.detectCategory(name);
    
    // Generate keywords (combines aliases, tags, and name variations)
    const keywords = this.generateKeywords(name, category);
    
    return {
      keywords,
      category
    };
  }
  
  private detectCategory(name: string): string {
    // Pattern matching
    const patterns: Record<string, RegExp[]> = {
      database: [/database|db|sql|postgres|mysql|mongo|redis/i],
      server: [/server|backend|api|service|compute/i],
      cloud: [/cloud|aws|azure|gcp|saas/i],
      user: [/user|person|customer|admin|profile/i],
      network: [/network|router|switch|firewall|dns/i],
      security: [/lock|secure|auth|shield|key|certificate/i],
      development: [/code|git|npm|node|react|python|java/i],
      business: [/chart|graph|analytics|report|document/i],
      device: [/mobile|desktop|laptop|phone|tablet/i],
      data: [/data|analytics|warehouse|pipeline|etl/i],
      brand: [/google|aws|azure|facebook|twitter|github/i]
    };
    
    for (const [category, regexes] of Object.entries(patterns)) {
      if (regexes.some(regex => regex.test(name))) {
        return category;
      }
    }
    
    return 'general';
  }
  
  private generateKeywords(name: string, category: string): string[] {
    const keywords = new Set<string>();
    
    // Add category
    keywords.add(category);
    
    // Add name itself (normalized)
    keywords.add(name);
    
    // Add words from name
    const words = name.split(/[\s-]+/);
    words.forEach(word => {
      if (word.length > 2) {
        keywords.add(word.toLowerCase());
      }
    });
    
    // Add acronyms for multi-word names
    if (words.length > 1) {
      const acronym = words.map(w => w[0]).join('').toLowerCase();
      keywords.add(acronym);
    }
    
    // Lookup synonyms from dictionary
    const synonyms = this.synonymDictionary[name] || [];
    synonyms.forEach(s => keywords.add(s));
    
    // Add category-related keywords
    const categoryKeywords: Record<string, string[]> = {
      database: ['data', 'storage', 'persistence', 'backend'],
      server: ['compute', 'backend', 'infrastructure', 'hosting'],
      cloud: ['saas', 'paas', 'infrastructure', 'remote'],
      user: ['person', 'profile', 'account', 'member'],
      network: ['connection', 'internet', 'lan', 'wan'],
      security: ['protection', 'encryption', 'authentication'],
      development: ['programming', 'software', 'engineering'],
      business: ['corporate', 'enterprise', 'organization'],
      device: ['hardware', 'equipment', 'gadget'],
      data: ['information', 'metrics', 'statistics']
    };
    
    const relatedKeywords = categoryKeywords[category] || [];
    relatedKeywords.forEach(keyword => keywords.add(keyword));
    
    // Return unique keywords
    return Array.from(keywords);
  }
}
```

**Manual Override File** (`data/manual-overrides.json`):

```json
{
  "database": {
    "keywords": ["database", "db", "storage", "sql", "rdbms", "data", "persistence", "relational"],
    "category": "database"
  },
  "aws-rds": {
    "keywords": ["aws", "rds", "database", "relational", "amazon", "cloud", "postgres", "mysql", "aurora"],
    "category": "cloud"
  }
}
```

#### Step 3: Copy Hosted Icons (Optional)

For icons with `storageType: 'hosted'`, copy the SVG files to the public directory:

```typescript
// scripts/icon-import/lib/icon-processor.ts

import { promises as fs } from 'fs';
import path from 'path';

export async function copyHostedIcons(icons: IconImportData[]) {
  const hostedIcons = icons.filter(icon => icon.storageType === 'hosted');
  
  console.log(`Copying ${hostedIcons.length} hosted icons...`);
  
  const publicIconsDir = path.join(process.cwd(), 'public/icons');
  await fs.mkdir(publicIconsDir, { recursive: true });
  
  for (const icon of hostedIcons) {
    if (icon.svgContent) {
      const filename = `${icon.id}.svg`;
      const destPath = path.join(publicIconsDir, filename);
      await fs.writeFile(destPath, icon.svgContent);
      console.log(`✓ Copied ${filename}`);
    }
  }
  
  console.log('✓ All hosted icons copied');
}
```

#### Step 4: Write to JSON

```typescript
// scripts/icon-import/lib/json-writer.ts

import { promises as fs } from 'fs';
import path from 'path';

export async function writeIconsToJSON(icons: IconImportData[]) {
  console.log(`Writing ${icons.length} icons to JSON...`);
  
  const outputPath = path.join(process.cwd(), 'scripts/icon-import/data/icons.json');
  
  const iconData = icons.map(icon => ({
    id: icon.id || `${icon.source.toLowerCase().replace(/\s+/g, '-')}-${icon.name.toLowerCase().replace(/\s+/g, '-')}`,
    name: icon.name,
    keywords: icon.keywords || [],
    category: icon.category || 'general',
    source: icon.source,
    sourceUrl: icon.sourceUrl,
    license: icon.license,
    storageType: icon.storageType,
    url: icon.url
  }));
  
  await fs.writeFile(outputPath, JSON.stringify(iconData, null, 2));
  
  console.log('✓ Icons written to icons.json');
  console.log(`✓ Total icons: ${iconData.length}`);
}
```

#### Step 5: Generate Category Index

```typescript
// scripts/icon-import/lib/json-writer.ts

export async function generateCategoryIndex(icons: IconImportData[]) {
  console.log('Generating category index...');
  
  const categoryMap = new Map<string, number>();
  
  icons.forEach(icon => {
    const category = icon.category || 'general';
    categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
  });
  
  const categories = Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    count
  })).sort((a, b) => b.count - a.count);
  
  const outputPath = path.join(process.cwd(), 'scripts/icon-import/data/categories.json');
  await fs.writeFile(outputPath, JSON.stringify(categories, null, 2));
  
  console.log('✓ Category index generated');
}
```

#### Complete Import Orchestrator

```typescript
// scripts/icon-import/import-all.ts

import { importLucideIcons } from './import-lucide';
import { importHeroicons } from './import-heroicons';
import { importSimpleIcons } from './import-simple-icons';
import { importTerrastructIcons } from './import-terrastruct';
import { readFileSync } from 'fs';
import path from 'path';

async function importAllIcons() {
  console.log('=== Starting Icon Import Pipeline ===\n');
  
  const startTime = Date.now();
  
  try {
    // Import from each source
    await importLucideIcons();
    await importHeroicons();
    await importSimpleIcons();
    await importTerrastructIcons();
    
    // Generate category index
    const iconsPath = path.join(process.cwd(), 'scripts/icon-import/data/icons.json');
    const icons = JSON.parse(readFileSync(iconsPath, 'utf-8'));
    await generateCategoryIndex(icons);
    
    // Generate summary report
    const hostedCount = icons.filter(i => i.storageType === 'hosted').length;
    const referencedCount = icons.filter(i => i.storageType === 'referenced').length;
    const categories = [...new Set(icons.map(i => i.category))];
    
    console.log('\n=== Import Summary ===');
    console.log(`Total icons: ${icons.length}`);
    console.log(`Hosted: ${hostedCount}`);
    console.log(`Referenced: ${referencedCount}`);
    console.log(`Categories: ${categories.join(', ')}`);
    console.log(`Duration: ${((Date.now() - startTime) / 1000).toFixed(2)}s`);
    
  } catch (error) {
    console.error('Import failed:', error);
    process.exit(1);
  }
}

// Run import
importAllIcons();
```

**Package.json Scripts**:

```json
{
  "scripts": {
    "import:icons": "tsx scripts/icon-import/import-all.ts",
    "import:lucide": "tsx scripts/icon-import/import-lucide.ts",
    "import:heroicons": "tsx scripts/icon-import/import-heroicons.ts",
    "import:update": "tsx scripts/icon-import/update-metadata.ts"
  }
}
```

---

### 3.3 Icon Data Loading

Icons are loaded from a static JSON file at startup:

```typescript
// lib/icon-data.ts

import iconsData from '@/scripts/icon-import/data/icons.json';
import categoriesData from '@/scripts/icon-import/data/categories.json';

export interface Icon {
  id: string;
  name: string;
  keywords: string[];
  category: string;
  source: string;
  sourceUrl?: string;
  license: string;
  storageType: 'hosted' | 'referenced';
  url: string;
}

export interface Category {
  name: string;
  count: number;
}

// Load all icons
export const icons: Icon[] = iconsData;

// Load categories
export const categories: Category[] = categoriesData;

// Create search index
export const iconSearchIndex = new Map<string, Icon[]>();

// Build keyword index for fast searching
icons.forEach(icon => {
  icon.keywords.forEach(keyword => {
    const normalized = keyword.toLowerCase();
    if (!iconSearchIndex.has(normalized)) {
      iconSearchIndex.set(normalized, []);
    }
    iconSearchIndex.get(normalized)!.push(icon);
  });
  
  // Also index by name
  const normalizedName = icon.name.toLowerCase();
  if (!iconSearchIndex.has(normalizedName)) {
    iconSearchIndex.set(normalizedName, []);
  }
  iconSearchIndex.get(normalizedName)!.push(icon);
});
```

---

### 3.4 Search Functionality

#### Keyword-Based Search

**Core Algorithm**:
1. Exact name match (highest priority)
2. Keyword matching
3. Category filtering
4. Partial matching for compound words

**Search Features**:
- **Query normalization**: Handle plurals, case variations
- **Keyword matching**: Search across all keywords field
- **Category filtering**: Filter by "database", "user", "network", "cloud", etc.
- **Multi-term search**: "cloud database" matches icons with both keywords

**Search Implementation**:

```typescript
// lib/icon-search.ts

import { icons, iconSearchIndex, type Icon } from './icon-data';

export interface SearchOptions {
  category?: string;
  storageType?: 'hosted' | 'referenced' | 'all';
  limit?: number;
}

export interface SearchResult {
  icon: Icon;
  relevanceScore: number;
  matchType: 'exact' | 'keyword' | 'partial';
}

export function searchIcons(query: string, options: SearchOptions = {}): SearchResult[] {
  const normalizedQuery = query.toLowerCase().trim();
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  
  // Exact name matches
  icons.forEach(icon => {
    if (icon.name.toLowerCase() === normalizedQuery) {
      results.push({ icon, relevanceScore: 100, matchType: 'exact' });
      seen.add(icon.id);
    }
  });
  
  // Keyword matches
  const matchedIcons = iconSearchIndex.get(normalizedQuery) || [];
  matchedIcons.forEach(icon => {
    if (!seen.has(icon.id)) {
      results.push({ icon, relevanceScore: 80, matchType: 'keyword' });
      seen.add(icon.id);
    }
  });
  
  // Partial matches
  icons.forEach(icon => {
    if (!seen.has(icon.id)) {
      const nameMatch = icon.name.toLowerCase().includes(normalizedQuery);
      const keywordMatch = icon.keywords.some(k => k.toLowerCase().includes(normalizedQuery));
      
      if (nameMatch || keywordMatch) {
        results.push({ icon, relevanceScore: 50, matchType: 'partial' });
        seen.add(icon.id);
      }
    }
  });
  
  // Apply filters
  let filtered = results;
  
  if (options.category) {
    filtered = filtered.filter(r => r.icon.category === options.category);
  }
  
  if (options.storageType && options.storageType !== 'all') {
    filtered = filtered.filter(r => r.icon.storageType === options.storageType);
  }
  
  // Sort by relevance
  filtered.sort((a, b) => b.relevanceScore - a.relevanceScore);
  
  // Apply limit
  if (options.limit) {
    filtered = filtered.slice(0, options.limit);
  }
  
  return filtered;
}
```

---

### 3.5 REST API

#### Endpoints

**GET /api/v1/icons/search**

```typescript
// app/api/v1/icons/search/route.ts

import { searchIcons } from '@/lib/icon-search';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q');
  
  if (!query) {
    return NextResponse.json({ error: 'Query parameter required' }, { status: 400 });
  }
  
  const results = searchIcons(query, {
    category: searchParams.get('category') || undefined,
    storageType: (searchParams.get('storageType') as any) || 'all',
    limit: parseInt(searchParams.get('limit') || '20')
  });
  
  return NextResponse.json({
    query,
    results: results.map(r => r.icon),
    totalResults: results.length
  });
}
```

**GET /api/v1/icons/:id**

```typescript
// app/api/v1/icons/[id]/route.ts

import { icons } from '@/lib/icon-data';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const icon = icons.find(i => i.id === params.id);
  
  if (!icon) {
    return NextResponse.json({ error: 'Icon not found' }, { status: 404 });
  }
  
  return NextResponse.json(icon);
}
```

**GET /api/v1/categories**

```typescript
// app/api/v1/categories/route.ts

import { categories, icons } from '@/lib/icon-data';
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    categories,
    totalIcons: icons.length
  });
}
```

#### Authentication

- **API Key**: Not required for initial version (public access)
- **Rate Limiting**: Consider adding in future if needed

#### Error Responses

```typescript
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}
```

---

---

### 3.6 Web Interface (Manual Search)

#### Pages Structure

**Homepage** (`/`)
- Hero section with search bar
- Featured icon categories
- Popular icons grid
- Quick integration guide
- Storage type badges (hosted vs. referenced)

**Search Page** (`/search`)
- Persistent search bar
- Real-time search results
- Category filters sidebar
- Storage type filter
- Grid view with icon preview
- Click to copy D2 syntax
- Icon detail modal with:
  - Icon preview
  - Copy URL button
  - Copy D2 syntax button
  - Attribution info and license
  - Source link
  - Storage type indicator

**Browse by Category** (`/categories`)
- Category cards with icon count
- Category landing pages with filtered results

**API Documentation** (`/docs`)
- Interactive API explorer
- Code examples (cURL, JavaScript, Python)
- Hosted vs. referenced URL explanation

#### D2 Integration Example

```d2
# Hosted icon (local)
database.icon: https://icons.aidiagrammaker.com/icons/custom-aws-rds.svg

# Referenced icon (external CDN)
userService.icon: https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/user.svg
```

---

## 4. Technical Architecture

### 4.1 Technology Stack

#### Frontend (Next.js 15 App Router)
- **Framework**: Next.js 15 with App Router
- **UI**: Shadcn UI + Tailwind CSS (consistent with main app)
- **State**: React 19 with URL state management via `nuqs`
- **Search UX**: Client-side search with instant results

#### Backend (Next.js API Routes)
- **API Routes**: Next.js 15 API routes with route handlers
- **Data Storage**: JSON files (icons.json, categories.json)
- **In-Memory Index**: Fast keyword search index built at startup
- **Static Files**: Hosted SVGs served from public directory

#### Icon Storage
- **Hosted SVGs**: `public/icons/` directory served as static files
- **Referenced SVGs**: External CDN URLs stored in JSON
- **Icon URLs**: 
  - Hosted: `https://icons.aidiagrammaker.com/icons/{icon-id}.svg`
  - Referenced: Direct external URLs (e.g., `https://cdn.jsdelivr.net/npm/...`)

### 4.2 Data Structure (JSON Files)

**icons.json** - Main icon index:

```json
[
  {
    "id": "lucide-database",
    "name": "Database",
    "keywords": ["database", "db", "storage", "sql", "data", "persistence"],
    "category": "database",
    "source": "Lucide Icons",
    "sourceUrl": "https://lucide.dev/icons/database",
    "license": "MIT",
    "storageType": "referenced",
    "url": "https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/database.svg"
  },
  {
    "id": "custom-aws-rds",
    "name": "AWS RDS Database",
    "keywords": ["aws", "rds", "database", "cloud", "managed", "postgres", "mysql"],
    "category": "cloud",
    "source": "AI Diagram Maker Custom",
    "license": "Proprietary",
    "storageType": "hosted",
    "url": "https://icons.aidiagrammaker.com/icons/custom-aws-rds.svg"
  }
]
```

**categories.json** - Category index:

```json
[
  { "name": "database", "count": 245 },
  { "name": "server", "count": 189 },
  { "name": "cloud", "count": 312 },
  { "name": "user", "count": 156 },
  { "name": "brand", "count": 2900 }
]
```

### 4.3 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     User Facing Layer                        │
├─────────────────────────────────────────────────────────────┤
│  Web UI (Next.js)  │  REST API  │  Static File Server       │
└──────┬──────────────┴─────┬──────┴────────┬─────────────────┘
       │                    │               │
       │                    │               │
┌──────▼────────────────────▼───────────────▼─────────────────┐
│                     Data Layer                               │
├─────────────────────────────────────────────────────────────┤
│  JSON Files        │  In-Memory Index  │  public/icons/     │
│  (icons.json)      │  (Keyword Search) │  (Hosted SVGs)     │
└─────────────────────────────────────────────────────────────┘
       │
       │
┌──────▼──────────────────────────────────────────────────────┐
│                  External Sources                             │
├─────────────────────────────────────────────────────────────┤
│  jsdelivr CDN  │  icons.terrastruct.com  │  Google Fonts    │
│  (Lucide, etc) │  (Terrastruct icons)    │  (Material)      │
└─────────────────────────────────────────────────────────────┘
```

### 4.4 Search Implementation

**In-Memory Keyword Index**:

The search index is built at application startup from the JSON file:

```typescript
// lib/icon-data.ts

// Map: keyword -> Icon[]
const iconSearchIndex = new Map<string, Icon[]>();

// Build index
icons.forEach(icon => {
  // Index by all keywords
  icon.keywords.forEach(keyword => {
    const normalized = keyword.toLowerCase();
    if (!iconSearchIndex.has(normalized)) {
      iconSearchIndex.set(normalized, []);
    }
    iconSearchIndex.get(normalized)!.push(icon);
  });
  
  // Index by name
  const normalizedName = icon.name.toLowerCase();
  if (!iconSearchIndex.has(normalizedName)) {
    iconSearchIndex.set(normalizedName, []);
  }
  iconSearchIndex.get(normalizedName)!.push(icon);
});
```

**No Caching Needed**: All data is in-memory for instant search results

---

## 5. Integration with AI Diagram Maker

### 5.1 Auto-Icon Insertion Flow

```
User Request → AI Diagram Generator → Extract Node Types
                        ↓
              Icon Search API (for each node)
                        ↓
              Select Best Match (hosted or referenced)
                        ↓
              Generate D2 with icon URLs
                        ↓
              D2 Compiler → Fetch Icons (from our CDN/proxy)
                        ↓
              Rendered Diagram with Icons
```

### 5.2 D2 Language Instructions Update

Add to `src/config/d2-language-instructions.ts`:

```markdown
## Icon Integration

D2 supports adding icons to nodes using the icon property. Use icons from icons.aidiagrammaker.com 
to enhance visual clarity.

### Icon Property Syntax

\`\`\`d2
# Hosted icon
database.icon: https://icons.aidiagrammaker.com/icons/custom-aws-rds.svg

# Referenced external icon
server.icon: https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/server.svg

# Multiple nodes with icons
server: Web Server {
  icon: https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/server.svg
}
database: PostgreSQL {
  icon: https://icons.aidiagrammaker.com/icons/database-postgres.svg
  shape: cylinder
}
\`\`\`

### Icon Selection Guidelines

- **Database/Storage**: Use database, cylinder, or storage icons
- **Services/APIs**: Use server, cloud, or hexagon icons
- **Users/Actors**: Use person or user icons
- **External Systems**: Use cloud or package icons
- **Message Queues**: Use queue icons
- **Networks**: Use network or globe icons
- **Cloud Providers**: Use AWS, Azure, GCP branded icons

### Automatic Icon Selection

When generating diagrams, automatically suggest icons based on node context:
- Node name contains "database", "db", "postgres", "mysql" → database icon
- Node name contains "user", "customer", "admin" → user/person icon
- Node name contains "api", "service", "server" → server icon
- Node name contains "queue", "kafka", "rabbitmq" → queue icon
- Node name contains "aws", "s3", "lambda" → appropriate AWS icon
\`\`\`
```

### 5.3 API Client Integration

**New service**: `src/lib/icon-service.ts`

```typescript
export class IconService {
  private baseUrl = 'https://icons.aidiagrammaker.com/api/v1';
  private cache = new Map<string, any>();
  
  async searchIcons(query: string, options?: SearchOptions): Promise<any> {
    const cacheKey = `${query}-${JSON.stringify(options)}`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }
    
    const params = new URLSearchParams({
      q: query,
      limit: String(options?.limit || 20),
      ...options
    });
    
    const response = await fetch(`${this.baseUrl}/icons/search?${params}`);
    
    const result = await response.json();
    this.cache.set(cacheKey, result);
    
    return result;
  }
  
  async getIconUrl(query: string, preferHosted = false): Promise<string | null> {
    const results = await this.searchIcons(query, { 
      limit: 5,
      storageType: preferHosted ? 'hosted' : 'all'
    });
    
    if (results.results.length === 0) return null;
    
    // Return the best match
    return results.results[0].url;
  }
  
  async suggestIconForNode(
    nodeName: string, 
    nodeType?: string,
    context?: string
  ): Promise<string | null> {
    // Smart suggestion logic
    const query = this.extractIconQuery(nodeName, nodeType, context);
    return this.getIconUrl(query);
  }
  
  private extractIconQuery(
    nodeName: string, 
    nodeType?: string,
    context?: string
  ): string {
    // Extract meaningful keywords from node names
    // e.g., "userDatabase" → "database", "authService" → "service"
    
    const keywords = [
      ...this.extractFromCamelCase(nodeName),
      nodeType,
      ...this.extractFromContext(context)
    ].filter(Boolean);
    
    return keywords.join(' ');
  }
  
  private extractFromCamelCase(name: string): string[] {
    // "userDatabase" → ["user", "database"]
    return name.split(/(?=[A-Z])/).map(s => s.toLowerCase());
  }
  
  private extractFromContext(context?: string): string[] {
    if (!context) return [];
    
    const contextKeywords: Record<string, string[]> = {
      'storage': ['database', 'data'],
      'compute': ['server', 'service'],
      'authentication': ['user', 'security', 'lock'],
      // ... more mappings
    };
    
    return contextKeywords[context] || [];
  }
}
```

---

## 6. MCP Integration (V2 - Post-Launch)

### MCP Server Specification

**Tool: search_icons**

```json
{
  "name": "search_icons",
  "description": "Search for diagram icons by keyword, category, or context",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Search query (e.g., 'database', 'user', 'cloud service')"
      },
      "category": {
        "type": "string",
        "description": "Filter by category (optional)"
      },
      "storageType": {
        "type": "string",
        "enum": ["hosted", "referenced", "all"],
        "description": "Filter by storage type"
      },
      "limit": {
        "type": "number",
        "default": 5
      }
    },
    "required": ["query"]
  }
}
```

**Tool: get_icon_url**

```json
{
  "name": "get_icon_url",
  "description": "Get the URL for a specific icon by ID",
  "inputSchema": {
    "type": "object",
    "properties": {
      "iconId": {
        "type": "string",
        "description": "Icon identifier"
      }
    },
    "required": ["iconId"]
  }
}
```

---

## 7. Non-Functional Requirements

### Performance

- **Search Response Time**: <10ms (in-memory search)
- **Static File Delivery**: <50ms p95 for hosted SVGs
- **External URL Response**: Depends on external CDN (typically <100ms)
- **Uptime**: 99.9% availability
- **Concurrent Users**: Support 1,000+ simultaneous searches (no database bottleneck)

### Security

- **Input Validation**: Sanitize all search queries
- **SVG Sanitization**: Strip malicious scripts from hosted SVGs during import
- **CORS**: Restrict to aidiagrammaker.com domains (if needed)
- **Static Files**: Read-only access to public icons directory

### Scalability

- **In-Memory Search**: Lightning-fast, no database queries
- **Static Files**: Vercel's global CDN for hosted icons
- **Stateless API**: Horizontally scalable Next.js API routes
- **JSON Data**: Small footprint (~5-10MB for 10,000 icons)

### Compliance

- **Licensing**: Track and display icon source licenses
- **Attribution**: Required attribution links for open-source icons
- **GDPR**: No personal data stored (anonymous API usage)
- **Third-Party Terms**: Respect terms of service for referenced icons

---

## 8. Launch Plan

### Phase 1: MVP (Weeks 1-2)

- Set up Next.js 15 project with Shadcn UI
- Build import scripts for Lucide + Heroicons
- Import 5,000 icons to JSON file (mix of hosted and referenced)
- Build in-memory search index
- Build REST API (search, get icon, categories)
- Create web interface with search and browse
- Deploy to icons.aidiagrammaker.com subdomain

### Phase 2: Integration (Weeks 3-4)

- Integrate IconService into AI Diagram Maker
- Update D2 language instructions with icon guidelines
- Implement auto-icon suggestion in diagram generation
- Add icon preview in diagram editor UI

### Phase 3: Expansion (Weeks 5-8)

- Import additional icon libraries (Material, Simple Icons)
- Build API documentation portal
- Launch public beta

### Phase 4: Enhancement (Post-Launch)

- MCP server implementation
- Custom icon upload and management
- Advanced search with AI embeddings

---

## 9. Success Criteria

### Launch Metrics (3 Months)

- **Icon Library**: 5,000+ icons across 20+ categories
- **Storage Mix**: 70% referenced, 30% hosted
- **Search Quality**: 85%+ of searches return relevant results in top 3
- **Integration**: 70%+ of AI-generated diagrams include icons
- **Performance**: <10ms in-memory search response time

### Long-term Goals (12 Months)

- **Icon Library**: 10,000+ icons with custom additions
- **API Usage**: 10,000+ API requests/day
- **User Engagement**: 1,000+ monthly active users on web interface
- **Icon Hosting**: Host 50% of most-used icons locally

---

## 10. Open Questions & Future Considerations

### Technical Decisions

1. **Icon format variations**: Should we support PNG fallbacks for older browsers?
2. **Vector optimization**: Implement SVGO optimization during import for hosted icons?
3. **Referenced icon reliability**: Monitor uptime of external CDNs and migrate critical icons to hosted?

### Product Features

1. **Icon sets**: Create curated icon collections for specific use cases (AWS architecture, microservices, etc.)?
2. **User uploads**: Allow users to upload custom icons (would require database)?
3. **Icon versioning**: Track icon updates from third-party sources?

### Business Model

1. **Keep it simple**: Free for all users initially
2. **Premium features** (future): Custom icon hosting, private icon collections
3. **Enterprise offering** (future): Custom icon libraries, dedicated support

---

## Appendix

### A. Competitive Analysis

| Feature | icons.terrastruct.com | icons.aidiagrammaker.com |
|---------|----------------------|--------------------------|
| Icon Count | ~500 curated | 5,000-10,000 target |
| Search API | ❌ None | ✅ REST + future MCP |
| Web Search | ✅ Browse only | ✅ Smart keyword search |
| D2 Integration | ✅ Native support | ✅ Native + AI-suggested |
| Storage Strategy | ✅ Hosted | ✅ Hybrid (hosted + referenced) |
| Data Storage | Unknown | ✅ JSON files (simple, fast) |
| Documentation | ✅ Basic | ✅ Interactive API docs |

### B. Initial Icon Categories

1. **Essentials** (500+): database, server, user, network, cloud, storage
2. **Development** (1,000+): programming languages, tools, frameworks
3. **Cloud Services** (500+): AWS, Azure, GCP, providers
4. **Networking** (300+): routers, switches, protocols
5. **Business** (400+): analytics, charts, documents, communication
6. **Security** (200+): locks, shields, authentication
7. **Data** (300+): databases, warehouses, pipelines
8. **Devices** (300+): desktop, mobile, IoT, servers
9. **Social** (200+): social platforms, communication
10. **Brands** (2,000+): company logos, tech brands

### C. Technology References

- **D2 Documentation**: https://d2lang.com/tour/icons/
- **Lucide Icons**: https://lucide.dev/
- **Heroicons**: https://heroicons.com/
- **Simple Icons**: https://simpleicons.org/
- **Material Design Icons**: https://materialdesignicons.com/
- **MCP Protocol**: https://modelcontextprotocol.io/
- **jsdelivr CDN**: https://www.jsdelivr.com/

### D. Storage Type Decision Matrix

| Factor | Hosted | Referenced |
|--------|--------|------------|
| **Storage Cost** | Higher (pay per GB) | Lower (metadata only) |
| **Bandwidth Cost** | Higher (serve from our CDN) | Lower (external CDN) |
| **Customization** | ✅ Full control (colors, sizes) | ❌ Limited or none |
| **Reliability** | ✅ We control availability | ⚠️ Depends on third-party |
| **Update Control** | ✅ We manage versions | ⚠️ External updates |
| **Performance** | ✅ Optimized edge delivery | ⚠️ Additional DNS lookup |
| **Attribution** | ✅ Easy to manage | ✅ Link to original |

**Recommendation**: Start with 70% referenced, migrate popular icons to hosted based on usage data.

---

## Document Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-01-31 | Raja | Initial PRD with hybrid storage strategy and batch import pipeline |
| 1.1 | 2026-01-31 | Raja | Simplified: No database, minimal metadata, JSON-based storage, in-memory search |
