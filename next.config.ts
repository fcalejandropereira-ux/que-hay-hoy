import type { NextConfig } from "next";

/**
 * Hostname del proyecto de Supabase. Se declara aquí para que `next/image`
 * pueda optimizar las imágenes públicas de Supabase Storage (logos, portadas,
 * fotos de producto) en cuanto empecemos a subirlas.
 */
const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

/**
 * Cabeceras de seguridad.
 *
 * Son las que se pueden poner sin romper nada y sin tener que mantenerlas:
 * ninguna depende de cómo esté escrita una página concreta.
 *
 * La CSP completa —la que limita de dónde puede venir un script— NO está
 * aquí a propósito. Next.js inyecta scripts en línea para arrancar la
 * hidratación, así que una CSP útil necesita un `nonce` distinto por petición,
 * generado en el proxy y propagado a cada render. Es trabajo de verdad y, mal
 * hecha, deja la aplicación en blanco sin que nadie se entere hasta que un
 * usuario lo cuenta. Lo que sí se puede afirmar sin nonce va abajo:
 * `frame-ancestors`, `base-uri` y `form-action` no dependen de los scripts.
 */
const securityHeaders = [
  {
    // Evita que el navegador adivine el tipo de un archivo y lo ejecute como
    // otra cosa. Importa con Storage de por medio: alguien sube una imagen
    // que en realidad es HTML.
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    // Al salir del sitio se manda el origen, no la URL completa. Sin esto, un
    // negocio al que enlazamos vería en su analítica la ruta exacta desde la
    // que se fue el visitante.
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    // La geolocalización sí se usa (el botón de cercanía, Fase 4), así que se
    // permite en el propio sitio y se cierra todo lo demás.
    key: "Permissions-Policy",
    value: "geolocation=(self), camera=(), microphone=(), payment=()",
  },
  {
    // Nadie nos mete en un iframe: es lo que convierte un clic legítimo en un
    // clic sobre otra cosa.
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseHostname
      ? [
          {
            protocol: "https",
            hostname: supabaseHostname,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
