import "server-only";

import { env } from "@/lib/env";

/**
 * ¿Está Google activado en Supabase?
 *
 * El botón solo se pinta si lo está: activarlo es un paso de panel (Google
 * Cloud y Supabase, ver `docs/DEPLOY.md`), y un botón que lleva a un error
 * es peor que no tenerlo. Lo dice `/auth/v1/settings`, público con la clave
 * publicable. Se pregunta como mucho cada cinco minutos, y si la pregunta
 * falla se responde que no.
 */
export async function googleDisponible(): Promise<boolean> {
  try {
    const respuesta = await fetch(`${env.supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: env.supabaseKey },
      next: { revalidate: 300 },
    });
    if (!respuesta.ok) return false;

    const ajustes = (await respuesta.json()) as {
      external?: { google?: boolean };
    };
    return ajustes.external?.google === true;
  } catch {
    return false;
  }
}
