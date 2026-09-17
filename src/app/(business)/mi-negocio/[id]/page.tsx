import type { Metadata } from "next";
import Link from "next/link";

import {
  ChartNoAxesColumnIcon,
  ClockIcon,
  ExternalLinkIcon,
  MegaphoneIcon,
  PackageIcon,
  PencilIcon,
} from "lucide-react";

import { Flash } from "@/components/form/flash";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BusinessStatusBadge,
  VerifiedBadge,
  requireMyBusiness,
} from "@/features/businesses";

export const metadata: Metadata = {
  title: "Panel del negocio",
};

/** Explicación del estado, en lenguaje del negocio y no de la base de datos. */
const EXPLICACION_ESTADO = {
  pending:
    "Tu negocio está en revisión. Mientras tanto puedes completar sus datos, pero todavía no aparece en el directorio público.",
  approved:
    "Tu negocio está publicado y cualquiera puede encontrarlo en el directorio.",
  rejected:
    "Tu negocio no fue admitido. Revisa los datos y ponte en contacto con nosotros.",
  suspended: "Tu negocio está suspendido y no es visible para el público.",
} as const;

export default async function PanelNegocioPage(
  props: PageProps<"/mi-negocio/[id]">,
) {
  const { id } = await props.params;
  const { business, role } = await requireMyBusiness(id);
  const searchParams = await props.searchParams;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6 px-6 py-12">
      <Flash clave={searchParams.hecho} />

      <div>
        <Link
          href="/mi-negocio"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Mis negocios
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {business.name}
          </h1>
          <BusinessStatusBadge status={business.status} />
          {business.is_verified && <VerifiedBadge />}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Estado</CardTitle>
          <CardDescription>
            {EXPLICACION_ESTADO[business.status]}
          </CardDescription>
        </CardHeader>
        {business.status_note && (
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Nota de la plataforma: {business.status_note}
            </p>
          </CardContent>
        )}
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Datos del negocio</CardTitle>
            <CardDescription>
              Contacto, redes, imágenes y ubicación.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/mi-negocio/${business.id}/editar`}>
                <PencilIcon aria-hidden />
                Editar datos
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Horarios</CardTitle>
            <CardDescription>Cuándo abres cada día.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/mi-negocio/${business.id}/horarios`}>
                <ClockIcon aria-hidden />
                Editar horarios
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Catálogo</CardTitle>
            <CardDescription>Lo que vendes u ofreces.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/mi-negocio/${business.id}/productos`}>
                <PackageIcon aria-hidden />
                Gestionar catálogo
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Audiencia</CardTitle>
            <CardDescription>
              Cuánta gente te vio y cuánta te contactó.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/mi-negocio/${business.id}/audiencia`}>
                <ChartNoAxesColumnIcon aria-hidden />
                Ver audiencia
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Publicaciones</CardTitle>
            <CardDescription>Novedades y productos destacados.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/mi-negocio/${business.id}/publicaciones`}>
                <MegaphoneIcon aria-hidden />
                Gestionar publicaciones
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Perfil público</CardTitle>
          <CardDescription>
            {business.status === "approved"
              ? "Así te ve la gente que te encuentra."
              : "Vista previa. Solo tu equipo puede verla mientras esté en revisión."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link href={`/negocios/${business.slug}`}>
              <ExternalLinkIcon aria-hidden />
              Ver perfil
            </Link>
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Tu rol en este negocio es {role === "owner" ? "propietario" : role}. Las
        estadísticas de visitas y contactos llegarán en una fase posterior.
      </p>
    </div>
  );
}
