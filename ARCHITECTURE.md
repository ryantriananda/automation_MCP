# Arsitektur AI Test Automation

## Overview

Sistem ini menggunakan arsitektur modular berbasis monorepo dengan beberapa package yang saling terintegrasi.

## Flow End-to-End

### 1. User Input Scenario
```
User menulis test scenario dalam natural language
  ↓
Frontend Dashboard (React)
  ↓
POST /api/scenarios
```

### 2. AI Parsing
```
API Server menerima scenario
  ↓
AI Agent (ScenarioParser)
  ↓
Parse natural language → JSON steps
  ↓
Simpan ke database
```

### 3. Test Execution
```
User klik "Run Test"
  ↓
POST /api/executions/run
  ↓
Execution Engine (TestRunner)
  ↓
Load scenario dari database
  ↓
Execute steps satu per satu
```

### 4. Playwright Automation
```
TestRunner.executeStep()
  ↓
Playwright API
  ↓
Browser (Chromium/Firefox/WebKit)
  ↓
Perform actions (goto, fill, click, assert)
```

### 5. Error Handling
```
Step gagal
  ↓
Self-healing: coba selector alternatif
  ↓
Masih gagal
  ↓
Screenshot error
  ↓
Save to database
```

### 6. Result Storage
```
Test selesai
  ↓
Save execution result
  ↓
Save step results
  ↓
SQLite database
```

### 7. Dashboard Display
```
Frontend polling /api/reports/summary
  ↓
Display statistics
  ↓
Show recent failures
  ↓
Real-time updates
```

## Component Details

### 1. Frontend Dashboard
- **Tech**: React, TypeScript, Vite
- **Responsibility**: UI untuk create, run, dan monitor tests
- **Pages**: Dashboard, Scenarios, Executions, Create

### 2. API Server
- **Tech**: Express, TypeScript
- **Responsibility**: REST API, business logic
- **Routes**: /scenarios, /executions, /reports

### 3. AI Agent
- **Tech**: TypeScript
- **Responsibility**: Parse natural language → test steps
- **Features**: Pattern matching, selector generation

### 4. Execution Engine
- **Tech**: Playwright, TypeScript
- **Responsibility**: Run tests, handle errors
- **Features**: Self-healing, retry mechanism, screenshots

### 5. MCP Server
- **Tech**: @modelcontextprotocol/sdk, Playwright
- **Responsibility**: Expose Playwright tools via MCP
- **Tools**: launch, goto, fill, click, assert, screenshot

### 6. Database
- **Tech**: SQLite (better-sqlite3)
- **Tables**: scenarios, steps, executions, results
- **Features**: Relational data, fast queries

## Self-Healing Mechanism

```typescript
try {
  await page.fill(originalSelector, value);
} catch (error) {
  // Try alternative selectors
  const alternatives = [
    `#${field}`,
    `[name="${field}"]`,
    `[placeholder*="${field}"]`,
    `button:has-text("${field}")`,
  ];
  
  for (const alt of alternatives) {
    try {
      await page.fill(alt, value);
      return; // Success
    } catch {}
  }
  
  throw error; // All failed
}
```

## Scenario Parsing Logic

```typescript
Input: "isi username dengan admin"

Parse:
1. Detect action: "isi" → fill
2. Extract field: "username"
3. Extract value: "admin"
4. Generate selector: "#username"

Output: {
  action: "fill",
  field: "username",
  selector: "#username",
  value: "admin"
}
```

## Error Handling Flow

```
Step execution
  ↓
Try original selector (3 retries)
  ↓
Failed? Try self-healing
  ↓
Still failed? Take screenshot
  ↓
Save error to database
  ↓
Stop execution
  ↓
Mark test as failed
```

## Database Relations

```
test_scenarios (1) ──→ (N) test_steps
       │
       │ (1)
       ↓
       (N)
test_executions (1) ──→ (N) test_results
```

## API Flow Examples

### Create Scenario
```
POST /api/scenarios
Body: {
  name: "Login Test",
  description: "Test login",
  naturalLanguage: "..."
}

→ ScenarioParser.parse()
→ ScenarioService.create()
→ Save to DB
→ Return scenario with steps
```

### Run Test
```
POST /api/executions/run
Body: {
  scenarioId: "uuid",
  baseUrl: "http://localhost:3000"
}

→ Load scenario
→ TestRunner.runTest()
→ Execute steps
→ Save results
→ Return execution + results
```

## Monitoring & Reporting

Dashboard polls `/api/reports/summary` setiap 5 detik untuk:
- Total tests
- Passed count
- Failed count
- Success rate
- Recent failures

## Extensibility

### Menambah Action Baru
1. Update `ParsedStep` type di `shared/types.ts`
2. Add parsing logic di `ai-agent/scenario-parser.ts`
3. Add execution logic di `execution-engine/runner.ts`

### Menambah MCP Tool
1. Add tool definition di `mcp-server/server.ts`
2. Implement tool di `mcp-server/tools/playwright-tools.ts`
3. Update tool handler di server

### Menambah API Endpoint
1. Create controller di `api-server/controllers/`
2. Create service di `api-server/services/`
3. Add route di `api-server/routes/`
4. Register route di `api-server/server.ts`
