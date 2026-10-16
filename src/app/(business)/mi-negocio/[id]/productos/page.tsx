import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  ChevronRightIcon,
  ImageIcon,
  PackageIcon,
  PlusIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Flash } from "@/components/form/flash";
import { Button } from "@/components/ui/button";
import { Pantalla } from "@/components/layout/pantalla";
import { requireMyBusiness } from "@/features/businesses";
import { PlanLimitNotice, getPlanStatus, hasRoom } from "@/features/plans";
import { formatPrice, getBusinessProducts } from "@/features/products";

export const metadata: Metadata = {
  title: "Catálogo",
};

export default async function ProductosPage(
  props: PageProps<"/mi-negocio/[id]/productos">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const [products, plan] = await Promise.all([
    getBusinessProducts(business.id),
    getPlanStatus(business.id),
  ]);
  const searchParams = await props.searchParams;

  return (
    <Pantalla className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← {business.name}
      </Link>

      <div className="mt-4">
        <Flash clave={searchParams.hecho} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
            Catálogo
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length === 0
              ? "Todavía no tienes productos."
              : `${products.length} producto${products.length === 1 ? "" : "s"}.`}
            {plan.products.limit !== null &&
              ` El plan Gratis admite ${plan.products.limit}.`}
          </p>
        </div>

        <Button asChild>
          <Link href={`/mi-negocio/${business.id}/productos/nuevo`}>
            <PlusIcon aria-hidden />
            Nuevo producto
          </Link>
        </Button>
      </div>

      {!hasRoom(plan.products) && (
        <div className="mt-6">
          <PlanLimitNotice businessId={business.id}>
            Tu catálogo está lleno para el plan Gratis. Puedes editar lo que
            tienes; para añadir más, borra algún producto o pásate a Pro.
          </PlanLimitNotice>
        </div>
      )}

      <div className="mt-8 grid gap-3">
        {products.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-[1.75rem] border-2 border-dashed border-border px-6 py-16 text-center">
            <PackageIcon className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">
              Añade lo que vendes para que la gente sepa qué puede encontrar.
            </p>
          </div>
        ) : (
          products.map((product) => (
            <Link
              key={product.id}
              href={`/mi-negocio/${business.id}/productos/${product.id}`}
              className="tarjeta-marca group flex items-center gap-4 rounded-[1.6rem] bg-card p-3 pr-2 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset"
            >
              <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-secondary">
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground">
                    <ImageIcon className="size-5" aria-hidden />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="font-semibold">{product.name}</span>

                {/* En qué categorías se encuentra, para que no haya que abrir
                    el producto para saberlo. */}
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {product.categories.length === 0
                    ? "Sin categoría"
                    : product.categories.map((c) => c.name).join(" · ")}
                </p>
              </div>

              {product.is_featured && (
                <Badge variant="outline">Destacado</Badge>
              )}
              {!product.is_available && (
                <Badge variant="secondary">Agotado</Badge>
              )}

              <span className="font-display font-black">
                {formatPrice(product.price) ?? (
                  <span className="font-sans text-sm font-normal text-muted-foreground">
                    A consultar
                  </span>
                )}
              </span>

              <ChevronRightIcon
                className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          ))
        )}
      </div>
    </Pantalla>
  );
}
