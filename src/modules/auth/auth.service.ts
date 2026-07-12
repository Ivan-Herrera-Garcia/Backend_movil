import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../../config/database';
import { env } from '../../config/env';
import {
  Usuario,
  UsuarioPublico,
  JwtPayload,
  RefreshToken,
} from '../../types';

const SALT_ROUNDS = 12;

// ── Helpers internos ───────────────────────────────────────

function toPublicUser(u: Usuario): UsuarioPublico {
  return {
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol: u.rol,
    activo: u.activo,
    created_at: u.created_at,
  };
}

function generateAccessToken(user: UsuarioPublico): string {
  const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
    sub: user.id,
    email: user.email,
    rol: user.rol,
  };
  return jwt.sign(payload, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpires as jwt.SignOptions['expiresIn'],
  });
}

function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex');
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ── Servicio de Autenticación ──────────────────────────────

export async function register(data: {
  nombre: string;
  email: string;
  password: string;
  rol: 'admin' | 'empleado';
}): Promise<{ user: UsuarioPublico; accessToken: string; refreshToken: string }> {
  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  const [user] = await query<Usuario>(
    `INSERT INTO usuarios (nombre, email, password_hash, rol)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [data.nombre, data.email, passwordHash, data.rol]
  );

  if (!user) throw new Error('Error al crear el usuario');

  const publicUser = toPublicUser(user);
  const accessToken = generateAccessToken(publicUser);
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await query(
    `INSERT INTO refresh_tokens (usuario_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashToken(refreshToken), expiresAt]
  );

  return { user: publicUser, accessToken, refreshToken };
}

export async function login(data: {
  email: string;
  password: string;
}): Promise<{ user: UsuarioPublico; accessToken: string; refreshToken: string }> {
  const [user] = await query<Usuario>(
    'SELECT * FROM usuarios WHERE email = $1 AND activo = TRUE',
    [data.email]
  );

  if (!user) {
    throw Object.assign(new Error('Credenciales inválidas'), { statusCode: 401 });
  }

  const passwordValid = await bcrypt.compare(data.password, user.password_hash);
  if (!passwordValid) {
    throw Object.assign(new Error('Credenciales inválidas'), { statusCode: 401 });
  }

  const publicUser = toPublicUser(user);
  const accessToken = generateAccessToken(publicUser);
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await query(
    `INSERT INTO refresh_tokens (usuario_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashToken(refreshToken), expiresAt]
  );

  return { user: publicUser, accessToken, refreshToken };
}

export async function refreshAccessToken(
  refreshToken: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const tokenHash = hashToken(refreshToken);

  const [storedToken] = await query<RefreshToken & { usuario_id: string }>(
    `SELECT rt.*, u.id as uid
     FROM refresh_tokens rt
     JOIN usuarios u ON u.id = rt.usuario_id
     WHERE rt.token_hash = $1
       AND rt.expires_at > NOW()`,
    [tokenHash]
  );

  if (!storedToken) {
    throw Object.assign(new Error('Refresh token inválido o expirado'), { statusCode: 401 });
  }

  // Rotar el refresh token (invalida el anterior)
  await query('DELETE FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);

  const [user] = await query<Usuario>(
    'SELECT * FROM usuarios WHERE id = $1 AND activo = TRUE',
    [storedToken.usuario_id]
  );

  if (!user) {
    throw Object.assign(new Error('Usuario no encontrado o inactivo'), { statusCode: 401 });
  }

  const publicUser = toPublicUser(user);
  const newAccessToken = generateAccessToken(publicUser);
  const newRefreshToken = generateRefreshToken();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await query(
    `INSERT INTO refresh_tokens (usuario_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashToken(newRefreshToken), expiresAt]
  );

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshToken: string): Promise<void> {
  const tokenHash = hashToken(refreshToken);
  await query('DELETE FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);
}

export async function logoutAll(userId: string): Promise<void> {
  await query('DELETE FROM refresh_tokens WHERE usuario_id = $1', [userId]);
}

// Limpieza periódica de tokens expirados (llamar en startup)
export async function cleanExpiredTokens(): Promise<void> {
  await query('DELETE FROM refresh_tokens WHERE expires_at < NOW()');
}
