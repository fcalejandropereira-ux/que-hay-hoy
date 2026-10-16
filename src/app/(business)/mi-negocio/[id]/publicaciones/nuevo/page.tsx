import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { requireMyBusiness } from "@/features/businesses";
import { NuevaPublicacion, createPostAction } from "@/features/posts";
import { getBusinessProducts } from "@/features/products";
import { cityDate, isoToLocalInput } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Nueva publicación",
};

export default async function NuevaPublicacionPage(
  props: PageProps<"/mi-negocio/[id]/publicaciones/nuevo">,
) {
  const { id } = await props.params;
  const { plantilla } = await props.searchParams;
  const { business } = await requireMyBusiness(id);
  const products = await getBusinessProducts(business.id);

  // La fecha por defecto se calcula en el servidor y se pasa como prop: si la
  // calculara el componente de cliente, el valor del servidor y el del
  // navegador podrían no coincidir y React avisaría de una discrepancia.
  const ahora = isoToLocalInput(new Date().toISOString());

  return (
    <Pantalla className="mx-auto w-full max-w-2xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}/publicaciones`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← Publicaciones
      </Link>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Nueva publicación</CardTitle>
        </CardHeader>
        <CardContent>
          <NuevaPublicacion
            plantillaInicial={
              typeof plantilla === "string" ? plantilla : undefined
            }
            action={createPostAction}
            businessId={business.id}
            products={products}
            defaultStartsAt={ahora}
            defaultDay={cityDate()}
            submitLabel="Publicar"
          />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
