# Icon Integration Design Plan

## Overview

This document outlines the comprehensive design plan for adding D2 icon support to the AI Diagram Maker application. The goal is to automatically generate professional-looking diagrams with relevant icons while maintaining clean UX and system reliability.

## Reference Documentation

- D2 Icon Documentation: https://d2lang.com/tour/icons/
- Terrastruct Icon Collection: https://icons.terrastruct.com

---

## 1. Icon Inclusion Strategy

### Approach: Automatic with Optional Override

**Design Philosophy**: Hybrid approach with intelligent defaults that aligns with the application's goal of producing "nice looking diagrams out of the box."

### User Experience Flow

#### 1.1 Automatic Mode (Default)
- AI automatically suggests relevant icons based on semantic matching
- Icons are intelligently placed on primary entities (users, systems, services, databases)
- Maximum 60% of nodes receive icons to avoid visual clutter
- Technology-specific icons when specific tech is mentioned (e.g., PostgreSQL, AWS S3, Redis)

#### 1.2 Manual Override
- Users can explicitly request icons via natural language:
  - "add a database icon to the user table"
  - "use AWS Lambda icon for the function node"
  - "add PostgreSQL icon to the database"
- AI recognizes explicit icon requests and applies them accurately

#### 1.3 Post-Generation Editing
- UI controls allow users to add/change icons after diagram generation
- Icon picker component with search and filtering
- Real-time preview of icon changes

### Benefits
- **Zero friction**: Users get professional diagrams without extra effort
- **Flexibility**: Power users can override automatic selections
- **Iteration**: Easy to adjust icons after seeing the initial result

---

## 2. Icon Hosting Strategy

### Recommended: Multi-Source with Priority System

**Goal**: Balance reliability, performance, and cost by using self-hosted icons with CDN fallbacks.

### 2.1 Self-Hosted Icons (Primary Source)

**Directory Structure**:
```
/public/icons/
  ├── aws/              # AWS service icons
  │   ├── s3.svg
  │   ├── lambda.svg
  │   ├── ec2.svg
  │   └── rds.svg
  ├── gcp/              # Google Cloud icons
  │   ├── cloud-storage.svg
  │   ├── compute-engine.svg
  │   └── cloud-functions.svg
  ├── azure/            # Azure icons
  │   ├── blob-storage.svg
  │   ├── functions.svg
  │   └── sql-database.svg
  ├── databases/        # Database technology icons
  │   ├── postgresql.svg
  │   ├── mongodb.svg
  │   ├── redis.svg
  │   ├── mysql.svg
  │   └── dynamodb.svg
  ├── general/          # Generic software icons
  │   ├── user.svg
  │   ├── database.svg
  │   ├── api.svg
  │   ├── server.svg
  │   ├── cache.svg
  │   └── queue.svg
  └── devops/           # DevOps tool icons
      ├── docker.svg
      ├── kubernetes.svg
      ├── jenkins.svg
      └── terraform.svg
```

**Advantages**:
- Full control over availability
- No external dependencies during runtime
- Faster load times (same origin)
- No rate limiting concerns
- Custom curation for application needs

### 2.2 CDN Fallback Sources

**Simple Icons** (Primary CDN):
- URL: `https://cdn.simpleicons.org/`
- Coverage: 2800+ brand and technology icons
- Cost: Free
- Usage: `https://cdn.simpleicons.org/{iconName}`

**Lucide Icons** (Generic UI Icons):
- URL: `https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/`
- Coverage: 1000+ general purpose icons
- Cost: Free
- Usage: Best for generic concepts (user, server, database)

**DevIcon** (Development Tools):
- Coverage: Development and DevOps tool icons
- Cost: Free
- Usage: Technology-specific icons for development tools

**Terrastruct** (Last Resort):
- URL: `https://icons.terrastruct.com/`
- Coverage: Software architecture diagram icons
- Cost: Free (provided by D2 creators)
- Usage: Fallback when others don't have specific icon

### 2.3 Icon Source Priority Logic

```typescript
// src/lib/icon-service.ts

export const ICON_SOURCES = {
  // Self-hosted for reliability (Priority 1)
  local: '/icons/',
  
  // CDN fallbacks (Priority 2-4)
  simpleIcons: 'https://cdn.simpleicons.org/',
  lucide: 'https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/',
  devicon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/',
  
  // Terrastruct as last resort (Priority 5)
  terrastruct: 'https://icons.terrastruct.com/',
} as const;

export interface IconMapping {
  keywords: string[];           // Search keywords for semantic matching
  localPath?: string;           // Self-hosted path (priority 1)
  cdnPath?: string;             // CDN identifier (priority 2)
  terrastructPath?: string;     // Terrastruct path (priority 3)
  category: IconCategory;       // Category for organization
  techStack?: string[];         // Associated technologies
}

export type IconCategory = 
  | 'aws' 
  | 'gcp' 
  | 'azure' 
  | 'database' 
  | 'general' 
  | 'devops'
  | 'messaging'
  | 'cache'
  | 'frontend'
  | 'backend';

/**
 * Icon Service - Handles icon resolution and fallback logic
 */
export class IconService {
  /**
   * Get icon URL with automatic fallback
   * Tries: local -> CDN -> terrastruct
   */
  static getIconUrl(iconMapping: IconMapping): string {
    // Priority 1: Self-hosted
    if (iconMapping.localPath) {
      return iconMapping.localPath;
    }
    
    // Priority 2: CDN (Simple Icons)
    if (iconMapping.cdnPath) {
      return `${ICON_SOURCES.simpleIcons}${iconMapping.cdnPath}`;
    }
    
    // Priority 3: Terrastruct
    if (iconMapping.terrastructPath) {
      return `${ICON_SOURCES.terrastruct}${iconMapping.terrastructPath}`;
    }
    
    // Final fallback: generic icon based on category
    return this.getCategoryFallbackIcon(iconMapping.category);
  }
  
  private static getCategoryFallbackIcon(category: IconCategory): string {
    const fallbackMap: Record<IconCategory, string> = {
      aws: '/icons/aws/generic.svg',
      gcp: '/icons/gcp/generic.svg',
      azure: '/icons/azure/generic.svg',
      database: '/icons/general/database.svg',
      general: '/icons/general/component.svg',
      devops: '/icons/devops/generic.svg',
      messaging: '/icons/general/queue.svg',
      cache: '/icons/general/cache.svg',
      frontend: '/icons/general/browser.svg',
      backend: '/icons/general/server.svg',
    };
    
    return fallbackMap[category] || '/icons/general/component.svg';
  }
  
  /**
   * Preload icons for better performance
   */
  static preloadIcons(iconUrls: string[]): void {
    iconUrls.forEach(url => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = url;
      document.head.appendChild(link);
    });
  }
}
```

### 2.4 Icon Source Recommendations

**Essential Icons to Self-Host** (~100 icons):
1. **AWS** (Top 20): S3, Lambda, EC2, RDS, DynamoDB, CloudFront, API Gateway, SQS, SNS, ECS
2. **Databases** (Top 10): PostgreSQL, MongoDB, Redis, MySQL, DynamoDB, Cassandra, Elasticsearch
3. **Generic** (Top 20): User, Database, API, Server, Cache, Queue, Storage, Network, Security, Cloud
4. **DevOps** (Top 15): Docker, Kubernetes, Jenkins, GitHub, GitLab, Terraform, Ansible
5. **GCP** (Top 10): Cloud Storage, Compute Engine, Cloud Functions, Cloud SQL, BigQuery
6. **Azure** (Top 10): Blob Storage, Functions, SQL Database, App Service, Cosmos DB
7. **Frontend** (Top 10): React, Vue, Angular, Next.js, Browser, Mobile App
8. **Backend** (Top 10): Node.js, Python, Java, Go, .NET, Spring Boot

**Use CDN for**:
- Brand logos and less common technologies
- Rarely used icons that don't justify self-hosting
- User-uploaded custom icon references

---

## 3. Semantic Icon Search Implementation

### 3.1 Phase 1: Rule-Based Semantic Matching

**Implementation**: Keyword-based matching with fuzzy search capabilities.

```typescript
// src/lib/icon-matcher.ts

/**
 * Comprehensive icon semantic mapping
 * Maps keywords to icon resources for intelligent matching
 */
export const ICON_SEMANTIC_MAP: Record<string, IconMapping> = {
  // ===== DATABASES =====
  'postgresql': {
    keywords: ['postgres', 'postgresql', 'psql', 'postgres database', 'pg'],
    localPath: '/icons/databases/postgresql.svg',
    cdnPath: 'postgresql',
    category: 'database',
    techStack: ['database', 'sql', 'relational']
  },
  
  'mongodb': {
    keywords: ['mongo', 'mongodb', 'nosql', 'document database', 'document store'],
    localPath: '/icons/databases/mongodb.svg',
    cdnPath: 'mongodb',
    category: 'database',
    techStack: ['database', 'nosql', 'document']
  },
  
  'redis': {
    keywords: ['redis', 'cache', 'in-memory', 'key-value', 'session store'],
    localPath: '/icons/databases/redis.svg',
    cdnPath: 'redis',
    category: 'cache',
    techStack: ['cache', 'nosql', 'key-value']
  },
  
  'mysql': {
    keywords: ['mysql', 'mariadb', 'sql database', 'rdbms'],
    localPath: '/icons/databases/mysql.svg',
    cdnPath: 'mysql',
    category: 'database',
    techStack: ['database', 'sql', 'relational']
  },
  
  'dynamodb': {
    keywords: ['dynamodb', 'dynamo', 'aws nosql', 'aws database'],
    localPath: '/icons/aws/dynamodb.svg',
    category: 'database',
    techStack: ['database', 'nosql', 'aws']
  },
  
  // ===== AWS SERVICES =====
  's3': {
    keywords: ['s3', 'simple storage', 'object storage', 'aws storage', 'bucket', 'blob storage'],
    localPath: '/icons/aws/s3.svg',
    category: 'aws',
    techStack: ['storage', 'aws', 'cloud']
  },
  
  'lambda': {
    keywords: ['lambda', 'aws lambda', 'serverless', 'function as a service', 'faas'],
    localPath: '/icons/aws/lambda.svg',
    category: 'aws',
    techStack: ['serverless', 'aws', 'compute']
  },
  
  'ec2': {
    keywords: ['ec2', 'elastic compute', 'virtual machine', 'aws server', 'compute instance'],
    localPath: '/icons/aws/ec2.svg',
    category: 'aws',
    techStack: ['compute', 'aws', 'cloud']
  },
  
  'rds': {
    keywords: ['rds', 'relational database service', 'aws database', 'managed database'],
    localPath: '/icons/aws/rds.svg',
    category: 'aws',
    techStack: ['database', 'aws', 'managed']
  },
  
  'sqs': {
    keywords: ['sqs', 'simple queue', 'message queue', 'aws queue'],
    localPath: '/icons/aws/sqs.svg',
    category: 'messaging',
    techStack: ['messaging', 'aws', 'queue']
  },
  
  'sns': {
    keywords: ['sns', 'simple notification', 'pub sub', 'aws messaging', 'notifications'],
    localPath: '/icons/aws/sns.svg',
    category: 'messaging',
    techStack: ['messaging', 'aws', 'pubsub']
  },
  
  // ===== GENERIC CONCEPTS =====
  'database-generic': {
    keywords: ['database', 'db', 'data store', 'storage', 'persistent storage'],
    localPath: '/icons/general/database.svg',
    cdnPath: 'database',
    terrastructPath: 'essentials/database.svg',
    category: 'general',
    techStack: ['database']
  },
  
  'user': {
    keywords: ['user', 'person', 'customer', 'actor', 'human', 'end user', 'client'],
    localPath: '/icons/general/user.svg',
    cdnPath: 'user',
    terrastructPath: 'essentials/user.svg',
    category: 'general',
    techStack: ['actor']
  },
  
  'api': {
    keywords: ['api', 'rest', 'graphql', 'endpoint', 'service', 'web service', 'microservice'],
    localPath: '/icons/general/api.svg',
    terrastructPath: 'essentials/api.svg',
    category: 'general',
    techStack: ['api', 'service']
  },
  
  'server': {
    keywords: ['server', 'backend', 'application server', 'web server', 'host'],
    localPath: '/icons/general/server.svg',
    cdnPath: 'server',
    terrastructPath: 'essentials/server.svg',
    category: 'general',
    techStack: ['backend', 'compute']
  },
  
  'cache': {
    keywords: ['cache', 'caching', 'memory cache', 'fast storage', 'temporary storage'],
    localPath: '/icons/general/cache.svg',
    category: 'cache',
    techStack: ['cache', 'performance']
  },
  
  'queue': {
    keywords: ['queue', 'message queue', 'task queue', 'job queue', 'buffer'],
    localPath: '/icons/general/queue.svg',
    terrastructPath: 'essentials/queue.svg',
    category: 'messaging',
    techStack: ['messaging', 'async']
  },
  
  'load-balancer': {
    keywords: ['load balancer', 'lb', 'load balancing', 'traffic distribution', 'reverse proxy'],
    localPath: '/icons/general/load-balancer.svg',
    category: 'general',
    techStack: ['networking', 'infrastructure']
  },
  
  // ===== DEVOPS =====
  'docker': {
    keywords: ['docker', 'container', 'containerization', 'docker container'],
    localPath: '/icons/devops/docker.svg',
    cdnPath: 'docker',
    category: 'devops',
    techStack: ['devops', 'container']
  },
  
  'kubernetes': {
    keywords: ['kubernetes', 'k8s', 'container orchestration', 'kube'],
    localPath: '/icons/devops/kubernetes.svg',
    cdnPath: 'kubernetes',
    category: 'devops',
    techStack: ['devops', 'orchestration']
  },
  
  'github': {
    keywords: ['github', 'git', 'version control', 'source control', 'repository'],
    localPath: '/icons/devops/github.svg',
    cdnPath: 'github',
    category: 'devops',
    techStack: ['devops', 'vcs']
  },
  
  // ===== FRONTEND =====
  'react': {
    keywords: ['react', 'reactjs', 'react app', 'spa'],
    localPath: '/icons/frontend/react.svg',
    cdnPath: 'react',
    category: 'frontend',
    techStack: ['frontend', 'framework']
  },
  
  'nextjs': {
    keywords: ['next', 'nextjs', 'next.js', 'next js'],
    localPath: '/icons/frontend/nextjs.svg',
    cdnPath: 'nextdotjs',
    category: 'frontend',
    techStack: ['frontend', 'framework', 'react']
  },
  
  'browser': {
    keywords: ['browser', 'web browser', 'client', 'web client', 'frontend'],
    localPath: '/icons/general/browser.svg',
    category: 'frontend',
    techStack: ['frontend', 'browser']
  },
};

/**
 * Icon Matcher - Intelligent icon selection based on semantic analysis
 */
export class IconMatcher {
  /**
   * Find best matching icon for a node label/type
   * Uses fuzzy matching and keyword similarity scoring
   * 
   * @param nodeLabel - The label/name of the node (e.g., "User Database")
   * @param nodeType - Optional type hint (e.g., "database", "service")
   * @param context - Optional context from surrounding nodes
   * @returns Best matching IconMapping or null if no good match
   */
  static findBestMatch(
    nodeLabel: string, 
    nodeType?: string,
    context?: string[]
  ): IconMapping | null {
    const searchText = `${nodeLabel} ${nodeType || ''} ${context?.join(' ') || ''}`.toLowerCase();
    
    let bestMatch: { icon: IconMapping; score: number } | null = null;
    let bestKey: string | null = null;
    
    for (const [iconKey, iconData] of Object.entries(ICON_SEMANTIC_MAP)) {
      const score = this.calculateMatchScore(searchText, iconData.keywords, iconData.techStack);
      
      if (score > 0 && (!bestMatch || score > bestMatch.score)) {
        bestMatch = { icon: iconData, score };
        bestKey = iconKey;
      }
    }
    
    // Confidence threshold: only return if score is meaningful
    if (bestMatch && bestMatch.score >= 3) {
      console.log(`Icon match: "${nodeLabel}" -> ${bestKey} (score: ${bestMatch.score})`);
      return bestMatch.icon;
    }
    
    return null;
  }
  
  /**
   * Calculate match score between search text and icon keywords
   * Higher score = better match
   */
  private static calculateMatchScore(
    searchText: string, 
    keywords: string[],
    techStack?: string[]
  ): number {
    let score = 0;
    
    // Primary keyword matching
    for (const keyword of keywords) {
      if (searchText.includes(keyword)) {
        // Exact substring match
        score += keyword.length * 2;
      } else if (this.fuzzyMatch(searchText, keyword)) {
        // Fuzzy match (partial word matching)
        score += keyword.length * 0.5;
      }
    }
    
    // Tech stack context bonus
    if (techStack) {
      for (const tech of techStack) {
        if (searchText.includes(tech)) {
          score += 1;
        }
      }
    }
    
    return score;
  }
  
  /**
   * Simple fuzzy matching algorithm
   * Checks if words in text match pattern
   */
  private static fuzzyMatch(text: string, pattern: string): boolean {
    const words = text.split(/\s+/);
    const patternWords = pattern.split(/\s+/);
    
    return words.some(word => 
      patternWords.some(pWord => 
        word.includes(pWord) || pWord.includes(word)
      )
    );
  }
  
  /**
   * Get icon URL with fallback logic
   */
  static getIconUrl(iconMapping: IconMapping): string {
    return IconService.getIconUrl(iconMapping);
  }
  
  /**
   * Batch process multiple nodes for icons
   */
  static batchMatch(nodes: Array<{ label: string; type?: string }>): Map<string, IconMapping> {
    const matches = new Map<string, IconMapping>();
    
    for (const node of nodes) {
      const match = this.findBestMatch(node.label, node.type);
      if (match) {
        matches.set(node.label, match);
      }
    }
    
    return matches;
  }
  
  /**
   * Search icons by keyword
   * Used for UI icon picker
   */
  static searchIcons(query: string, limit: number = 20): Array<{ key: string; icon: IconMapping }> {
    const results: Array<{ key: string; icon: IconMapping; score: number }> = [];
    const lowerQuery = query.toLowerCase();
    
    for (const [key, icon] of Object.entries(ICON_SEMANTIC_MAP)) {
      let score = 0;
      
      // Match against key
      if (key.includes(lowerQuery)) {
        score += 10;
      }
      
      // Match against keywords
      for (const keyword of icon.keywords) {
        if (keyword.includes(lowerQuery)) {
          score += 5;
        }
      }
      
      if (score > 0) {
        results.push({ key, icon, score });
      }
    }
    
    // Sort by score and limit
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ key, icon }) => ({ key, icon }));
  }
}
```

### 3.2 Phase 2: AI-Enhanced Semantic Matching

**Future Enhancement**: Use embeddings and vector search for better matching.

```typescript
// src/lib/icon-embeddings.ts (Future implementation)

import { openai } from '@ai-sdk/openai';
import { embed } from 'ai';

/**
 * Generate embeddings for icon descriptions
 * Store in database for vector similarity search
 */
export class IconEmbeddingService {
  /**
   * Generate embedding for a node description
   */
  static async generateEmbedding(nodeDescription: string): Promise<number[]> {
    const { embedding } = await embed({
      model: openai.embedding('text-embedding-3-small'),
      value: nodeDescription,
    });
    
    return embedding;
  }
  
  /**
   * Find similar icons using vector similarity
   * Requires vector database (e.g., pgvector in PostgreSQL)
   */
  static async findSimilarIcons(
    nodeDescription: string, 
    limit: number = 5
  ): Promise<IconMapping[]> {
    const embedding = await this.generateEmbedding(nodeDescription);
    
    // Query vector database for similar embeddings
    // This would use cosine similarity in the database
    // Example: SELECT * FROM icon_embeddings ORDER BY embedding <=> $1 LIMIT $2
    
    // Return matching icon mappings
    return [];
  }
  
  /**
   * Pre-compute embeddings for all icons
   * Run this during setup/migration
   */
  static async precomputeIconEmbeddings(): Promise<void> {
    for (const [key, icon] of Object.entries(ICON_SEMANTIC_MAP)) {
      const description = `${key} ${icon.keywords.join(' ')} ${icon.techStack?.join(' ') || ''}`;
      const embedding = await this.generateEmbedding(description);
      
      // Store in database
      // await db.iconEmbeddings.create({ iconKey: key, embedding });
    }
  }
}
```

---

## 4. Integration into D2 Generation Flow

### 4.1 Update D2 Language Instructions

Add icon guidelines to the system prompt that instructs the AI on when and how to use icons.

```typescript
// src/config/d2-language-instructions.ts

export const ICON_GENERATION_INSTRUCTIONS = `
## Icon Integration Guidelines

### When to Add Icons

**Always add icons to:**
- Primary entities (users, systems, services, databases)
- Cloud services (AWS, GCP, Azure components)
- External systems and integrations
- Data stores and caches

**Selectively add icons to:**
- Secondary components (based on diagram complexity)
- Supporting services
- Internal modules

**Never overcrowd:**
- Maximum 60% of nodes should have icons
- Containers can have icons, but be selective
- Avoid icons on simple connectors or labels

### Icon Syntax in D2

\`\`\`d2
# Basic icon on a node
user: User Profile
user.icon: /icons/general/user.svg

# Icon with shape styling
database: PostgreSQL {
  shape: cylinder
  icon: /icons/databases/postgresql.svg
  style.fill: "#336791"
}

# Container with icon
aws_vpc: AWS VPC {
  icon: /icons/aws/vpc.svg
  
  # Child elements
  ec2: EC2 Instance {
    icon: /icons/aws/ec2.svg
  }
}

# Icon with near positioning
cache.icon: /icons/general/redis.svg
cache.icon.near: top-left
\`\`\`

### Icon Selection Guidelines

1. **Technology-Specific Icons**
   - When user mentions specific technology (PostgreSQL, Redis, AWS S3), use exact matching icon
   - Examples:
     - "PostgreSQL database" → \`/icons/databases/postgresql.svg\`
     - "AWS Lambda function" → \`/icons/aws/lambda.svg\`
     - "Redis cache" → \`/icons/databases/redis.svg\`

2. **Generic Fallbacks**
   - For generic terms without specific technology, use general icons:
     - "database" → \`/icons/general/database.svg\`
     - "server" → \`/icons/general/server.svg\`
     - "user" → \`/icons/general/user.svg\`
     - "api" → \`/icons/general/api.svg\`

3. **Consistency Within Diagram**
   - Use same icon for same entity types throughout the diagram
   - If one database is PostgreSQL, all PostgreSQL databases should use same icon
   - Maintain visual consistency for related components

4. **Context-Aware Selection**
   - Consider surrounding components when choosing icons
   - In AWS-focused diagram, prefer AWS service icons
   - In generic architecture, prefer vendor-neutral icons

### Common Icon Mappings

#### Databases & Storage
- PostgreSQL → \`/icons/databases/postgresql.svg\`
- MongoDB → \`/icons/databases/mongodb.svg\`
- Redis → \`/icons/databases/redis.svg\`
- MySQL → \`/icons/databases/mysql.svg\`
- Generic Database → \`/icons/general/database.svg\`
- AWS S3 → \`/icons/aws/s3.svg\`
- AWS DynamoDB → \`/icons/aws/dynamodb.svg\`

#### Users & Actors
- User/Person → \`/icons/general/user.svg\`
- Admin → \`/icons/general/admin.svg\`
- Customer → \`/icons/general/customer.svg\`

#### Services & APIs
- REST API → \`/icons/general/api.svg\`
- Microservice → \`/icons/general/service.svg\`
- Web Server → \`/icons/general/server.svg\`
- AWS Lambda → \`/icons/aws/lambda.svg\`
- API Gateway → \`/icons/aws/api-gateway.svg\`

#### Messaging & Queues
- Message Queue → \`/icons/general/queue.svg\`
- AWS SQS → \`/icons/aws/sqs.svg\`
- AWS SNS → \`/icons/aws/sns.svg\`
- Kafka → \`/icons/devops/kafka.svg\`

#### Caching
- Cache (Generic) → \`/icons/general/cache.svg\`
- Redis → \`/icons/databases/redis.svg\`
- Memcached → \`/icons/general/memcached.svg\`

#### Frontend
- Web Browser → \`/icons/general/browser.svg\`
- Mobile App → \`/icons/general/mobile.svg\`
- React App → \`/icons/frontend/react.svg\`
- Next.js → \`/icons/frontend/nextjs.svg\`

#### Cloud Services (AWS)
- EC2 → \`/icons/aws/ec2.svg\`
- Lambda → \`/icons/aws/lambda.svg\`
- RDS → \`/icons/aws/rds.svg\`
- CloudFront → \`/icons/aws/cloudfront.svg\`
- ECS → \`/icons/aws/ecs.svg\`
- EKS → \`/icons/aws/eks.svg\`

#### DevOps
- Docker → \`/icons/devops/docker.svg\`
- Kubernetes → \`/icons/devops/kubernetes.svg\`
- GitHub → \`/icons/devops/github.svg\`
- Jenkins → \`/icons/devops/jenkins.svg\`

### Icon Best Practices

1. **Placement**: Icons automatically position based on node type (container vs leaf)
2. **Size**: D2 handles icon sizing automatically
3. **Clarity**: Choose icons that clearly represent the entity
4. **Color Harmony**: Ensure icon colors complement node styling
5. **Accessibility**: Icons enhance, not replace, clear labeling

### Example: Full Diagram with Icons

\`\`\`d2
# E-commerce System Architecture
user: Customer {
  icon: /icons/general/user.svg
  shape: person
}

frontend: Web Application {
  icon: /icons/frontend/react.svg
  style.fill: "#61DAFB20"
}

api: API Gateway {
  icon: /icons/aws/api-gateway.svg
  shape: hexagon
}

backend: {
  icon: /icons/general/server.svg
  
  auth: Auth Service {
    icon: /icons/general/security.svg
  }
  
  products: Product Service {
    icon: /icons/general/service.svg
  }
  
  orders: Order Service {
    icon: /icons/general/service.svg
  }
}

cache: Redis Cache {
  icon: /icons/databases/redis.svg
  shape: cylinder
}

db: PostgreSQL {
  icon: /icons/databases/postgresql.svg
  shape: cylinder
}

queue: Order Queue {
  icon: /icons/aws/sqs.svg
}

# Connections
user -> frontend: Browse & Shop
frontend -> api: HTTPS
api -> backend: Internal API
backend.products -> cache: Check cache
backend.products -> db: Query products
backend.orders -> queue: Publish order
\`\`\`

This example shows proper icon usage: primary entities have icons, consistent styling, and clear visual hierarchy.
`;

// Add to existing D2_LANGUAGE_INSTRUCTIONS
export const D2_LANGUAGE_INSTRUCTIONS = `
# D2 Language LLM Instructions for Accurate Diagram Generation

${/* ... existing instructions ... */}

${ICON_GENERATION_INSTRUCTIONS}

${/* ... rest of instructions ... */}
`;
```

### 4.2 Enhanced Diagram Generation Service

Integrate icon enhancement into the diagram generation pipeline.

```typescript
// src/lib/server/icon-enhanced-generation-service.ts

import { IconMatcher } from '@/lib/icon-matcher';
import { D2Parser } from '@/lib/d2-parser';

export interface D2Node {
  name: string;
  label: string;
  shape?: string;
  hasIcon?: boolean;
  isContainer?: boolean;
}

/**
 * Icon-Enhanced Generation Service
 * Post-processes D2 code to add intelligent icon suggestions
 */
export class IconEnhancedGenerationService {
  /**
   * Post-process D2 code to add icons where missing
   * This runs after AI generation as a safety net
   * 
   * @param d2Code - Raw D2 code from AI
   * @param autoEnhance - Whether to automatically add missing icons
   * @returns Enhanced D2 code with icons
   */
  static enhanceD2CodeWithIcons(
    d2Code: string, 
    autoEnhance: boolean = true
  ): string {
    if (!autoEnhance) {
      return d2Code;
    }
    
    // Parse D2 code to identify nodes
    const nodes = this.parseD2Nodes(d2Code);
    
    // Filter nodes that don't have icons
    const nodesWithoutIcons = nodes.filter(node => !node.hasIcon);
    
    if (nodesWithoutIcons.length === 0) {
      console.log('All nodes already have icons, skipping enhancement');
      return d2Code;
    }
    
    // Find icons for each node
    const iconEnhancements: string[] = [];
    
    for (const node of nodesWithoutIcons) {
      const iconMapping = IconMatcher.findBestMatch(
        node.label, 
        node.shape,
        // Context: could include parent container, sibling nodes, etc.
      );
      
      if (iconMapping) {
        const iconUrl = IconMatcher.getIconUrl(iconMapping);
        iconEnhancements.push(`${node.name}.icon: ${iconUrl}`);
        console.log(`Enhanced: ${node.name} with icon ${iconUrl}`);
      }
    }
    
    // Append icon declarations at the end
    if (iconEnhancements.length > 0) {
      return `${d2Code}\n\n# Auto-generated icons\n${iconEnhancements.join('\n')}`;
    }
    
    return d2Code;
  }
  
  /**
   * Parse D2 code to extract node information
   * Uses simple regex-based parsing (can be enhanced with proper D2 parser)
   */
  private static parseD2Nodes(d2Code: string): D2Node[] {
    const nodes: D2Node[] = [];
    const lines = d2Code.split('\n');
    
    // Track which nodes already have icons
    const nodesWithIcons = new Set<string>();
    
    // First pass: find nodes with icons
    const iconPattern = /^([a-zA-Z0-9_]+)\.icon:/;
    for (const line of lines) {
      const iconMatch = line.match(iconPattern);
      if (iconMatch) {
        nodesWithIcons.add(iconMatch[1]);
      }
    }
    
    // Second pass: extract all nodes
    const nodePattern = /^([a-zA-Z0-9_]+):\s*([^{}\n]+)/;
    const shapePattern = /\.shape:\s*(\w+)/;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Skip comments and empty lines
      if (line.startsWith('#') || line === '') continue;
      
      const nodeMatch = line.match(nodePattern);
      if (nodeMatch) {
        const nodeName = nodeMatch[1];
        const nodeLabel = nodeMatch[2].trim();
        
        // Check if node has shape defined
        let shape: string | undefined;
        for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
          const shapeMatch = lines[j].match(shapePattern);
          if (shapeMatch && lines[j].includes(nodeName)) {
            shape = shapeMatch[1];
            break;
          }
        }
        
        // Check if this is a container (has opening brace)
        const isContainer = line.includes('{');
        
        nodes.push({
          name: nodeName,
          label: nodeLabel,
          shape,
          hasIcon: nodesWithIcons.has(nodeName),
          isContainer,
        });
      }
    }
    
    return nodes;
  }
  
  /**
   * Analyze diagram and suggest icons
   * Returns suggestions without modifying the code
   */
  static analyzeAndSuggestIcons(d2Code: string): Array<{
    nodeName: string;
    nodeLabel: string;
    suggestedIcon: string;
    confidence: 'high' | 'medium' | 'low';
  }> {
    const nodes = this.parseD2Nodes(d2Code);
    const suggestions: Array<{
      nodeName: string;
      nodeLabel: string;
      suggestedIcon: string;
      confidence: 'high' | 'medium' | 'low';
    }> = [];
    
    for (const node of nodes) {
      if (!node.hasIcon) {
        const iconMapping = IconMatcher.findBestMatch(node.label, node.shape);
        
        if (iconMapping) {
          const iconUrl = IconMatcher.getIconUrl(iconMapping);
          
          // Determine confidence based on keyword matching
          const confidence = node.label.toLowerCase().includes(iconMapping.keywords[0])
            ? 'high'
            : 'medium';
          
          suggestions.push({
            nodeName: node.name,
            nodeLabel: node.label,
            suggestedIcon: iconUrl,
            confidence,
          });
        }
      }
    }
    
    return suggestions;
  }
}
```

### 4.3 Integration Points

**In diagram-generation-service.ts**:
```typescript
// After D2 code extraction, before compilation
const { d2Code, textContent } = this.extractD2CodeAndText(result.text);

if (d2Code) {
  // Enhance with icons if enabled
  const enhancedD2Code = IconEnhancedGenerationService.enhanceD2CodeWithIcons(d2Code);
  
  const compilationResult = await this.compileD2ToSvg(enhancedD2Code);
  // ... rest of flow
}
```

---

## 5. Implementation Roadmap

### Phase 1: Foundation (Week 1)

**Goal**: Set up icon infrastructure and basic matching

#### Tasks:
1. **Create icon directory structure**
   - Create `/public/icons/` with subdirectories
   - Download essential icons (~100 icons)
   - Organize by category

2. **Download icon assets**
   - AWS Architecture Icons (official, free)
   - Simple Icons logos (via CDN or download)
   - Lucide icons for generic concepts
   - Database technology logos

3. **Implement `IconMatcher`**
   - Create `src/lib/icon-matcher.ts`
   - Implement semantic mapping (ICON_SEMANTIC_MAP)
   - Build matching algorithm
   - Add unit tests

4. **Implement `IconService`**
   - Create `src/lib/icon-service.ts`
   - Implement URL resolution
   - Add fallback logic
   - Test CDN fallbacks

5. **Update D2 instructions**
   - Add icon generation guidelines to `d2-language-instructions.ts`
   - Include icon syntax examples
   - Document common mappings

#### Success Criteria:
- ✅ 100+ icons organized and accessible
- ✅ IconMatcher successfully finds icons for common terms
- ✅ Fallback logic works correctly
- ✅ AI instructions include icon guidelines

### Phase 2: AI Integration (Week 2)

**Goal**: Integrate icon generation into AI workflow

#### Tasks:
1. **Update system prompts**
   - Add `ICON_GENERATION_INSTRUCTIONS` to system prompt
   - Test AI's understanding of icon guidelines
   - Refine based on AI output

2. **Implement `IconEnhancedGenerationService`**
   - Create post-processing service
   - Parse D2 code to identify nodes
   - Add missing icons automatically
   - Add logging for debugging

3. **Integrate with diagram generation flow**
   - Update `diagram-generation-service.ts`
   - Add icon enhancement step
   - Make it configurable (on/off toggle)

4. **Testing & refinement**
   - Test with various diagram types
   - Evaluate icon selection accuracy
   - Adjust matching algorithm based on results
   - A/B test: AI-generated vs post-processed icons

#### Success Criteria:
- ✅ AI generates diagrams with appropriate icons
- ✅ Post-processing catches missing icons
- ✅ Icon selection accuracy >80%
- ✅ No performance degradation

### Phase 3: UI Controls (Week 3)

**Goal**: Allow users to manually add/edit icons

#### Tasks:
1. **Create IconPicker component**
   ```typescript
   // src/components/icon-picker.tsx
   ```
   - Use shadcn Dialog + Command
   - Display icon grid with search
   - Categorize icons
   - Show preview

2. **Add icon editing to node properties panel**
   - Extend existing node editing UI
   - Add "Change Icon" button
   - Show current icon
   - Allow removal

3. **Implement icon search/filter**
   - Search by keyword
   - Filter by category
   - Recent icons
   - Popular icons

4. **Add icon preview in editor**
   - Show icons in D2 code editor (Monaco)
   - Inline icon preview on hover
   - Click to change

5. **User preferences**
   - Toggle automatic icon generation
   - Preferred icon style
   - Custom icon uploads (future)

#### Success Criteria:
- ✅ Users can easily search and select icons
- ✅ Icon changes reflect in real-time
- ✅ UI is intuitive and polished
- ✅ Follows application design system

### Phase 4: Optimization (Week 4)

**Goal**: Improve performance and user experience

#### Tasks:
1. **Performance optimization**
   - Implement icon preloading
   - Add icon caching (service worker)
   - Lazy load icon picker
   - Optimize icon file sizes

2. **User feedback mechanism**
   - "Was this icon helpful?" UI
   - Track icon selection patterns
   - Learn from user corrections
   - Improve matching algorithm

3. **Analytics & monitoring**
   - Track icon usage statistics
   - Monitor matching accuracy
   - Identify missing icons
   - Log fallback usage

4. **Enhanced semantic matching**
   - Implement Levenshtein distance
   - Add context-aware matching
   - Use diagram type to improve selection
   - Consider node relationships

5. **Documentation**
   - User guide for icon features
   - Developer docs for extending
   - Icon contribution guide
   - Update README

#### Success Criteria:
- ✅ Icon picker loads <100ms
- ✅ User satisfaction with icon selection
- ✅ Clear analytics dashboard
- ✅ Complete documentation

### Phase 5: Advanced Features (Future)

**Goal**: AI-enhanced matching and custom icons

#### Tasks:
1. **Vector embeddings**
   - Implement embedding generation
   - Store embeddings in database
   - Use pgvector for similarity search
   - Improve match accuracy

2. **Custom icon uploads**
   - Allow users to upload custom icons
   - Store in user workspace
   - Share within team/organization
   - Icon moderation/approval

3. **Icon customization**
   - Color customization
   - Size adjustment
   - Position control (near keyword)
   - Style variants

4. **Machine learning**
   - Learn from user corrections
   - Improve matching over time
   - Personalized recommendations
   - A/B testing

---

## 6. UI Component Design

### 6.1 Icon Picker Component

```typescript
// src/components/icon-picker.tsx
'use client';

import { useState } from 'react';
import { Command, CommandInput, CommandList, CommandItem, CommandGroup, CommandEmpty } from '@/components/ui/command';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ICON_SEMANTIC_MAP, type IconCategory } from '@/lib/icon-matcher';

interface IconPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (iconUrl: string) => void;
  currentIcon?: string;
}

export function IconPicker({ open, onOpenChange, onSelect, currentIcon }: IconPickerProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<IconCategory | 'all'>('all');
  
  // Group icons by category
  const iconsByCategory = Object.entries(ICON_SEMANTIC_MAP).reduce((acc, [key, icon]) => {
    if (!acc[icon.category]) {
      acc[icon.category] = [];
    }
    acc[icon.category].push({ key, ...icon });
    return acc;
  }, {} as Record<IconCategory, Array<{ key: string } & typeof ICON_SEMANTIC_MAP[string]>>);
  
  // Filter icons based on search and category
  const filteredIcons = Object.entries(iconsByCategory).reduce((acc, [category, icons]) => {
    if (selectedCategory !== 'all' && category !== selectedCategory) {
      return acc;
    }
    
    const filtered = icons.filter(icon => 
      icon.key.toLowerCase().includes(search.toLowerCase()) ||
      icon.keywords.some(kw => kw.toLowerCase().includes(search.toLowerCase()))
    );
    
    if (filtered.length > 0) {
      acc[category as IconCategory] = filtered;
    }
    
    return acc;
  }, {} as typeof iconsByCategory);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Select Icon</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="all" onValueChange={(v) => setSelectedCategory(v as IconCategory | 'all')}>
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="aws">AWS</TabsTrigger>
            <TabsTrigger value="database">Databases</TabsTrigger>
            <TabsTrigger value="devops">DevOps</TabsTrigger>
            <TabsTrigger value="frontend">Frontend</TabsTrigger>
            <TabsTrigger value="backend">Backend</TabsTrigger>
          </TabsList>
          
          <div className="mt-4">
            <Command>
              <CommandInput 
                placeholder="Search icons..." 
                value={search}
                onValueChange={setSearch}
              />
              <CommandEmpty>No icons found.</CommandEmpty>
              
              <ScrollArea className="h-[400px] mt-2">
                <CommandList>
                  {Object.entries(filteredIcons).map(([category, icons]) => (
                    <CommandGroup key={category} heading={category.toUpperCase()}>
                      <div className="grid grid-cols-6 gap-4 p-2">
                        {icons.map(({ key, localPath }) => (
                          <CommandItem
                            key={key}
                            value={key}
                            onSelect={() => {
                              onSelect(localPath || '');
                              onOpenChange(false);
                            }}
                            className="flex flex-col items-center justify-center p-4 cursor-pointer hover:bg-accent rounded-md transition-colors"
                          >
                            <div className={`w-12 h-12 flex items-center justify-center mb-2 ${
                              currentIcon === localPath ? 'ring-2 ring-primary rounded' : ''
                            }`}>
                              <img 
                                src={localPath} 
                                alt={key}
                                className="w-10 h-10 object-contain"
                                onError={(e) => {
                                  // Fallback to placeholder
                                  e.currentTarget.src = '/icons/general/component.svg';
                                }}
                              />
                            </div>
                            <span className="text-xs text-center text-muted-foreground truncate w-full">
                              {key}
                            </span>
                          </CommandItem>
                        ))}
                      </div>
                    </CommandGroup>
                  ))}
                </CommandList>
              </ScrollArea>
            </Command>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
```

### 6.2 Node Icon Editor

```typescript
// src/components/node-icon-editor.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPicker } from './icon-picker';
import { Image, X } from 'lucide-react';

interface NodeIconEditorProps {
  nodeName: string;
  currentIcon?: string;
  onIconChange: (nodeName: string, iconUrl: string | null) => void;
}

export function NodeIconEditor({ nodeName, currentIcon, onIconChange }: NodeIconEditorProps) {
  const [showPicker, setShowPicker] = useState(false);
  
  const handleIconSelect = (iconUrl: string) => {
    onIconChange(nodeName, iconUrl);
  };
  
  const handleIconRemove = () => {
    onIconChange(nodeName, null);
  };
  
  return (
    <div className="space-y-2">
      <Label>Icon</Label>
      
      <div className="flex items-center gap-2">
        {currentIcon ? (
          <div className="flex items-center gap-2 p-2 border rounded-md">
            <img src={currentIcon} alt="Current icon" className="w-8 h-8" />
            <span className="text-sm text-muted-foreground truncate max-w-[150px]">
              {currentIcon.split('/').pop()}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleIconRemove}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">No icon set</div>
        )}
        
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowPicker(true)}
        >
          <Image className="h-4 w-4 mr-2" />
          {currentIcon ? 'Change' : 'Add'} Icon
        </Button>
      </div>
      
      <IconPicker
        open={showPicker}
        onOpenChange={setShowPicker}
        onSelect={handleIconSelect}
        currentIcon={currentIcon}
      />
    </div>
  );
}
```

### 6.3 Icon Preview in Monaco Editor

```typescript
// src/lib/editor/monaco-icon-preview.ts

import * as monaco from 'monaco-editor';

/**
 * Register icon hover provider for Monaco editor
 * Shows icon preview when hovering over icon URLs
 */
export function registerIconHoverProvider(editor: monaco.editor.IStandaloneCodeEditor) {
  monaco.languages.registerHoverProvider('d2', {
    provideHover: (model, position) => {
      const word = model.getWordAtPosition(position);
      if (!word) return;
      
      const line = model.getLineContent(position.lineNumber);
      
      // Check if this line contains an icon definition
      const iconMatch = line.match(/\.icon:\s*(.+)/);
      if (!iconMatch) return;
      
      const iconPath = iconMatch[1].trim();
      
      // Create hover content with icon preview
      return {
        range: new monaco.Range(
          position.lineNumber,
          word.startColumn,
          position.lineNumber,
          word.endColumn
        ),
        contents: [
          { value: '**Icon Preview**' },
          { 
            value: `![icon](${iconPath})`,
            supportHtml: true
          },
          { value: `\`${iconPath}\`` }
        ]
      };
    }
  });
}

/**
 * Register icon autocomplete provider
 * Suggests available icons when typing .icon:
 */
export function registerIconAutocompleteProvider() {
  monaco.languages.registerCompletionItemProvider('d2', {
    triggerCharacters: [':'],
    provideCompletionItems: (model, position) => {
      const line = model.getLineContent(position.lineNumber);
      
      // Check if we're completing an icon property
      if (!line.includes('.icon:')) return { suggestions: [] };
      
      // Load icon suggestions from ICON_SEMANTIC_MAP
      const suggestions = Object.entries(ICON_SEMANTIC_MAP).map(([key, icon]) => ({
        label: key,
        kind: monaco.languages.CompletionItemKind.Value,
        insertText: icon.localPath || '',
        documentation: `${icon.keywords.join(', ')}`,
        detail: icon.category,
      }));
      
      return { suggestions };
    }
  });
}
```

---

## 7. Testing Strategy

### 7.1 Unit Tests

```typescript
// src/lib/__tests__/icon-matcher.test.ts

import { IconMatcher, ICON_SEMANTIC_MAP } from '@/lib/icon-matcher';

describe('IconMatcher', () => {
  describe('findBestMatch', () => {
    it('should match exact technology names', () => {
      const match = IconMatcher.findBestMatch('PostgreSQL Database');
      expect(match).toBeDefined();
      expect(match?.keywords).toContain('postgresql');
    });
    
    it('should match generic terms', () => {
      const match = IconMatcher.findBestMatch('User Service');
      expect(match).toBeDefined();
      expect(match?.category).toBe('general');
    });
    
    it('should handle fuzzy matching', () => {
      const match = IconMatcher.findBestMatch('postgres db');
      expect(match).toBeDefined();
      expect(match?.keywords).toContain('postgresql');
    });
    
    it('should return null for no match', () => {
      const match = IconMatcher.findBestMatch('xyz123nonsense');
      expect(match).toBeNull();
    });
    
    it('should prefer more specific matches', () => {
      const match = IconMatcher.findBestMatch('AWS Lambda Function');
      expect(match?.localPath).toContain('lambda');
    });
  });
  
  describe('searchIcons', () => {
    it('should return relevant results', () => {
      const results = IconMatcher.searchIcons('database');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(r => r.icon.category === 'database')).toBe(true);
    });
    
    it('should limit results', () => {
      const results = IconMatcher.searchIcons('', 5);
      expect(results.length).toBeLessThanOrEqual(5);
    });
  });
});
```

### 7.2 Integration Tests

```typescript
// src/lib/__tests__/icon-enhanced-generation.test.ts

import { IconEnhancedGenerationService } from '@/lib/server/icon-enhanced-generation-service';

describe('IconEnhancedGenerationService', () => {
  it('should add icons to nodes without them', () => {
    const d2Code = `
      user: User
      database: PostgreSQL
      api: API Service
    `;
    
    const enhanced = IconEnhancedGenerationService.enhanceD2CodeWithIcons(d2Code);
    
    expect(enhanced).toContain('user.icon:');
    expect(enhanced).toContain('database.icon:');
    expect(enhanced).toContain('api.icon:');
  });
  
  it('should not override existing icons', () => {
    const d2Code = `
      user: User
      user.icon: /custom/user.svg
    `;
    
    const enhanced = IconEnhancedGenerationService.enhanceD2CodeWithIcons(d2Code);
    
    // Should not add another icon for user
    const iconMatches = enhanced.match(/user\.icon:/g);
    expect(iconMatches?.length).toBe(1);
  });
  
  it('should suggest appropriate icons', () => {
    const d2Code = `
      redis: Redis Cache
      lambda: AWS Lambda
    `;
    
    const suggestions = IconEnhancedGenerationService.analyzeAndSuggestIcons(d2Code);
    
    expect(suggestions).toHaveLength(2);
    expect(suggestions[0].confidence).toBe('high');
    expect(suggestions[0].suggestedIcon).toContain('redis');
  });
});
```

### 7.3 E2E Tests

```typescript
// e2e/icon-features.spec.ts

import { test, expect } from '@playwright/test';

test.describe('Icon Features', () => {
  test('should generate diagram with icons automatically', async ({ page }) => {
    await page.goto('/');
    
    // Create new diagram
    await page.fill('[data-testid="prompt-input"]', 'Create an e-commerce architecture with PostgreSQL database and Redis cache');
    await page.click('[data-testid="generate-button"]');
    
    // Wait for diagram to render
    await page.waitForSelector('[data-testid="diagram-svg"]');
    
    // Check that icons are present in the SVG
    const svg = await page.locator('[data-testid="diagram-svg"]').innerHTML();
    expect(svg).toContain('postgresql');
    expect(svg).toContain('redis');
  });
  
  test('should allow manual icon selection', async ({ page }) => {
    await page.goto('/diagram/123');
    
    // Open node properties
    await page.click('[data-testid="node-user"]');
    await page.click('[data-testid="edit-node-button"]');
    
    // Open icon picker
    await page.click('[data-testid="add-icon-button"]');
    
    // Search for icon
    await page.fill('[data-testid="icon-search"]', 'user');
    await page.click('[data-testid="icon-user"]');
    
    // Verify icon was added
    await expect(page.locator('[data-testid="current-icon"]')).toBeVisible();
  });
});
```

---

## 8. Performance Considerations

### 8.1 Icon Loading Optimization

```typescript
// src/lib/icon-preloader.ts

/**
 * Preload essential icons on app load
 */
export class IconPreloader {
  private static preloadedIcons = new Set<string>();
  
  /**
   * Preload critical icons used in most diagrams
   */
  static preloadEssentialIcons(): void {
    const essentialIcons = [
      '/icons/general/user.svg',
      '/icons/general/database.svg',
      '/icons/general/server.svg',
      '/icons/general/api.svg',
      '/icons/general/cache.svg',
      '/icons/general/queue.svg',
    ];
    
    this.preloadIcons(essentialIcons);
  }
  
  /**
   * Preload icons from a list of URLs
   */
  static preloadIcons(iconUrls: string[]): void {
    iconUrls.forEach(url => {
      if (!this.preloadedIcons.has(url)) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url;
        link.as = 'image';
        document.head.appendChild(link);
        
        this.preloadedIcons.add(url);
      }
    });
  }
  
  /**
   * Preload icons used in a specific diagram
   */
  static preloadDiagramIcons(d2Code: string): void {
    const iconPattern = /\.icon:\s*([^\s\n]+)/g;
    const matches = d2Code.matchAll(iconPattern);
    
    const iconUrls = Array.from(matches, m => m[1]);
    this.preloadIcons(iconUrls);
  }
}
```

### 8.2 Icon Caching Strategy

```typescript
// src/lib/icon-cache.ts

/**
 * Icon cache with service worker support
 */
export class IconCache {
  private static cache: Map<string, Blob> = new Map();
  
  /**
   * Fetch icon with caching
   */
  static async fetchIcon(url: string): Promise<Blob> {
    // Check memory cache
    if (this.cache.has(url)) {
      return this.cache.get(url)!;
    }
    
    // Check service worker cache
    if ('caches' in window) {
      const cache = await caches.open('icon-cache-v1');
      const cachedResponse = await cache.match(url);
      
      if (cachedResponse) {
        const blob = await cachedResponse.blob();
        this.cache.set(url, blob);
        return blob;
      }
    }
    
    // Fetch from network
    const response = await fetch(url);
    const blob = await response.blob();
    
    // Cache in memory
    this.cache.set(url, blob);
    
    // Cache in service worker
    if ('caches' in window) {
      const cache = await caches.open('icon-cache-v1');
      await cache.put(url, new Response(blob));
    }
    
    return blob;
  }
  
  /**
   * Clear icon cache
   */
  static async clearCache(): Promise<void> {
    this.cache.clear();
    
    if ('caches' in window) {
      await caches.delete('icon-cache-v1');
    }
  }
}
```

---

## 9. Analytics & Monitoring

### 9.1 Icon Usage Tracking

```typescript
// src/lib/analytics/icon-analytics.ts

interface IconUsageEvent {
  iconKey: string;
  iconUrl: string;
  diagramType: string;
  nodeType: string;
  matchMethod: 'ai-generated' | 'auto-enhanced' | 'user-selected';
  timestamp: Date;
}

export class IconAnalytics {
  /**
   * Track icon usage
   */
  static trackIconUsage(event: IconUsageEvent): void {
    // Send to analytics platform (e.g., PostHog, Mixpanel)
    if (typeof window !== 'undefined' && window.analytics) {
      window.analytics.track('Icon Used', {
        icon_key: event.iconKey,
        icon_url: event.iconUrl,
        diagram_type: event.diagramType,
        node_type: event.nodeType,
        match_method: event.matchMethod,
        timestamp: event.timestamp,
      });
    }
  }
  
  /**
   * Track icon search
   */
  static trackIconSearch(query: string, resultsCount: number): void {
    if (typeof window !== 'undefined' && window.analytics) {
      window.analytics.track('Icon Searched', {
        query,
        results_count: resultsCount,
      });
    }
  }
  
  /**
   * Track icon selection accuracy
   */
  static trackIconAccuracy(
    suggestedIcon: string,
    selectedIcon: string,
    wasChanged: boolean
  ): void {
    if (typeof window !== 'undefined' && window.analytics) {
      window.analytics.track('Icon Selection Accuracy', {
        suggested_icon: suggestedIcon,
        selected_icon: selectedIcon,
        was_changed: wasChanged,
        accuracy: wasChanged ? 'incorrect' : 'correct',
      });
    }
  }
}
```

---

## 10. Future Enhancements

### 10.1 Custom Icon Uploads

Allow users to upload and use custom icons:

- Upload interface in workspace settings
- Store in Supabase Storage
- Validate file size and format
- Generate thumbnails
- Share within team/organization

### 10.2 Icon Style Variants

Support different icon styles:

- Outline vs Filled
- Color vs Monochrome
- Light vs Dark theme variants
- Size variations (small, medium, large)

### 10.3 AI Icon Generation

Generate custom icons using AI:

- Integrate with DALL-E or Midjourney API
- Generate icons based on description
- Style matching with existing icons
- Automatic background removal

### 10.4 Icon Relationships

Smart icon suggestions based on relationships:

- If node A has PostgreSQL icon and connects to node B (database), suggest PostgreSQL for node B
- Learn common icon combinations (e.g., React + Node.js + MongoDB stack)
- Template-based icon sets for common architectures

---

## 11. Security & Privacy

### 11.1 Icon URL Validation

```typescript
// src/lib/security/icon-validator.ts

export class IconValidator {
  private static ALLOWED_DOMAINS = [
    'localhost',
    'icons.terrastruct.com',
    'cdn.simpleicons.org',
    'cdn.jsdelivr.net',
  ];
  
  /**
   * Validate icon URL for security
   */
  static isValidIconUrl(url: string): boolean {
    try {
      // Allow relative URLs (self-hosted)
      if (url.startsWith('/')) {
        return true;
      }
      
      const parsedUrl = new URL(url);
      
      // Check protocol
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return false;
      }
      
      // Check domain whitelist
      const isAllowed = this.ALLOWED_DOMAINS.some(domain => 
        parsedUrl.hostname === domain || parsedUrl.hostname.endsWith(`.${domain}`)
      );
      
      return isAllowed;
    } catch {
      return false;
    }
  }
  
  /**
   * Sanitize icon URL
   */
  static sanitizeIconUrl(url: string): string {
    if (!this.isValidIconUrl(url)) {
      console.warn(`Invalid icon URL: ${url}`);
      return '/icons/general/component.svg'; // Fallback
    }
    
    return url;
  }
}
```

---

## 12. Documentation for Users

### 12.1 User Guide (to be created in `/docs/user-guide/`)

**Topics to cover:**
1. How automatic icon generation works
2. How to manually add/change icons
3. How to search for icons
4. Best practices for icon usage
5. Troubleshooting icon issues

### 12.2 Developer Guide (to be created in `/docs/developer-guide/`)

**Topics to cover:**
1. Icon matcher architecture
2. How to add new icons
3. How to extend semantic mapping
4. API documentation
5. Contributing icons

---

## 13. Success Metrics

### Key Performance Indicators (KPIs)

1. **Icon Usage Rate**
   - Target: >70% of generated diagrams have icons
   - Measure: % of diagrams with at least one icon

2. **Icon Selection Accuracy**
   - Target: >80% of auto-selected icons are not changed by users
   - Measure: % of icons not manually changed

3. **User Satisfaction**
   - Target: >4.5/5 rating for icon feature
   - Measure: In-app survey responses

4. **Performance Impact**
   - Target: <50ms added to diagram generation
   - Measure: Average time for icon enhancement

5. **Icon Coverage**
   - Target: >90% of common node types have matching icons
   - Measure: % of nodes successfully matched to icons

---

## Conclusion

This comprehensive icon integration design provides a robust, scalable solution for automatically enhancing D2 diagrams with professional icons. The multi-phase approach allows for iterative development and testing, while the hybrid automatic/manual system ensures flexibility for all user types.

**Next Steps:**
1. Review and approve this design plan
2. Begin Phase 1 implementation (icon infrastructure)
3. Set up project tracking for each phase
4. Schedule regular progress reviews

**Questions or Feedback:**
- Create issues in the project repository
- Discuss in team meetings
- Iterate on the design as needed
