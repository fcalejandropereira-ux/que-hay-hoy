import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MapPinIcon, StoreIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { Badge } from "@/components/ui/badge";
import { recordEvent } from "@/features/analytics";
import { getCurrentUser } from "@/features/auth";
import { ReportForm } from "@/features/moderation";
import { Separator } from "@/components/ui/separator";
import {
  BusinessContact,
  BusinessHoursTable,
  VerifiedBadge,
  getBusinessBySlug,
  getBusinessHours,
} from "@/features/businesses";
import { PostCard, getBusinessPosts } from "@/features/posts";
import { ProductCard, getBusinessProducts } from "@/features/products";

export async function generateMetadata(
  props: PageProps<"/negocios/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const business = await getBusinessBySlug(slug);

  if (!business) return { title: "Negocio no encontrado" };

  return {
    title: business.name,
    description: business.description ?? business.address,
  };
}

export default async function NegocioPage(
  props: PageProps<"/negocios/[slug]">,
) {
  const { slug } = await props.params;
  const business = await getBusinessBySlug(slug);

  // RLS ya limita lo que se puede leer: si el negocio existe pero está
  // pendiente o suspendido, la consulta no devuelve nada y esto es un 404.
  if (!business) {
    notFound();
  }

  // Las tres consultas son independientes entre sí, así que se lanzan a la
  // vez en lugar de una detrás de otra.
  const [hours, posts, products, user] = await Promise.all([
    getBusinessHours(business.id),
    getBusinessPosts(business.id),
    getBusinessProducts(business.id),
    getCurrentUser(),
  ]);
  const enRevision = business.status !== "approved";

  // La visita se registra solo cuando el perfil es público: contabilizar la
  // vista previa que ve su propio equipo falsearía la audiencia desde el
  // primer día.
  if (!enRevision) {
    await recordEvent({ type: "business_view", businessId: business.id });
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 pb-16">
      {/* La portada la sube el negocio (Fase 2). Mientras no lo haga, el
          hueco es de la marca y no un rectángulo gris: un perfil a medio
          llenar tiene que parecer nuevo, no roto. */}
      <div className="relative -mx-6 h-40 overflow-hidden bg-secondary sm:mx-0 sm:mt-8 sm:h-56 sm:rounded-xl">
        {business.cover_url ? (
          <Image
            src={business.cover_url}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            priority
          />
        ) : (
          <div className="marca-sol marca-grano size-full">
            <Chispas className="absolute top-5 right-6 size-8 opacity-70" />
          </div>
        )}
      </div>

      <div className="-mt-10 flex items-end gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border-4 border-background bg-background">
          <div className="size-full bg-accent">
            {business.logo_url ? (
              <Image
                src={business.logo_url}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-marca-brasa">
                <StoreIcon aria-hidden />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">
          {business.name}
        </h1>
        {business.is_verified && <VerifiedBadge />}
        {enRevision && <Badge variant="secondary">Vista previa</Badge>}
      </div>

      {business.category && (
        <Badge variant="outline" className="mt-2">
          {business.category.name}
        </Badge>
      )}

      {business.description && (
        <p className="mt-4 whitespace-pre-line text-muted-foreground">
          {business.description}
        </p>
      )}

      <div className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
        <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{business.address}</span>
      </div>

      <div className="mt-6">
        <BusinessContact business={business} />
      </div>

      <Separator className="my-8" />

      {posts.length > 0 && (
        <section className="mb-10">
          <SectionTitle titulo="Novedades" />
          <div className="mt-5 grid gap-4">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mb-10">
          <SectionTitle titulo="Catálogo" />
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle titulo="Horarios" />
        <div className="mt-5">
          <BusinessHoursTable hours={hours} />
        </div>
      </section>

      {/*
        Avisar de un problema exige tener cuenta. No es para poner trabas: una
        denuncia anónima no se le puede pedir explicación a nadie, y sin
        ninguna identidad detrás la cola se llena de ruido en una semana.
      */}
      {!enRevision && (
        <section className="mt-8">
          {user ? (
            <ReportForm
              businessId={business.id}
              posts={posts.map((post) => ({
                id: post.id,
                title: post.title,
              }))}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              ¿Algo no cuadra en este perfil?{" "}
              <Link href="/login" className="underline underline-offset-4">
                Inicia sesión
              </Link>{" "}
              para avisarnos.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
