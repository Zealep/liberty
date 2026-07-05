import { createClient } from "@supabase/supabase-js";

/**
 * Endpoint "latido" para evitar que Supabase pause el proyecto por
 * inactividad (el plan gratuito lo suspende tras ~7 días sin actividad).
 *
 * Hace una consulta trivial a la base de datos: aunque RLS devuelva 0 filas
 * para el rol anónimo, la petición llega a Postgres y cuenta como actividad.
 *
 * Se invoca desde un cron (ver `vercel.json` o el workflow de GitHub Actions).
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { error } = await supabase.from("customers").select("id").limit(1);

  return Response.json(
    {
      ok: !error,
      pinged_at: new Date().toISOString(),
      error: error?.message ?? null,
    },
    { status: error ? 500 : 200 }
  );
}
