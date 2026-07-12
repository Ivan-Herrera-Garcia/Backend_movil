import fs from 'fs';
import path from 'path';
import pool from '../config/database';

// Tablas que deben existir para considerar el esquema válido
const REQUIRED_TABLES = [
  'usuarios',
  'categorias',
  'productos',
  'historial_movimientos',
  'refresh_tokens',
];

/**
 * Verifica si una tabla existe en el esquema público de PostgreSQL.
 */
async function tableExists(tableName: string): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name   = $1
     ) AS exists`,
    [tableName]
  );
  return result.rows[0]?.exists ?? false;
}

/**
 * Carga y ejecuta el archivo SQL de migración inicial.
 */
async function runMigrationScript(): Promise<void> {
  const sqlPath = path.join(__dirname, 'migrations', '001_initial.sql');
  const sql = fs.readFileSync(sqlPath, 'utf-8');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('✅ Migración inicial ejecutada correctamente');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Punto de entrada del sistema de migración.
 * Al iniciar, revisa cada tabla requerida.
 * Si alguna no existe, ejecuta el script de creación completo.
 */
export async function runMigrations(): Promise<void> {
  console.log('🔍 Verificando esquema de base de datos...');

  const checks = await Promise.all(
    REQUIRED_TABLES.map(async (table) => ({
      table,
      exists: await tableExists(table),
    }))
  );

  const missing = checks.filter((c) => !c.exists).map((c) => c.table);

  if (missing.length === 0) {
    console.log('✅ Todas las tablas existen. No se requiere migración.');
    return;
  }

  console.log(`⚠️  Tablas faltantes: ${missing.join(', ')}`);
  console.log('🚀 Ejecutando script de migración inicial...');

  await runMigrationScript();

  console.log('📦 Tablas creadas:');
  REQUIRED_TABLES.forEach((t) => console.log(`   • ${t}`));
}
