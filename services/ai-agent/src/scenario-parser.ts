import { ParsedScenario, ParsedStep } from '@ai-test/shared';

export class ScenarioParser {
  parseNaturalLanguage(scenarioText: string): ParsedScenario {
    const lines = scenarioText.split('\n').filter(line => line.trim());
    const testName = lines[0] || 'Unnamed Test';
    const steps: ParsedStep[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      const step = this.parseStep(line);
      if (step) steps.push(step);
    }

    return { test_name: testName, steps };
  }

  private parseStep(line: string): ParsedStep | null {
    const lowerLine = line.toLowerCase();

    // Parse goto/navigate
    if (lowerLine.includes('buka') || lowerLine.includes('navigate') || lowerLine.includes('goto')) {
      const urlMatch = line.match(/https?:\/\/[^\s]+/) || line.match(/\/[^\s]+/);
      return {
        action: 'goto',
        url: urlMatch ? urlMatch[0] : '/',
      };
    }

    // Parse fill
    if (lowerLine.includes('isi') || lowerLine.includes('fill') || lowerLine.includes('input')) {
      const field = this.extractField(line);
      const value = this.extractValue(line);
      return {
        action: 'fill',
        field,
        selector: this.generateSelector(field),
        value,
      };
    }

    // Parse click
    if (lowerLine.includes('klik') || lowerLine.includes('click') || lowerLine.includes('tekan')) {
      const target = this.extractTarget(line);
      return {
        action: 'click',
        target,
        selector: this.generateSelector(target),
      };
    }

    // Parse assert/validate
    if (lowerLine.includes('pastikan') || lowerLine.includes('validasi') || lowerLine.includes('assert')) {
      const target = this.extractTarget(line);
      return {
        action: 'assert',
        target,
        selector: this.generateSelector(target),
      };
    }

    return null;
  }

  private extractField(line: string): string {
    const patterns = [
      /(?:isi|fill|input)\s+(\w+)/i,
      /(\w+)\s+(?:dengan|with)/i,
    ];

    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) return match[1];
    }

    return 'field';
  }

  private extractValue(line: string): string {
    const patterns = [
      /(?:dengan|with)\s+["']?([^"'\n]+)["']?/i,
      /:\s*["']?([^"'\n]+)["']?$/i,
    ];

    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) return match[1].trim();
    }

    return '';
  }

  private extractTarget(line: string): string {
    const patterns = [
      /(?:klik|click|tekan)\s+(?:tombol\s+)?(\w+)/i,
      /(?:pastikan|validasi|assert)\s+(?:halaman\s+)?(\w+)/i,
    ];

    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) return match[1];
    }

    return 'element';
  }

  private generateSelector(text: string): string {
    const normalized = text.toLowerCase().trim();
    
    // Try common patterns
    const selectors = [
      `#${normalized}`,
      `[name="${normalized}"]`,
      `[placeholder*="${normalized}"]`,
      `button:has-text("${text}")`,
      `[aria-label*="${normalized}"]`,
    ];

    return selectors[0]; // Return first, self-healing will try others
  }
}
