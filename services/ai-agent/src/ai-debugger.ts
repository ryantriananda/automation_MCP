import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface DebugContext {
  testName: string;
  failedStep: any;
  errorMessage: string;
  screenshot?: string;
  consoleLogs: string[];
  domSnapshot?: string;
  networkErrors: string[];
}

export interface DebugResult {
  rootCause: string;
  possibleReasons: string[];
  suggestedFixes: string[];
  confidence: number;
}

export class AIDebugger {
  async analyzeFailure(context: DebugContext): Promise<DebugResult> {
    const prompt = `You are a QA debugging expert. Analyze this test failure and provide root cause analysis.

Test Name: ${context.testName}
Failed Step: ${JSON.stringify(context.failedStep, null, 2)}
Error Message: ${context.errorMessage}

Console Logs:
${context.consoleLogs.join('\n')}

Network Errors:
${context.networkErrors.join('\n')}

${context.domSnapshot ? `DOM Snapshot:\n${context.domSnapshot.substring(0, 1000)}` : ''}

Provide analysis in JSON format:
{
  "rootCause": "Main reason for failure",
  "possibleReasons": ["reason 1", "reason 2", "reason 3"],
  "suggestedFixes": ["fix 1", "fix 2", "fix 3"],
  "confidence": 0.95
}

Common failure reasons:
1. Selector changed (element ID/class changed)
2. Element not loaded (timing issue)
3. Network error (API failed)
4. UI changed (layout/structure changed)
5. Authentication issue
6. Data dependency issue`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are an expert at debugging automated tests. Provide clear, actionable insights.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content || '{}');
    return result as DebugResult;
  }

  async suggestSelectorFix(
    oldSelector: string,
    domSnapshot: string,
    elementDescription: string
  ): Promise<string[]> {
    const prompt = `Find alternative selectors for this element.

Old Selector (not working): ${oldSelector}
Element Description: ${elementDescription}

DOM Snapshot:
${domSnapshot.substring(0, 2000)}

Suggest 5 alternative selectors in order of reliability:
1. ID-based
2. data-testid
3. aria-label
4. text content
5. CSS path

Return JSON array: ["selector1", "selector2", "selector3", "selector4", "selector5"]`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are an expert at finding robust CSS selectors.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content || '{"selectors": []}');
    return result.selectors || [];
  }
}
