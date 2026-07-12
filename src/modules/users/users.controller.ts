import { Request, Response, NextFunction } from 'express';
import * as usersService from './users.service';

// ── GET /api/users ─────────────────────────────────────────
export async function getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const users = await usersService.getAll();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
}

// ── GET /api/users/:id ─────────────────────────────────────
export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await usersService.getById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

// ── PATCH /api/users/:id ───────────────────────────────────
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Un empleado solo puede editar su propio perfil
    if (req.user?.rol !== 'admin' && req.user?.sub !== req.params.id) {
      res.status(403).json({ success: false, message: 'No tienes permiso para editar este usuario' });
      return;
    }

    const user = await usersService.update(req.params.id, req.body);
    if (!user) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }
    res.status(200).json({ success: true, data: user, message: 'Usuario actualizado' });
  } catch (error) {
    next(error);
  }
}

// ── DELETE /api/users/:id ──────────────────────────────────
export async function deactivate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await usersService.deactivate(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado o ya inactivo' });
      return;
    }
    res.status(200).json({ success: true, message: 'Usuario desactivado correctamente' });
  } catch (error) {
    next(error);
  }
}
