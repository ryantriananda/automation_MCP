import { Router } from 'express';
import { ScenarioController } from '../controllers/scenario-controller';

const router = Router();
const controller = new ScenarioController();

router.post('/', controller.create);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.delete('/:id', controller.delete);

export { router as scenarioRoutes };
