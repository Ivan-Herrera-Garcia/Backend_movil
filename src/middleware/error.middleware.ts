import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

// ── Manejador global de errores ────────────────────────────
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('❌ Error no manejado:', err.message);

  if (env.isDev) {
    console.error(err.stack);
  }

  // Errores de PostgreSQL
  if ('code' in err) {
    const pgError = err as Error & { code: string; detail?: string };

    switch (pgError.code) {
      case '23505': // unique_violation
        res.status(409).json({
          success: false,
          message: 'Ya existe un registro con ese valor único',
          detail: env.isDev ? pgError.detail : undefined,
        });
        return;
      case '23503': // foreign_key_violation
        res.status(400).json({
          success: false,
          message: 'Referencia a un registro inexistente',
          detail: env.isDev ? pgError.detail : undefined,
        });
        return;
      case '23514': // check_violation
        res.status(400).json({
          success: false,
          message: 'El valor no cumple las restricciones de la base de datos',
        });
        return;
    }
  }

  res.status(500).json({
    success: false,
    message: env.isDev ? err.message : 'Error interno del servidor',
  });
}

// ── Ruta no encontrada ─────────────────────────────────────
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
}
