# AI QA Automation Platform

Enterprise-grade AI-powered QA automation platform with MCP Server, Playwright, and Supabase integration. Autonomous testing with self-healing selectors, AI test generation, and visual regression testing.

## 🚀 Features

- ✅ **AI Test Generation** - Generate tests from natural language
- ✅ **Self-Healing Selectors** - Auto-fix broken selectors
- ✅ **Autonomous QA** - AI crawls and tests automatically
- ✅ **Visual Testing** - Screenshot comparison
- ✅ **Bug Detection** - AI detects bugs from console logs
- ✅ **Real-time Dashboard** - Monitor tests live
- ✅ **Supabase Integration** - Cloud database & storage
- ✅ **Docker Support** - Easy deployment
- ✅ **CI/CD Ready** - GitHub Actions, GitLab CI

## 🏗️ Architecture

```
User
  ↓
Dashboard (React + Vite)
  ↓
API Server (Express)
  ↓
AI Agent (OpenAI GPT-4)
  ↓
Execution Engine
  ↓
MCP Server (REST API)
  ↓
Playwright Runner
  ↓
Browser Automation
  ↓
Supabase (Database + Storage)
```

## 📁 Project Structure

```
ai-qa-automation-platform/
├── apps/
│   ├── dashboard/           # React frontend
│   └── api-server/          # Express backend
├── services/
│   ├── mcp-server/          # Playwright MCP server
│   ├── ai-agent/            # AI test generator
│   ├── ai-crawler/          # Autonomous crawler
│   ├── execution-engine/    # Test orchestrator
│   └── playwright-runner/   # Playwright wrapper
├── supabase/
│   ├── migrations/          # Database schema
│   ├── seed/                # Sample data
│   └── config.toml          # Supabase config
├── shared/                  # Shared types
├── docker/                  # Docker configs
└── package.json
```

## Fitur Utama

1. **Natural Language Test Scenarios** - Tulis test dalam bahasa natural
2. **AI-Powered Parsing** - AI menerjemahkan scenario ke Playwright actions
3. **Self-Healing Selectors** - Otomatis mencari selector alternatif jika gagal
4. **Screenshot on Failure** - Capture screenshot otomatis saat error
5. **Video Recording** - Record video untuk setiap test execution
6. **Real-time Dashboard** - Monitor test execution secara real-time
7. **Test History** - Simpan dan lihat history test execution

## Instalasi

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Setup database (otomatis saat start API server)
```

## Cara Menjalankan

### 1. Start API Server
```bash
cd packages/api-server
npm run dev
```
Server akan berjalan di `http://localhost:3001`

### 2. Start Frontend Dashboard
```bash
cd packages/frontend-dashboard
npm run dev
```
Dashboard akan berjalan di `http://localhost:3000`

### 3. Start MCP Server (Optional - untuk integrasi langsung)
```bash
cd packages/mcp-server
npm run dev
```

## Cara Membuat Test Scenario

### Contoh 1: Login Test
```
Test login ke aplikasi
1. buka halaman /login
2. isi username dengan admin
3. isi password dengan admin123
4. klik tombol login
5. pastikan dashboard muncul
```

### Contoh 2: Form Submission Test
```
Test submit form kontak
1. buka halaman /contact
2. isi nama dengan John Doe
3. isi email dengan john@example.com
4. isi pesan dengan Hello World
5. klik tombol submit
6. pastikan success muncul
```

### Contoh 3: Navigation Test
```
Test navigasi menu
1. buka halaman /
2. klik menu products
3. pastikan products muncul
4. klik menu about
5. pastikan about muncul
```

## API Endpoints

### Scenarios
- `POST /api/scenarios` - Create new scenario
- `GET /api/scenarios` - Get all scenarios
- `GET /api/scenarios/:id` - Get scenario by ID
- `DELETE /api/scenarios/:id` - Delete scenario

### Executions
- `POST /api/executions/run` - Run test
- `GET /api/executions` - Get all executions
- `GET /api/executions/:id` - Get execution by ID

### Reports
- `GET /api/reports/summary` - Get dashboard summary
- `GET /api/reports/execution/:id` - Get execution report

## MCP Tools

MCP Server menyediakan tools berikut:

- `playwright_launch` - Launch browser
- `playwright_goto` - Navigate to URL
- `playwright_fill` - Fill input field
- `playwright_click` - Click element
- `playwright_assert` - Assert element exists
- `playwright_screenshot` - Take screenshot
- `playwright_close` - Close browser

## Self-Healing Selector

Jika selector gagal, sistem otomatis mencoba:
1. `#id` selector
2. `[name="field"]` selector
3. `[placeholder*="text"]` selector
4. `button:has-text("text")` selector
5. `[aria-label*="text"]` selector

## Database Schema

### test_scenarios
- id, name, description, created_at, updated_at

### test_steps
- id, scenario_id, step_order, action, selector, value, url

### test_executions
- id, scenario_id, status, started_at, finished_at, duration, environment

### test_results
- id, execution_id, step_id, status, error_message, screenshot_url, logs

## Tech Stack

- **Frontend**: React, TypeScript, Vite, React Router
- **Backend**: Node.js, Express, TypeScript
- **Database**: SQLite (better-sqlite3)
- **Automation**: Playwright
- **MCP**: @modelcontextprotocol/sdk
- **AI**: Custom scenario parser

## Roadmap

- [ ] Parallel test execution
- [ ] CI/CD integration (GitHub Actions, GitLab CI)
- [ ] Advanced AI with OpenAI/Claude integration
- [ ] Test recording & playback
- [ ] API testing support
- [ ] Mobile emulation
- [ ] Cloud storage integration (Supabase)
- [ ] Real-time collaboration

## License

MIT


## 🎯 Advanced Features

### 1. AI Test Generator
```typescript
import { AITestGenerator } from '@ai-test/ai-agent';

const generator = new AITestGenerator();
const tests = await generator.generateTestSteps(`
  Test login to application
  1. Open login page
  2. Fill username with admin
  3. Fill password with admin123
  4. Click login button
  5. Verify dashboard appears
`);
```

### 2. Autonomous Crawler
```typescript
import { WebCrawler } from '@ai-test/ai-crawler';

const crawler = new WebCrawler();
const result = await crawler.crawlSite('https://example.com');
const tests = await crawler.generateTestsFromCrawl(result);
```

### 3. Self-Healing Selectors
```typescript
// If selector fails, AI tries alternatives:
// 1. #username
// 2. [name="username"]
// 3. [placeholder*="username"]
// 4. input[aria-label*="username"]
```

### 4. Bug Detection
```typescript
const bugs = await generator.detectBugs(pageContent, consoleLogs);
// Returns: [{ type: 'error', message: '...', severity: 'high' }]
```

## 🐳 Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🔧 Configuration

### Supabase Setup
1. Create project at https://supabase.com
2. Copy credentials to `.env`
3. Run migrations: `npm run supabase:reset`

### OpenAI Setup
1. Get API key from https://platform.openai.com
2. Add to `.env`: `OPENAI_API_KEY=sk-...`

## 📊 Dashboard Features

- **Real-time Monitoring** - Live test execution status
- **Test History** - View past executions
- **Screenshot Gallery** - Error screenshots
- **Video Playback** - Test recordings
- **Analytics** - Success rate, duration trends
- **Scenario Management** - Create, edit, delete tests

## 🔌 API Endpoints

### Scenarios
- `POST /api/scenarios` - Create scenario
- `GET /api/scenarios` - List scenarios
- `GET /api/scenarios/:id` - Get scenario
- `DELETE /api/scenarios/:id` - Delete scenario

### Executions
- `POST /api/executions/run` - Run test
- `GET /api/executions` - List executions
- `GET /api/executions/:id` - Get execution details

### Reports
- `GET /api/reports/summary` - Dashboard summary
- `GET /api/reports/execution/:id` - Execution report

### AI Features
- `POST /api/ai/generate` - Generate tests from natural language
- `POST /api/ai/crawl` - Crawl website and generate tests
- `POST /api/ai/detect-bugs` - Analyze page for bugs

## 🚀 Roadmap

- [x] Natural language test generation
- [x] Self-healing selectors
- [x] Screenshot on failure
- [x] Video recording
- [x] Supabase integration
- [ ] Visual regression testing
- [ ] Parallel test execution
- [ ] Mobile emulation
- [ ] API testing
- [ ] Performance testing
- [ ] GitHub issue integration
- [ ] Slack notifications
- [ ] Test scheduling
- [ ] Multi-browser support

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please read CONTRIBUTING.md first.

## 📧 Support

- Documentation: [docs.example.com](https://docs.example.com)
- Issues: [GitHub Issues](https://github.com/your-org/ai-qa-automation-platform/issues)
- Discord: [Join our community](https://discord.gg/example)
