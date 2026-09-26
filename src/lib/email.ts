import "server-only";

import { serverEnv } from "@/lib/env-server";

/**
 * Correos que manda la aplicación, por la API de Resend.
 *
 * Los de Auth (confirmar registro, recuperar contraseña) no pasan por aquí:
 * los manda Supabase por SMTP con Resend (ADR 0026). Esto es para los que
 * decide la aplicación, como el aviso de caducidad del plan (ADR 0029).
 *
 * Es un `fetch` y no el SDK de Resend: una llamada no justifica una
 * dependencia.
 */

const REMITENTE = "¿Qué hay hoy? <no-responder@quehayhoysv.com>";

export type Correo = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type ResultadoEnvio =
  { ok: true; id: string } | { ok: false; motivo: string };

export async function enviarCorreo(correo: Correo): Promise<ResultadoEnvio> {
  const clave = serverEnv.resendApiKey;
  if (!clave) return { ok: false, motivo: "Falta RESEND_API_KEY" };

  try {
    const respuesta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: REMITENTE, ...correo }),
      signal: AbortSignal.timeout(10_000),
    });

    const cuerpo = (await respuesta.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!respuesta.ok || !cuerpo.id) {
      return {
        ok: false,
        motivo: `Resend respondió ${respuesta.status}: ${cuerpo.message ?? "sin detalle"}`,
      };
    }

    return { ok: true, id: cuerpo.id };
  } catch (error) {
    return {
      ok: false,
      motivo: `No se pudo llamar a Resend: ${String(error)}`,
    };
  }
}
