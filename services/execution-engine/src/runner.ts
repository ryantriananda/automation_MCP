import { chromium, Browser, Page } from 'playwright';
import { ParsedScenario, TestExecution, TestResult } from '@ai-test/shared';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

export class TestRunner {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async runTest(scenario: ParsedScenario, baseUrl: string = 'http://localhost:3000'): Promise<{
    execution: TestExecution;
    results: TestResult[];
  }> {
    const executionId = uuidv4();
    const execution: TestExecution = {
      id: executionId,
      scenario_id: uuidv4(),
      status: 'running',
      started_at: new Date(),
      environment: 'local',
      triggered_by: 'manual',
    };

    const results: TestResult[] = [];

    try {
      await this.launch();

      for (let i = 0; i < scenario.steps.length; i++) {
        const step = scenario.steps[i];
        const stepId = uuidv4();

        try {
          await this.executeStep(step, baseUrl);
          
          results.push({
            id: uuidv4(),
            execution_id: executionId,
            step_id: stepId,
            status: 'passed',
          });
        } catch (error: any) {
          const screenshotPath = `./screenshots/error-${executionId}-${i}.png`;
          await this.takeScreenshot(screenshotPath);

          results.push({
            id: uuidv4(),
            execution_id: executionId,
            step_id: stepId,
            status: 'failed',
            error_message: error.message,
            screenshot_url: screenshotPath,
            logs: error.stack,
          });

          execution.status = 'failed';
          break;
        }
      }

      if (execution.status === 'running') {
        execution.status = 'passed';
      }
    } catch (error: any) {
      execution.status = 'failed';
    } finally {
      execution.finished_at = new Date();
      execution.duration = execution.finished_at.getTime() - execution.started_at.getTime();
      await this.close();
    }

    return { execution, results };
  }

  private async launch() {
    this.browser = await chromium.launch({ headless: false });
    const context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: './videos' },
    });
    this.page = await context.newPage();
  }

  private async executeStep(step: any, baseUrl: string) {
    if (!this.page) throw new Error('Browser not launched');

    switch (step.action) {
      case 'goto':
        const url = step.url?.startsWith('http') ? step.url : `${baseUrl}${step.url}`;
        await this.page.goto(url, { waitUntil: 'networkidle' });
        break;

      case 'fill':
        await this.fillWithRetry(step.selector, step.value);
        break;

      case 'click':
        await this.clickWithRetry(step.selector);
        break;

      case 'assert':
        await this.page.waitForSelector(step.selector, { timeout: 5000 });
        break;

      default:
        throw new Error(`Unknown action: ${step.action}`);
    }

    await this.page.waitForTimeout(500);
  }

  private async fillWithRetry(selector: string, value: string, retries: number = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        await this.page!.fill(selector, value, { timeout: 3000 });
        return;
      } catch (error) {
        if (i === retries - 1) throw error;
        
        // Try alternative selectors
        const alternatives = await this.findAlternativeSelectors(selector);
        for (const alt of alternatives) {
          try {
            await this.page!.fill(alt, value, { timeout: 3000 });
            return;
          } catch {}
        }
      }
    }
  }

  private async clickWithRetry(selector: string, retries: number = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        await this.page!.click(selector, { timeout: 3000 });
        return;
      } catch (error) {
        if (i === retries - 1) throw error;
        
        const alternatives = await this.findAlternativeSelectors(selector);
        for (const alt of alternatives) {
          try {
            await this.page!.click(alt, { timeout: 3000 });
            return;
          } catch {}
        }
      }
    }
  }

  private async findAlternativeSelectors(originalSelector: string): Promise<string[]> {
    const alternatives: string[] = [];
    
    // Extract potential text content
    const textMatch = originalSelector.match(/["'](.+?)["']/);
    if (textMatch) {
      const text = textMatch[1];
      alternatives.push(
        `text=${text}`,
        `[aria-label*="${text}"]`,
        `[placeholder*="${text}"]`,
        `[name*="${text.toLowerCase()}"]`
      );
    }

    return alternatives;
  }

  private async takeScreenshot(filepath: string) {
    if (!this.page) return;
    
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    await this.page.screenshot({ path: filepath, fullPage: true });
  }

  private async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}
