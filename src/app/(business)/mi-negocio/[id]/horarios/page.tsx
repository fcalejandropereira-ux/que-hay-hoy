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
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="text-sm text-muted-foreground hover:underline"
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
    </div>
  );
}
