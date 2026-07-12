import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { updateUsuarioSchema } from '../../types';
import * as usersController from './users.controller';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

router.get('/',     requireRole('admin'), usersController.getAll);
router.get('/:id',  usersController.getById);
router.patch('/:id', validate(updateUsuarioSchema), usersController.update);
router.delete('/:id', requireRole('admin'), usersController.deactivate);

export default router;
