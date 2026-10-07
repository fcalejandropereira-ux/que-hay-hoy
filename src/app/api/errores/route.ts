import { NextResponse } from "next/server";

import { z } from "zod";

import { reportarError } from "@/lib/errores";
import { esAutomata } from "@/lib/visitor";

/**
 * Errores del navegador (ADR 0036): lo que falla en el móvil de alguien y el
 * servidor no llega a ver. Lo manda `ReportarErrores`, con `keepalive`.
 *
 * Es público por fuerza —quien falla es un visitante cualquiera—, así que se
 * acota todo: tamaño de cada campo, nada de programas, y la base de datos no
 * apunta más de 500 errores por hora pase lo que pase.
 */
const cuerpoSchema = z.object({
  mensaje: z.string().trim().min(1).max(1000),
  ruta: z.string().max(300),
  digest: z.string().max(100).optional(),
});

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent");
  if (esAutomata(userAgent)) return new NextResponse(null, { status: 204 });

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const parsed = cuerpoSchema.safeParse(cuerpo);
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  await reportarError({
    origen: "navegador",
    mensaje: parsed.data.mensaje,
    ruta: parsed.data.ruta,
    detalle: [
      parsed.data.digest && `digest ${parsed.data.digest}`,
      userAgent?.slice(0, 300),
    ]
      .filter(Boolean)
      .join(" · "),
  });

  return new NextResponse(null, { status: 204 });
}
