import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { categoriaSchema } from '../../types';
import * as categoriesController from './categories.controller';

const router = Router();

router.use(authenticate);

router.get('/',     categoriesController.getAll);
router.get('/:id',  categoriesController.getById);
router.post('/',    requireRole('admin'), validate(categoriaSchema), categoriesController.create);
router.patch('/:id', requireRole('admin'), validate(categoriaSchema.partial()), categoriesController.update);
router.delete('/:id', requireRole('admin'), categoriesController.remove);

export default router;
