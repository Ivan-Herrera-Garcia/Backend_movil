import { env } from './config/env';
import { testConnection } from './config/database';
import { runMigrations } from './db/migrate';
import { cleanExpiredTokens } from './modules/auth/auth.service';
import app from './app';

async function bootstrap(): Promise<void> {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   Backend Inventario MVP  –  Node + TypeScript ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');

  try {
    // 1. Verificar conexión a PostgreSQL
    await testConnection();

    // 2. Verificar y crear tablas si es necesario
    await runMigrations();

    // 3. Limpiar refresh tokens expirados al arrancar
    await cleanExpiredTokens();
    console.log('🧹 Tokens expirados limpiados');

    // 4. Iniciar servidor
    const server = app.listen(env.port, () => {
      console.log('');
      console.log(`🚀 Servidor corriendo en: http://localhost:${env.port}`);
      console.log(`📋 Health check:          http://localhost:${env.port}/health`);
      console.log(`🌍 Entorno:               ${env.nodeEnv}`);
      console.log(`📧 Servicio de correo:    ${env.mail.isConfigured ? '✅ Activo' : '⚠️  Desactivado (sin credenciales)'}`);
      console.log('');
      console.log('═══════════════════════════════════════════════');
      console.log('  Endpoints disponibles:');
      console.log('  POST   /api/auth/register');
      console.log('  POST   /api/auth/login');
      console.log('  POST   /api/auth/refresh');
      console.log('  POST   /api/auth/logout');
      console.log('  GET    /api/auth/me');
      console.log('  ─────────────────────────────────────────────');
      console.log('  GET    /api/users');
      console.log('  GET    /api/users/:id');
      console.log('  PATCH  /api/users/:id');
      console.log('  DELETE /api/users/:id');
      console.log('  ─────────────────────────────────────────────');
      console.log('  GET    /api/categories');
      console.log('  POST   /api/categories');
      console.log('  PATCH  /api/categories/:id');
      console.log('  DELETE /api/categories/:id');
      console.log('  ─────────────────────────────────────────────');
      console.log('  GET    /api/products  (filtros: q, categoria_id, stock_bajo)');
      console.log('  POST   /api/products');
      console.log('  PATCH  /api/products/:id');
      console.log('  DELETE /api/products/:id');
      console.log('  ─────────────────────────────────────────────');
      console.log('  POST   /api/movements');
      console.log('  GET    /api/movements  (filtros: producto_id, usuario_id, tipo, fecha)');
      console.log('  GET    /api/movements/:id');
      console.log('═══════════════════════════════════════════════');
      console.log('');
    });

    // 5. Limpieza periódica de tokens expirados cada 6 horas
    const tokenCleanupInterval = setInterval(async () => {
      try {
        await cleanExpiredTokens();
      } catch (err) {
        console.error('❌ Error en limpieza de tokens:', (err as Error).message);
      }
    }, 6 * 60 * 60 * 1000);

    // 6. Cierre elegante
    const shutdown = (signal: string) => {
      console.log(`\n⚡ Señal ${signal} recibida. Cerrando servidor...`);
      clearInterval(tokenCleanupInterval);
      server.close(() => {
        console.log('✅ Servidor cerrado correctamente.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Error fatal al iniciar el servidor:', (error as Error).message);
    process.exit(1);
  }
}

bootstrap();
