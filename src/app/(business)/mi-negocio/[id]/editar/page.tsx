import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { EditBusinessForm, requireMyBusiness } from "@/features/businesses";
import { getCategories } from "@/features/categories";

export const metadata: Metadata = {
  title: "Editar negocio",
};

export default async function EditarNegocioPage(
  props: PageProps<"/mi-negocio/[id]/editar">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const categories = await getCategories();

  return (
    <Pantalla className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← {business.name}
      </Link>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Datos del negocio</CardTitle>
        </CardHeader>
        <CardContent>
          <EditBusinessForm business={business} categories={categories} />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
