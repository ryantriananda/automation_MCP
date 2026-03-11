import { chromium, Browser, Page } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import * as fs from 'fs';
import * as path from 'path';

export interface VisualDiffResult {
  match: boolean;
  diffPercentage: number;
  diffPixels: number;
  diffImagePath?: string;
  baselinePath: string;
  currentPath: string;
}

export interface VisualTestConfig {
  threshold: number; // 0-1, lower is stricter
  ignoreAntialiasing: boolean;
  diffOutputDir: string;
  baselineDir: string;
  updateBaseline: boolean;
}

export class VisualRegressionTester {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private config: VisualTestConfig;

  constructor(config?: Partial<VisualTestConfig>) {
    this.config = {
      threshold: config?.threshold ?? 0.01,
      ignoreAntialiasing: config?.ignoreAntialiasing ?? true,
      diffOutputDir: config?.diffOutputDir ?? './visual-diff',
      baselineDir: config?.baselineDir ?? './visual-baseline',
      updateBaseline: config?.updateBaseline ?? false,
    };

    // Ensure directories exist
    [this.config.diffOutputDir, this.config.baselineDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async launch(): Promise<void> {
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  // ============================================
  // SCREENSHOT CAPTURE
  // ============================================

  async takeScreenshot(
    name: string,
    options: {
      selector?: string;
      fullPage?: boolean;
      animations?: 'disabled' | 'allow';
    } = {}
  ): Promise<string> {
    if (!this.page) throw new Error('Browser not launched');

    const filename = `${name}-${Date.now()}.png`;
    const filepath = path.join(this.config.diffOutputDir, filename);

    await this.page.screenshot({
      path: filepath,
      fullPage: options.fullPage ?? false,
      animations: options.animations ?? 'disabled',
    });

    return filepath;
  }

  async takeElementScreenshot(selector: string, name: string): Promise<string> {
    if (!this.page) throw new Error('Browser not launched');

    const element = await this.page.locator(selector);
    const filename = `${name}-${Date.now()}.png`;
    const filepath = path.join(this.config.diffOutputDir, filename);

    await element.screenshot({ path: filepath });

    return filepath;
  }

  // ============================================
  // VISUAL COMPARISON
  // ============================================

  async compareScreenshots(
    testName: string,
    currentPath: string
  ): Promise<VisualDiffResult> {
    const baselinePath = path.join(this.config.baselineDir, `${testName}.png`);

    // Check if baseline exists
    if (!fs.existsSync(baselinePath)) {
      if (this.config.updateBaseline) {
        fs.copyFileSync(currentPath, baselinePath);
        return {
          match: true,
          diffPercentage: 0,
          diffPixels: 0,
          baselinePath,
          currentPath,
        };
      }
      throw new Error(`Baseline not found: ${baselinePath}`);
    }

    // Load images
    const baselineImg = PNG.sync.read(fs.readFileSync(baselinePath));
    const currentImg = PNG.sync.read(fs.readFileSync(currentPath));

    // Check dimensions
    if (baselineImg.width !== currentImg.width || baselineImg.height !== currentImg.height) {
      const diffPath = path.join(this.config.diffOutputDir, `${testName}-diff-${Date.now()}.png`);
      
      // Create a diff image showing the size difference
      const maxWidth = Math.max(baselineImg.width, currentImg.width);
      const maxHeight = Math.max(baselineImg.height, currentImg.height);
      
      const diffImg = new PNG({ width: maxWidth, height: maxHeight });
      
      // Fill with pink to show difference
      for (let i = 0; i < diffImg.data.length; i += 4) {
        diffImg.data[i] = 255;     // R
        diffImg.data[i + 1] = 20;  // G
        diffImg.data[i + 2] = 147; // B
        diffImg.data[i + 3] = 255; // A
      }

      fs.writeFileSync(diffPath, PNG.sync.write(diffImg));

      return {
        match: false,
        diffPercentage: 100,
        diffPixels: Math.abs(baselineImg.width * baselineImg.height - currentImg.width * currentImg.height),
        diffImagePath: diffPath,
        baselinePath,
        currentPath,
      };
    }

    // Compare pixels
    const diff = pixelmatch(
      baselineImg.data,
      currentImg.data,
      null,
      baselineImg.width,
      baselineImg.height,
      { threshold: this.config.threshold, includeAA: this.config.ignoreAntialiasing }
    );

    const totalPixels = baselineImg.width * baselineImg.height;
    const diffPercentage = (diff / totalPixels) * 100;

    // Create diff image if there are differences
    let diffImagePath: string | undefined;
    if (diff > 0) {
      const diffImg = new PNG({ width: baselineImg.width, height: baselineImg.height });
      pixelmatch(
        baselineImg.data,
        currentImg.data,
        diffImg.data,
        baselineImg.width,
        baselineImg.height,
        { threshold: this.config.threshold, includeAA: this.config.ignoreAntialiasing, diffColor: [255, 0, 0] }
      );
      diffImagePath = path.join(this.config.diffOutputDir, `${testName}-diff-${Date.now()}.png`);
      fs.writeFileSync(diffImagePath, PNG.sync.write(diffImg));
    }

    return {
      match: diffPercentage <= this.config.threshold * 100,
      diffPercentage,
      diffPixels: diff,
      diffImagePath,
      baselinePath,
      currentPath,
    };
  }

  // ============================================
  // PAGE COMPARISON
  // ============================================

  async comparePage(
    testName: string,
    url: string,
    options: {
      fullPage?: boolean;
      selectors?: string[];
    } = {}
  ): Promise<VisualDiffResult> {
    // Navigate to page
    await this.page!.goto(url, { waitUntil: 'networkidle' });

    // Take screenshot
    const currentPath = await this.takeScreenshot(testName, {
      fullPage: options.fullPage ?? true,
    });

    // Compare with baseline
    return this.compareScreenshots(testName, currentPath);
  }

  // ============================================
  // ELEMENT COMPARISON
  // ============================================

  async compareElement(
    testName: string,
    selector: string
  ): Promise<VisualDiffResult> {
    const currentPath = await this.takeElementScreenshot(selector, testName);
    return this.compareScreenshots(testName, currentPath);
  }

  // ============================================
  // BATCH COMPARISON
  // ============================================

  async compareMultiple(
    tests: { name: string; url: string; selector?: string }[]
  ): Promise<Record<string, VisualDiffResult>> {
    const results: Record<string, VisualDiffResult> = {};

    for (const test of tests) {
      try {
        if (test.selector) {
          results[test.name] = await this.compareElement(test.name, test.selector);
        } else {
          results[test.name] = await this.comparePage(test.name, test.url);
        }
      } catch (error: any) {
        results[test.name] = {
          match: false,
          diffPercentage: 100,
          diffPixels: 0,
          baselinePath: '',
          currentPath: '',
        };
        console.error(`Visual test ${test.name} failed:`, error.message);
      }
    }

    return results;
  }

  // ============================================
  // BASELINE MANAGEMENT
  // ============================================

  async updateBaseline(testName: string, currentPath: string): Promise<void> {
    const baselinePath = path.join(this.config.baselineDir, `${testName}.png`);
    fs.copyFileSync(currentPath, baselinePath);
  }

  async deleteBaseline(testName: string): Promise<void> {
    const baselinePath = path.join(this.config.baselineDir, `${testName}.png`);
    if (fs.existsSync(baselinePath)) {
      fs.unlinkSync(baselinePath);
    }
  }

  async listBaselines(): Promise<string[]> {
    if (!fs.existsSync(this.config.baselineDir)) {
      return [];
    }
    return fs.readdirSync(this.config.baselineDir)
      .filter(f => f.endsWith('.png'))
      .map(f => f.replace('.png', ''));
  }
}