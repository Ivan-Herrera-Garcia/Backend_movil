import { Pool, PoolClient, QueryResultRow } from 'pg';
import { env } from './env';

// ── Pool singleton de PostgreSQL ──────────────────────────
const pool = new Pool({
  connectionString: env.database.url,
  max: 10,                 // máximo de conexiones simultáneas
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err: Error) => {
  console.error('❌ Error inesperado en el pool de PostgreSQL:', err.message);
});

// ── Función auxiliar: ejecuta una query con el pool ───────
export async function query<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await pool.query<T>(text, params);
  return result.rows;
}

// ── Función auxiliar: transacciones ───────────────────────
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ── Verifica la conexión al arrancar ─────────────────────
export async function testConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
    console.log('✅ Conexión a PostgreSQL establecida');
  } finally {
    client.release();
  }
}

export default pool;
