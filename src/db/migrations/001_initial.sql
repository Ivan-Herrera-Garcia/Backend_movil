-- ============================================================
--  001_initial.sql
--  Script de creación de tablas para el sistema de inventario
--  Se ejecuta automáticamente al iniciar el servidor si las
--  tablas no existen en la base de datos.
-- ============================================================

-- ── Extensiones ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enum: roles de usuario ───────────────────────────────────
DO $$ BEGIN
  CREATE TYPE rol_usuario AS ENUM ('admin', 'empleado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Enum: tipo de movimiento ─────────────────────────────────
DO $$ BEGIN
  CREATE TYPE tipo_movimiento AS ENUM ('entrada', 'salida', 'ajuste');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Tabla: usuarios ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usuarios (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        VARCHAR(150)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password_hash TEXT          NOT NULL,
  rol           rol_usuario   NOT NULL DEFAULT 'empleado',
  activo        BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios (email);

-- ── Tabla: categorias ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categorias (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre      VARCHAR(100)  NOT NULL UNIQUE,
  descripcion TEXT,
  activo      BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Tabla: productos ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS productos (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  sku           VARCHAR(100)  NOT NULL UNIQUE,
  nombre        VARCHAR(200)  NOT NULL,
  descripcion   TEXT,
  precio        NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock_actual  INTEGER       NOT NULL DEFAULT 0,
  stock_minimo  INTEGER       NOT NULL DEFAULT 5,
  categoria_id  UUID          REFERENCES categorias(id) ON DELETE SET NULL,
  activo        BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_productos_sku        ON productos (sku);
CREATE INDEX IF NOT EXISTS idx_productos_categoria  ON productos (categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_stock_bajo ON productos (stock_actual, stock_minimo)
  WHERE activo = TRUE;

-- ── Tabla: historial_movimientos ─────────────────────────────
CREATE TABLE IF NOT EXISTS historial_movimientos (
  id             UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id    UUID            NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  usuario_id     UUID            NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tipo           tipo_movimiento NOT NULL,
  cantidad       INTEGER         NOT NULL CHECK (cantidad > 0),
  stock_antes    INTEGER         NOT NULL,
  stock_despues  INTEGER         NOT NULL,
  nota           TEXT,
  created_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_movimientos_producto ON historial_movimientos (producto_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_usuario  ON historial_movimientos (usuario_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_fecha    ON historial_movimientos (created_at DESC);

-- ── Tabla: refresh_tokens ────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_usuario ON refresh_tokens (usuario_id);

-- ── Trigger: actualizar updated_at automáticamente ───────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  CREATE TRIGGER trg_usuarios_updated_at
    BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_categorias_updated_at
    BEFORE UPDATE ON categorias
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_productos_updated_at
    BEFORE UPDATE ON productos
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
