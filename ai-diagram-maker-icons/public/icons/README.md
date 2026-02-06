# Icons Directory

This directory contains custom icons served via CDN at `icons.aidiagrammaker.com`.

## Structure

```
icons/
├── aws/              # Amazon Web Services
│   ├── ec2-instance.svg
│   ├── lambda.svg
│   ├── s3-bucket.svg
│   └── rds.svg
├── azure/            # Microsoft Azure
│   ├── virtual-machine.svg
│   └── blob-storage.svg
├── gcp/              # Google Cloud Platform
│   ├── compute-engine.svg
│   └── cloud-storage.svg
├── tech/             # Technology & Tools
│   ├── postgresql.svg
│   ├── mongodb.svg
│   ├── redis.svg
│   ├── typescript.svg
│   └── react.svg
├── arrows/           # Arrow Graphics
│   ├── arrow-right.svg
│   ├── arrow-curved.svg
│   └── arrow-dashed.svg
├── essentials/       # Essential UI Elements
│   ├── circle.svg
│   ├── square.svg
│   └── star.svg
├── social/           # Social Media
│   └── github.svg
├── dev/              # Development Tools
│   └── vscode.svg
├── emotions/         # Emotion Icons
│   └── smile.svg
├── infra/            # Infrastructure
│   └── server.svg
└── icons/            # Generic/Misc
    └── generic.svg
```

**Note:** Icons are stored directly in category folders. Subcategory information is in metadata only.

## Adding New Icons

### 1. Choose Correct Directory

Place your icon in: `{category}/{icon-name}.svg`

Example:
```bash
# PostgreSQL database icon
tech/postgresql.svg

# EC2 instance icon
aws/ec2-instance.svg

# Curved arrow
arrows/arrow-right-curved.svg
```

### 2. File Naming Rules

- ✅ Use lowercase
- ✅ Use hyphens for spaces
- ✅ Be descriptive but concise
- ✅ Use `.svg` extension (preferred)
- ❌ No spaces
- ❌ No special characters
- ❌ No uppercase

**Good:**
- `postgresql-database.svg`
- `ec2-instance.svg`
- `curved-arrow-right.svg`

**Bad:**
- `PostgreSQL Database.svg` (spaces, uppercase)
- `ec2_instance.svg` (underscore)
- `arrow->.svg` (special character)

### 3. Sync Metadata

After adding icons, run:

```bash
npm run sync:custom
```

This will:
- Scan this directory
- Generate metadata in `data/icons-custom.json`
- Validate file structure

### 4. Commit Changes

```bash
git add public/icons/
git add data/icons-custom.json
git commit -m "Add new icons"
git push
```

## URL Structure

Icons in this directory are accessible via:

```
https://icons.aidiagrammaker.com/icons/{category}/{filename}
```

**Examples:**
- `https://icons.aidiagrammaker.com/icons/tech/postgresql.svg`
- `https://icons.aidiagrammaker.com/icons/aws/ec2-instance.svg`
- `https://icons.aidiagrammaker.com/icons/arrows/arrow-right-curved.svg`

## Icon Requirements

### Format
- **Preferred:** SVG (vector, scalable, small file size)
- **Accepted:** PNG, JPG (will work but SVG is better)

### Size
- SVG: Any size (will scale)
- PNG/JPG: Minimum 256x256px recommended

### File Size
- Keep under 50KB per icon
- Optimize SVGs before adding:
  ```bash
  svgo your-icon.svg
  ```

### Content
- Icons should be simple and clear
- Work well at small sizes (32x32px)
- Use consistent stroke width
- Prefer monochrome or limited colors

## Optimization

### Before Adding Icons

```bash
# Install SVGO
npm install -g svgo

# Optimize single file
svgo your-icon.svg

# Optimize directory
svgo -f ./your-icons-directory
```

### Convert PNG to SVG (if needed)

Use online tools or:
```bash
# ImageMagick
convert icon.png icon.svg

# Inkscape
inkscape icon.png --export-plain-svg=icon.svg
```

## CDN & Caching

All icons in this directory are:
- ✅ Served via Vercel Edge Network (150+ locations globally)
- ✅ Cached with `Cache-Control: public, max-age=31536000, immutable`
- ✅ CORS-enabled (`Access-Control-Allow-Origin: *`)
- ✅ Compressed automatically (gzip/brotli)

## Troubleshooting

### Icon Not Loading

1. **Check file exists:**
   ```bash
   ls -la public/icons/tech/postgresql.svg
   ```

2. **Check file permissions:**
   ```bash
   chmod 644 public/icons/tech/postgresql.svg
   ```

3. **Sync metadata:**
   ```bash
   npm run sync:custom
   ```

4. **Test locally:**
   ```bash
   npm run dev
   # Visit: http://localhost:3000/icons/tech/postgresql.svg
   ```

### Icon Not in Metadata

Run sync command:
```bash
npm run sync:custom
```

### Wrong Category

Move file to correct location:
```bash
# Move icon to correct category
mv public/icons/old-category/icon.svg \
   public/icons/new-category/icon.svg

# Sync metadata
npm run sync:custom
```

## Best Practices

1. **Organize by Purpose**
   - Keep related icons together
   - Use clear category/subcategory structure

2. **Consistent Naming**
   - Follow naming conventions
   - Be descriptive

3. **Optimize Before Adding**
   - Run SVGO on SVG files
   - Compress PNG/JPG files

4. **Test Locally First**
   - Always test with `npm run dev`
   - Verify icon displays correctly

5. **Commit Related Changes Together**
   - Group related icon additions
   - Write clear commit messages

## Examples

### Adding AWS Icons

```bash
# Add icons to aws category directory
cp lambda.svg public/icons/aws/
cp s3-bucket.svg public/icons/aws/
cp rds.svg public/icons/aws/

# Sync metadata
npm run sync:custom

# Commit
git add public/icons/aws/ data/icons-custom.json
git commit -m "Add AWS service icons (Lambda, S3, RDS)"
```

### Adding Tech Stack Icons

```bash
# Add to tech category directory
cp postgresql.svg public/icons/tech/
cp mongodb.svg public/icons/tech/
cp redis.svg public/icons/tech/

# Sync and commit
npm run sync:custom
git add public/icons/tech/ data/icons-custom.json
git commit -m "Add database technology icons"
```

## Resources

- [SVGO - SVG Optimizer](https://github.com/svg/svgo)
- [Vercel CDN Documentation](https://vercel.com/docs/concepts/edge-network/overview)
- [Project Documentation](../../docs/)
