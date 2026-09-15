import { NextResponse } from "next/server";

import { z } from "zod";

import { recordEvent } from "@/features/analytics";

/**
 * Registra que alguien pulsó un botón de contacto.
 *
 * Hace falta un endpoint porque estos botones son enlaces que sacan al
 * visitante de la aplicación — a WhatsApp, al teléfono, a Google Maps — y no
 * hay ningún render posterior donde apuntarlo. El navegador lo llama con
 * `keepalive`, así que la petición sobrevive a la navegación.
 *
 * Es público, pero la escritura que provoca ya no lo es: desde la Fase 8 solo
 * se aceptan eventos que lleven el secreto del servidor, así que este endpoint
 * es el **único** camino para registrar un clic de contacto. Antes se podía
 * escribir en `analytics_events` directamente contra PostgREST con la clave
 * publicable, y eso hacía que los números de un negocio se pudieran inflar sin
 * pasar por aquí. Ver `docs/decisions/0021-escritura-de-confianza.md`.
 *
 * Lo que queda: alguien puede llamar a esto en bucle rotando la cookie. Ahora
 * cuesta una petición a la aplicación por cada persona falsa, que es ruidoso y
 * se ve; limitarlo del todo es configuración del despliegue, no código.
 */
const cuerpoSchema = z.object({
  businessId: z.uuid(),
  method: z.enum([
    "whatsapp",
    "phone",
    "directions",
    "website",
    "instagram",
    "facebook",
  ]),
});

export async function POST(request: Request) {
  let cuerpo: unknown;

  try {
    cuerpo = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const parsed = cuerpoSchema.safeParse(cuerpo);

  if (!parsed.success) {
    return new NextResponse(null, { status: 400 });
  }

  await recordEvent({
    type: "contact_click",
    businessId: parsed.data.businessId,
    method: parsed.data.method,
  });

  // Sin cuerpo: quien llama no espera nada y ya se ha ido a otra aplicación.
  return new NextResponse(null, { status: 204 });
}
