import { Pantalla } from "@/components/layout/pantalla";
import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  HoursForm,
  getBusinessHours,
  requireMyBusiness,
} from "@/features/businesses";

export const metadata: Metadata = {
  title: "Horarios",
};

export default async function HorariosPage(
  props: PageProps<"/mi-negocio/[id]/horarios">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const hours = await getBusinessHours(business.id);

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
          <CardTitle>Horarios</CardTitle>
          <CardDescription>
            Rellena un día, cópialo a los demás y ajusta lo que cambie. Marca
            como cerrados los días que no abras.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HoursForm businessId={business.id} hours={hours} />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
