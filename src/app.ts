import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';

// Importar rutas
import authRoutes       from './modules/auth/auth.routes';
import usersRoutes      from './modules/users/users.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import productsRoutes   from './modules/products/products.routes';
import movementsRoutes  from './modules/movements/movements.routes';

// Importar middlewares globales
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

const app = express();

// ── Seguridad HTTP ─────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: env.isDev ? '*' : process.env.ALLOWED_ORIGINS?.split(',') ?? [],
  credentials: true,
}));

// ── Rate Limiting ──────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes. Intenta más tarde.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Demasiados intentos de autenticación. Intenta más tarde.' },
});

app.use(globalLimiter);

// ── Parseo del body ────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ── Health check ───────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Servidor en línea',
    timestamp: new Date().toISOString(),
    env: env.nodeEnv,
  });
});

// ── Rutas API ──────────────────────────────────────────────
app.use('/api/auth',       authLimiter, authRoutes);
app.use('/api/users',      usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/products',   productsRoutes);
app.use('/api/movements',  movementsRoutes);

// ── Manejadores de error ───────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
