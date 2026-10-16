import type { Metadata } from "next";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { CreateBusinessForm } from "@/features/businesses";
import { getCategories } from "@/features/categories";

export const metadata: Metadata = {
  title: "Registrar negocio",
};

export default async function NuevoNegocioPage() {
  const categories = await getCategories();

  return (
    <Pantalla className="mx-auto w-full max-w-2xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Card>
        <CardHeader>
          <CardTitle>Registra tu negocio</CardTitle>
          <CardDescription>
            Con estos datos basta para empezar. El resto se completa después.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateBusinessForm categories={categories} />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
