import type { MetadataRoute } from "next";

import { env } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * El mapa del sitio.
 *
 * Se regenera cada hora en vez de en cada petición: un negocio nuevo no
 * necesita estar en el sitemap al segundo, y un buscador que lo pida cien
 * veces no debe costar cien consultas.
 *
 * Lo construye el cliente anónimo a propósito. RLS decide qué sale, así que
 * un negocio pendiente de revisión no puede acabar aquí ni por accidente.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient();

  const [negocios, categorias] = await Promise.all([
    supabase
      .from("businesses")
      .select("slug, updated_at")
      .order("updated_at", { ascending: false })
      .limit(5000),
    supabase.from("categories").select("slug").eq("is_active", true),
  ]);

  const estaticas: MetadataRoute.Sitemap = [
    { url: `${env.siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${env.siteUrl}/hoy`, changeFrequency: "hourly", priority: 0.9 },
    {
      url: `${env.siteUrl}/promociones`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${env.siteUrl}/negocios`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${env.siteUrl}/categorias`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${env.siteUrl}/para-negocios`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${env.siteUrl}/privacidad`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${env.siteUrl}/terminos`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];

  return [
    ...estaticas,
    ...(categorias.data ?? []).map((categoria) => ({
      url: `${env.siteUrl}/categorias/${categoria.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...(negocios.data ?? []).map((negocio) => ({
      url: `${env.siteUrl}/negocios/${negocio.slug}`,
      lastModified: new Date(negocio.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
