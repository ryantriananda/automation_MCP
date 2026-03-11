import { chromium, Browser, Page } from 'playwright';

export interface ExploratoryAction {
  type: 'click' | 'fill' | 'navigate' | 'scroll';
  selector?: string;
  value?: string;
  url?: string;
  timestamp: Date;
}

export interface BugFound {
  type: 'console_error' | 'network_error' | 'ui_error' | 'performance';
  severity: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  screenshot?: string;
  url: string;
  timestamp: Date;
}

export class AIExploratoryTesting {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private actions: ExploratoryAction[] = [];
  private bugs: BugFound[] = [];
  private visitedUrls = new Set<string>();

  async explore(startUrl: string, maxActions: number = 50): Promise<{
    actions: ExploratoryAction[];
    bugs: BugFound[];
  }> {
    await this.launchBrowser();
    await this.setupListeners();
    
    await this.page!.goto(startUrl, { waitUntil: 'networkidle' });
    this.visitedUrls.add(startUrl);

    let actionCount = 0;

    while (actionCount < maxActions) {
      try {
        // Discover clickable elements
        const clickables = await this.discoverClickableElements();
        
        if (clickables.length === 0) break;

        // Randomly select an element to interact with
        const randomIndex = Math.floor(Math.random() * Math.min(clickables.length, 5));
        const element = clickables[randomIndex];

        await this.performAction(element);
        actionCount++;

        // Wait for potential navigation or changes
        await this.page!.waitForTimeout(1000);

        // Check for new links
        await this.discoverNewLinks();
      } catch (error) {
        console.error('Exploration error:', error);
        break;
      }
    }

    await this.closeBrowser();

    return {
      actions: this.actions,
      bugs: this.bugs,
    };
  }

  private async setupListeners() {
    // Listen for console errors
    this.page!.on('console', (msg) => {
      if (msg.type() === 'error') {
        this.bugs.push({
          type: 'console_error',
          severity: 'high',
          message: msg.text(),
          url: this.page!.url(),
          timestamp: new Date(),
        });
      }
    });

    // Listen for network errors
    this.page!.on('response', (response) => {
      if (response.status() >= 400) {
        this.bugs.push({
          type: 'network_error',
          severity: response.status() >= 500 ? 'critical' : 'high',
          message: `${response.status()} ${response.statusText()} - ${response.url()}`,
          url: this.page!.url(),
          timestamp: new Date(),
        });
      }
    });

    // Listen for page crashes
    this.page!.on('crash', () => {
      this.bugs.push({
        type: 'ui_error',
        severity: 'critical',
        message: 'Page crashed',
        url: this.page!.url(),
        timestamp: new Date(),
      });
    });
  }

  private async discoverClickableElements(): Promise<any[]> {
    return await this.page!.$$eval(
      'button, a, [role="button"], input[type="submit"], [onclick]',
      (elements) =>
        elements
          .filter((el: any) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && el.offsetParent !== null;
          })
          .map((el: any, index: number) => ({
            index,
            tag: el.tagName,
            text: el.textContent?.trim().substring(0, 50) || '',
            href: el.href || '',
          }))
    );
  }

  private async performAction(element: any) {
    try {
      const selector = `${element.tag.toLowerCase()}:nth-of-type(${element.index + 1})`;
      
      if (element.tag === 'A' && element.href) {
        // Navigate to link
        if (!this.visitedUrls.has(element.href)) {
          await this.page!.click(selector);
          this.actions.push({
            type: 'navigate',
            selector,
            url: element.href,
            timestamp: new Date(),
          });
          this.visitedUrls.add(element.href);
        }
      } else {
        // Click button
        await this.page!.click(selector);
        this.actions.push({
          type: 'click',
          selector,
          timestamp: new Date(),
        });
      }
    } catch (error) {
      // Element might not be clickable, skip
    }
  }

  private async discoverNewLinks() {
    const links = await this.page!.$$eval('a', (anchors) =>
      anchors.map((a: any) => a.href).filter((href) => href.startsWith('http'))
    );

    for (const link of links.slice(0, 3)) {
      if (!this.visitedUrls.has(link)) {
        try {
          await this.page!.goto(link, { waitUntil: 'networkidle', timeout: 5000 });
          this.visitedUrls.add(link);
          await this.page!.waitForTimeout(500);
        } catch (error) {
          // Skip if navigation fails
        }
      }
    }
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
