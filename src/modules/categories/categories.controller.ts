import { Request, Response, NextFunction } from 'express';
import * as categoriesService from './categories.service';

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cat = await categoriesService.create(req.body);
    res.status(201).json({ success: true, data: cat, message: 'Categoría creada' });
  } catch (error) {
    next(error);
  }
}

export async function getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cats = await categoriesService.getAll();
    res.status(200).json({ success: true, data: cats });
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cat = await categoriesService.getById(req.params.id);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Categoría no encontrada' });
      return;
    }
    res.status(200).json({ success: true, data: cat });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cat = await categoriesService.update(req.params.id, req.body);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Categoría no encontrada' });
      return;
    }
    res.status(200).json({ success: true, data: cat, message: 'Categoría actualizada' });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await categoriesService.remove(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Categoría no encontrada o ya inactiva' });
      return;
    }
    res.status(200).json({ success: true, message: 'Categoría eliminada correctamente' });
  } catch (error) {
    next(error);
  }
}
