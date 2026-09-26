import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { correoDeCaducidad } from "@/features/plans/emails";
import { enviarCorreo } from "@/lib/email";
import { serverEnv } from "@/lib/env-server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Tarea diaria: avisa por correo a los dueños cuyo Pro termina en siete días
 * o terminó hoy. La lanza Vercel según `vercel.json` (una vez al día, que es
 * lo que permite el plan gratuito). Ver ADR 0029.
 *
 * Qué avisar lo decide la base de datos (`plan_expiry_notices_due`), y cada
 * aviso se apunta **después** de enviarlo: si Resend falla, sigue pendiente y
 * sale al día siguiente. Nunca se envía dos veces el mismo aviso.
 *
 * La respuesta dice cuántos salieron y por qué falló el resto, sin correos ni
 * nombres: es lo que se ve en los registros de Vercel.
 */
export async function GET(request: Request) {
  if (!autorizada(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  // Sin cookies: la tarea va como `anon`, y lo que la autoriza ante la base
  // de datos es el secreto de escritura que pone la fábrica del cliente.
  const supabase = await createClient();
  const { data: pendientes, error } = await supabase.rpc(
    "plan_expiry_notices_due",
  );

  if (error) {
    console.error("[avisos-de-plan] No se pudo leer qué avisar:", error);
    return NextResponse.json(
      { error: "No se pudo leer qué avisar" },
      { status: 500 },
    );
  }

  let enviados = 0;
  const fallos: string[] = [];

  for (const aviso of pendientes ?? []) {
    const resultado = await enviarCorreo(
      correoDeCaducidad({
        kind: aviso.kind as "antes" | "vencido",
        businessId: aviso.business_id,
        businessName: aviso.business_name,
        ownerName: aviso.owner_name,
        ownerEmail: aviso.owner_email,
        periodEndsAt: aviso.period_ends_at,
      }),
    );

    if (!resultado.ok) {
      fallos.push(resultado.motivo);
      continue;
    }

    const { error: errorApunte } = await supabase.rpc(
      "mark_plan_expiry_notice_sent",
      {
        p_business_id: aviso.business_id,
        p_kind: aviso.kind,
        p_period_ends_at: aviso.period_ends_at,
      },
    );

    // El correo ya salió: si no se pudo apuntar, mañana saldría otra vez.
    // Se deja escrito para que se vea en los registros.
    if (errorApunte) {
      console.error("[avisos-de-plan] Enviado pero sin apuntar:", errorApunte);
    }
    enviados += 1;
  }

  if (fallos.length > 0) {
    console.error("[avisos-de-plan] Fallos:", [...new Set(fallos)]);
  }

  return NextResponse.json({
    pendientes: pendientes?.length ?? 0,
    enviados,
    fallidos: fallos.length,
    motivos: [...new Set(fallos)],
  });
}

/** ¿Trae el secreto de las tareas de Vercel? Comparación en tiempo constante. */
function autorizada(request: Request): boolean {
  const secreto = serverEnv.cronSecret;
  if (!secreto) return false;

  const esperado = Buffer.from(`Bearer ${secreto}`);
  const recibido = Buffer.from(request.headers.get("authorization") ?? "");

  return (
    recibido.length === esperado.length && timingSafeEqual(recibido, esperado)
  );
}
