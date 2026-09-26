import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ModerationLog,
  getAdminCounts,
  getModerationLog,
  requireAdmin,
} from "@/features/moderation";

export const metadata: Metadata = {
  title: "Administración",
};

/**
 * Portada del panel.
 *
 * Enseña cuatro números y lo último que se ha hecho. Los dos primeros son
 * colas de trabajo —cosas que esperan una decisión— y por eso van enlazados;
 * los otros dos son contexto.
 */
export default async function AdminPage() {
  const currentUserId = await requireAdmin();

  const [counts, log] = await Promise.all([
    getAdminCounts(),
    getModerationLog(15),
  ]);

  const colas = [
    {
      href: "/admin/negocios",
      label: "Negocios esperando revisión",
      valor: counts.negociosPendientes,
      pista: "Hasta que los revises, su equipo es el único que los ve.",
    },
    {
      href: "/admin/denuncias",
      label: "Denuncias sin resolver",
      valor: counts.denunciasPendientes,
      pista: "Avisos del público sobre un negocio o una publicación.",
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
          Administración
        </h1>
        <p className="mt-1 text-muted-foreground">
          Lo que la plataforma tiene pendiente de decidir.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {colas.map((cola) => (
          <Link key={cola.href} href={cola.href} className="group">
            <Card className="h-full transition-colors group-hover:border-foreground/30">
              <CardHeader>
                <CardDescription>{cola.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                  {cola.valor}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{cola.pista}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Negocios publicados</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {counts.negociosPublicados}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Publicaciones retiradas</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {counts.publicacionesRetiradas}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Últimas actuaciones</CardTitle>
          <CardDescription>
            Cada decisión queda firmada y fechada. No se puede cambiar un estado
            sin que aparezca aquí.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ModerationLog entries={log} currentUserId={currentUserId} />
        </CardContent>
      </Card>
    </div>
  );
}
