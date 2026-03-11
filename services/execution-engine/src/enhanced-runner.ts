import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { v4 as uuidv4 } from 'uuid';
import {
  Step,
  TestConfig,
  Execution,
  ExecutionResult,
  StepAssertion,
  StepRetry,
} from '@ai-test/shared';

export interface ExecutionContext {
  executionId: string;
  browser: Browser;
  context: BrowserContext;
  page: Page;
  variables: Record<string, string>;
  cookies: Record<string, string>[];
  localStorage: Record<string, string>[];
}

export class EnhancedTestRunner {
  private context: ExecutionContext | null = null;

  // ============================================
  // BROWSER CONTEXT ISOLATION
  // ============================================

  async launch(config: TestConfig): Promise<ExecutionContext> {
    const browser = await chromium.launch({
      headless: config.headless,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const context = await browser.newContext({
      viewport: config.viewport,
      ignoreHTTPSErrors: config.ignoreHTTPSErrors,
      bypassCSP: config.bypassCSP,
      // Record video if enabled
      ...(config.recordVideo && {
        recordVideo: {
          dir: './videos',
          size: config.viewport,
        },
      }),
    });

    // Restore cookies if provided
    if (config.cookies && config.cookies.length > 0) {
      await context.addCookies(config.cookies);
    }

    // Restore localStorage if provided
    if (config.localStorage && config.localStorage.length > 0) {
      const page = await context.newPage();
      for (const [key, value] of Object.entries(config.localStorage)) {
        await page.evaluate((k, v) => localStorage.setItem(k, v), key, value);
      }
    }

    const page = await context.newPage();

    this.context = {
      executionId: uuidv4(),
      browser,
      context,
      page,
      variables: {},
      cookies: [],
      localStorage: [],
    };

    return this.context;
  }

  async close(): Promise<void> {
    if (this.context) {
      // Save cookies
      this.context.cookies = await this.context.context.cookies();
      
      // Save localStorage
      this.context.localStorage = await this.context.page.evaluate(() => {
        const storage: Record<string, string> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key) storage[key] = localStorage.getItem(key) || '';
        }
        return storage;
      });

      await this.context.page.close();
      await this.context.context.close();
      await this.context.browser.close();
      this.context = null;
    }
  }

  // ============================================
  // ENHANCED STEP EXECUTION
  // ============================================

  async executeStep(step: Step): Promise<ExecutionResult> {
    if (!this.context) {
      throw new Error('Browser not launched');
    }

    const { page } = this.context;
    const startTime = new Date();

    try {
      // Handle conditions
      if (step.condition) {
        const conditionMet = await this.evaluateCondition(step.condition.if);
        const stepsToExecute = conditionMet
          ? step.condition.then
          : step.condition.else || [];
        
        for (const subStep of stepsToExecute) {
          await this.executeStep(subStep);
        }
        return this.createResult(step, startTime, 'passed');
      }

      // Handle loops
      if (step.loop) {
        await this.executeLoop(step.loop);
        return this.createResult(step, startTime, 'passed');
      }

      // Execute based on step type
      switch (step.type) {
        case 'navigate':
          await this.navigate(step.url || '', step.timeout);
          break;

        case 'click':
        case 'double_click':
        case 'right_click':
          await this.click(step, step.retry);
          break;

        case 'type':
        case 'fill':
          await this.fill(step, step.retry);
          break;

        case 'hover':
          await this.hover(step.selector || '', step.timeout);
          break;

        case 'scroll':
          await this.scroll(step.selector, step.value as string);
          break;

        case 'press_key':
          await this.pressKey(step.selector || 'body', step.value as string);
          break;

        case 'select_option':
          await this.selectOption(step.selector || '', step.value as string);
          break;

        case 'wait':
          await this.wait(step.timeout);
          break;

        case 'wait_for_selector':
          await this.waitForSelector(step.selector || '', step.timeout);
          break;

        case 'screenshot':
          await this.takeScreenshot(step.screenshot?.path, step.screenshot?.fullPage);
          break;

        case 'api_request':
          await this.apiRequest(step.url || '', step.value as any);
          break;

        default:
          // Handle assertions
          if (step.type.startsWith('assert_')) {
            await this.assert(step);
          }
      }

      return this.createResult(step, startTime, 'passed');
    } catch (error: any) {
      return this.createResult(step, startTime, 'failed', error);
    }
  }

  // ============================================
  // NAVIGATION
  // ============================================

  private async navigate(url: string, timeout: number): Promise<void> {
    const fullUrl = this.resolveVariables(url);
    await this.context!.page.goto(fullUrl, {
      waitUntil: 'networkidle',
      timeout,
    });
  }

  // ============================================
  // CLICK WITH RETRY
  // ============================================

  private async click(step: Step, retry?: StepRetry): Promise<void> {
    const selectors = this.getSelectors(step);
    const maxAttempts = retry?.maxAttempts || 3;
    const timeout = retry?.timeout || step.timeout || 5000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.context!.page.click(selectors[0], { timeout });
        await this.wait(step.delay || 100);
        return;
      } catch (error) {
        if (attempt === maxAttempts) throw error;
        
        // Try alternative selectors
        for (const selector of selectors.slice(1)) {
          try {
            await this.context!.page.click(selector, { timeout });
            await this.wait(step.delay || 100);
            return;
          } catch {}
        }
        
        await this.wait(retry?.delay || 500);
      }
    }
  }

  // ============================================
  // FILL WITH RETRY
  // ============================================

  private async fill(step: Step, retry?: StepRetry): Promise<void> {
    const selectors = this.getSelectors(step);
    const value = this.resolveVariables(step.value as string);
    const maxAttempts = retry?.maxAttempts || 3;
    const timeout = retry?.timeout || step.timeout || 5000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.context!.page.fill(selectors[0], value, { timeout });
        await this.wait(step.delay || 100);
        return;
      } catch (error) {
        if (attempt === maxAttempts) throw error;
        
        for (const selector of selectors.slice(1)) {
          try {
            await this.context!.page.fill(selector, value, { timeout });
            await this.wait(step.delay || 100);
            return;
          } catch {}
        }
        
        await this.wait(retry?.delay || 500);
      }
    }
  }

  // ============================================
  // ASSERTION ENGINE
  // ============================================

  private async assert(step: Step): Promise<void> {
    const assertion = step.assertion;
    if (!assertion) return;

    const selector = assertion.selector || step.selector;
    const timeout = assertion.timeout || step.timeout || 5000;

    switch (step.type) {
      case 'assert_visible':
        await this.assertVisible(selector || '', timeout);
        break;

      case 'assert_text':
        await this.assertText(selector || '', assertion.value as string, assertion.operator);
        break;

      case 'assert_url':
        await this.assertUrl(assertion.value as string, assertion.operator);
        break;

      case 'assert_count':
        await this.assertCount(selector || '', assertion.value as number, assertion.operator);
        break;

      case 'assert_attribute':
        await this.assertAttribute(
          selector || '',
          (assertion.value as any)?.attribute,
          (assertion.value as any)?.expected,
          assertion.operator
        );
        break;

      case 'assert_title':
        await this.assertTitle(assertion.value as string, assertion.operator);
        break;
    }
  }

  private async assertVisible(selector: string, timeout: number): Promise<void> {
    const element = await this.context!.page.waitForSelector(selector, {
      state: 'visible',
      timeout,
    });
    if (!element) throw new Error(`Element ${selector} not visible`);
  }

  private async assertText(
    selector: string,
    expected: string,
    operator: string
  ): Promise<void> {
    const actual = await this.context!.page.textContent(selector);
    this.compareValues(actual || '', expected, operator, 'Text mismatch');
  }

  private async assertUrl(expected: string, operator: string): Promise<void> {
    const actual = this.context!.page.url();
    this.compareValues(actual, expected, operator, 'URL mismatch');
  }

  private async assertCount(
    selector: string,
    expected: number,
    operator: string
  ): Promise<void> {
    const elements = await this.context!.page.$$(selector);
    const actual = elements.length;
    this.compareValues(actual, expected, operator, 'Count mismatch');
  }

  private async assertAttribute(
    selector: string,
    attribute: string,
    expected: string,
    operator: string
  ): Promise<void> {
    const actual = await this.context!.page.getAttribute(selector, attribute);
    this.compareValues(actual || '', expected, operator, 'Attribute mismatch');
  }

  private async assertTitle(expected: string, operator: string): Promise<void> {
    const actual = await this.context!.page.title();
    this.compareValues(actual, expected, operator, 'Title mismatch');
  }

  private compareValues(
    actual: string | number,
    expected: string | number,
    operator: string,
    errorMessage: string
  ): void {
    const actualStr = String(actual);
    const expectedStr = String(expected);

    switch (operator) {
      case 'equals':
        if (actualStr !== expectedStr) throw new Error(`${errorMessage}: ${actualStr} !== ${expectedStr}`);
        break;
      case 'not_equals':
        if (actualStr === expectedStr) throw new Error(`${errorMessage}: values should be different`);
        break;
      case 'contains':
        if (!actualStr.includes(expectedStr)) throw new Error(`${errorMessage}: "${actualStr}" does not contain "${expectedStr}"`);
        break;
      case 'not_contains':
        if (actualStr.includes(expectedStr)) throw new Error(`${errorMessage}: "${actualStr}" should not contain "${expectedStr}"`);
        break;
      case 'exists':
        if (!actualStr) throw new Error(`${errorMessage}: element not found`);
        break;
      case 'not_exists':
        if (actualStr) throw new Error(`${errorMessage}: element should not exist`);
        break;
      default:
        throw new Error(`Unknown operator: ${operator}`);
    }
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private async hover(selector: string, timeout: number): Promise<void> {
    await this.context!.page.hover(selector, { timeout });
  }

  private async scroll(selector: string | undefined, direction: string): Promise<void> {
    if (selector) {
      await this.context!.page.locator(selector).scrollIntoViewIfNeeded();
    } else {
      await this.context!.page.evaluate((dir) => {
        window.scrollBy(0, dir === 'down' ? 500 : -500);
      }, direction);
    }
  }

  private async pressKey(selector: string, key: string): Promise<void> {
    await this.context!.page.press(selector, key);
  }

  private async selectOption(selector: string, value: string): Promise<void> {
    await this.context!.page.selectOption(selector, value);
  }

  private async wait(ms: number): Promise<void> {
    await this.context!.page.waitForTimeout(ms);
  }

  private async waitForSelector(selector: string, timeout: number): Promise<void> {
    await this.context!.page.waitForSelector(selector, { timeout });
  }

  private async takeScreenshot(path?: string, fullPage?: boolean): Promise<void> {
    const screenshotPath = path || `./screenshots/${this.context!.executionId}.png`;
    await this.context!.page.screenshot({
      path: screenshotPath,
      fullPage: fullPage || false,
    });
  }

  private async apiRequest(url: string, options: any): Promise<void> {
    await this.context!.page.request[options.method || 'get'](url, options);
  }

  private async evaluateCondition(condition: any): Promise<boolean> {
    const element = await this.context!.page.$(condition.selector);
    const actual = element ? 'exists' : 'not_exists';
    return actual === condition.value;
  }

  private async executeLoop(loop: any): Promise<void> {
    switch (loop.type) {
      case 'for':
        for (let i = 0; i < (loop.times || 1); i++) {
          for (const step of loop.steps) {
            await this.executeStep(step);
          }
        }
        break;
      case 'while':
        let conditionMet = true;
        while (conditionMet) {
          for (const step of loop.steps) {
            await this.executeStep(step);
          }
          if (loop.until) {
            conditionMet = !(await this.evaluateCondition(loop.until));
          }
        }
        break;
      case 'foreach':
        for (const item of loop.over || []) {
          this.context!.variables[loop.iterator || 'item'] = item;
          for (const step of loop.steps) {
            await this.executeStep(step);
          }
        }
        break;
    }
  }

  private getSelectors(step: Step): string[] {
    if (step.selector) {
      return [step.selector];
    }

    // Generate selectors based on strategy
    const name = step.name || '';
    const selectors: string[] = [];

    switch (step.selectorStrategy) {
      case 'id':
        selectors.push(`#${name.toLowerCase().replace(/\s+/g, '-')}`);
        break;
      case 'name':
        selectors.push(`[name="${name.toLowerCase()}"]`);
        break;
      case 'text':
        selectors.push(`text=${name}`);
        break;
      case 'testid':
        selectors.push(`[data-testid="${name.toLowerCase().replace(/\s+/g, '-')}"]`);
        break;
      case 'aria':
        selectors.push(`[aria-label*="${name}"]`);
        break;
    }

    return selectors.length > 0 ? selectors : [`#${name.toLowerCase().replace(/\s+/g, '-')}`];
  }

  private resolveVariables(value: string): string {
    if (!value || !this.context) return value;
    return value.replace(/\{\{(\w+)\}\}/g, (_, key) => this.context!.variables[key] || value);
  }

  private createResult(
    step: Step,
    startTime: Date,
    status: 'passed' | 'failed',
    error?: Error
  ): ExecutionResult {
    const finishTime = new Date();
    return {
      id: uuidv4(),
      execution_id: this.context!.executionId,
      step_id: step.id,
      step_order: step.order,
      status,
      started_at: startTime,
      finished_at: finishTime,
      duration: finishTime.getTime() - startTime.getTime(),
      error: error?.message,
      error_type: error?.name,
      stack_trace: error?.stack,
      attempt: 1,
      max_attempts: step.retry?.maxAttempts || 1,
    };
  }
}