import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from '../../types';
import * as authController from './auth.controller';

const router = Router();

// Rutas públicas
router.post('/register', validate(registerSchema), authController.register);
router.post('/login',    validate(loginSchema),    authController.login);
router.post('/refresh',  validate(refreshTokenSchema), authController.refresh);
router.post('/logout',   validate(refreshTokenSchema), authController.logout);

// Rutas protegidas
router.get('/me',             authenticate, authController.me);
router.post('/logout-all',    authenticate, authController.logoutAll);

export default router;
