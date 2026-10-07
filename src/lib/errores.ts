import "server-only";

import { siteConfig } from "@/config/site";
import { enviarCorreo } from "@/lib/email";
import { env } from "@/lib/env";
import { serverEnv } from "@/lib/env-server";

/**
 * Apuntar un error y, si es nuevo, avisar por correo (ADR 0036).
 *
 * Lo llaman `instrumentation.ts` (errores del servidor) y `/api/errores`
 * (errores del navegador). Qué es «nuevo» lo decide la base de datos
 * (`report_app_error`): la primera vez que aparece en una hora, y como mucho
 * diez correos por hora.
 *
 * **Nunca lanza.** Esto corre justo cuando algo ya ha fallado: si el aviso
 * fallara también, solo queda escribirlo en el registro y seguir.
 *
 * Solo en el despliegue de producción de Vercel. En local y en las vistas
 * previas la base es la misma, y un error de desarrollo no es un aviso.
 */

export type ErrorParaAvisar = {
  origen: "servidor" | "navegador";
  mensaje: string;
  /** La ruta sin consulta: `?code=` y compañía pueden llevar un secreto. */
  ruta?: string;
  /** Método, tipo de ruta, navegador, identificador del error… */
  detalle?: string;
};

export const AVISOS_ACTIVOS = process.env.VERCEL_ENV === "production";

export async function reportarError(error: ErrorParaAvisar): Promise<void> {
  if (!AVISOS_ACTIVOS) return;

  try {
    const ruta = error.ruta?.split("?")[0];

    // Una llamada directa a PostgREST y no el cliente de Supabase: el de
    // servidor lee cookies, que en `onRequestError` no siempre existen.
    const respuesta = await fetch(
      `${env.supabaseUrl}/rest/v1/rpc/report_app_error`,
      {
        method: "POST",
        headers: {
          apikey: env.supabaseKey,
          Authorization: `Bearer ${env.supabaseKey}`,
          "Content-Type": "application/json",
          "x-qhh-write": serverEnv.writeToken,
        },
        body: JSON.stringify({
          p_origen: error.origen,
          p_mensaje: error.mensaje,
          p_ruta: ruta ?? null,
          p_detalle: error.detalle ?? null,
        }),
        signal: AbortSignal.timeout(5_000),
      },
    );

    if (!respuesta.ok) {
      console.error(
        "[errores] No se pudo apuntar:",
        respuesta.status,
        await respuesta.text().catch(() => ""),
      );
      return;
    }

    const avisar = (await respuesta.json()) === true;
    const destino = siteConfig.avisoDeErrores;
    if (!avisar || !destino) return;

    const resultado = await enviarCorreo(
      correoDeError({ ...error, ruta }, destino),
    );
    if (!resultado.ok) {
      console.error("[errores] No salió el aviso:", resultado.motivo);
    }
  } catch (fallo) {
    console.error("[errores] Falló el aviso de un error:", fallo);
  }
}

function correoDeError(error: ErrorParaAvisar, destino: string) {
  const titulo = error.mensaje.replace(/\s+/g, " ").slice(0, 80);
  const panel = `${env.siteUrl}/admin/errores`;
  const filas: [string, string][] = [
    ["Dónde", error.origen === "servidor" ? "Servidor" : "Navegador"],
    ["Ruta", error.ruta ?? "—"],
    ["Detalle", error.detalle ?? "—"],
  ];

  return {
    to: destino,
    subject: `Error en ${siteConfig.shortName}: ${titulo}`,
    text: [
      `Ha fallado algo en ${env.siteUrl}.`,
      "",
      error.mensaje,
      "",
      ...filas.map(([k, v]) => `${k}: ${v}`),
      "",
      "Si se repite en la próxima hora no llegará otro correo; se apunta igual.",
      `Todos los errores: ${panel}`,
    ].join("\n"),
    html: `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#1c1917">
<p>Ha fallado algo en <a href="${env.siteUrl}">${escapar(env.siteUrl)}</a>.</p>
<pre style="white-space:pre-wrap;background:#f5f5f4;padding:12px;border-radius:8px;font-size:13px">${escapar(error.mensaje)}</pre>
<table style="border-collapse:collapse">${filas
      .map(
        ([k, v]) =>
          `<tr><td style="padding:2px 12px 2px 0;color:#78716c">${k}</td><td>${escapar(v)}</td></tr>`,
      )
      .join("")}</table>
<p style="color:#78716c">Si se repite en la próxima hora no llegará otro correo; se apunta igual.</p>
<p><a href="${panel}">Ver todos los errores</a></p>
</div>`,
  };
}

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
