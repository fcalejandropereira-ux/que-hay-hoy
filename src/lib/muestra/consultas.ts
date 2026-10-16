import "server-only";

import type { BusinessWithCategory } from "@/features/businesses/types";
import type { FeedPost, PostType } from "@/features/posts/types";

import { enMuestra } from ".";
import { coincide, datosDeMuestra } from "./datos";

/**
 * Lo que cada consulta pública añade a lo suyo en el modo muestra. Fuera de
 * él (y siempre en producción) todo devuelve vacío o null, y las consultas
 * se quedan exactamente como estaban.
 */

async function datos() {
  return (await enMuestra()) ? datosDeMuestra() : null;
}

function vigente(post: FeedPost, ahora: number): boolean {
  return (
    Date.parse(post.starts_at) <= ahora &&
    (post.ends_at === null || Date.parse(post.ends_at) > ahora)
  );
}

export async function publicacionesDeMuestra(options?: {
  categoryId?: string;
  type?: PostType;
}): Promise<FeedPost[]> {
  const d = await datos();
  if (!d) return [];
  const ahora = Date.now();
  const categoria = new Map(d.negocios.map((b) => [b.id, b.category_id]));
  return d.publicaciones.filter(
    (post) =>
      vigente(post, ahora) &&
      (!options?.type || post.type === options.type) &&
      (!options?.categoryId ||
        categoria.get(post.business_id) === options.categoryId),
  );
}

export async function publicacionDeMuestra(
  id: string,
): Promise<FeedPost | null> {
  const d = await datos();
  return d?.publicaciones.find((post) => post.id === id) ?? null;
}

export async function publicacionesDeNegocioDeMuestra(businessId: string) {
  const d = await datos();
  if (!d) return [];
  const ahora = Date.now();
  return d.publicaciones.filter(
    (post) => post.business_id === businessId && vigente(post, ahora),
  );
}

export async function negociosDeMuestra(options?: {
  categoryId?: string;
}): Promise<BusinessWithCategory[]> {
  const d = await datos();
  if (!d) return [];
  return d.negocios.filter(
    (b) => !options?.categoryId || b.category_id === options.categoryId,
  );
}

export async function negocioDeMuestra(
  slug: string,
): Promise<BusinessWithCategory | null> {
  const d = await datos();
  return d?.negocios.find((b) => b.slug === slug) ?? null;
}

export async function buscarNegociosDeMuestra(consulta: string) {
  const d = await datos();
  if (!d) return [];
  return d.negocios.filter(
    (b) =>
      coincide(b.name, consulta) ||
      coincide(b.description, consulta) ||
      coincide(b.category?.name, consulta),
  );
}

export async function productosDeNegocioDeMuestra(businessId: string) {
  const d = await datos();
  return d ? d.productos.filter((p) => p.business_id === businessId) : [];
}

export async function buscarProductosDeMuestra(consulta: string) {
  const d = await datos();
  if (!d) return [];
  return d.productos.filter(
    (p) => coincide(p.name, consulta) || coincide(p.description, consulta),
  );
}

export async function productosDeCategoriaDeMuestra(categoryId: string) {
  const d = await datos();
  if (!d) return [];
  return d.productos.filter((p) =>
    p.categories.some((c) => c.id === categoryId),
  );
}
