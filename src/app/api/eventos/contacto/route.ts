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
 * Es público, como el resto de la escritura de analítica: la política RLS
 * exige que el negocio sea visible para quien lo envía, y el índice único de
 * deduplicación impide que la misma persona lo repita dentro de la hora. Lo
 * que no evita es que alguien llame a esto en bucle rotando la cookie; esa es
 * la limitación anotada en `docs/SECURITY.md`, y se resuelve limitando la
 * frecuencia en el borde cuando haya despliegue real.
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
