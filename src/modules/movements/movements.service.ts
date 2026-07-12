import { PoolClient } from 'pg';
import { withTransaction, query } from '../../config/database';
import { Movimiento, MovimientoDetallado, TipoMovimiento } from '../../types';
import { sendStockAlert } from '../../services/mailer.service';

// ── Registrar movimiento de stock ──────────────────────────
export async function create(data: {
  producto_id: string;
  usuario_id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  nota?: string;
}): Promise<Movimiento> {
  return withTransaction(async (client: PoolClient) => {
    // 1. Obtener el producto con bloqueo para evitar condiciones de carrera
    const productoResult = await client.query<{
      id: string;
      nombre: string;
      sku: string;
      stock_actual: number;
      stock_minimo: number;
      activo: boolean;
    }>(
      'SELECT id, nombre, sku, stock_actual, stock_minimo, activo FROM productos WHERE id = $1 FOR UPDATE',
      [data.producto_id]
    );

    const producto = productoResult.rows[0];

    if (!producto) {
      throw Object.assign(new Error('Producto no encontrado'), { statusCode: 404 });
    }
    if (!producto.activo) {
      throw Object.assign(new Error('No se pueden registrar movimientos en un producto inactivo'), {
        statusCode: 400,
      });
    }

    // 2. Calcular nuevo stock
    const stockAntes = producto.stock_actual;
    let stockDespues: number;

    switch (data.tipo) {
      case 'entrada':
        stockDespues = stockAntes + data.cantidad;
        break;
      case 'salida':
        stockDespues = stockAntes - data.cantidad;
        if (stockDespues < 0) {
          throw Object.assign(
            new Error(`Stock insuficiente. Disponible: ${stockAntes}, solicitado: ${data.cantidad}`),
            { statusCode: 400 }
          );
        }
        break;
      case 'ajuste':
        // En ajuste, "cantidad" es el nuevo stock absoluto
        stockDespues = data.cantidad;
        break;
    }

    // 3. Actualizar stock del producto
    await client.query(
      'UPDATE productos SET stock_actual = $1 WHERE id = $2',
      [stockDespues, data.producto_id]
    );

    // 4. Registrar movimiento en historial
    const movResult = await client.query<Movimiento>(
      `INSERT INTO historial_movimientos
         (producto_id, usuario_id, tipo, cantidad, stock_antes, stock_despues, nota)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.producto_id,
        data.usuario_id,
        data.tipo,
        data.cantidad,
        stockAntes,
        stockDespues,
        data.nota ?? null,
      ]
    );

    const movimiento = movResult.rows[0];
    if (!movimiento) throw new Error('Error al registrar el movimiento');

    // 5. ¿Se disparó la alerta de stock mínimo?
    const stockBajoAlerta = stockDespues <= producto.stock_minimo;

    if (stockBajoAlerta) {
      // Obtener nombre del usuario para el correo
      const usuarioResult = await client.query<{ nombre: string }>(
        'SELECT nombre FROM usuarios WHERE id = $1',
        [data.usuario_id]
      );
      const usuarioNombre = usuarioResult.rows[0]?.nombre ?? 'Sistema';

      // Fire-and-forget con try-catch: el correo NUNCA bloquea ni rompe la tx
      setImmediate(() => {
        sendStockAlert({
          productoNombre: producto.nombre,
          sku: producto.sku,
          stockActual: stockDespues,
          stockMinimo: producto.stock_minimo,
          usuarioNombre,
        }).catch((err: Error) => {
          console.error('❌ Error en sendStockAlert (fuera de tx):', err.message);
        });
      });
    }

    return movimiento;
  });
}

// ── Filtros del historial ──────────────────────────────────
export interface MovimientoFiltros {
  producto_id?: string;
  usuario_id?: string;
  tipo?: TipoMovimiento;
  fecha_inicio?: string;
  fecha_fin?: string;
  page?: number;
  limit?: number;
}

export interface MovimientosPaginados {
  data: MovimientoDetallado[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getAll(filtros: MovimientoFiltros = {}): Promise<MovimientosPaginados> {
  const {
    producto_id,
    usuario_id,
    tipo,
    fecha_inicio,
    fecha_fin,
    page = 1,
    limit = 20,
  } = filtros;

  const conditions: string[] = ['1=1'];
  const values: unknown[] = [];
  let paramIdx = 1;

  if (producto_id) {
    conditions.push(`hm.producto_id = $${paramIdx++}`);
    values.push(producto_id);
  }
  if (usuario_id) {
    conditions.push(`hm.usuario_id = $${paramIdx++}`);
    values.push(usuario_id);
  }
  if (tipo) {
    conditions.push(`hm.tipo = $${paramIdx++}`);
    values.push(tipo);
  }
  if (fecha_inicio) {
    conditions.push(`hm.created_at >= $${paramIdx++}`);
    values.push(fecha_inicio);
  }
  if (fecha_fin) {
    conditions.push(`hm.created_at <= $${paramIdx++}`);
    values.push(fecha_fin);
  }

  const whereClause = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const [countResult] = await query<{ count: string }>(
    `SELECT COUNT(*) FROM historial_movimientos hm WHERE ${whereClause}`,
    values
  );
  const total = parseInt(countResult?.count ?? '0', 10);

  const rows = await query<MovimientoDetallado>(
    `SELECT
       hm.*,
       p.nombre  AS producto_nombre,
       p.sku     AS producto_sku,
       u.nombre  AS usuario_nombre,
       u.email   AS usuario_email
     FROM historial_movimientos hm
     JOIN productos p ON p.id = hm.producto_id
     JOIN usuarios u  ON u.id = hm.usuario_id
     WHERE ${whereClause}
     ORDER BY hm.created_at DESC
     LIMIT $${paramIdx++} OFFSET $${paramIdx}`,
    [...values, limit, offset]
  );

  return {
    data: rows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// ── Obtener movimiento por ID ──────────────────────────────
export async function getById(id: string): Promise<MovimientoDetallado | null> {
  const [mov] = await query<MovimientoDetallado>(
    `SELECT
       hm.*,
       p.nombre  AS producto_nombre,
       p.sku     AS producto_sku,
       u.nombre  AS usuario_nombre,
       u.email   AS usuario_email
     FROM historial_movimientos hm
     JOIN productos p ON p.id = hm.producto_id
     JOIN usuarios u  ON u.id = hm.usuario_id
     WHERE hm.id = $1`,
    [id]
  );
  return mov ?? null;
}
