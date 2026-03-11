import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics-controller';

const router = Router();
const controller = new AnalyticsController();

router.get('/summary', controller.getSummary);
router.get('/trends', controller.getTrends);
router.get('/top-failures', controller.getTopFailures);
router.get('/flaky-tests', controller.getFlakyTests);
router.get('/performance', controller.getPerformance);

export { router as analyticsRoutes };