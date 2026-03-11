import express from 'express';
import { chromium, Browser, Page } from 'playwright';

const app = express();
app.use(express.json());

let browser: Browser | null = null;
let page: Page | null = null;

async function initBrowser() {
  if (!browser) {
    browser = await chromium.launch({ 
      headless: process.env.HEADLESS !== 'false' 
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: './videos' },
    });
    page = await context.newPage();
  }
}

// REST API endpoints for Playwright automation
app.post('/goto', async (req, res) => {
  try {
    await initBrowser();
    const { url } = req.body;
    await page!.goto(url, { waitUntil: 'networkidle' });
    res.json({ status: 'ok' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/click', async (req, res) => {
  try {
    await initBrowser();
    const { selector } = req.body;
    await page!.click(selector);
    res.json({ status: 'ok' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/fill', async (req, res) => {
  try {
    await initBrowser();
    const { selector, value } = req.body;
    await page!.fill(selector, value);
    res.json({ status: 'ok' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/assert', async (req, res) => {
  try {
    await initBrowser();
    const { selector } = req.body;
    const element = await page!.$(selector);
    res.json({ exists: !!element });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/screenshot', async (req, res) => {
  try {
    await initBrowser();
    const { path } = req.body;
    await page!.screenshot({ path, fullPage: true });
    res.json({ status: 'ok', path });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/close', async (req, res) => {
  try {
    if (browser) {
      await browser.close();
      browser = null;
      page = null;
    }
    res.json({ status: 'ok' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 4001;

app.listen(PORT, () => {
  console.log(`MCP Server running on http://localhost:${PORT}`);
});
