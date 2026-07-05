# Despliegue de Liberty (gratis) + migración de datos

Guía paso a paso para: (1) cargar los datos del backend antiguo en Supabase,
(2) publicar la app en internet gratis con **Vercel**, y (3) evitar que la base
de datos de Supabase se pause por inactividad.

---

## 1. Migrar los datos a Supabase

El esquema y los datos están en `supabase/migrations/`:

| Archivo                        | Qué hace                                                        |
| ------------------------------ | -------------------------------------------------------------- |
| `0001_init.sql`                | Crea enums, tablas (`customers`, `loans`, `installments`, `payments`), índices y RLS. |
| `0002_seed_from_backup.sql`    | Inserta los datos migrados desde `backup.sql` conservando los IDs y las relaciones. |

En el **SQL Editor** de Supabase (Dashboard → SQL Editor → New query):

1. Pega y ejecuta **todo** `0001_init.sql` (solo la primera vez).
2. Pega y ejecuta **todo** `0002_seed_from_backup.sql`.

> El seed corre dentro de una transacción (`begin; … commit;`): si algo falla,
> no deja datos a medias. Al final reajusta las secuencias de IDs para que los
> nuevos registros no colisionen con los importados.

**Verifica** con una consulta rápida:

```sql
select
  (select count(*) from customers)    as clientes,     -- 8
  (select count(*) from loans)        as prestamos,    -- 10
  (select count(*) from installments) as cuotas,       -- 129
  (select count(*) from payments)     as pagos;        -- 39
```

### Sobre los datos migrados

- Se migró desde `backup.sql` (dump completo con IDs → mantiene las relaciones
  cliente→préstamo→cuota→pago intactas).
- Las tablas `users`, `category` y `transaction` del backend antiguo **no** se
  migran: el login ahora lo gestiona **Supabase Auth** (ver paso 4) y esas
  funcionalidades no existen en el monolito actual.
- El campo `send_notificacion` (con typo) del backend viejo se mapeó al nuevo
  `send_notification`, y los `NULL` se normalizaron a `'N'`.

> Nota: los archivos sueltos `customer_*.sql`, `loan_*.sql`, etc. de la raíz son
> exportaciones parciales **sin IDs** y algo más nuevas (13 préstamos). No se
> usan porque, al no traer IDs, romperían las claves foráneas. Si quieres partir
> de ese estado más reciente, avísame y regenero el seed a partir de ellos.

---

## 2. Subir el proyecto a GitHub

Vercel despliega desde un repositorio. Si aún no tienes uno:

```bash
git add .
git commit -m "Liberty: migración de datos + keep-alive + deploy"
# crea el repo en https://github.com/new (p. ej. "liberty"), luego:
git remote add origin https://github.com/<tu-usuario>/liberty.git
git branch -M main
git push -u origin main
```

`.env.local` está en `.gitignore`, así que tus claves **no** se suben (bien).

---

## 3. Desplegar en Vercel (gratis)

**Vercel** es la plataforma ideal para Next.js y su plan **Hobby es gratuito**.

1. Entra en <https://vercel.com> e inicia sesión con GitHub.
2. **Add New → Project** → importa el repo `liberty`.
3. Vercel detecta Next.js automáticamente (no cambies nada del build).
4. En **Environment Variables** añade las mismas de `.env.local`:

   | Name                            | Value                                   |
   | ------------------------------- | --------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | `https://<tu-proyecto>.supabase.co`     |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tu anon/publishable key                 |

5. **Deploy**. En ~1–2 min tendrás una URL tipo `https://liberty.vercel.app`.

> Cada `git push` a `main` vuelve a desplegar automáticamente.

### Alternativas gratuitas (si no quieres Vercel)

- **Netlify** — plan gratis, soporta Next.js. Mismo flujo (importar repo + env vars).
- **Cloudflare Pages** — gratis, requiere el adaptador `@cloudflare/next-on-pages`.

Vercel es la opción más sencilla para este proyecto; recomiendo empezar por ahí.

---

## 4. Crear tu usuario de acceso (Supabase Auth)

El login usa Supabase Auth, no la tabla `users` antigua. Para entrar:

1. Supabase → **Authentication → Providers → Email**: para evitar el correo de
   confirmación, desactiva **"Confirm email"** (o confírmalo manualmente).
2. Abre tu app desplegada → pestaña **Crear cuenta** → regístrate.
3. Inicia sesión.

---

## 5. Evitar que Supabase se pause (keep-alive)

El plan gratuito de Supabase **pausa el proyecto tras ~7 días sin actividad**.
Para impedirlo hay un endpoint `GET /api/keep-alive` que hace una consulta
trivial a la base de datos (basta con que la petición llegue a Postgres).

Se dispara solo de **dos** formas (con una basta; puedes dejar ambas):

### Opción A — Cron de Vercel (ya configurado)

`vercel.json` incluye un cron que llama a `/api/keep-alive` **cada día a las
06:00 UTC**. No hay que hacer nada más: se activa al desplegar en Vercel.

```json
{ "crons": [{ "path": "/api/keep-alive", "schedule": "0 6 * * *" }] }
```

### Opción B — GitHub Actions (refuerzo / si no usas Vercel)

`.github/workflows/keep-alive.yml` hace ping cada 3 días. Para activarlo:

1. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
2. Crea `KEEP_ALIVE_URL` con el valor `https://<tu-app>.vercel.app/api/keep-alive`.

Puedes probarlo a mano desde la pestaña **Actions → Keep Supabase Alive → Run workflow**,
o abriendo la URL en el navegador (debe responder `{"ok":true,...}`).

---

## Resumen

- [ ] Ejecutar `0001_init.sql` y `0002_seed_from_backup.sql` en Supabase.
- [ ] `git push` del proyecto a GitHub.
- [ ] Importar el repo en Vercel + variables de entorno → Deploy.
- [ ] Desactivar confirmación de email y crear tu usuario.
- [ ] (Auto) El keep-alive queda activo con el cron de Vercel.
