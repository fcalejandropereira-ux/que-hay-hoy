import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="text-sm text-muted-foreground hover:underline"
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
    </div>
  );
}
