import { Router } from 'express';
import { ReportController } from '../controllers/report-controller';

const router = Router();
const controller = new ReportController();

router.get('/summary', controller.getSummary);
router.get('/execution/:id', controller.getExecutionReport);

export { router as reportRoutes };
