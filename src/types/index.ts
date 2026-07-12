import { z } from 'zod';

// ── Enums ──────────────────────────────────────────────────
export type RolUsuario = 'admin' | 'empleado';
export type TipoMovimiento = 'entrada' | 'salida' | 'ajuste';

// ── Entidades de Base de Datos ─────────────────────────────

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  password_hash: string;
  rol: RolUsuario;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UsuarioPublico {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  activo: boolean;
  created_at: Date;
}

export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Producto {
  id: string;
  sku: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  stock_actual: number;
  stock_minimo: number;
  categoria_id: string | null;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ProductoConCategoria extends Producto {
  categoria_nombre: string | null;
}

export interface Movimiento {
  id: string;
  producto_id: string;
  usuario_id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  stock_antes: number;
  stock_despues: number;
  nota: string | null;
  created_at: Date;
}

export interface MovimientoDetallado extends Movimiento {
  producto_nombre: string;
  producto_sku: string;
  usuario_nombre: string;
  usuario_email: string;
}

export interface RefreshToken {
  id: string;
  usuario_id: string;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

// ── JWT Payload ────────────────────────────────────────────
export interface JwtPayload {
  sub: string;        // usuario id
  email: string;
  rol: RolUsuario;
  iat?: number;
  exp?: number;
}

// ── Extensión de Express Request ──────────────────────────
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// ── Schemas de validación Zod ──────────────────────────────

export const registerSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(150),
  email: z.string().email('Email inválido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(/[A-Z]/, 'Debe contener al menos una mayúscula')
    .regex(/[0-9]/, 'Debe contener al menos un número'),
  rol: z.enum(['admin', 'empleado']).optional().default('empleado'),
});

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'El refresh token es requerido'),
});

export const categoriaSchema = z.object({
  nombre: z.string().min(2).max(100),
  descripcion: z.string().max(500).optional(),
});

export const productoSchema = z.object({
  sku: z.string().min(1).max(100),
  nombre: z.string().min(2).max(200),
  descripcion: z.string().max(1000).optional(),
  precio: z.number().min(0, 'El precio no puede ser negativo'),
  stock_actual: z.number().int().min(0).default(0),
  stock_minimo: z.number().int().min(0).default(5),
  categoria_id: z.string().uuid('ID de categoría inválido').optional().nullable(),
});

export const productoUpdateSchema = productoSchema.partial();

export const movimientoSchema = z.object({
  producto_id: z.string().uuid('ID de producto inválido'),
  tipo: z.enum(['entrada', 'salida', 'ajuste']),
  cantidad: z.number().int().positive('La cantidad debe ser mayor a 0'),
  nota: z.string().max(500).optional(),
});

export const updateUsuarioSchema = z.object({
  nombre: z.string().min(2).max(150).optional(),
  email: z.string().email().optional(),
  rol: z.enum(['admin', 'empleado']).optional(),
  activo: z.boolean().optional(),
});

// ── Tipos de respuesta API ─────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
