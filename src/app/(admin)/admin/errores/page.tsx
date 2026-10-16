import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { requireAdmin } from "@/features/moderation";
import { formatDateTime } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Errores · Administración",
};

/**
 * Los últimos errores de la web, del servidor y del navegador (ADR 0036).
 *
 * El correo avisa del primero de cada tipo en una hora; aquí está todo,
 * también las repeticiones que no avisaron. Se guardan 90 días. Leerlos lo
 * permite RLS solo a la administración.
 */
export default async function AdminErroresPage() {
  await requireAdmin();

  const supabase = await createClient();
  const { data: errores, error } = await supabase
    .from("app_errors")
    .select("id, created_at, origen, mensaje, ruta, detalle, avisado")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <Pantalla className="mx-auto grid w-full max-w-4xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
          Errores
        </h1>
        <p className="mt-1 text-muted-foreground">
          Los últimos 100, de los 90 días que se guardan. Llega un correo por
          cada error nuevo; las repeticiones de la misma hora solo se apuntan.
        </p>
      </div>

      {error ? (
        <p className="rounded-[1.75rem] border-2 border-dashed border-border px-6 py-10 text-center text-muted-foreground">
          No se pudieron leer los errores.
        </p>
      ) : !errores || errores.length === 0 ? (
        <p className="rounded-[1.75rem] border-2 border-dashed border-border px-6 py-10 text-center text-muted-foreground">
          Ningún error apuntado. Así debería estar.
        </p>
      ) : (
        <div className="grid gap-3">
          {errores.map((fila) => (
            <Card key={fila.id}>
              <CardContent className="grid gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="secondary">
                    {fila.origen === "servidor" ? "Servidor" : "Navegador"}
                  </Badge>
                  {fila.avisado && <Badge variant="outline">Avisado</Badge>}
                  <span>{formatDateTime(fila.created_at)}</span>
                  {fila.ruta && (
                    <code className="font-mono text-xs break-all">
                      {fila.ruta}
                    </code>
                  )}
                </div>
                <p className="font-mono text-sm break-words whitespace-pre-wrap">
                  {fila.mensaje}
                </p>
                {fila.detalle && (
                  <p className="text-xs break-all text-muted-foreground">
                    {fila.detalle}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </Pantalla>
  );
}
