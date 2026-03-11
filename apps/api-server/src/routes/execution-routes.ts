import { Router } from 'express';
import { ExecutionController } from '../controllers/execution-controller';

const router = Router();
const controller = new ExecutionController();

router.post('/run', controller.runTest);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

export { router as executionRoutes };
