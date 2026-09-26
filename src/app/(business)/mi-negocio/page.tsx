import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ChevronRightIcon, PlusIcon, StoreIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  BusinessStatusBadge,
  EstadoApertura,
  getMyBusinesses,
} from "@/features/businesses";

export const metadata: Metadata = {
  title: "Mis negocios",
};

export default async function MisNegociosPage() {
  const businesses = await getMyBusinesses();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Mis negocios
          </h1>
          <p className="mt-1.5 text-muted-foreground">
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
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-16 text-center">
            <span className="marca-mancha flex size-16 items-center justify-center">
              <StoreIcon className="size-7 text-marca-tinta" aria-hidden />
            </span>
            <div>
              <p className="font-display text-xl font-extrabold">
                Todavía no administras ningún negocio
              </p>
              <p className="mt-1 text-muted-foreground">
                Registrarlo es gratis y lleva dos minutos.
              </p>
            </div>
            <Button asChild size="lg">
              <Link href="/mi-negocio/nuevo">Registrar el primero</Link>
            </Button>
          </div>
        ) : (
          businesses.map((business) => (
            <Link
              key={business.id}
              href={`/mi-negocio/${business.id}`}
              className="tarjeta-marca group flex items-center gap-4 rounded-3xl border border-border bg-card p-3 pr-2"
            >
              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-accent">
                {business.logo_url ? (
                  <Image
                    src={business.logo_url}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-marca-brasa">
                    <StoreIcon className="size-6" aria-hidden />
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-extrabold">
                  {business.name}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <BusinessStatusBadge status={business.status} />
                  <EstadoApertura
                    tramos={business.hours}
                    compacto
                    className="text-[0.8rem]"
                  />
                  <span className="text-xs text-muted-foreground">
                    {business.role === "owner" ? "Propietario" : business.role}
                  </span>
                </span>
              </span>

              <ChevronRightIcon
                className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
