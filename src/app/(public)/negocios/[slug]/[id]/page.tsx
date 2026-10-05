import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { cn } from "cn";
import { z } from "zod";

import { Chispas } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getBusinessBySlug } from "@/features/businesses";
import { PostCard, cuandoEs, getPublicPost } from "@/features/posts";

/**
 * La página de una publicación: la que se comparte.
 *
 * Existe por la vista previa. Compartir llevaba al perfil del negocio con un
 * ancla, y WhatsApp enseñaba la portada del negocio en vez de la promoción:
 * quien recibía «2x1 hoy» veía una foto de la fachada. Aquí el título, la
 * foto y el cuándo de la vista previa son los de la publicación.
 *
 * Un enlace compartido vive más que la publicación. Si ya terminó (o la
 * retiraron), la página no es un 404: dice que se acabó y manda al negocio,
 * que seguramente tiene otra cosa hoy.
 */

/** La publicación, si el id es válido y sigue vigente. */
async function leer(id: string) {
  return z.uuid().safeParse(id).success ? getPublicPost(id) : null;
}

export async function generateMetadata(
  props: PageProps<"/negocios/[slug]/[id]">,
): Promise<Metadata> {
  const { slug, id } = await props.params;
  const post = await leer(id);

  if (!post?.business) {
    const business = await getBusinessBySlug(slug);
    return {
      title: business ? `Ya terminó · ${business.name}` : "No encontrada",
      robots: { index: false },
    };
  }

  const titulo = `${post.title} · ${post.business.name}`;
  const descripcion = [cuandoEs(post), post.body]
    .filter(Boolean)
    .join(" — ")
    .slice(0, 200);
  const imagen =
    post.image_url ??
    post.product?.image_url ??
    post.business.logo_url ??
    siteConfig.ogImage;
  const url = `/negocios/${post.business.slug}/${post.id}`;

  return {
    title: titulo,
    description: descripcion || undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "es_SV",
      siteName: siteConfig.name,
      url,
      title: titulo,
      description: descripcion || undefined,
      // Poner `openGraph` aquí tapa la imagen de la marca que pone
      // `app/opengraph-image.png`, así que va siempre una, la de la marca
      // como último recurso.
      images: [{ url: imagen }],
    },
  };
}

export default async function PublicacionPage(
  props: PageProps<"/negocios/[slug]/[id]">,
) {
  const { slug, id } = await props.params;
  const post = await leer(id);

  if (post?.business && post.business.slug !== slug) {
    // El negocio cambió de dirección después de compartirse el enlace.
    permanentRedirect(`/negocios/${post.business.slug}/${post.id}`);
  }

  if (!post?.business) {
    const business = await getBusinessBySlug(slug);
    if (!business || business.status !== "approved") notFound();

    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 py-16 text-center sm:px-6">
        <Chispas className="size-10" />
        <h1 className="text-3xl font-black text-balance sm:text-4xl">
          Esta publicación ya terminó
        </h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Lo que tiene hoy {business.name} está en su perfil.
        </p>
        <Link
          href={`/negocios/${business.slug}`}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          Ver {business.name}
          <ArrowRightIcon aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-10">
      <Link
        href={`/negocios/${post.business.slug}`}
        className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        Todo lo de {post.business.name}
      </Link>

      <PostCard post={post} business={post.business} />

      <Link
        href="/"
        className="inline-flex items-center gap-2 font-semibold hover:text-marca-brasa"
      >
        <Chispas className="size-4" />
        Qué más hay hoy en {siteConfig.city.name}
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
