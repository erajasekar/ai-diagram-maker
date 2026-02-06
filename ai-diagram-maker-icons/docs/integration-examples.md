# Integration Examples

## Using Icons in External Applications

This guide shows how to integrate icons from `icons.aidiagrammaker.com` into your applications.

## Direct CDN Usage (Recommended for Known Icons)

### HTML
```html
<!-- Simple image tag -->
<img 
  src="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg"
  alt="PostgreSQL"
  width="64"
  height="64"
/>

<!-- With lazy loading -->
<img 
  src="https://icons.aidiagrammaker.com/icons/aws/ec2-instance.svg"
  alt="EC2 Instance"
  loading="lazy"
  width="48"
  height="48"
/>
```

### React/Next.js
```tsx
import Image from 'next/image';

export function DatabaseIcon() {
  return (
    <Image
      src="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg"
      alt="PostgreSQL"
      width={64}
      height={64}
    />
  );
}

// Dynamic icon component
interface IconProps {
  category: string;
  name: string;
  size?: number;
}

export function CDNIcon({ category, name, size = 48 }: IconProps) {
  const url = `https://icons.aidiagrammaker.com/icons/${category}/${name}.svg`;
  
  return (
    <img 
      src={url}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
    />
  );
}

// Usage
<CDNIcon category="tech" name="postgresql" />
```

### CSS Background
```css
.database-icon {
  width: 64px;
  height: 64px;
  background-image: url('https://icons.aidiagrammaker.com/icons/tech/postgresql.svg');
  background-size: contain;
  background-repeat: no-repeat;
}
```

## API Usage (Recommended for Search/Dynamic Selection)

### JavaScript/TypeScript Client

```typescript
// Icon API Client
class IconAPIClient {
  private baseURL = 'https://icons.aidiagrammaker.com/api';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  async searchIcons(query: {
    query: string;
    category?: string;
    source?: string;
    limit?: number;
    offset?: number;
  }) {
    return this.request('/icons/search', {
      method: 'POST',
      body: JSON.stringify(query),
    });
  }

  async getIconsByCategory(
    category: string,
    options?: {
      subcategory?: string;
      limit?: number;
      offset?: number;
    }
  ) {
    const params = new URLSearchParams();
    if (options?.subcategory) params.set('subcategory', options.subcategory);
    if (options?.limit) params.set('limit', options.limit.toString());
    if (options?.offset) params.set('offset', options.offset.toString());

    const query = params.toString() ? `?${params}` : '';
    return this.request(`/icons/category/${category}${query}`);
  }

  async getIcon(id: string) {
    return this.request(`/icons/${id}`);
  }

  async getCategories() {
    return this.request('/categories');
  }
}

// Usage
const iconClient = new IconAPIClient('your-api-key');

// Search for database icons
const results = await iconClient.searchIcons({
  query: 'database',
  category: 'tech',
  limit: 10,
});

console.log(results.icons);

// Get all AWS compute icons
const awsCompute = await iconClient.getIconsByCategory('aws', {
  subcategory: 'compute',
  limit: 50,
});
```

### React Hook

```typescript
// useIconSearch.ts
import { useState, useEffect } from 'react';

interface Icon {
  id: string;
  name: string;
  url: string;
  category: string;
  subcategory: string;
  keywords: string[];
}

interface SearchResult {
  icons: Icon[];
  total: number;
  took: number;
}

export function useIconSearch(query: string, apiKey: string) {
  const [data, setData] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!query) {
      setData(null);
      return;
    }

    const searchIcons = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          'https://icons.aidiagrammaker.com/api/icons/search',
          {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query, limit: 20 }),
          }
        );

        if (!response.ok) {
          throw new Error('Search failed');
        }

        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchIcons, 300);
    return () => clearTimeout(debounce);
  }, [query, apiKey]);

  return { data, loading, error };
}

// Usage in component
function IconPicker() {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, loading, error } = useIconSearch(searchQuery, 'your-api-key');

  return (
    <div>
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search icons..."
      />

      {loading && <div>Loading...</div>}
      {error && <div>Error: {error.message}</div>}
      
      {data && (
        <div className="icon-grid">
          {data.icons.map((icon) => (
            <div key={icon.id} className="icon-item">
              <img 
                src={`https://icons.aidiagrammaker.com${icon.url}`}
                alt={icon.name}
                width={48}
                height={48}
              />
              <span>{icon.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### Python Client

```python
import requests
from typing import Optional, List, Dict, Any

class IconAPIClient:
    def __init__(self, api_key: str, base_url: str = "https://icons.aidiagrammaker.com/api"):
        self.api_key = api_key
        self.base_url = base_url
        self.headers = {
            "x-api-key": api_key,
            "Content-Type": "application/json"
        }
    
    def search_icons(
        self, 
        query: str,
        category: Optional[str] = None,
        source: Optional[str] = None,
        limit: int = 20,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Search for icons"""
        payload = {
            "query": query,
            "limit": limit,
            "offset": offset
        }
        
        if category:
            payload["category"] = category
        if source:
            payload["source"] = source
            
        response = requests.post(
            f"{self.base_url}/icons/search",
            json=payload,
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def get_icons_by_category(
        self,
        category: str,
        subcategory: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Get icons by category"""
        params = {"limit": limit, "offset": offset}
        if subcategory:
            params["subcategory"] = subcategory
            
        response = requests.get(
            f"{self.base_url}/icons/category/{category}",
            params=params,
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()
    
    def get_categories(self) -> Dict[str, Any]:
        """List all categories"""
        response = requests.get(
            f"{self.base_url}/categories",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()

# Usage
client = IconAPIClient(api_key="your-api-key")

# Search for database icons
results = client.search_icons("database", category="tech", limit=10)
for icon in results["icons"]:
    print(f"{icon['name']}: {icon['url']}")

# Get AWS compute icons
aws_icons = client.get_icons_by_category("aws", subcategory="compute")
print(f"Found {aws_icons['total']} AWS compute icons")
```

## Diagram Integration Examples

### Mermaid Diagram with Icons

```mermaid
graph LR
    A[Application]
    B[Database]
    C[Storage]
    
    A -->|queries| B
    A -->|stores| C
    
    style A fill:#fff,stroke:#333
    style B fill:#336791
    style C fill:#569A31
```

### React Flow with Dynamic Icons

```tsx
import ReactFlow, { Node } from 'reactflow';

const nodes: Node[] = [
  {
    id: '1',
    type: 'custom',
    position: { x: 0, y: 0 },
    data: {
      label: 'PostgreSQL',
      icon: 'https://icons.aidiagrammaker.com/icons/tech/postgresql.svg'
    }
  },
  {
    id: '2',
    type: 'custom',
    position: { x: 200, y: 0 },
    data: {
      label: 'Redis',
      icon: 'https://icons.aidiagrammaker.com/icons/tech/redis.svg'
    }
  }
];

function CustomNode({ data }: { data: any }) {
  return (
    <div className="custom-node">
      <img src={data.icon} alt={data.label} width={48} height={48} />
      <div>{data.label}</div>
    </div>
  );
}

export function DiagramFlow() {
  return (
    <ReactFlow
      nodes={nodes}
      nodeTypes={{ custom: CustomNode }}
    />
  );
}
```

## Performance Best Practices

### 1. Use CDN URLs Directly When Possible
```tsx
// ✅ Good - Direct CDN access (fastest)
<img src="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg" />

// ❌ Avoid - Unnecessary API call
const icon = await api.getIcon('tech-postgresql-xyz');
<img src={icon.url} />
```

### 2. Cache API Results
```typescript
// Cache search results
const cache = new Map<string, SearchResult>();

async function searchWithCache(query: string) {
  if (cache.has(query)) {
    return cache.get(query);
  }
  
  const result = await iconClient.searchIcons({ query });
  cache.set(query, result);
  return result;
}
```

### 3. Lazy Load Icons
```tsx
<img 
  src="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg"
  loading="lazy"  // Browser-native lazy loading
  decoding="async" // Non-blocking decode
/>
```

### 4. Preload Critical Icons
```html
<link 
  rel="preload" 
  as="image" 
  href="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg"
/>
```

## CORS Configuration

All icons support CORS by default:
- `Access-Control-Allow-Origin: *`
- Works from any domain
- No additional configuration needed

## Error Handling

```typescript
async function loadIconSafely(url: string, fallback: string) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Icon not found');
    return url;
  } catch (error) {
    console.error('Failed to load icon:', error);
    return fallback; // Return fallback icon
  }
}

// Usage
const iconUrl = await loadIconSafely(
  'https://icons.aidiagrammaker.com/icons/tech/postgresql.svg',
  '/fallback-icon.svg'
);
```
