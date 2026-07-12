import { Request, Response, NextFunction } from 'express';
import * as authService from './auth.service';

// ── POST /api/auth/register ────────────────────────────────
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'Usuario registrado correctamente',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ── POST /api/auth/login ───────────────────────────────────
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Sesión iniciada correctamente',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
    });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    if (err.statusCode === 401) {
      res.status(401).json({ success: false, message: err.message });
      return;
    }
    next(error);
  }
}

// ── POST /api/auth/refresh ─────────────────────────────────
export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken } = req.body as { refreshToken: string };
    const result = await authService.refreshAccessToken(refreshToken);
    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
    });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    if (err.statusCode === 401) {
      res.status(401).json({ success: false, message: err.message });
      return;
    }
    next(error);
  }
}

// ── POST /api/auth/logout ──────────────────────────────────
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken } = req.body as { refreshToken: string };
    await authService.logout(refreshToken);
    res.status(200).json({ success: true, message: 'Sesión cerrada correctamente' });
  } catch (error) {
    next(error);
  }
}

// ── POST /api/auth/logout-all ──────────────────────────────
export async function logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub;
    await authService.logoutAll(userId);
    res.status(200).json({
      success: true,
      message: 'Todas las sesiones han sido cerradas',
    });
  } catch (error) {
    next(error);
  }
}

// ── GET /api/auth/me ───────────────────────────────────────
export async function me(req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: req.user,
  });
}
