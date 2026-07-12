import { query } from '../../config/database';
import { Usuario, UsuarioPublico } from '../../types';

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

// ── Listar todos los usuarios (solo admin) ─────────────────
export async function getAll(): Promise<UsuarioPublico[]> {
  const users = await query<Usuario>(
    `SELECT * FROM usuarios ORDER BY created_at DESC`
  );
  return users.map(toPublicUser);
}

// ── Obtener un usuario por ID ──────────────────────────────
export async function getById(id: string): Promise<UsuarioPublico | null> {
  const [user] = await query<Usuario>(
    'SELECT * FROM usuarios WHERE id = $1',
    [id]
  );
  return user ? toPublicUser(user) : null;
}

// ── Actualizar usuario ─────────────────────────────────────
export async function update(
  id: string,
  data: Partial<{ nombre: string; email: string; rol: 'admin' | 'empleado'; activo: boolean }>
): Promise<UsuarioPublico | null> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let paramIdx = 1;

  if (data.nombre !== undefined) {
    fields.push(`nombre = $${paramIdx++}`);
    values.push(data.nombre);
  }
  if (data.email !== undefined) {
    fields.push(`email = $${paramIdx++}`);
    values.push(data.email);
  }
  if (data.rol !== undefined) {
    fields.push(`rol = $${paramIdx++}`);
    values.push(data.rol);
  }
  if (data.activo !== undefined) {
    fields.push(`activo = $${paramIdx++}`);
    values.push(data.activo);
  }

  if (fields.length === 0) return getById(id);

  values.push(id);
  const [user] = await query<Usuario>(
    `UPDATE usuarios SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
    values
  );

  return user ? toPublicUser(user) : null;
}

// ── Desactivar usuario (soft delete) ─────────────────────
export async function deactivate(id: string): Promise<boolean> {
  const result = await query<{ id: string }>(
    `UPDATE usuarios SET activo = FALSE WHERE id = $1 AND activo = TRUE RETURNING id`,
    [id]
  );
  return result.length > 0;
}
