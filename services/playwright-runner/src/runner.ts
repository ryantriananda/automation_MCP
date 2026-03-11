import axios from 'axios';

const MCP_BASE = process.env.MCP_SERVER_URL || 'http://localhost:4001';

export interface TestStep {
  action: 'goto' | 'fill' | 'click' | 'assert' | 'screenshot';
  url?: string;
  selector?: string;
  value?: string;
  path?: string;
}

export class PlaywrightRunner {
  async runSteps(steps: TestStep[]) {
    const results = [];

    for (const step of steps) {
      try {
        await this.executeStep(step);
        results.push({ step, status: 'passed' });
      } catch (error: any) {
        results.push({ 
          step, 
          status: 'failed', 
          error: error.message 
        });
        throw error;
      }
    }

    return results;
  }

  private async executeStep(step: TestStep) {
    switch (step.action) {
      case 'goto':
        await axios.post(`${MCP_BASE}/goto`, { url: step.url });
        break;

      case 'fill':
        await axios.post(`${MCP_BASE}/fill`, {
          selector: step.selector,
          value: step.value,
        });
        break;

      case 'click':
        await axios.post(`${MCP_BASE}/click`, {
          selector: step.selector,
        });
        break;

      case 'assert':
        const res = await axios.post(`${MCP_BASE}/assert`, {
          selector: step.selector,
        });
        if (!res.data.exists) {
          throw new Error(`Assertion failed: ${step.selector} not found`);
        }
        break;

      case 'screenshot':
        await axios.post(`${MCP_BASE}/screenshot`, {
          path: step.path || './screenshot.png',
        });
        break;

      default:
        throw new Error(`Unknown action: ${step.action}`);
    }
  }
}
