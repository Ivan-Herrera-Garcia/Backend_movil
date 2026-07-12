import { query } from '../../config/database';
import { Categoria } from '../../types';

// ── Crear categoría ────────────────────────────────────────
export async function create(data: {
  nombre: string;
  descripcion?: string;
}): Promise<Categoria> {
  const [cat] = await query<Categoria>(
    `INSERT INTO categorias (nombre, descripcion)
     VALUES ($1, $2)
     RETURNING *`,
    [data.nombre, data.descripcion ?? null]
  );
  if (!cat) throw new Error('Error al crear la categoría');
  return cat;
}

// ── Listar categorías activas ──────────────────────────────
export async function getAll(): Promise<Categoria[]> {
  return query<Categoria>(
    `SELECT * FROM categorias WHERE activo = TRUE ORDER BY nombre ASC`
  );
}

// ── Obtener por ID ─────────────────────────────────────────
export async function getById(id: string): Promise<Categoria | null> {
  const [cat] = await query<Categoria>(
    'SELECT * FROM categorias WHERE id = $1',
    [id]
  );
  return cat ?? null;
}

// ── Actualizar ─────────────────────────────────────────────
export async function update(
  id: string,
  data: { nombre?: string; descripcion?: string }
): Promise<Categoria | null> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let paramIdx = 1;

  if (data.nombre !== undefined) {
    fields.push(`nombre = $${paramIdx++}`);
    values.push(data.nombre);
  }
  if (data.descripcion !== undefined) {
    fields.push(`descripcion = $${paramIdx++}`);
    values.push(data.descripcion);
  }

  if (fields.length === 0) return getById(id);

  values.push(id);
  const [cat] = await query<Categoria>(
    `UPDATE categorias SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
    values
  );
  return cat ?? null;
}

// ── Eliminar (soft delete) ─────────────────────────────────
export async function remove(id: string): Promise<boolean> {
  const result = await query<{ id: string }>(
    `UPDATE categorias SET activo = FALSE WHERE id = $1 AND activo = TRUE RETURNING id`,
    [id]
  );
  return result.length > 0;
}
