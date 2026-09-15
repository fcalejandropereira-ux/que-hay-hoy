import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireMyBusiness } from "@/features/businesses";
import { PostForm, createPostAction } from "@/features/posts";
import { getBusinessProducts } from "@/features/products";
import { isoToLocalInput } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Nueva publicación",
};

export default async function NuevaPublicacionPage(
  props: PageProps<"/mi-negocio/[id]/publicaciones/nuevo">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const products = await getBusinessProducts(business.id);

  // La fecha por defecto se calcula en el servidor y se pasa como prop: si la
  // calculara el componente de cliente, el valor del servidor y el del
  // navegador podrían no coincidir y React avisaría de una discrepancia.
  const ahora = isoToLocalInput(new Date().toISOString());

  return (
    <div className="mx-auto w-full max-w-xl px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}/publicaciones`}
        className="text-sm text-muted-foreground hover:underline"
      >
        ← Publicaciones
      </Link>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Nueva publicación</CardTitle>
        </CardHeader>
        <CardContent>
          <PostForm
            action={createPostAction}
            businessId={business.id}
            products={products}
            defaultStartsAt={ahora}
            submitLabel="Publicar"
          />
        </CardContent>
      </Card>
    </div>
  );
}
