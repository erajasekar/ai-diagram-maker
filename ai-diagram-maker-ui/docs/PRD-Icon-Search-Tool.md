# Product Requirements Document: Icon Search Tool
## icons.aidiagrammaker.com

**Version**: 1.0  
**Date**: January 31, 2026  
**Status**: Planning Phase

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
- **API Performance**: <100ms p95 search response time
- **User Satisfaction**: Manual search finds relevant icon within 3 queries 85%+ of the time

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
- **Locally Hosted Icons**: Custom icons, frequently used icons, modified variants
  - Stored in database + file system
  - Served from our CDN at `https://icons.aidiagrammaker.com/cdn/{icon-id}.svg`
  - Full control over availability and customization
  
- **Third-Party Referenced Icons**: Open-source library icons
  - Metadata stored in our database for search
  - SVG content referenced via external CDN URLs
  - Examples: jsdelivr CDN for Lucide/Heroicons, icons.terrastruct.com
  - Reduces storage costs and bandwidth for rarely used icons

**Storage Decision Logic**:
```typescript
enum IconStorageType {
  HOSTED = 'hosted',      // We host the SVG
  REFERENCED = 'referenced' // External URL reference
}

// Decision criteria for storage type
function determineStorageType(icon: IconSource): IconStorageType {
  if (icon.isCustom) return IconStorageType.HOSTED;
  if (icon.usageCount > 100) return IconStorageType.HOSTED; // Popular icons
  if (icon.requiresCustomization) return IconStorageType.HOSTED;
  return IconStorageType.REFERENCED; // Default for third-party
}
```

**Benefits of Hybrid Approach**:
- **Cost Efficiency**: Don't duplicate storage for 10,000+ rarely used icons
- **Reliability**: Host critical/popular icons ourselves
- **Flexibility**: Can migrate icons from referenced → hosted as they gain popularity
- **Customization**: Full control over hosted icons for color/size variants
- **Updates**: Third-party icons auto-update at source (or can be frozen if needed)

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

#### Icon Metadata Schema

```typescript
interface Icon {
  id: string;                    // Unique identifier (e.g., "lucide-database")
  name: string;                  // Display name ("Database")
  slug: string;                  // URL-friendly name ("database")
  aliases: string[];             // Synonyms for search (["db", "storage", "sql"])
  
  category: string;              // Primary category ("database")
  subcategories: string[];       // Additional categorization (["storage", "backend"])
  tags: string[];                // Searchable keywords (["data", "persistence", "rdbms"])
  
  source: string;                // Attribution (e.g., "Lucide Icons")
  sourceUrl?: string;            // Original source URL
  license: string;               // License identifier (e.g., "MIT")
  
  storageType: 'hosted' | 'referenced';  // Storage strategy
  svgData?: string;              // SVG markup (only if hosted)
  externalUrl?: string;          // External CDN URL (if referenced)
  cdnUrl: string;                // Our URL (proxy or direct)
  
  // Variants (only for hosted icons)
  variants?: {
    primary?: string;
    secondary?: string;
    grayscale?: string;
  };
  
  // Analytics
  popularity: number;            // Calculated score
  usageCount: number;            // Times used in diagrams
  searchCount: number;           // Times found via search
  
  // Metadata
  viewBox?: string;              // SVG viewBox for proper scaling
  defaultSize?: number;          // Recommended size in pixels
  colorizable: boolean;          // Can colors be customized?
  
  createdAt: Date;
  updatedAt: Date;
}
```

**Example Icon Records**:

```typescript
// Hosted custom icon
{
  id: "custom-aws-rds",
  name: "AWS RDS Database",
  slug: "aws-rds-database",
  aliases: ["rds", "aws database", "relational database service"],
  category: "cloud",
  subcategories: ["aws", "database"],
  tags: ["amazon", "cloud database", "managed database", "postgres", "mysql"],
  source: "AI Diagram Maker Custom",
  license: "Proprietary",
  storageType: "hosted",
  svgData: "<svg>...</svg>",
  cdnUrl: "https://icons.aidiagrammaker.com/cdn/custom-aws-rds.svg",
  colorizable: true,
  variants: {
    primary: "https://icons.aidiagrammaker.com/cdn/custom-aws-rds-primary.svg",
    secondary: "https://icons.aidiagrammaker.com/cdn/custom-aws-rds-secondary.svg"
  }
}

// Referenced third-party icon
{
  id: "lucide-database",
  name: "Database",
  slug: "database",
  aliases: ["db", "storage", "sql", "data store"],
  category: "database",
  subcategories: ["storage", "backend"],
  tags: ["data", "persistence", "rdbms", "server"],
  source: "Lucide Icons",
  sourceUrl: "https://lucide.dev/icons/database",
  license: "MIT",
  storageType: "referenced",
  externalUrl: "https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/database.svg",
  cdnUrl: "https://icons.aidiagrammaker.com/proxy/lucide-database.svg",
  colorizable: true
}
```

---

### 3.2 Batch Icon Import Pipeline

#### Architecture Overview

```
Third-Party Sources → Import Scripts → Metadata Generator → Database → CDN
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
│   ├── database-uploader.ts  # Bulk database operations
│   └── cdn-uploader.ts       # Upload to CDN/storage
├── config/
│   ├── category-mappings.ts  # Category mapping rules
│   └── tag-templates.ts      # Tag generation templates
└── data/
    ├── manual-overrides.json # Manual corrections
    └── import-logs/          # Import history logs
```

#### Step 1: Source Data Acquisition

**Method A: NPM Package Import** (Lucide, Heroicons)

```typescript
// scripts/icon-import/import-lucide.ts

import { promises as fs } from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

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
    const svgPath = path.join(lucideIconsPath, filename);
    const svgContent = await fs.readFile(svgPath, 'utf-8');
    
    // Extract name from filename: "database.svg" -> "database"
    const name = filename.replace('.svg', '');
    
    // Generate external URL (jsdelivr CDN)
    const externalUrl = `https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/${filename}`;
    
    icons.push({
      filename,
      name: toTitleCase(name.replace(/-/g, ' ')),
      slug: name,
      svgContent,
      externalUrl,
      source: 'Lucide Icons',
      sourceUrl: `https://lucide.dev/icons/${name}`,
      license: 'MIT',
      storageType: 'referenced'
    });
  }
  
  // Step 2: Generate metadata
  await generateMetadataForIcons(icons);
  
  // Step 3: Upload to database
  await bulkUploadIcons(icons);
  
  console.log(`✓ Imported ${icons.length} Lucide icons`);
}

interface IconImportData {
  filename: string;
  name: string;
  slug: string;
  svgContent: string;
  externalUrl: string;
  source: string;
  sourceUrl: string;
  license: string;
  storageType: 'hosted' | 'referenced';
  
  // Generated by metadata generator
  aliases?: string[];
  category?: string;
  subcategories?: string[];
  tags?: string[];
  viewBox?: string;
  colorizable?: boolean;
}
```

**Method B: GitHub Repository Scraping** (Terrastruct, others)

```typescript
// scripts/icon-import/import-terrastruct.ts

import { Octokit } from '@octokit/rest';

async function importTerrastructIcons() {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  
  // Clone or download icon repository
  const repo = 'terrastruct/icons';
  const path = 'icons';
  
  const { data: files } = await octokit.rest.repos.getContent({
    owner: 'terrastruct',
    repo: 'icons',
    path: 'icons'
  });
  
  const icons: IconImportData[] = [];
  
  for (const file of files) {
    if (file.type === 'file' && file.name.endsWith('.svg')) {
      // Download SVG content
      const { data: content } = await octokit.rest.repos.getContent({
        owner: 'terrastruct',
        repo: 'icons',
        path: file.path
      });
      
      const svgContent = Buffer.from(content.content, 'base64').toString();
      
      icons.push({
        filename: file.name,
        name: toTitleCase(file.name.replace('.svg', '').replace(/-/g, ' ')),
        slug: file.name.replace('.svg', ''),
        svgContent,
        externalUrl: `https://icons.terrastruct.com/${file.name}`,
        source: 'Terrastruct Icons',
        sourceUrl: 'https://icons.terrastruct.com',
        license: 'Free Use',
        storageType: 'referenced'
      });
    }
  }
  
  await generateMetadataForIcons(icons);
  await bulkUploadIcons(icons);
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
    const externalUrl = `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${slug}.svg`;
    
    icons.push({
      filename: `${slug}.svg`,
      name: icon.title,
      slug: slug,
      svgContent: icon.svg, // Simple Icons package includes SVG
      externalUrl,
      source: 'Simple Icons',
      sourceUrl: `https://simpleicons.org/?q=${slug}`,
      license: 'CC0',
      storageType: 'referenced',
      // Simple Icons includes color info
      defaultColor: icon.hex,
      category: 'brand' // All Simple Icons are brands
    });
  }
  
  await generateMetadataForIcons(icons);
  await bulkUploadIcons(icons);
}
```

#### Step 2: AI-Powered Metadata Generation

```typescript
// scripts/icon-import/lib/metadata-generator.ts

import { OpenAI } from 'openai';

interface MetadataGenerationInput {
  name: string;
  slug: string;
  source: string;
  svgContent: string;
  existingCategory?: string;
}

interface GeneratedMetadata {
  aliases: string[];
  category: string;
  subcategories: string[];
  tags: string[];
  description: string;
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
Filename: ${input.slug}

Analyze this icon and generate:
1. Aliases: Alternative names or synonyms (3-7 words)
2. Primary category: One of [database, server, cloud, user, network, security, data, business, device, development]
3. Subcategories: 2-4 more specific categorizations
4. Tags: 5-10 searchable keywords that users might use to find this icon
5. Description: One sentence describing when to use this icon

Respond in JSON format:
{
  "aliases": ["..."],
  "category": "...",
  "subcategories": ["..."],
  "tags": ["..."],
  "description": "..."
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
  private rules: CategoryRule[];
  private synonymDictionary: Record<string, string[]>;
  
  constructor() {
    this.rules = loadCategoryRules();
    this.synonymDictionary = loadSynonymDictionary();
  }
  
  generateMetadata(input: MetadataGenerationInput): GeneratedMetadata {
    const name = input.name.toLowerCase();
    const slug = input.slug.toLowerCase();
    
    // Rule-based category detection
    const category = this.detectCategory(name, slug);
    
    // Generate aliases from name variations
    const aliases = this.generateAliases(name, slug);
    
    // Generate tags from category and name
    const tags = this.generateTags(name, slug, category);
    
    // Subcategories from rules
    const subcategories = this.detectSubcategories(name, slug, category);
    
    return {
      aliases,
      category,
      subcategories,
      tags,
      description: `${input.name} icon for use in diagrams`
    };
  }
  
  private detectCategory(name: string, slug: string): string {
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
      data: [/data|analytics|warehouse|pipeline|etl/i]
    };
    
    for (const [category, regexes] of Object.entries(patterns)) {
      if (regexes.some(regex => regex.test(name) || regex.test(slug))) {
        return category;
      }
    }
    
    return 'general';
  }
  
  private generateAliases(name: string, slug: string): string[] {
    const aliases = new Set<string>();
    
    // Add slug variations
    aliases.add(slug);
    aliases.add(slug.replace(/-/g, ' '));
    
    // Add name variations
    const words = name.split(' ');
    if (words.length > 1) {
      // Acronym
      aliases.add(words.map(w => w[0]).join('').toLowerCase());
      // First word only
      aliases.add(words[0].toLowerCase());
    }
    
    // Lookup synonyms
    const synonyms = this.synonymDictionary[slug] || [];
    synonyms.forEach(s => aliases.add(s));
    
    // Remove the main name itself
    aliases.delete(name.toLowerCase());
    
    return Array.from(aliases).slice(0, 7);
  }
  
  private generateTags(name: string, slug: string, category: string): string[] {
    const tags = new Set<string>();
    
    // Add category
    tags.add(category);
    
    // Add words from name
    name.split(' ').forEach(word => {
      if (word.length > 2) tags.add(word.toLowerCase());
    });
    
    // Add words from slug
    slug.split('-').forEach(word => {
      if (word.length > 2) tags.add(word);
    });
    
    // Add category-related tags
    const categoryTags: Record<string, string[]> = {
      database: ['data', 'storage', 'persistence', 'backend'],
      server: ['compute', 'backend', 'infrastructure', 'hosting'],
      cloud: ['saas', 'paas', 'infrastructure', 'remote'],
      // ... more mappings
    };
    
    const relatedTags = categoryTags[category] || [];
    relatedTags.forEach(tag => tags.add(tag));
    
    return Array.from(tags).slice(0, 10);
  }
  
  private detectSubcategories(name: string, slug: string, category: string): string[] {
    // Context-specific subcategories
    const subcategories: string[] = [category];
    
    // Add source-based subcategories
    if (slug.includes('aws')) subcategories.push('aws', 'cloud');
    if (slug.includes('azure')) subcategories.push('azure', 'cloud');
    if (slug.includes('gcp') || slug.includes('google')) subcategories.push('gcp', 'cloud');
    
    return subcategories.filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
  }
}
```

**Manual Override File** (`data/manual-overrides.json`):

```json
{
  "database": {
    "aliases": ["db", "data store", "sql", "rdbms", "storage"],
    "category": "database",
    "subcategories": ["storage", "backend", "data"],
    "tags": ["persistence", "data", "sql", "relational", "server"],
    "description": "Database or data storage system icon"
  },
  "aws-rds": {
    "aliases": ["rds", "aws database", "relational database service"],
    "category": "cloud",
    "subcategories": ["aws", "database", "managed"],
    "tags": ["amazon", "cloud", "postgres", "mysql", "aurora"],
    "description": "AWS RDS managed database service"
  }
}
```

#### Step 3: SVG Processing

```typescript
// scripts/icon-import/lib/icon-processor.ts

import { optimize } from 'svgo';
import * as cheerio from 'cheerio';

export class IconProcessor {
  extractViewBox(svgContent: string): string | undefined {
    const $ = cheerio.load(svgContent, { xmlMode: true });
    return $('svg').attr('viewBox');
  }
  
  isColorizable(svgContent: string): boolean {
    // Check if SVG uses fill/stroke attributes that can be customized
    const $ = cheerio.load(svgContent, { xmlMode: true });
    const fills = $('[fill]').length;
    const strokes = $('[stroke]').length;
    return fills > 0 || strokes > 0;
  }
  
  optimizeSvg(svgContent: string): string {
    const result = optimize(svgContent, {
      plugins: [
        'removeDoctype',
        'removeXMLProcInst',
        'removeComments',
        'removeMetadata',
        'removeEditorsNSData',
        'cleanupAttrs',
        'mergeStyles',
        'inlineStyles',
        'minifyStyles',
        'cleanupIds',
        'removeUselessDefs',
        'cleanupNumericValues',
        'convertColors',
        'removeUnknownsAndDefaults',
        'removeNonInheritableGroupAttrs',
        'removeUselessStrokeAndFill',
        'removeViewBox',
        'cleanupEnableBackground',
        'removeHiddenElems',
        'removeEmptyText',
        'convertShapeToPath',
        'convertEllipseToCircle',
        'moveElemsAttrsToGroup',
        'moveGroupAttrsToElems',
        'collapseGroups',
        'convertPathData',
        'convertTransform',
        'removeEmptyAttrs',
        'removeEmptyContainers',
        'mergePaths',
        'removeUnusedNS',
        'sortDefsChildren',
        'removeTitle',
        'removeDesc'
      ]
    });
    
    return result.data;
  }
  
  sanitizeSvg(svgContent: string): string {
    // Remove potentially malicious content
    const $ = cheerio.load(svgContent, { xmlMode: true });
    
    // Remove script tags
    $('script').remove();
    
    // Remove event handlers
    $('[onclick], [onload], [onerror]').removeAttr('onclick onload onerror');
    
    // Remove external references
    $('[href^="javascript:"]').remove();
    
    return $.xml();
  }
}
```

#### Step 4: Database Upload

```typescript
// scripts/icon-import/lib/database-uploader.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function bulkUploadIcons(icons: IconImportData[]) {
  console.log(`Uploading ${icons.length} icons to database...`);
  
  // Use Prisma transaction for bulk insert
  const batchSize = 100;
  
  for (let i = 0; i < icons.length; i += batchSize) {
    const batch = icons.slice(i, i + batchSize);
    
    await prisma.$transaction(
      batch.map(icon => 
        prisma.icon.upsert({
          where: { id: icon.id || `${icon.source}-${icon.slug}` },
          update: {
            name: icon.name,
            aliases: icon.aliases || [],
            category: icon.category || 'general',
            subcategories: icon.subcategories || [],
            tags: icon.tags || [],
            source: icon.source,
            sourceUrl: icon.sourceUrl,
            license: icon.license,
            storageType: icon.storageType,
            svgData: icon.storageType === 'hosted' ? icon.svgContent : null,
            externalUrl: icon.storageType === 'referenced' ? icon.externalUrl : null,
            cdnUrl: icon.cdnUrl,
            viewBox: icon.viewBox,
            colorizable: icon.colorizable || false,
            updatedAt: new Date()
          },
          create: {
            id: icon.id || `${icon.source}-${icon.slug}`,
            name: icon.name,
            slug: icon.slug,
            aliases: icon.aliases || [],
            category: icon.category || 'general',
            subcategories: icon.subcategories || [],
            tags: icon.tags || [],
            source: icon.source,
            sourceUrl: icon.sourceUrl,
            license: icon.license,
            storageType: icon.storageType,
            svgData: icon.storageType === 'hosted' ? icon.svgContent : null,
            externalUrl: icon.storageType === 'referenced' ? icon.externalUrl : null,
            cdnUrl: icon.cdnUrl || generateCdnUrl(icon),
            viewBox: icon.viewBox,
            colorizable: icon.colorizable || false,
            popularity: 0,
            usageCount: 0
          }
        })
      )
    );
    
    console.log(`✓ Uploaded batch ${i / batchSize + 1}/${Math.ceil(icons.length / batchSize)}`);
  }
  
  console.log('✓ All icons uploaded successfully');
}

function generateCdnUrl(icon: IconImportData): string {
  if (icon.storageType === 'referenced') {
    // Proxy URL through our CDN
    return `https://icons.aidiagrammaker.com/proxy/${icon.slug}.svg`;
  } else {
    // Direct hosted URL
    return `https://icons.aidiagrammaker.com/cdn/${icon.slug}.svg`;
  }
}
```

#### Step 5: CDN Deployment (Hosted Icons Only)

```typescript
// scripts/icon-import/lib/cdn-uploader.ts

import { put } from '@vercel/blob';
import { writeFileSync } from 'fs';

export async function uploadToCDN(icons: IconImportData[]) {
  const hostedIcons = icons.filter(icon => icon.storageType === 'hosted');
  
  console.log(`Uploading ${hostedIcons.length} hosted icons to CDN...`);
  
  for (const icon of hostedIcons) {
    // Upload to Vercel Blob Storage
    const blob = await put(`icons/${icon.slug}.svg`, icon.svgContent, {
      access: 'public',
      contentType: 'image/svg+xml',
      cacheControlMaxAge: 31536000 // 1 year
    });
    
    console.log(`✓ Uploaded ${icon.slug} to ${blob.url}`);
    
    // Also save locally for backup
    writeFileSync(`public/cdn/${icon.slug}.svg`, icon.svgContent);
  }
  
  console.log('✓ CDN upload complete');
}
```

#### Complete Import Orchestrator

```typescript
// scripts/icon-import/import-all.ts

import { importLucideIcons } from './import-lucide';
import { importHeroicons } from './import-heroicons';
import { importSimpleIcons } from './import-simple-icons';
import { importTerrastructIcons } from './import-terrastruct';

async function importAllIcons() {
  console.log('=== Starting Icon Import Pipeline ===\n');
  
  const startTime = Date.now();
  
  try {
    // Import from each source
    await importLucideIcons();
    await importHeroicons();
    await importSimpleIcons();
    await importTerrastructIcons();
    
    // Generate summary report
    const stats = await generateImportStats();
    
    console.log('\n=== Import Summary ===');
    console.log(`Total icons: ${stats.totalIcons}`);
    console.log(`Hosted: ${stats.hostedIcons}`);
    console.log(`Referenced: ${stats.referencedIcons}`);
    console.log(`Categories: ${stats.categories.join(', ')}`);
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

### 3.3 Icon URL Proxy Service

For referenced icons, implement a proxy endpoint to provide consistent URLs and caching:

```typescript
// app/api/v1/proxy/[...icon]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { redis } from '@/lib/redis';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { icon: string[] } }
) {
  const iconSlug = params.icon.join('/').replace('.svg', '');
  
  // Get icon metadata
  const icon = await prisma.icon.findUnique({
    where: { slug: iconSlug }
  });
  
  if (!icon || icon.storageType !== 'referenced') {
    return NextResponse.json({ error: 'Icon not found' }, { status: 404 });
  }
  
  // Check cache
  const cacheKey = `proxy:${iconSlug}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return new NextResponse(cached, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
  }
  
  // Fetch from external URL
  const response = await fetch(icon.externalUrl!);
  const svgContent = await response.text();
  
  // Cache for 7 days
  await redis.set(cacheKey, svgContent, 'EX', 604800);
  
  return new NextResponse(svgContent, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  });
}
```

---

### 3.4 Search Functionality

#### Smart Tag-Based Search

**Core Algorithm**:
1. Exact name match (highest priority)
2. Alias/synonym matching
3. Category/tag fuzzy matching
4. Popularity ranking (when available)

**Search Features**:
- **Query normalization**: Handle plurals, case variations
- **Synonym expansion**: "money" → "cash", "wallet", "coin", "dollar", "payment"
- **Category filtering**: Filter by "database", "user", "network", "cloud", etc.
- **Multi-term search**: "blue database" matches database icons with blue variants

**Search Response Format**:

```typescript
interface SearchResponse {
  query: string;
  results: SearchResult[];
  totalResults: number;
  page: number;
  pageSize: number;
  searchTime: number; // milliseconds
}

interface SearchResult {
  icon: Icon;
  relevanceScore: number;
  matchType: 'exact' | 'alias' | 'category' | 'tag';
}
```

---

### 3.5 REST API

#### Endpoints

**GET /api/v1/icons/search**

```typescript
Query Parameters:
- q: string (required) - Search query
- category?: string - Filter by category
- storageType?: 'hosted' | 'referenced' | 'all' (default: 'all')
- limit?: number (default: 20, max: 100)
- page?: number (default: 1)
- variant?: 'original' | 'primary' | 'secondary' | 'grayscale'

Response: SearchResponse
```

**GET /api/v1/icons/:id**

```typescript
Path Parameters:
- id: string - Icon identifier

Response: Icon
```

**GET /api/v1/icons/:id/svg**

```typescript
Query Parameters:
- color?: string (hex code without #)
- size?: number (default: 24, max: 512)

Response: SVG Content-Type with customized icon
Note: Only works for hosted icons with colorizable=true
```

**GET /api/v1/categories**

```typescript
Response: { 
  categories: Array<{
    name: string;
    count: number;
    subcategories?: string[];
  }>, 
  totalIcons: number 
}
```

**GET /api/v1/proxy/:slug**

```typescript
Path Parameters:
- slug: string - Icon slug

Response: SVG content (proxied from external source for referenced icons)
```

#### Authentication

- **API Key**: Required for all endpoints
- **Rate Limiting**: 1,000 requests/day per key (free tier)
- **Header**: `X-API-Key: {key}`
- **Future tiers**: 10,000/day (pro), unlimited (enterprise)

#### Error Responses

```typescript
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: any;
}
```

---

### 3.6 Icon Customization API

**Dynamic SVG Generation** (Hosted Icons Only):

- **Color customization**: Apply hex color to SVG paths
- **Size customization**: Scale viewBox and dimensions
- **Format**: Return optimized SVG markup

**Example Request**:

```
GET /api/v1/icons/lucide-database/svg?color=3B82F6&size=32
```

**Implementation Notes**:

- Server-side SVG manipulation using `cheerio`
- Cache generated variants in Redis
- Validate color codes to prevent injection
- Only works for `storageType: 'hosted'` and `colorizable: true`

---

### 3.7 Web Interface (Manual Search)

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
  - Multiple size previews
  - Copy URL button
  - Copy D2 syntax button
  - Attribution info and license
  - Source link
  - Related icons
  - Storage type indicator

**Browse by Category** (`/categories`)
- Category cards with icon count
- Category landing pages with filtered results

**API Documentation** (`/docs`)
- Interactive API explorer
- Code examples (cURL, JavaScript, Python)
- Authentication guide
- Rate limit information
- Proxy vs. direct URL explanation

**Account/API Keys** (`/dashboard`)
- Generate/revoke API keys
- View usage statistics
- Upgrade plan options (future)

#### D2 Integration Example

```d2
# Direct URL (works for both hosted and referenced)
database.icon: https://icons.aidiagrammaker.com/cdn/lucide-database.svg

# Proxied third-party icon
userService.icon: https://icons.aidiagrammaker.com/proxy/heroicons-user.svg

# With customization (only for hosted icons)
database.icon: https://icons.aidiagrammaker.com/cdn/custom-aws-rds.svg?color=3B82F6&size=32
```

---

## 4. Technical Architecture

### 4.1 Technology Stack

#### Frontend (Next.js 15 App Router)
- **Framework**: Next.js 15 with App Router
- **UI**: Shadcn UI + Tailwind CSS (consistent with main app)
- **State**: React 19 with URL state management via `nuqs`
- **Search UX**: Client-side debounced search with instant results

#### Backend (Next.js API Routes)
- **API Routes**: Next.js 15 API routes with route handlers
- **Database**: PostgreSQL (extend existing Prisma setup)
- **Caching**: Redis for search results and icon metadata
- **CDN**: Vercel Edge Network for icon delivery
- **Blob Storage**: Vercel Blob for hosted SVG files

#### Icon Storage
- **Hosted SVGs**: Vercel Blob Storage + database backup
- **Referenced SVGs**: Metadata in database, external URLs
- **CDN URLs**: 
  - Hosted: `https://icons.aidiagrammaker.com/cdn/{icon-id}.svg`
  - Proxied: `https://icons.aidiagrammaker.com/proxy/{icon-slug}.svg`

### 4.2 Database Schema (Prisma)

```prisma
model Icon {
  id            String   @id @default(cuid())
  name          String   @db.VarChar(255)
  slug          String   @unique @db.VarChar(255)
  aliases       String[]
  category      String   @db.VarChar(100)
  subcategories String[]
  tags          String[]
  
  source        String   @db.VarChar(255)
  sourceUrl     String?  @db.VarChar(512)
  license       String   @db.VarChar(100)
  
  // Storage strategy
  storageType   StorageType @default(REFERENCED)
  svgData       String?  @db.Text          // Only for hosted icons
  externalUrl   String?  @db.VarChar(512)  // Only for referenced icons
  cdnUrl        String   @db.VarChar(512)  // Our URL (proxy or direct)
  
  // SVG metadata
  viewBox       String?  @db.VarChar(100)
  defaultSize   Int?     @default(24)
  colorizable   Boolean  @default(false)
  
  // Analytics
  popularity    Int      @default(0)
  usageCount    Int      @default(0)
  searchCount   Int      @default(0)
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  variants      IconVariant[]
  
  @@index([category])
  @@index([slug])
  @@index([storageType])
  @@fulltext([name, aliases, tags])
}

enum StorageType {
  HOSTED      // We host the SVG file
  REFERENCED  // External URL reference
}

model IconVariant {
  id       String @id @default(cuid())
  iconId   String
  icon     Icon   @relation(fields: [iconId], references: [id], onDelete: Cascade)
  
  type     String @db.VarChar(50) // 'primary', 'secondary', 'grayscale'
  svgData  String @db.Text
  cdnUrl   String @db.VarChar(512)
  
  @@unique([iconId, type])
  @@index([iconId])
}

model ApiKey {
  id          String   @id @default(cuid())
  key         String   @unique @db.VarChar(64)
  name        String   @db.VarChar(255)
  userId      String?  // Optional: link to main app user
  
  requestCount Int     @default(0)
  dailyLimit   Int     @default(1000)
  
  isActive    Boolean  @default(true)
  lastUsedAt  DateTime?
  createdAt   DateTime @default(now())
  expiresAt   DateTime?
  
  @@index([key])
}

model SearchLog {
  id        String   @id @default(cuid())
  query     String   @db.VarChar(255)
  apiKey    String?  @db.VarChar(64)
  results   Int      // Number of results returned
  responseTime Int   // Milliseconds
  createdAt DateTime @default(now())
  
  @@index([query])
  @@index([createdAt])
}
```

### 4.3 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     User Facing Layer                        │
├─────────────────────────────────────────────────────────────┤
│  Web UI (Next.js)  │  REST API  │  Proxy Service  │  CDN    │
└──────┬──────────────┴─────┬──────┴────────┬────────┴─────┬──┘
       │                    │               │              │
       │                    │               │              │
┌──────▼────────────────────▼───────────────▼──────────────▼──┐
│                     Data Layer                               │
├─────────────────────────────────────────────────────────────┤
│  PostgreSQL        │  Redis Cache  │  Vercel Blob Storage   │
│  (Icon Metadata)   │  (Search)     │  (Hosted SVGs)         │
└─────────────────────────────────────────────────────────────┘
       │                    │
       │                    │
┌──────▼────────────────────▼──────────────────────────────────┐
│                  External Sources                             │
├──────────────────────────────────────────────────────────────┤
│  jsdelivr CDN  │  icons.terrastruct.com  │  Google Fonts    │
│  (Lucide, etc) │  (Terrastruct icons)    │  (Material)      │
└──────────────────────────────────────────────────────────────┘
```

### 4.4 Search Implementation

**PostgreSQL Full-Text Search**:

```sql
-- Create search index
CREATE INDEX icon_search_idx ON "Icon" 
USING GIN (to_tsvector('english', 
  name || ' ' || array_to_string(aliases, ' ') || ' ' || array_to_string(tags, ' ')
));

-- Search query with ranking
SELECT id, name, category, storage_type,
  ts_rank(to_tsvector('english', name || ' ' || array_to_string(aliases, ' ')), 
          plainto_tsquery('english', $1)) as rank
FROM "Icon"
WHERE to_tsvector('english', name || ' ' || array_to_string(aliases, ' ')) 
      @@ plainto_tsquery('english', $1)
ORDER BY rank DESC, popularity DESC
LIMIT 20;
```

**Caching Strategy**:

- Cache key: `search:{query}:{category}:{page}:{storageType}`
- TTL: 1 hour for search results
- TTL: 24 hours for icon metadata
- TTL: 7 days for proxied SVG content
- Invalidate on icon updates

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
# Basic icon
database.icon: https://icons.aidiagrammaker.com/cdn/lucide-database.svg

# Icon with color customization (hosted icons only)
customNode.icon: https://icons.aidiagrammaker.com/cdn/custom-aws-rds.svg?color=3B82F6

# Multiple nodes with icons
server: Web Server {
  icon: https://icons.aidiagrammaker.com/proxy/lucide-server.svg
}
database: PostgreSQL {
  icon: https://icons.aidiagrammaker.com/cdn/database-postgres.svg?color=10B981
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
  private apiKey: string;
  private baseUrl = 'https://icons.aidiagrammaker.com/api/v1';
  private cache = new Map<string, SearchResult>();
  
  async searchIcons(query: string, options?: SearchOptions): Promise<SearchResponse> {
    const cacheKey = `${query}-${JSON.stringify(options)}`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }
    
    const params = new URLSearchParams({
      q: query,
      limit: String(options?.limit || 20),
      ...options
    });
    
    const response = await fetch(`${this.baseUrl}/icons/search?${params}`, {
      headers: { 'X-API-Key': this.apiKey }
    });
    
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
    return results.results[0].icon.cdnUrl;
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
  "description": "Get the CDN URL for a specific icon by ID",
  "inputSchema": {
    "type": "object",
    "properties": {
      "iconId": {
        "type": "string",
        "description": "Icon identifier"
      },
      "color": {
        "type": "string",
        "description": "Optional hex color (without #) - only for hosted icons"
      }
    },
    "required": ["iconId"]
  }
}
```

---

## 7. Non-Functional Requirements

### Performance

- **Search Response Time**: <100ms p95 latency
- **CDN Delivery**: <50ms p95 for icon SVGs
- **Proxy Latency**: <200ms p95 for referenced icons (with caching)
- **Uptime**: 99.9% availability
- **Concurrent Users**: Support 1,000+ simultaneous searches

### Security

- **API Key Storage**: Hashed with bcrypt
- **Rate Limiting**: Redis-based, per-key tracking
- **Input Validation**: Sanitize all search queries
- **SVG Sanitization**: Strip malicious scripts from uploaded/imported SVGs
- **CORS**: Restrict to aidiagrammaker.com domains
- **Proxy Security**: Validate external URLs before fetching

### Scalability

- **Database**: Connection pooling, read replicas for search
- **Caching**: Redis cluster for high-throughput caching
- **CDN**: Edge caching for global distribution
- **Search**: Indexed full-text search, pagination
- **Blob Storage**: Vercel's global CDN for hosted icons

### Compliance

- **Licensing**: Track and display icon source licenses
- **Attribution**: Required attribution links for open-source icons
- **GDPR**: No personal data stored (anonymous API usage)
- **Third-Party Terms**: Respect terms of service for referenced icons

---

## 8. Launch Plan

### Phase 1: MVP (Weeks 1-4)

- Set up Next.js 15 project with Shadcn UI
- Design and implement database schema
- Build import scripts for Lucide + Heroicons
- Import 5,000 icons (mix of hosted and referenced)
- Build REST API (search, get icon, categories, proxy)
- Create web interface with search and browse
- Deploy to icons.aidiagrammaker.com subdomain

### Phase 2: Integration (Weeks 5-6)

- Integrate IconService into AI Diagram Maker
- Update D2 language instructions with icon guidelines
- Implement auto-icon suggestion in diagram generation
- Add icon preview in diagram editor UI

### Phase 3: Expansion (Weeks 7-12)

- Import additional icon libraries (Material, Simple Icons)
- Implement icon customization API for hosted icons
- Add usage analytics and popularity ranking
- Build API documentation portal
- Launch public beta

### Phase 4: Enhancement (Post-Launch)

- MCP server implementation
- Custom icon upload and management
- Advanced search with AI embeddings
- Icon variant generation
- Enterprise features (custom branding, private icons)
- Migration tool: convert popular referenced icons to hosted

---

## 9. Success Criteria

### Launch Metrics (3 Months)

- **Icon Library**: 5,000+ icons across 20+ categories
- **Storage Mix**: 70% referenced, 30% hosted
- **API Adoption**: 50+ active API keys
- **Search Quality**: 85%+ of searches return relevant results in top 3
- **Integration**: 70%+ of AI-generated diagrams include icons
- **Performance**: 95th percentile API response time <100ms

### Long-term Goals (12 Months)

- **Icon Library**: 10,000+ icons with custom additions
- **API Usage**: 10,000+ API requests/day
- **User Engagement**: 1,000+ monthly active users on web interface
- **Revenue**: API monetization strategy generating $500/month
- **Icon Hosting**: Migrate 50% of popular icons to hosted storage

---

## 10. Open Questions & Future Considerations

### Technical Decisions

1. **Icon format variations**: Should we support PNG fallbacks for older browsers?
2. **Vector optimization**: Implement server-side SVGO optimization for all imported icons?
3. **Color palette extraction**: Auto-detect dominant colors in icons?
4. **Referenced icon reliability**: Monitor uptime of external CDNs and auto-migrate critical icons?

### Product Features

1. **Icon sets**: Create curated icon collections for specific use cases (AWS architecture, microservices, etc.)?
2. **User uploads**: Allow users to upload private icon libraries?
3. **Icon editor**: Simple web-based SVG editor for customization?
4. **Integration marketplace**: Partner with other diagramming tools?
5. **Icon versioning**: Track icon updates from third-party sources?

### Business Model

1. **Free tier limits**: Adjust based on actual usage patterns
2. **Premium features**: What should be behind paywall? (Custom hosting, unlimited hosted icons, priority support)
3. **Enterprise offering**: Custom icon libraries, SSO, SLA guarantees, private hosting?

---

## Appendix

### A. Competitive Analysis

| Feature | icons.terrastruct.com | icons.aidiagrammaker.com |
|---------|----------------------|--------------------------|
| Icon Count | ~500 curated | 5,000-10,000 target |
| Search API | ❌ None | ✅ REST + future MCP |
| Web Search | ✅ Browse only | ✅ Smart search with tags |
| Customization | ❌ Static URLs | ✅ Color/size API (hosted) |
| D2 Integration | ✅ Native support | ✅ Native + AI-suggested |
| Storage Strategy | ✅ Hosted | ✅ Hybrid (hosted + referenced) |
| Usage Tracking | ❌ | ✅ Analytics |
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
