import { chromium, Browser, Page } from 'playwright';

export interface CrawlResult {
  url: string;
  title: string;
  links: string[];
  forms: FormInfo[];
  buttons: ButtonInfo[];
  inputs: InputInfo[];
  errors: string[];
}

export interface FormInfo {
  action: string;
  method: string;
  fields: string[];
}

export interface ButtonInfo {
  text: string;
  type: string;
  selector: string;
}

export interface InputInfo {
  name: string;
  type: string;
  placeholder: string;
  selector: string;
}

export class WebCrawler {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async crawlSite(url: string): Promise<CrawlResult> {
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();

    // Listen for console errors
    const errors: string[] = [];
    this.page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await this.page.goto(url, { waitUntil: 'networkidle' });

    const title = await this.page.title();
    const links = await this.extractLinks();
    const forms = await this.extractForms();
    const buttons = await this.extractButtons();
    const inputs = await this.extractInputs();

    await this.browser.close();

    return {
      url,
      title,
      links,
      forms,
      buttons,
      inputs,
      errors,
    };
  }

  private async extractLinks(): Promise<string[]> {
    return await this.page!.$$eval('a', (anchors) =>
      anchors.map((a) => a.href).filter((href) => href.startsWith('http'))
    );
  }

  private async extractForms(): Promise<FormInfo[]> {
    return await this.page!.$$eval('form', (forms) =>
      forms.map((form) => ({
        action: form.action,
        method: form.method,
        fields: Array.from(form.querySelectorAll('input, textarea, select')).map(
          (input: any) => input.name || input.id
        ),
      }))
    );
  }

  private async extractButtons(): Promise<ButtonInfo[]> {
    return await this.page!.$$eval('button, input[type="submit"], input[type="button"]', (buttons) =>
      buttons.map((btn: any, index) => ({
        text: btn.textContent?.trim() || btn.value || '',
        type: btn.type || 'button',
        selector: btn.id ? `#${btn.id}` : `button:nth-of-type(${index + 1})`,
      }))
    );
  }

  private async extractInputs(): Promise<InputInfo[]> {
    return await this.page!.$$eval('input, textarea', (inputs) =>
      inputs.map((input: any, index) => ({
        name: input.name || input.id || `input-${index}`,
        type: input.type || 'text',
        placeholder: input.placeholder || '',
        selector: input.id ? `#${input.id}` : input.name ? `[name="${input.name}"]` : `input:nth-of-type(${index + 1})`,
      }))
    );
  }

  async generateTestsFromCrawl(crawlResult: CrawlResult): Promise<any[]> {
    const tests = [];

    // Generate form tests
    for (const form of crawlResult.forms) {
      tests.push({
        name: `Test ${form.action} form submission`,
        steps: [
          { action: 'goto', url: crawlResult.url },
          ...form.fields.map((field) => ({
            action: 'fill',
            selector: `[name="${field}"]`,
            value: `test_${field}`,
          })),
          { action: 'click', selector: 'button[type="submit"]' },
        ],
      });
    }

    // Generate navigation tests
    for (const link of crawlResult.links.slice(0, 5)) {
      tests.push({
        name: `Test navigation to ${link}`,
        steps: [
          { action: 'goto', url: crawlResult.url },
          { action: 'click', selector: `a[href="${link}"]` },
          { action: 'assert', selector: 'body' },
        ],
      });
    }

    return tests;
  }
}
