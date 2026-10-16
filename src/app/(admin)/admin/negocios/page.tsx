import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import type { BusinessStatus } from "@/features/businesses/types";
import { BUSINESS_STATUS_LABEL } from "@/features/businesses/utils";
import { getBusinessesForReview, requireAdmin } from "@/features/moderation";
import { formatDate } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Negocios · Administración",
};

const ESTADOS: BusinessStatus[] = [
  "pending",
  "approved",
  "rejected",
  "suspended",
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function esEstado(value: string | undefined): value is BusinessStatus {
  return ESTADOS.includes(value as BusinessStatus);
}

/**
 * La cola de altas.
 *
 * Por defecto enseña lo pendiente, que es lo único que espera una decisión.
 * Los demás estados están a un clic para poder revisar lo ya decidido.
 */
export default async function AdminNegociosPage(
  props: PageProps<"/admin/negocios">,
) {
  await requireAdmin();

  const searchParams = await props.searchParams;
  const crudo = first(searchParams.estado);
  const estado: BusinessStatus = esEstado(crudo) ? crudo : "pending";

  const businesses = await getBusinessesForReview(estado);

  return (
    <Pantalla className="mx-auto grid w-full max-w-4xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
          Negocios
        </h1>
        <p className="mt-1 text-muted-foreground">
          {estado === "pending"
            ? "De la solicitud más antigua a la más reciente: quien lleva más tiempo esperando va primero."
            : "Decisiones ya tomadas. Se pueden cambiar."}
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {ESTADOS.map((value) => (
          <Link
            key={value}
            href={`/admin/negocios?estado=${value}`}
            aria-current={value === estado ? "page" : undefined}
            className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground/40 aria-[current=page]:text-foreground"
          >
            {BUSINESS_STATUS_LABEL[value]}
          </Link>
        ))}
      </nav>

      {businesses.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            {estado === "pending"
              ? "No hay nada esperando. Buen momento."
              : "Nada en este estado."}
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {businesses.map((business) => (
            <li key={business.id}>
              <Link href={`/admin/negocios/${business.id}`} className="group">
                <Card className="transition-colors group-hover:border-foreground/30">
                  <CardContent className="grid gap-1 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{business.name}</span>
                      {business.is_verified && (
                        <Badge variant="secondary">Verificado</Badge>
                      )}
                      {business.category && (
                        <Badge variant="outline">
                          {business.category.name}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {business.address}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Registrado el {formatDate(business.created_at)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Pantalla>
  );
}
