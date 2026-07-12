# Backend Inventario MVP

Backend completo en **Node.js + TypeScript** para un sistema de gestión de inventario.

## 🚀 Inicio rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Revisar .env (ya está configurado para desarrollo)
# Si tienes credenciales de Gmail, agrégalas en .env

# 3. Levantar el servidor
npm run dev
```

Al iniciar, el servidor:
- ✅ Verifica la conexión a PostgreSQL
- ✅ Revisa si las tablas existen
- ✅ Crea las tablas automáticamente si faltan
- ✅ Limpia tokens expirados
- ✅ Imprime todos los endpoints disponibles

---

## 📚 API Reference

### Auth

| Método | Ruta | Body | Auth |
|--------|------|------|------|
| POST | `/api/auth/register` | `{nombre, email, password, rol?}` | No |
| POST | `/api/auth/login` | `{email, password}` | No |
| POST | `/api/auth/refresh` | `{refreshToken}` | No |
| POST | `/api/auth/logout` | `{refreshToken}` | No |
| GET | `/api/auth/me` | — | JWT |
| POST | `/api/auth/logout-all` | — | JWT |

### Usuarios

| Método | Ruta | Rol requerido |
|--------|------|---------------|
| GET | `/api/users` | admin |
| GET | `/api/users/:id` | cualquier auth |
| PATCH | `/api/users/:id` | propio o admin |
| DELETE | `/api/users/:id` | admin |

### Categorías

| Método | Ruta | Rol requerido |
|--------|------|---------------|
| GET | `/api/categories` | cualquier auth |
| GET | `/api/categories/:id` | cualquier auth |
| POST | `/api/categories` | admin |
| PATCH | `/api/categories/:id` | admin |
| DELETE | `/api/categories/:id` | admin |

### Productos

| Método | Ruta | Query params | Rol requerido |
|--------|------|-------------|---------------|
| GET | `/api/products` | `q`, `categoria_id`, `stock_bajo`, `page`, `limit` | cualquier auth |
| GET | `/api/products/:id` | — | cualquier auth |
| POST | `/api/products` | — | admin |
| PATCH | `/api/products/:id` | — | cualquier auth |
| DELETE | `/api/products/:id` | — | admin |

### Movimientos

| Método | Ruta | Query params |
|--------|------|-------------|
| POST | `/api/movements` | — |
| GET | `/api/movements` | `producto_id`, `usuario_id`, `tipo`, `fecha_inicio`, `fecha_fin`, `page`, `limit` |
| GET | `/api/movements/:id` | — |

#### Tipos de movimiento:
- `entrada` – suma la cantidad al stock
- `salida` – resta la cantidad del stock (valida que haya suficiente)
- `ajuste` – establece el stock directamente al valor de `cantidad`

---

## 🔔 Alertas de stock

Cuando una **salida** o **ajuste** deja el `stock_actual ≤ stock_minimo`, el sistema dispara automáticamente un correo de alerta.

Para activarlo, rellena en `.env`:
```
GMAIL_USER=tu@gmail.com
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
GMAIL_REFRESH_TOKEN=...
ALERT_RECIPIENTS=admin@empresa.com
```

Si las credenciales están vacías, el sistema **solo registra un warning en consola** y continúa sin errores.

---

## 🔐 Seguridad implementada

- **Helmet** – Headers HTTP seguros
- **CORS** – Restringido en producción
- **Rate Limiting** – 200 req/15min global, 20 req/15min en auth
- **Bcrypt (12 rounds)** – Hash de contraseñas
- **JWT** – Access token (15min) + Refresh token (7d)
- **Refresh Token Rotation** – Cada renovación invalida el anterior
- **Row-level locking** – `FOR UPDATE` en movimientos para evitar condiciones de carrera
- **Soft delete** – Nunca se borran registros, solo se desactivan
- **Validación con Zod** – Todos los inputs validados antes de llegar al servicio

---

## 📁 Estructura del proyecto

```
src/
├── config/          # DB pool + env vars tipadas
├── db/
│   ├── migrations/  # SQL de creación de tablas
│   └── migrate.ts   # Runner auto-migración
├── middleware/      # Auth, error handler, validación Zod
├── modules/
│   ├── auth/        # register, login, refresh, logout
│   ├── users/       # CRUD usuarios
│   ├── categories/  # CRUD categorías
│   ├── products/    # CRUD productos + filtros + paginación
│   └── movements/   # Historial + trigger de alerta
├── services/
│   └── mailer.ts    # Nodemailer + plantilla HTML
├── types/           # Interfaces + schemas Zod
├── app.ts           # Express app
└── server.ts        # Bootstrap + graceful shutdown
```
