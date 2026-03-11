import { chromium, Browser, Page } from 'playwright';
import { AIDebugger } from './ai-debugger';

export interface RepairResult {
  success: boolean;
  originalSelector: string;
  newSelector: string;
  confidence: number;
  method: 'id' | 'data-testid' | 'aria-label' | 'text' | 'xpath' | 'css';
}

export class AITestRepair {
  private debugger = new AIDebugger();
  private browser: Browser | null = null;
  private page: Page | null = null;

  async repairSelector(
    url: string,
    oldSelector: string,
    elementDescription: string
  ): Promise<RepairResult> {
    await this.launchBrowser();
    await this.page!.goto(url, { waitUntil: 'networkidle' });

    // Try self-healing strategies
    const strategies = [
      { method: 'id', fn: () => this.findById(elementDescription) },
      { method: 'data-testid', fn: () => this.findByDataTestId(elementDescription) },
      { method: 'aria-label', fn: () => this.findByAriaLabel(elementDescription) },
      { method: 'text', fn: () => this.findByText(elementDescription) },
      { method: 'xpath', fn: () => this.findByXPath(elementDescription) },
    ];

    for (const strategy of strategies) {
      try {
        const newSelector = await strategy.fn();
        if (newSelector) {
          const element = await this.page!.$(newSelector);
          if (element) {
            await this.closeBrowser();
            return {
              success: true,
              originalSelector: oldSelector,
              newSelector,
              confidence: 0.9,
              method: strategy.method as any,
            };
          }
        }
      } catch (error) {
        continue;
      }
    }

    // If all strategies fail, use AI
    const domSnapshot = await this.page!.content();
    const suggestions = await this.debugger.suggestSelectorFix(
      oldSelector,
      domSnapshot,
      elementDescription
    );

    for (const suggestion of suggestions) {
      try {
        const element = await this.page!.$(suggestion);
        if (element) {
          await this.closeBrowser();
          return {
            success: true,
            originalSelector: oldSelector,
            newSelector: suggestion,
            confidence: 0.7,
            method: 'css',
          };
        }
      } catch (error) {
        continue;
      }
    }

    await this.closeBrowser();
    return {
      success: false,
      originalSelector: oldSelector,
      newSelector: '',
      confidence: 0,
      method: 'css',
    };
  }

  private async findById(description: string): Promise<string | null> {
    const normalized = description.toLowerCase().replace(/\s+/g, '-');
    const selectors = [`#${normalized}`, `#${description}`, `[id*="${normalized}"]`];

    for (const selector of selectors) {
      try {
        const element = await this.page!.$(selector);
        if (element) return selector;
      } catch {}
    }
    return null;
  }

  private async findByDataTestId(description: string): Promise<string | null> {
    const normalized = description.toLowerCase().replace(/\s+/g, '-');
    const selectors = [
      `[data-testid="${normalized}"]`,
      `[data-test="${normalized}"]`,
      `[data-cy="${normalized}"]`,
    ];

    for (const selector of selectors) {
      try {
        const element = await this.page!.$(selector);
        if (element) return selector;
      } catch {}
    }
    return null;
  }

  private async findByAriaLabel(description: string): Promise<string | null> {
    const selectors = [
      `[aria-label="${description}"]`,
      `[aria-label*="${description}"]`,
    ];

    for (const selector of selectors) {
      try {
        const element = await this.page!.$(selector);
        if (element) return selector;
      } catch {}
    }
    return null;
  }

  private async findByText(description: string): Promise<string | null> {
    try {
      const element = await this.page!.getByText(description, { exact: false });
      if (element) return `text=${description}`;
    } catch {}
    return null;
  }

  private async findByXPath(description: string): Promise<string | null> {
    const xpaths = [
      `//*[contains(text(), "${description}")]`,
      `//*[@placeholder="${description}"]`,
      `//*[@name="${description}"]`,
    ];

    for (const xpath of xpaths) {
      try {
        const element = await this.page!.$(xpath);
        if (element) return xpath;
      } catch {}
    }
    return null;
  }

  private async launchBrowser() {
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
  }

  private async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}
