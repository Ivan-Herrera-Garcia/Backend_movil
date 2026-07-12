import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { productoSchema, productoUpdateSchema } from '../../types';
import * as productsController from './products.controller';

const router = Router();

router.use(authenticate);

router.get('/',     productsController.getAll);
router.get('/:id',  productsController.getById);
router.post('/',    requireRole('admin'), validate(productoSchema), productsController.create);
router.patch('/:id', validate(productoUpdateSchema), productsController.update);
router.delete('/:id', requireRole('admin'), productsController.remove);

export default router;
