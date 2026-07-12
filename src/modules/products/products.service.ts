import { query } from '../../config/database';
import { Producto, ProductoConCategoria } from '../../types';

// ── Crear producto ─────────────────────────────────────────
export async function create(data: {
  sku: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  stock_actual: number;
  stock_minimo: number;
  categoria_id?: string | null;
}): Promise<Producto> {
  const [producto] = await query<Producto>(
    `INSERT INTO productos
       (sku, nombre, descripcion, precio, stock_actual, stock_minimo, categoria_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      data.sku,
      data.nombre,
      data.descripcion ?? null,
      data.precio,
      data.stock_actual,
      data.stock_minimo,
      data.categoria_id ?? null,
    ]
  );
  if (!producto) throw new Error('Error al crear el producto');
  return producto;
}

// ── Filtros de búsqueda ────────────────────────────────────
export interface ProductoFiltros {
  q?: string;
  categoria_id?: string;
  stock_bajo?: boolean;
  activo?: boolean;
  page?: number;
  limit?: number;
}

export interface ProductosPaginados {
  data: ProductoConCategoria[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getAll(filtros: ProductoFiltros = {}): Promise<ProductosPaginados> {
  const {
    q,
    categoria_id,
    stock_bajo,
    activo = true,
    page = 1,
    limit = 20,
  } = filtros;

  const conditions: string[] = ['p.activo = $1'];
  const values: unknown[] = [activo];
  let paramIdx = 2;

  if (q) {
    conditions.push(
      `(p.nombre ILIKE $${paramIdx} OR p.sku ILIKE $${paramIdx} OR p.descripcion ILIKE $${paramIdx})`
    );
    values.push(`%${q}%`);
    paramIdx++;
  }

  if (categoria_id) {
    conditions.push(`p.categoria_id = $${paramIdx++}`);
    values.push(categoria_id);
  }

  if (stock_bajo) {
    conditions.push(`p.stock_actual <= p.stock_minimo`);
  }

  const whereClause = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const [countResult] = await query<{ count: string }>(
    `SELECT COUNT(*) FROM productos p WHERE ${whereClause}`,
    values
  );

  const total = parseInt(countResult?.count ?? '0', 10);

  const rows = await query<ProductoConCategoria>(
    `SELECT p.*, c.nombre AS categoria_nombre
     FROM productos p
     LEFT JOIN categorias c ON c.id = p.categoria_id
     WHERE ${whereClause}
     ORDER BY p.created_at DESC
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

// ── Obtener por ID ─────────────────────────────────────────
export async function getById(id: string): Promise<ProductoConCategoria | null> {
  const [producto] = await query<ProductoConCategoria>(
    `SELECT p.*, c.nombre AS categoria_nombre
     FROM productos p
     LEFT JOIN categorias c ON c.id = p.categoria_id
     WHERE p.id = $1`,
    [id]
  );
  return producto ?? null;
}

// ── Actualizar ─────────────────────────────────────────────
export async function update(
  id: string,
  data: Partial<{
    sku: string;
    nombre: string;
    descripcion: string;
    precio: number;
    stock_actual: number;
    stock_minimo: number;
    categoria_id: string | null;
    activo: boolean;
  }>
): Promise<Producto | null> {
  const fieldMap: Record<string, unknown> = {};
  if (data.sku !== undefined) fieldMap['sku'] = data.sku;
  if (data.nombre !== undefined) fieldMap['nombre'] = data.nombre;
  if (data.descripcion !== undefined) fieldMap['descripcion'] = data.descripcion;
  if (data.precio !== undefined) fieldMap['precio'] = data.precio;
  if (data.stock_actual !== undefined) fieldMap['stock_actual'] = data.stock_actual;
  if (data.stock_minimo !== undefined) fieldMap['stock_minimo'] = data.stock_minimo;
  if (data.categoria_id !== undefined) fieldMap['categoria_id'] = data.categoria_id;
  if (data.activo !== undefined) fieldMap['activo'] = data.activo;

  const keys = Object.keys(fieldMap);
  if (keys.length === 0) return getById(id);

  const fields = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const values = [...Object.values(fieldMap), id];

  const [producto] = await query<Producto>(
    `UPDATE productos SET ${fields} WHERE id = $${keys.length + 1} RETURNING *`,
    values
  );
  return producto ?? null;
}

// ── Eliminar (soft delete) ─────────────────────────────────
export async function remove(id: string): Promise<boolean> {
  const result = await query<{ id: string }>(
    `UPDATE productos SET activo = FALSE WHERE id = $1 AND activo = TRUE RETURNING id`,
    [id]
  );
  return result.length > 0;
}
