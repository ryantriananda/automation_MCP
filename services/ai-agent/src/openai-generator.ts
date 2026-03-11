import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export class AITestGenerator {
  async generateTestSteps(prompt: string): Promise<any> {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: `You are a QA automation expert. Convert natural language test instructions into Playwright test steps in JSON format.

Output format:
{
  "test_name": "string",
  "steps": [
    {
      "action": "goto" | "fill" | "click" | "assert",
      "url": "string (for goto)",
      "selector": "string (CSS selector)",
      "value": "string (for fill)",
      "field": "string (field name)"
    }
  ]
}

Actions:
- goto: Navigate to URL
- fill: Fill input field
- click: Click element
- assert: Verify element exists

Generate smart CSS selectors based on field names.`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0].message.content;
    return JSON.parse(content || '{}');
  }

  async generateSmartSelector(fieldName: string, elementType: string = 'input'): Promise<string[]> {
    const selectors = [
      `#${fieldName}`,
      `[name="${fieldName}"]`,
      `[id*="${fieldName}"]`,
      `[placeholder*="${fieldName}"]`,
      `${elementType}[aria-label*="${fieldName}"]`,
    ];

    if (elementType === 'button') {
      selectors.push(`button:has-text("${fieldName}")`);
      selectors.push(`[type="submit"]:has-text("${fieldName}")`);
    }

    return selectors;
  }

  async detectBugs(pageContent: string, consoleLogs: string[]): Promise<any[]> {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are a QA engineer. Analyze page content and console logs to detect potential bugs. Return JSON array of bugs found.',
        },
        {
          role: 'user',
          content: `Page Content:\n${pageContent}\n\nConsole Logs:\n${consoleLogs.join('\n')}\n\nDetect any bugs or issues.`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0].message.content;
    const result = JSON.parse(content || '{"bugs": []}');
    return result.bugs || [];
  }
}
