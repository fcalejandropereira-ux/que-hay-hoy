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

/**
 * Qué variables públicas ve el proceso ahora mismo. **Solo los nombres.**
 *
 * Un nombre de variable `NEXT_PUBLIC_*` no es un secreto —acaba en el HTML por
 * definición— y saber cuáles llegaron de verdad convierte "falta una variable"
 * en "la escribiste distinta" sin tener que adivinar. Es la diferencia entre
 * un error que se resuelve en un vistazo y uno que cuesta tres despliegues.
 */
function publicasVisibles(): string {
  const nombres = Object.keys(process.env)
    .filter((clave) => clave.startsWith("NEXT_PUBLIC_"))
    .sort();

  return nombres.length > 0 ? nombres.join(", ") : "ninguna";
}

function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === "") {
    throw new Error(
      `[env] Falta la variable de entorno ${name}. ` +
        `En local: copia .env.example a .env.local y completa sus valores. ` +
        `En el despliegue: panel del proveedor, y hay que reconstruir después ` +
        `de añadirlas. ` +
        `Variables NEXT_PUBLIC_* que este proceso sí ve: ${publicasVisibles()}.`,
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
  /**
   * Client ID de Google (`….apps.googleusercontent.com`), el mismo que tiene
   * Supabase en su proveedor de Google. No es un secreto: Google lo enseña en
   * cada pantalla de acceso. Es opcional: sin él, «Continuar con Google» va
   * por la redirección a Supabase de siempre (ADR 0034).
   */
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || undefined,
} as const;
