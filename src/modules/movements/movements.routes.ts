import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { movimientoSchema } from '../../types';
import * as movementsController from './movements.controller';

const router = Router();

router.use(authenticate);

router.post('/', validate(movimientoSchema), movementsController.create);
router.get('/',  movementsController.getAll);
router.get('/:id', movementsController.getById);

export default router;
