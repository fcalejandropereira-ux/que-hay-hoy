import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import {
  REPORT_REASON_LABEL,
  REPORT_STATUS_LABEL,
  ResolveReportForm,
  getReports,
  requireAdmin,
} from "@/features/moderation";
import type { ReportStatus } from "@/features/moderation";
import { formatDateTime } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Denuncias · Administración",
};

const ESTADOS: ReportStatus[] = ["pending", "accepted", "dismissed"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function esEstado(value: string | undefined): value is ReportStatus {
  return ESTADOS.includes(value as ReportStatus);
}

/**
 * La cola de denuncias.
 *
 * No aparece quién denunció, y no es un descuido: para decidir hace falta
 * saber qué se denuncia y por qué, no de quién vino. Enseñar el nombre
 * convertiría la moderación en algo que se puede mirar de reojo para tomar
 * partido, y además obligaría a abrir `profiles` a toda la administración.
 * El identificador queda guardado en la fila para cuando haga falta.
 */
export default async function AdminDenunciasPage(
  props: PageProps<"/admin/denuncias">,
) {
  await requireAdmin();

  const searchParams = await props.searchParams;
  const crudo = first(searchParams.estado);
  const estado: ReportStatus = esEstado(crudo) ? crudo : "pending";

  const reports = await getReports(estado);

  return (
    <Pantalla className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
          Denuncias
        </h1>
        <p className="mt-1 text-muted-foreground">
          Dar la razón a un aviso cierra el aviso; no retira nada por su cuenta.
          Lo que se hace con el contenido se decide aparte.
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {ESTADOS.map((value) => (
          <Link
            key={value}
            href={`/admin/denuncias?estado=${value}`}
            aria-current={value === estado ? "page" : undefined}
            className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground/40 aria-[current=page]:text-foreground"
          >
            {REPORT_STATUS_LABEL[value]}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            {estado === "pending" ? "Nada pendiente." : "Nada en este estado."}
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {reports.map((report) => {
            const negocio = report.business ?? report.post?.business_id;

            return (
              <li key={report.id}>
                <Card>
                  <CardContent className="grid gap-3 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        {REPORT_REASON_LABEL[report.reason]}
                      </Badge>
                      {report.post ? (
                        <Badge variant="outline">Publicación</Badge>
                      ) : (
                        <Badge variant="outline">Negocio</Badge>
                      )}
                      {report.post?.is_hidden && (
                        <Badge variant="destructive">Ya retirada</Badge>
                      )}
                    </div>

                    <p className="text-sm">
                      {report.business ? (
                        <Link
                          href={`/admin/negocios/${report.business.id}`}
                          className="font-medium underline underline-offset-4"
                        >
                          {report.business.name}
                        </Link>
                      ) : report.post ? (
                        <>
                          <span className="font-medium">
                            {report.post.title}
                          </span>
                          {typeof negocio === "string" && (
                            <>
                              {" · "}
                              <Link
                                href={`/admin/negocios/${negocio}`}
                                className="underline underline-offset-4"
                              >
                                Ver el negocio
                              </Link>
                            </>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">
                          El contenido denunciado ya no está visible.
                        </span>
                      )}
                    </p>

                    {report.note && (
                      <p className="text-sm text-muted-foreground">
                        «{report.note}»
                      </p>
                    )}

                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(report.created_at)}
                    </p>

                    {report.status === "pending" ? (
                      <ResolveReportForm reportId={report.id} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {REPORT_STATUS_LABEL[report.status]}
                        {report.resolved_at &&
                          ` · ${formatDateTime(report.resolved_at)}`}
                        {report.resolution_note &&
                          ` · «${report.resolution_note}»`}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </Pantalla>
  );
}
