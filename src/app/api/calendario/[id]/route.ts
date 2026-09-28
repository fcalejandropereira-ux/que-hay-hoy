import { NextResponse } from "next/server";

import { z } from "zod";

import { archivoDeCalendario } from "@/features/posts/calendario";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * «Añadir a mi calendario»: una publicación de un día o de cada semana como
 * archivo `.ics`. El iPhone lo abre con «Añadir al calendario», y el
 * calendario avisa una hora antes (ver `features/posts/calendario.ts`).
 *
 * Lee con el cliente anónimo a propósito: el archivo es igual para todo el
 * mundo, y así RLS garantiza que solo sale lo que ya es público. Un borrador,
 * algo retirado por la moderación o de un negocio sin aprobar es un 404,
 * igual que si no existiera.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/calendario/[id]">,
) {
  const { id } = await ctx.params;

  if (!z.uuid().safeParse(id).success) {
    return new NextResponse(null, { status: 404 });
  }

  const supabase = createPublicClient();
  const { data: post } = await supabase
    .from("posts")
    .select(
      "id, title, body, schedule, occurs_on, weekdays, time_start, duration_minutes, starts_at, ends_at, business:businesses!inner(name, address, slug, status)",
    )
    .eq("id", id)
    .eq("status", "published")
    .eq("is_hidden", false)
    .eq("business.status", "approved")
    .maybeSingle();

  const archivo = post
    ? archivoDeCalendario(post, new URL(request.url).origin)
    : null;

  if (!archivo) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(archivo, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="que-hay-hoy.ics"',
      "Cache-Control": "no-store",
    },
  });
}
