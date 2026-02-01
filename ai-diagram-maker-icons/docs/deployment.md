# Deployment Guide

Complete guide for deploying the Icon Search Tool to production.

## Vercel Deployment (Recommended)

Vercel is the recommended platform for deploying Next.js applications. It provides automatic builds, serverless functions, and global CDN.

### Prerequisites

- Vercel account ([vercel.com](https://vercel.com))
- Vercel CLI installed: `npm i -g vercel`
- Git repository pushed to GitHub/GitLab/Bitbucket

### Quick Deploy

1. **Install Vercel CLI**:
```bash
npm i -g vercel
```

2. **Import icon data**:
```bash
npm run import:terrastruct
git add data/
git commit -m "chore: import icon data"
git push
```

3. **Deploy**:
```bash
vercel
```

Follow the prompts to link your project to Vercel.

4. **Set environment variables**:
```bash
vercel env add API_KEY production
# Enter your secure API key when prompted

# Optional: Add Anthropic API key for metadata generation
vercel env add ANTHROPIC_API_KEY production
```

5. **Deploy to production**:
```bash
vercel --prod
```

Your API will be live at `https://your-project.vercel.app`

### Custom Domain

1. Go to your Vercel project settings
2. Navigate to **Domains**
3. Add `icons.aidiagrammaker.com`
4. Update DNS records as instructed by Vercel

### Automatic Deployments

Vercel automatically deploys:
- **Production**: Pushes to `main` branch → `icons.aidiagrammaker.com`
- **Preview**: Pushes to other branches → `branch-name.your-project.vercel.app`

### Environment Variables in Vercel

Set environment variables in the Vercel dashboard:

1. Go to **Project Settings** → **Environment Variables**
2. Add the following variables:

| Variable | Value | Environment |
|----------|-------|-------------|
| `API_KEY` | Your secure API key | Production, Preview |
| `NODE_ENV` | `production` | Production |
| `ANTHROPIC_API_KEY` | Claude API key (optional) | Production |

---

## Docker Deployment

Deploy using Docker containers for custom infrastructure.

### Dockerfile

Create `Dockerfile` in project root:

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Import icon data
RUN npm run import:terrastruct

# Build Next.js
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/data ./data

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### Build and Run

```bash
# Build image
docker build -t icon-search-tool .

# Run container
docker run -p 3000:3000 \
  -e API_KEY="your-api-key" \
  -e NODE_ENV="production" \
  icon-search-tool
```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  icon-search-api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - API_KEY=${API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

Run with:
```bash
docker-compose up -d
```

---

## AWS Deployment

Deploy to AWS using Elastic Beanstalk or ECS.

### AWS Elastic Beanstalk

1. **Install EB CLI**:
```bash
pip install awsebcli
```

2. **Initialize EB**:
```bash
eb init -p node.js-18 icon-search-tool
```

3. **Create environment**:
```bash
eb create production-env
```

4. **Set environment variables**:
```bash
eb setenv API_KEY="your-api-key" NODE_ENV="production"
```

5. **Deploy**:
```bash
eb deploy
```

### AWS ECS (Fargate)

1. Push Docker image to ECR
2. Create ECS cluster
3. Define task definition with environment variables
4. Create service with load balancer
5. Configure auto-scaling

---

## Other Platforms

### Netlify

1. Connect GitHub repository
2. Set build command: `npm run build`
3. Set publish directory: `.next`
4. Add environment variables in Netlify dashboard
5. Deploy

### Railway

1. Connect GitHub repository
2. Railway auto-detects Next.js
3. Add environment variables
4. Deploy

### Render

1. Create new Web Service
2. Connect GitHub repository
3. Build command: `npm run build`
4. Start command: `npm start`
5. Add environment variables
6. Deploy

---

## Pre-Deployment Checklist

Before deploying to production, ensure:

- [ ] Icon data imported (`npm run import:terrastruct`)
- [ ] Build succeeds locally (`npm run build`)
- [ ] All tests pass (if applicable)
- [ ] Environment variables configured
- [ ] API key is secure and not hardcoded
- [ ] `.env.local` not committed to repository
- [ ] `.gitignore` includes sensitive files
- [ ] Health check endpoint working (`/api/health`)
- [ ] API endpoints tested with valid/invalid keys
- [ ] Performance meets targets (< 10ms search)
- [ ] Custom domain configured (if applicable)
- [ ] SSL/TLS enabled (HTTPS)
- [ ] CORS configured if needed

---

## Post-Deployment

### Verify Deployment

```bash
# Check health
curl https://icons.aidiagrammaker.com/api/health

# Test search
curl -X POST https://icons.aidiagrammaker.com/api/icons/search \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","limit":5}'

# Test icon retrieval
curl https://icons.aidiagrammaker.com/api/icons/terrastruct-database-001 \
  -H "x-api-key: your-api-key"

# Test categories
curl https://icons.aidiagrammaker.com/api/categories \
  -H "x-api-key: your-api-key"
```

### Monitor Performance

- Check response times in Vercel Analytics
- Monitor error rates in logs
- Track API usage patterns
- Set up alerts for downtime

### Logging

Logs are available in:
- **Vercel**: Project → Deployments → View Logs
- **Docker**: `docker logs <container-id>`
- **AWS**: CloudWatch Logs

### Rollback

If issues occur:

**Vercel**:
```bash
vercel rollback
```

**Docker**:
```bash
docker-compose down
docker-compose up -d --build --force-recreate
```

---

## Updating Icon Data

To update icon data in production:

1. **Run import locally**:
```bash
npm run import:terrastruct
npm run import:custom
```

2. **Commit and push**:
```bash
git add data/
git commit -m "chore: update icon data"
git push
```

3. **Vercel auto-deploys**, or manually trigger:
```bash
vercel --prod
```

---

## Environment Variables Reference

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `API_KEY` | API key for authentication | `sk-prod-abc123xyz789` |

### Optional

| Variable | Description | Example | Default |
|----------|-------------|---------|---------|
| `NODE_ENV` | Node environment | `production` | `development` |
| `PORT` | Server port | `3000` | `3000` |
| `ANTHROPIC_API_KEY` | Claude API key for metadata generation | `sk-ant-...` | - |

### Security Notes

- Never commit API keys to version control
- Use different keys for development and production
- Rotate keys periodically
- Store keys securely in platform-specific secret managers

---

## Performance Optimization

### Caching

Consider adding caching headers:

```typescript
// In API routes
return NextResponse.json(data, {
  headers: {
    'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
  },
});
```

### CDN

Vercel provides automatic CDN caching. For other platforms:
- Use Cloudflare for CDN and DDoS protection
- Configure edge caching for static assets
- Enable compression (gzip/brotli)

### Database Scaling

For future scaling beyond JSON files:
- Consider migrating to PostgreSQL or MongoDB
- Use read replicas for high read volume
- Implement Redis caching for hot data

---

## Troubleshooting

### Build Fails

**Error**: `Module not found`
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

**Error**: `Type error in icon-storage.ts`
```bash
# Run type checking
npm run type-check
# Fix type errors
```

### Runtime Errors

**Error**: `ENOENT: no such file or directory, open 'data/icons-terrastruct.json'`
- Ensure icon data is imported before deployment
- Run `npm run import:terrastruct`
- Commit `data/` directory to git

**Error**: `UNAUTHORIZED`
- Check `API_KEY` environment variable is set
- Verify API key matches between client and server

### Performance Issues

If search takes > 10ms:
- Check icon count (should be < 10,000)
- Verify index builds at startup
- Check server memory constraints
- Consider upgrading server resources

---

## Security

### API Key Best Practices

- Generate strong, random keys (min 32 characters)
- Use environment variables, never hardcode
- Rotate keys quarterly
- Implement rate limiting (future enhancement)
- Log authentication failures

### HTTPS

Always use HTTPS in production:
- Vercel provides automatic SSL
- For custom domains, ensure SSL certificate is valid
- Redirect HTTP to HTTPS

### CORS

If API will be called from browsers, configure CORS:

```typescript
// In API routes
const headers = {
  'Access-Control-Allow-Origin': 'https://aidiagrammaker.com',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'x-api-key, Content-Type',
};
```

---

## Monitoring & Alerts

### Set Up Monitoring

**Vercel**:
- Enable Analytics in project settings
- Set up uptime monitoring with Vercel Monitoring

**External Tools**:
- [UptimeRobot](https://uptimerobot.com) - Free uptime monitoring
- [Pingdom](https://www.pingdom.com) - Performance monitoring
- [Sentry](https://sentry.io) - Error tracking

### Key Metrics to Monitor

- **Uptime**: Should be 99.9%+
- **Response time**: Search < 10ms, other endpoints < 50ms
- **Error rate**: < 0.1%
- **API key usage**: Track per-key request counts

---

## Backup & Recovery

### Data Backup

Icon data is stored in JSON files in the `data/` directory:

```bash
# Backup data directory
tar -czf icon-data-backup-$(date +%Y%m%d).tar.gz data/

# Upload to cloud storage
aws s3 cp icon-data-backup-*.tar.gz s3://backups/icon-search/
```

### Restore from Backup

```bash
# Download backup
aws s3 cp s3://backups/icon-search/icon-data-backup-20260201.tar.gz .

# Extract
tar -xzf icon-data-backup-20260201.tar.gz

# Redeploy
git add data/
git commit -m "restore: icon data from backup"
git push
```

---

## Support

For deployment issues:
- Check [Vercel Documentation](https://vercel.com/docs)
- Review logs in platform dashboard
- Contact support@aidiagrammaker.com

---

**Last Updated**: February 1, 2026  
**Version**: 1.0.0
