import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="mx-auto w-full max-w-xl px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}/productos`}
        className="text-sm text-muted-foreground hover:underline"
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
    </div>
  );
}
