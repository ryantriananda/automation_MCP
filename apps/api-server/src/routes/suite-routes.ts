import { Router } from 'express';
import { SuiteController } from '../controllers/suite-controller';

const router = Router();
const controller = new SuiteController();

router.post('/', controller.create);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.put('/:id', controller.update);
router.delete('/:id', controller.delete);
router.post('/:id/run', controller.run);

export { router as suiteRoutes };