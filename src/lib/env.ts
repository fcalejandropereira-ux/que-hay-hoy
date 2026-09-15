/**
 * Variables de entorno públicas (seguras para el navegador).
 *
 * Reglas:
 * - Solo variables `NEXT_PUBLIC_*` viven aquí. Cualquier secreto (service role,
 *   API keys de terceros) NUNCA debe importarse desde este archivo.
 * - Las referencias a `process.env.X` deben ser estáticas: Next.js las sustituye
 *   en tiempo de build y no funcionan con acceso dinámico (`process.env[name]`).
 * - Si falta una variable, la app falla de inmediato y con un mensaje claro,
 *   en vez de fallar más tarde con un error críptico de Supabase.
 *
 * Ver `docs/decisions/0008-validacion-de-entorno.md`.
 */

function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === "") {
    throw new Error(
      `[env] Falta la variable de entorno ${name}. ` +
        `Copia .env.example a .env.local y completa sus valores.`,
    );
  }
  return value.trim();
}

export const env = {
  supabaseUrl: required(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ),
  /**
   * Clave publicable de Supabase (`sb_publishable_...`). Es pública por diseño:
   * la seguridad real vive en las políticas de Row Level Security de Postgres.
   */
  supabaseKey: required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  /** URL canónica del sitio. Se usa en metadata, SEO y redirects de auth. */
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ).replace(/\/$/, ""),
} as const;
