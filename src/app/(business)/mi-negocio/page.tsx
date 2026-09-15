import type { Metadata } from "next";
import Link from "next/link";

import { PlusIcon, StoreIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BusinessStatusBadge, getMyBusinesses } from "@/features/businesses";

export const metadata: Metadata = {
  title: "Mis negocios",
};

export default async function MisNegociosPage() {
  const businesses = await getMyBusinesses();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Mis negocios
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Los negocios que administras en la plataforma.
          </p>
        </div>

        <Button asChild>
          <Link href="/mi-negocio/nuevo">
            <PlusIcon aria-hidden />
            Registrar negocio
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-3">
        {businesses.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border/60 px-6 py-16 text-center">
            <StoreIcon className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">
              Todavía no administras ningún negocio.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/mi-negocio/nuevo">Registrar el primero</Link>
            </Button>
          </div>
        ) : (
          businesses.map((business) => (
            <Link
              key={business.id}
              href={`/mi-negocio/${business.id}`}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 p-4 transition-colors hover:bg-muted/40"
            >
              <span className="flex-1 font-medium">{business.name}</span>
              <Badge variant="outline">
                {business.role === "owner" ? "Propietario" : business.role}
              </Badge>
              <BusinessStatusBadge status={business.status} />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
