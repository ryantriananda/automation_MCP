import { Router } from 'express';
import { QueueController } from '../controllers/queue-controller';

const router = Router();
const controller = new QueueController();

router.get('/stats', controller.getStats);
router.get('/:id', controller.getJob);
router.post('/:id/cancel', controller.cancel);
router.post('/cleanup', controller.cleanup);

export { router as queueRoutes };