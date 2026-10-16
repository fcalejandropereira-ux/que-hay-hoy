import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { requireMyBusiness } from "@/features/businesses";
import { getCategories } from "@/features/categories";
import { ProductForm, createProductAction } from "@/features/products";

export const metadata: Metadata = {
  title: "Nuevo producto",
};

export default async function NuevoProductoPage(
  props: PageProps<"/mi-negocio/[id]/productos/nuevo">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const categories = await getCategories();

  return (
    <Pantalla className="mx-auto w-full max-w-2xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}/productos`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← Catálogo
      </Link>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Nuevo producto</CardTitle>
        </CardHeader>
        <CardContent>
          <ProductForm
            action={createProductAction}
            businessId={business.id}
            categories={categories}
            submitLabel="Añadir al catálogo"
          />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
