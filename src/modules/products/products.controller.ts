import { Request, Response, NextFunction } from 'express';
import * as productsService from './products.service';

// ── POST /api/products ─────────────────────────────────────
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const producto = await productsService.create(req.body);
    res.status(201).json({ success: true, data: producto, message: 'Producto creado correctamente' });
  } catch (error) {
    next(error);
  }
}

// ── GET /api/products ──────────────────────────────────────
export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      q,
      categoria_id,
      stock_bajo,
      activo,
      page,
      limit,
    } = req.query as Record<string, string | undefined>;

    const result = await productsService.getAll({
      q,
      categoria_id,
      stock_bajo: stock_bajo === 'true',
      activo: activo !== undefined ? activo === 'true' : true,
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

// ── GET /api/products/:id ──────────────────────────────────
export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const producto = await productsService.getById(req.params.id);
    if (!producto) {
      res.status(404).json({ success: false, message: 'Producto no encontrado' });
      return;
    }
    res.status(200).json({ success: true, data: producto });
  } catch (error) {
    next(error);
  }
}

// ── PATCH /api/products/:id ────────────────────────────────
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const producto = await productsService.update(req.params.id, req.body);
    if (!producto) {
      res.status(404).json({ success: false, message: 'Producto no encontrado' });
      return;
    }
    res.status(200).json({ success: true, data: producto, message: 'Producto actualizado' });
  } catch (error) {
    next(error);
  }
}

// ── DELETE /api/products/:id ───────────────────────────────
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await productsService.remove(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Producto no encontrado o ya inactivo' });
      return;
    }
    res.status(200).json({ success: true, message: 'Producto eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}
