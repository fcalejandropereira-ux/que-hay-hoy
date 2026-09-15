import type { Post, PostStatus, PostType } from "./types";

export const POST_TYPE_LABEL: Record<PostType, string> = {
  announcement: "Novedad",
  product: "Producto destacado",
  promotion: "Promoción",
  event: "Evento",
};

/**
 * Tipos que el negocio puede crear hoy.
 *
 * `promotion` y `event` existen en el enum desde el principio porque añadir un
 * valor a un enum es trivial, pero su interfaz y su tabla satélite llegan en
 * la Fase 5 junto con el contenido temporal.
 */
export const POST_TYPES_DISPONIBLES: PostType[] = ["announcement", "product"];

export const POST_STATUS_LABEL: Record<PostStatus, string> = {
  draft: "Borrador",
  published: "Publicada",
  archived: "Archivada",
};

/** Estado real de una publicación, que no es solo su columna `status`. */
export type PostVigencia = "activa" | "programada" | "caducada" | "borrador";

export function postVigencia(post: Post, now = new Date()): PostVigencia {
  if (post.status !== "published") return "borrador";
  if (new Date(post.starts_at) > now) return "programada";
  if (post.ends_at && new Date(post.ends_at) <= now) return "caducada";
  return "activa";
}

export const VIGENCIA_LABEL: Record<PostVigencia, string> = {
  activa: "Visible",
  programada: "Programada",
  caducada: "Caducada",
  borrador: "Borrador",
};
