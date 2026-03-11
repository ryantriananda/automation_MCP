import { Request, Response } from 'express';
import { AITestGenerator } from '../../../services/ai-agent/src/ai-test-generator';
import { AIDebugger } from '../../../services/ai-agent/src/ai-debugger';
import { AITestRepair } from '../../../services/ai-agent/src/ai-test-repair';
import { AIExploratoryTesting } from '../../../services/ai-agent/src/ai-exploratory-testing';
import { AIBugReporter } from '../../../services/ai-agent/src/ai-bug-reporter';

export class AIController {
  private testGenerator = new AITestGenerator();
  private debugger = new AIDebugger();
  private testRepair = new AITestRepair();
  private exploratoryTesting = new AIExploratoryTesting();
  private bugReporter = new AIBugReporter();

  generateTests = async (req: Request, res: Response) => {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      const tests = await this.testGenerator.generateTestsFromURL(url);
      
      res.json({
        success: true,
        count: tests.length,
        tests,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  debugFailure = async (req: Request, res: Response) => {
    try {
      const context = req.body;
      
      const analysis = await this.debugger.analyzeFailure(context);
      
      res.json({
        success: true,
        analysis,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  repairTest = async (req: Request, res: Response) => {
    try {
      const { url, oldSelector, elementDescription } = req.body;
      
      const result = await this.testRepair.repairSelector(
        url,
        oldSelector,
        elementDescription
      );
      
      res.json({
        success: result.success,
        result,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  exploreWebsite = async (req: Request, res: Response) => {
    try {
      const { url, maxActions = 50 } = req.body;
      
      const result = await this.exploratoryTesting.explore(url, maxActions);
      
      res.json({
        success: true,
        actionsPerformed: result.actions.length,
        bugsFound: result.bugs.length,
        actions: result.actions,
        bugs: result.bugs,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  generateBugReport = async (req: Request, res: Response) => {
    try {
      const { testName, failedStep, errorMessage, screenshot, logs } = req.body;
      
      const report = await this.bugReporter.generateBugReport(
        testName,
        failedStep,
        errorMessage,
        screenshot,
        logs
      );
      
      res.json({
        success: true,
        report,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  createGitHubIssue = async (req: Request, res: Response) => {
    try {
      const { owner, repo, bugReport } = req.body;
      
      const issue = await this.bugReporter.createGitHubIssue(owner, repo, bugReport);
      
      if (!issue) {
        return res.status(500).json({ error: 'Failed to create GitHub issue' });
      }
      
      res.json({
        success: true,
        issue,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };
}
