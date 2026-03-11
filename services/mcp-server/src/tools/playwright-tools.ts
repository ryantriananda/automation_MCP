import { chromium, firefox, webkit, Browser, Page, BrowserContext } from 'playwright';

export class PlaywrightTools {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;

  async launch(options: { headless?: boolean; browserType?: string } = {}) {
    const { headless = true, browserType = 'chromium' } = options;

    if (this.browser) {
      await this.close();
    }

    switch (browserType) {
      case 'firefox':
        this.browser = await firefox.launch({ headless });
        break;
      case 'webkit':
        this.browser = await webkit.launch({ headless });
        break;
      default:
        this.browser = await chromium.launch({ headless });
    }

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: './videos' },
    });

    this.page = await this.context.newPage();
  }

  async goto(url: string) {
    if (!this.page) throw new Error('Browser not launched');
    await this.page.goto(url, { waitUntil: 'networkidle' });
  }

  async fill(selector: string, value: string) {
    if (!this.page) throw new Error('Browser not launched');
    
    // Self-healing: try multiple selector strategies
    try {
      await this.page.fill(selector, value);
    } catch (error) {
      const healedSelector = await this.findAlternativeSelector(selector, 'input');
      if (healedSelector) {
        await this.page.fill(healedSelector, value);
      } else {
        throw error;
      }
    }
  }

  async click(selector: string) {
    if (!this.page) throw new Error('Browser not launched');
    
    try {
      await this.page.click(selector);
    } catch (error) {
      const healedSelector = await this.findAlternativeSelector(selector, 'button');
      if (healedSelector) {
        await this.page.click(healedSelector);
      } else {
        throw error;
      }
    }
  }

  async assertExists(selector: string, timeout: number = 5000): Promise<boolean> {
    if (!this.page) throw new Error('Browser not launched');
    
    try {
      await this.page.waitForSelector(selector, { timeout });
      return true;
    } catch {
      return false;
    }
  }

  async screenshot(path: string, fullPage: boolean = false) {
    if (!this.page) throw new Error('Browser not launched');
    await this.page.screenshot({ path, fullPage });
  }

  async close() {
    if (this.context) await this.context.close();
    if (this.browser) await this.browser.close();
    this.page = null;
    this.context = null;
    this.browser = null;
  }

  private async findAlternativeSelector(originalSelector: string, elementType: string): Promise<string | null> {
    if (!this.page) return null;

    // Extract text from original selector if present
    const textMatch = originalSelector.match(/text=["'](.+?)["']/);
    const text = textMatch ? textMatch[1] : null;

    const strategies = [
      `${elementType}:has-text("${text}")`,
      `[aria-label*="${text}"]`,
      `[placeholder*="${text}"]`,
      `[name*="${text?.toLowerCase()}"]`,
      `[id*="${text?.toLowerCase()}"]`,
    ];

    for (const strategy of strategies) {
      try {
        const element = await this.page.$(strategy);
        if (element) return strategy;
      } catch {
        continue;
      }
    }

    return null;
  }
}
