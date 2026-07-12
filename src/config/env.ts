import dotenv from 'dotenv';
import path from 'path';

// Carga el archivo .env desde la raíz del proyecto
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// ── Helper para leer variables requeridas ──────────────────
function required(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`❌ Variable de entorno requerida no definida: ${key}`);
  }
  return value.trim();
}

function optional(key: string, fallback = ''): string {
  return (process.env[key] ?? fallback).trim();
}

// ── Configuración tipada y validada ───────────────────────
export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: parseInt(optional('PORT', '3000'), 10),

  database: {
    url: required('DATABASE_URL'),
  },

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpires: optional('JWT_ACCESS_EXPIRES', '15m'),
    refreshExpires: optional('JWT_REFRESH_EXPIRES', '7d'),
  },

  // Las credenciales de correo son opcionales: si están vacías,
  // el servicio se desactiva sin romper la aplicación.
  mail: {
    user: optional('GMAIL_USER'),
    clientId: optional('GMAIL_CLIENT_ID'),
    clientSecret: optional('GMAIL_CLIENT_SECRET'),
    refreshToken: optional('GMAIL_REFRESH_TOKEN'),
    recipients: optional('ALERT_RECIPIENTS', ''),
    /** true solo si TODAS las credenciales están presentes */
    get isConfigured(): boolean {
      return Boolean(
        env.mail.user &&
        env.mail.clientId &&
        env.mail.clientSecret &&
        env.mail.refreshToken
      );
    },
  },

  get isDev(): boolean {
    return this.nodeEnv === 'development';
  },
} as const;
