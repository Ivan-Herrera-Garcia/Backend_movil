import { Request, Response, NextFunction } from 'express';
import * as movementsService from './movements.service';
import { TipoMovimiento } from '../../types';

// ── POST /api/movements ────────────────────────────────────
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub;
    const movimiento = await movementsService.create({
      ...req.body,
      usuario_id: userId,
    });
    res.status(201).json({
      success: true,
      data: movimiento,
      message: 'Movimiento registrado correctamente',
    });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    if (err.statusCode === 400 || err.statusCode === 404) {
      res.status(err.statusCode).json({ success: false, message: err.message });
      return;
    }
    next(error);
  }
}

// ── GET /api/movements ─────────────────────────────────────
export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      producto_id,
      usuario_id,
      tipo,
      fecha_inicio,
      fecha_fin,
      page,
      limit,
    } = req.query as Record<string, string | undefined>;

    const result = await movementsService.getAll({
      producto_id,
      usuario_id,
      tipo: tipo as TipoMovimiento | undefined,
      fecha_inicio,
      fecha_fin,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? Math.min(parseInt(limit, 10), 100) : 20,
    });

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ── GET /api/movements/:id ─────────────────────────────────
export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const mov = await movementsService.getById(req.params.id);
    if (!mov) {
      res.status(404).json({ success: false, message: 'Movimiento no encontrado' });
      return;
    }
    res.status(200).json({ success: true, data: mov });
  } catch (error) {
    next(error);
  }
}
