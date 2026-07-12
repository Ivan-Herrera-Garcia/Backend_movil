import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

// ── Middleware de validación con Zod ──────────────────────
export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source]);

      // Reemplaza la fuente con los datos validados y transformados
      if (source === 'body') req.body = parsed;
      else if (source === 'query') req.query = parsed as Record<string, string>;
      else if (source === 'params') req.params = parsed as Record<string, string>;

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string[]> = {};
        error.errors.forEach((e) => {
          const field = e.path.join('.') || 'general';
          if (!errors[field]) errors[field] = [];
          errors[field].push(e.message);
        });

        res.status(422).json({
          success: false,
          message: 'Error de validación',
          errors,
        });
        return;
      }
      next(error);
    }
  };
}
