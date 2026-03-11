# Deployment Guide

## Local Development

### Prerequisites
- Node.js 20+
- npm or yarn
- Supabase CLI
- Docker (optional)

### Setup

1. Clone repository
```bash
git clone https://github.com/your-org/ai-qa-automation-platform.git
cd ai-qa-automation-platform
```

2. Install dependencies
```bash
npm install
```

3. Setup environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

4. Start Supabase
```bash
npm run supabase:start
```

5. Run migrations
```bash
supabase db reset
```

6. Start services
```bash
npm run dev
```

Services will run on:
- Dashboard: http://localhost:3000
- API Server: http://localhost:3001
- MCP Server: http://localhost:4001
- Supabase Studio: http://localhost:54323

## Docker Deployment

### Build images
```bash
docker-compose build
```

### Start containers
```bash
docker-compose up -d
```

### Stop containers
```bash
docker-compose down
```

## Production Deployment

### Vercel (Dashboard)

1. Install Vercel CLI
```bash
npm i -g vercel
```

2. Deploy
```bash
cd apps/dashboard
vercel --prod
```

### Railway (API + MCP)

1. Create Railway project
2. Connect GitHub repo
3. Add services:
   - api-server
   - mcp-server
4. Set environment variables
5. Deploy

### Supabase (Database)

1. Create project at https://supabase.com
2. Run migrations:
```bash
supabase db push
```
3. Update .env with production credentials

## CI/CD Setup

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 20
      
      - name: Install dependencies
        run: npm install
      
      - name: Build
        run: npm run build
      
      - name: Deploy to Railway
        run: railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

### GitLab CI

Create `.gitlab-ci.yml`:

```yaml
stages:
  - build
  - deploy

build:
  stage: build
  script:
    - npm install
    - npm run build

deploy:
  stage: deploy
  script:
    - railway up
  only:
    - main
```

## Environment Variables

### Required
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_KEY` - Supabase anon key
- `OPENAI_API_KEY` - OpenAI API key

### Optional
- `MCP_SERVER_URL` - MCP server URL (default: http://localhost:4001)
- `HEADLESS` - Run browser headless (default: true)
- `PORT` - API server port (default: 3001)

## Monitoring

### Logs
```bash
# API Server
docker logs api-server -f

# MCP Server
docker logs mcp-server -f
```

### Health Checks
- API: http://localhost:3001/health
- MCP: http://localhost:4001/health

## Scaling

### Horizontal Scaling
- Deploy multiple MCP server instances
- Use load balancer (nginx, HAProxy)
- Configure API server to round-robin MCP servers

### Vertical Scaling
- Increase container resources
- Optimize Playwright browser instances
- Use browser pooling

## Backup

### Database
```bash
supabase db dump > backup.sql
```

### Restore
```bash
supabase db reset
psql -h localhost -p 54322 -U postgres < backup.sql
```

## Security

### Best Practices
- Use environment variables for secrets
- Enable Supabase RLS policies
- Use HTTPS in production
- Implement rate limiting
- Add authentication middleware

### Supabase RLS
```sql
-- Example policy
create policy "Users can only see their own tests"
  on test_scenarios
  for select
  using (auth.uid() = created_by);
```

## Troubleshooting

### Browser not launching
```bash
# Install Playwright browsers
npx playwright install chromium
```

### Port already in use
```bash
# Kill process on port
lsof -ti:3001 | xargs kill -9
```

### Supabase connection error
```bash
# Restart Supabase
supabase stop
supabase start
```
