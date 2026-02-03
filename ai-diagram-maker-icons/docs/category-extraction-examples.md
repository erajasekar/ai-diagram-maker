# Category & Subcategory Extraction Examples

This document demonstrates how categories and subcategories are automatically extracted from icon URLs with **zero manual mapping**.

## Extraction Strategy

- **Category**: First path segment after domain (e.g., `aws`, `azure`, `dev`)
- **Subcategory**: Combination of category + second path segment (e.g., `aws-analytics`, `dev-docker`)
- **Normalization**: All values converted to lowercase with hyphens

## Real Examples

### AWS Icons (Multi-level)

| URL | Category | Subcategory |
|-----|----------|-------------|
| `icons.terrastruct.com/aws/Analytics/Amazon-Athena.svg` | `aws` | `aws-analytics` |
| `icons.terrastruct.com/aws/Compute/Amazon-EC2.svg` | `aws` | `aws-compute` |
| `icons.terrastruct.com/aws/Database/Amazon-RDS.svg` | `aws` | `aws-database` |
| `icons.terrastruct.com/aws/Storage/Amazon-S3.svg` | `aws` | `aws-storage` |
| `icons.terrastruct.com/aws/Security, Identity, & Compliance/AWS-IAM.svg` | `aws` | `aws-security-identity-compliance` |

### Azure Icons (Multi-level)

| URL | Category | Subcategory |
|-----|----------|-------------|
| `icons.terrastruct.com/azure/AI and ML Service Color/Azure-ML.svg` | `azure` | `azure-ai-ml-service-color` |
| `icons.terrastruct.com/azure/Compute Service Color/Azure-VM.svg` | `azure` | `azure-compute-service-color` |
| `icons.terrastruct.com/azure/Databases Service Color/Azure-SQL.svg` | `azure` | `azure-databases-service-color` |

### GCP Icons (Multi-level)

| URL | Category | Subcategory |
|-----|----------|-------------|
| `icons.terrastruct.com/gcp/Compute/Compute-Engine.svg` | `gcp` | `gcp-compute` |

### Dev Tools (Single-level)

| URL | Category | Subcategory |
|-----|----------|-------------|
| `icons.terrastruct.com/dev/docker.svg` | `dev` | `dev` |
| `icons.terrastruct.com/dev/javascript.svg` | `dev` | `dev` |
| `icons.terrastruct.com/dev/python.svg` | `dev` | `dev` |
| `icons.terrastruct.com/dev/postgresql.svg` | `dev` | `dev` |

### Other Categories

| URL | Category | Subcategory |
|-----|----------|-------------|
| `icons.terrastruct.com/arrows/curved-arrow.svg` | `arrows` | `arrows` |
| `icons.terrastruct.com/essentials/117-database.svg` | `essentials` | `essentials` |
| `icons.terrastruct.com/tech/server.svg` | `tech` | `tech` |
| `icons.terrastruct.com/infra/022-hosting.svg` | `infra` | `infra` |

## API Usage Examples

### Filter by Category

```http
GET /api/icons/search?category=aws&q=database
```

Returns all AWS icons related to databases (from any AWS subcategory).

### Filter by Subcategory

```http
GET /api/icons/search?subcategory=aws-analytics&q=data
```

Returns only AWS Analytics icons related to data.

### List All Categories

```http
GET /api/categories
```

Response:
```json
{
  "categories": [
    "arrows",
    "aws", 
    "azure",
    "dev",
    "essentials",
    "gcp",
    "icons",
    "images",
    "infra",
    "social",
    "tech"
  ],
  "categoryMap": {
    "aws": [
      "aws-analytics",
      "aws-application-integration",
      "aws-ar-vr",
      "aws-blockchain",
      "aws-compute",
      "aws-database",
      "aws-developer-tools",
      "aws-game-tech",
      "aws-iot",
      "aws-machine-learning",
      "aws-management-governance",
      "aws-media-services",
      "aws-migration-transfer",
      "aws-mobile",
      "aws-networking-content-delivery",
      "aws-quantum-technologies",
      "aws-robotics",
      "aws-satellite",
      "aws-security-identity-compliance",
      "aws-storage"
    ],
    "azure": [
      "azure-ai-ml-service-color",
      "azure-analytics-service-color",
      "azure-compute-service-color",
      "azure-container-service-color",
      "azure-databases-service-color",
      "azure-devops-service-color",
      "azure-general-service-icons",
      "azure-identity-service-color",
      "azure-integration-service-color",
      "azure-iot-service-color",
      "azure-management-governance-service-color",
      "azure-migrate-service-color",
      "azure-networking-service-color",
      "azure-security-service-color",
      "azure-storage-service-color",
      "azure-web-service-color"
    ],
    "dev": ["dev"],
    "arrows": ["arrows"],
    "essentials": ["essentials"],
    "infra": ["infra"],
    "tech": ["tech"]
  }
}
```

## Benefits

✅ **Zero Manual Mapping**: Categories extracted directly from URL structure  
✅ **Natural Organization**: Preserves semantic meaning from icon source  
✅ **Future-Proof**: New icon sources work automatically  
✅ **Type-Safe**: Regex validation ensures consistent formatting  
✅ **Flexible Filtering**: Filter broadly by category or precisely by subcategory  
✅ **Self-Documenting**: Clear hierarchy visible in data structure  

## Migration Path

When re-importing icons with the new schema:

1. All existing icons will have `category` and `subcategory` extracted from URLs
2. No manual categorization needed
3. Categories will match the source structure (aws, azure, gcp, dev, etc.)
4. Subcategories will provide more granular filtering (aws-analytics, aws-compute, etc.)
