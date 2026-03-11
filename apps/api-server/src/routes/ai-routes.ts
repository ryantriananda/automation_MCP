import { Router } from 'express';
import { AIController } from '../controllers/ai-controller';

const router = Router();
const controller = new AIController();

// AI Test Generation
router.post('/generate-tests', controller.generateTests);

// AI Debugging
router.post('/debug', controller.debugFailure);

// AI Test Repair
router.post('/repair', controller.repairTest);

// AI Exploratory Testing
router.post('/explore', controller.exploreWebsite);

// AI Bug Reporting
router.post('/bug-report', controller.generateBugReport);
router.post('/github-issue', controller.createGitHubIssue);

export { router as aiRoutes };
