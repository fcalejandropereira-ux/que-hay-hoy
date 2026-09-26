import "server-only";

import { siteConfig } from "@/config/site";
import type { Correo } from "@/lib/email";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/datetime";

import { PRO_MONTHLY_PRICE, enlaceRenovar, formatUsd } from "./utils";

export type AvisoDeCaducidad = {
  kind: "antes" | "vencido";
  businessId: string;
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  periodEndsAt: string;
};

/** Lo que viene de la base de datos se escapa antes de entrar en el HTML. */
function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * El correo del aviso. Mismo diseño que las plantillas de Auth
 * (`supabase/templates/`): tablas y estilos en línea, porque Gmail y Outlook
 * descartan casi todo lo demás, y los colores de las semillas de la marca.
 */
export function correoDeCaducidad(aviso: AvisoDeCaducidad): Correo {
  const fecha = formatDate(aviso.periodEndsAt);
  const negocio = aviso.businessName;
  const saludo = aviso.ownerName ? `Hola, ${aviso.ownerName}:` : "Hola:";
  const panel = `${env.siteUrl}/mi-negocio/${aviso.businessId}/plan`;
  const whatsapp = enlaceRenovar(negocio);
  const precio = formatUsd(PRO_MONTHLY_PRICE);

  const antes = aviso.kind === "antes";
  const subject = antes
    ? `Tu plan Pro de ${negocio} termina el ${fecha}`
    : `Tu plan Pro de ${negocio} terminó`;
  const titular = antes ? "Tu Pro está por terminar" : "Tu Pro terminó";
  const cuerpo = antes
    ? `El plan Pro de <strong>${escapar(negocio)}</strong> termina el <strong>${escapar(fecha)}</strong>. Si lo renuevas antes, sigues publicando sin límites y los días nuevos se suman a continuación: no pierdes ninguno.`
    : `El plan Pro de <strong>${escapar(negocio)}</strong> terminó el <strong>${escapar(fecha)}</strong> y tu negocio pasó al plan Gratis. Lo que ya tenías publicado sigue visible; lo que cambia es que no puedes añadir más por encima de los límites del plan Gratis.`;
  const cuerpoTexto = antes
    ? `El plan Pro de ${negocio} termina el ${fecha}. Si lo renuevas antes, sigues publicando sin límites y los días nuevos se suman a continuación.`
    : `El plan Pro de ${negocio} terminó el ${fecha} y tu negocio pasó al plan Gratis. Lo publicado sigue visible; no puedes añadir más por encima de los límites del plan Gratis.`;
  const boton = whatsapp ?? panel;
  const textoBoton = whatsapp ? "Renovar por WhatsApp" : "Ver mi plan";

  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapar(titular)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#fdfaf3;color:#1a1713">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fdfaf3">
      <tr>
        <td align="center" style="padding:32px 16px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
            <tr>
              <td align="center" style="padding-bottom:20px">
                <a href="${env.siteUrl}" style="text-decoration:none">
                  <img src="${env.siteUrl}/icon.png" width="88" height="88" alt="¿Qué hay hoy?" style="display:block;border:0;width:88px;height:88px" />
                </a>
              </td>
            </tr>
            <tr>
              <td style="background-color:#ffffff;border:1px solid #e8dcc4;border-radius:20px;padding:36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6">
                <h1 style="margin:0 0 16px;font-family:Nunito,'Arial Rounded MT Bold',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:26px;font-weight:900;line-height:1.2;color:#0d0c0a">${escapar(titular)}</h1>
                <p style="margin:0 0 12px">${escapar(saludo)}</p>
                <p style="margin:0 0 24px">${cuerpo}</p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px">
                  <tr>
                    <td align="center" bgcolor="#fbae01" style="border-radius:999px">
                      <a href="${escapar(boton)}" style="display:inline-block;padding:14px 28px;font-family:Nunito,'Arial Rounded MT Bold',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:17px;font-weight:800;color:#0d0c0a;text-decoration:none;border-radius:999px">${textoBoton}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;font-size:14px;color:#6f6553">El plan Pro cuesta ${escapar(precio)} al mes. Se paga por transferencia o en efectivo, y en cuanto lo recibimos queda activo.</p>
                <p style="margin:0;padding-top:20px;border-top:1px solid #e8dcc4;font-size:14px;color:#6f6553">Tu plan, lo que llevas usado y tus pagos, en <a href="${panel}" style="color:#1a1713;text-decoration:underline">tu panel</a>.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#6f6553">
                <strong style="color:#1a1713">¿Qué hay hoy?</strong> · ${escapar(siteConfig.tagline)}<br />
                <a href="${env.siteUrl}" style="color:#6f6553">${env.siteUrl.replace(/^https?:\/\//, "")}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    saludo,
    "",
    cuerpoTexto,
    "",
    whatsapp ? `Renovar por WhatsApp: ${whatsapp}` : null,
    `Tu plan: ${panel}`,
    "",
    `El plan Pro cuesta ${precio} al mes.`,
    "",
    "¿Qué hay hoy? · " + siteConfig.tagline,
  ]
    .filter((linea) => linea !== null)
    .join("\n");

  return { to: aviso.ownerEmail, subject, html, text };
}
