import type { Metadata } from "next";
import Link from "next/link";

import { DeleteButton } from "@/components/form/delete-button";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireMyBusiness } from "@/features/businesses";
import { getCategories } from "@/features/categories";
import {
  ProductForm,
  deleteProductAction,
  requireProduct,
  updateProductAction,
} from "@/features/products";

export const metadata: Metadata = {
  title: "Editar producto",
};

export default async function EditarProductoPage(
  props: PageProps<"/mi-negocio/[id]/productos/[productId]">,
) {
  const { id, productId } = await props.params;
  const { business } = await requireMyBusiness(id);
  const [product, categories] = await Promise.all([
    requireProduct(business.id, productId),
    getCategories(),
  ]);

  return (
    <Pantalla className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}/productos`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← Catálogo
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{product.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProductForm
            action={updateProductAction}
            businessId={business.id}
            categories={categories}
            product={product}
            submitLabel="Guardar cambios"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Eliminar</CardTitle>
          <CardDescription>
            El producto desaparece del catálogo. Las publicaciones que lo
            destacaban se conservan, pero dejan de mostrarlo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={deleteProductAction}>
            <input type="hidden" name="businessId" value={business.id} />
            <input type="hidden" name="productId" value={product.id} />
            <DeleteButton
              confirmText={`¿Eliminar "${product.name}" del catálogo?`}
            >
              Eliminar producto
            </DeleteButton>
          </form>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
