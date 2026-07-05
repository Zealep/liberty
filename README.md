# Liberty — Monolito (Next.js + Supabase)

Aplicación web integrada para la gestión de **clientes** y **préstamos** (con
simulación de amortización, registro de pagos y exportación a PDF). Migración del
backend Spring Boot + frontend Angular a un único proyecto Next.js.

## Stack

- **Next.js 16** (App Router, Server Components + Server Actions) · React 19 · TypeScript
- **Supabase** (PostgreSQL + Auth) vía `@supabase/ssr`
- **Tailwind CSS v4 + shadcn/ui** (sobre Base UI)
- **react-hook-form + zod**, **decimal.js**, **date-fns**, **jspdf**

## Funcionalidad

- **Clientes**: CRUD completo con borrado lógico (estado `INACTIVE`).
- **Préstamos**: alta con simulación de cuotas (interés **simple** y **francés**),
  filtros, exportación de la tabla de amortización a PDF.
- **Pagos**: registro por cuota, recálculo de estado (`PENDING`/`PAID`/`LATE`) y
  cierre automático del préstamo cuando todas las cuotas están pagadas.
- **Auth**: login/registro con Supabase Auth; rutas protegidas por `proxy.ts`.

## Puesta en marcha

### 1. Crear proyecto en Supabase

1. Crea un proyecto en <https://supabase.com/dashboard>.
2. En **Project Settings → API** copia la **URL** y la **anon/publishable key**.
3. Pega esos valores en `.env.local`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   ```

### 2. Aplicar el esquema

En el **SQL Editor** de Supabase, ejecuta el contenido de
[`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
(crea enums, tablas, índices y políticas RLS).

> Alternativa con Supabase CLI:
> `supabase link --project-ref <ref>` y luego `supabase db push`.

### 3. Ejecutar

```bash
npm install
npm run dev      # http://localhost:3000
```

Abre la app, crea una cuenta desde la pestaña **Crear cuenta** del login
(si tu proyecto exige confirmación por email, desactívala en
**Authentication → Providers → Email** para desarrollo) e inicia sesión.

## Scripts

| Comando         | Descripción                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Servidor de desarrollo (Turbopack)   |
| `npm run build` | Build de producción                  |
| `npm run start` | Servir el build de producción        |

## Estructura

```
app/(auth)/login          # Login / registro
app/(dashboard)           # Layout con sidebar + páginas protegidas
  ├─ page.tsx             # Dashboard (estadísticas)
  ├─ customers            # CRUD de clientes
  └─ loans                # Listado · nuevo · detalle/pagos
actions/                  # Server Actions (customers, loans, payments, auth)
lib/amortization.ts       # Cálculo de cuotas (port de InstallmentServiceImpl.java)
lib/supabase/             # Clientes SSR + proxy de sesión
supabase/migrations/      # Esquema SQL
```
