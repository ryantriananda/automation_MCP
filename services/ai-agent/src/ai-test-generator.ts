import OpenAI from 'openai';
import { chromium, Browser, Page } from 'playwright';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface UIElement {
  type: 'input' | 'button' | 'link' | 'form' | 'select';
  selector: string;
  name?: string;
  placeholder?: string;
  text?: string;
  attributes: Record<string, string>;
}

export interface GeneratedTest {
  scenario: string;
  description: string;
  steps: any[];
  priority: 'high' | 'medium' | 'low';
}

export class AITestGenerator {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async generateTestsFromURL(url: string): Promise<GeneratedTest[]> {
    await this.launchBrowser();
    await this.page!.goto(url, { waitUntil: 'networkidle' });

    // Extract UI elements
    const uiMap = await this.extractUIMap();
    
    // Generate tests using AI
    const tests = await this.generateTestsFromUIMap(url, uiMap);
    
    await this.closeBrowser();
    
    return tests;
  }

  private async launchBrowser() {
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
  }

  private async extractUIMap(): Promise<UIElement[]> {
    const elements: UIElement[] = [];

    // Extract inputs
    const inputs = await this.page!.$$eval('input', (inputs) =>
      inputs.map((input: any) => ({
        type: 'input',
        selector: input.id ? `#${input.id}` : input.name ? `[name="${input.name}"]` : '',
        name: input.name || '',
        placeholder: input.placeholder || '',
        attributes: {
          type: input.type,
          required: input.required,
          id: input.id,
          name: input.name,
        },
      }))
    );
    elements.push(...inputs);

    // Extract buttons
    const buttons = await this.page!.$$eval('button, input[type="submit"], input[type="button"]', (buttons) =>
      buttons.map((btn: any) => ({
        type: 'button',
        selector: btn.id ? `#${btn.id}` : '',
        text: btn.textContent?.trim() || btn.value || '',
        attributes: {
          type: btn.type,
          id: btn.id,
          class: btn.className,
        },
      }))
    );
    elements.push(...buttons);

    // Extract links
    const links = await this.page!.$$eval('a', (links) =>
      links.map((link: any) => ({
        type: 'link',
        selector: link.id ? `#${link.id}` : '',
        text: link.textContent?.trim() || '',
        attributes: {
          href: link.href,
          id: link.id,
        },
      }))
    );
    elements.push(...links);

    // Extract forms
    const forms = await this.page!.$$eval('form', (forms) =>
      forms.map((form: any) => ({
        type: 'form',
        selector: form.id ? `#${form.id}` : '',
        attributes: {
          action: form.action,
          method: form.method,
          id: form.id,
        },
      }))
    );
    elements.push(...forms);

    return elements;
  }

  private async generateTestsFromUIMap(url: string, uiMap: UIElement[]): Promise<GeneratedTest[]> {
    const prompt = `You are a QA automation expert. Generate comprehensive test scenarios based on this UI analysis.

URL: ${url}

UI Elements Found:
${JSON.stringify(uiMap, null, 2)}

Generate test scenarios in JSON format:
[
  {
    "scenario": "Test Name",
    "description": "What this test does",
    "priority": "high|medium|low",
    "steps": [
      {"action": "goto", "url": "/path"},
      {"action": "fill", "selector": "#email", "value": "test@example.com"},
      {"action": "click", "selector": "#submit"},
      {"action": "assert", "selector": "#success"}
    ]
  }
]

Generate tests for:
1. Login/Authentication (if login form exists)
2. Registration (if signup form exists)
3. Form submissions
4. Navigation
5. Search functionality
6. CRUD operations

Make selectors robust using ID, name, or data-testid attributes.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are an expert QA automation engineer. Generate comprehensive, realistic test scenarios.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const response = JSON.parse(completion.choices[0].message.content || '{"tests": []}');
    return response.tests || [];
  }

  private async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}
