import type { Post, PostStatus, PostType } from "./types";

export const POST_TYPE_LABEL: Record<PostType, string> = {
  announcement: "Novedad",
  product: "Producto destacado",
  promotion: "Promoción",
  event: "Evento",
};

/**
 * Tipos que el negocio puede crear.
 *
 * Los cuatro, desde la Fase 5. El orden es el del menú: primero lo que más se
 * publica.
 */
export const POST_TYPES_DISPONIBLES: PostType[] = [
  "promotion",
  "announcement",
  "product",
  "event",
];

export const POST_STATUS_LABEL: Record<PostStatus, string> = {
  draft: "Borrador",
  published: "Publicada",
  archived: "Archivada",
};

/** Estado real de una publicación, que no es solo su columna `status`. */
export type PostVigencia =
  "retirada" | "activa" | "programada" | "caducada" | "borrador";

/**
 * "Retirada" va primero porque manda sobre todo lo demás: una publicación que
 * la plataforma quitó no está visible por muy vigente que sea su fecha, y el
 * negocio tiene que ver eso y no "Visible".
 */
export function postVigencia(post: Post, now = new Date()): PostVigencia {
  if (post.is_hidden) return "retirada";
  if (post.status !== "published") return "borrador";
  if (new Date(post.starts_at) > now) return "programada";
  if (post.ends_at && new Date(post.ends_at) <= now) return "caducada";
  return "activa";
}

export const VIGENCIA_LABEL: Record<PostVigencia, string> = {
  retirada: "Retirada",
  activa: "Visible",
  programada: "Programada",
  caducada: "Caducada",
  borrador: "Borrador",
};

/**
 * Limita cuántas publicaciones seguidas puede tener un mismo negocio en un
 * feed, conservando el orden original.
 *
 * Sin esto, el Home es de quien más publica: un negocio que suba diez avisos
 * hoy desplaza a todos los demás. No es un problema de permisos — publicar es
 * su derecho — sino de para qué sirve la pantalla.
 */
export function limitPerBusiness<T extends { business_id: string }>(
  posts: T[],
  max = 2,
): T[] {
  const cuenta = new Map<string, number>();

  return posts.filter((post) => {
    const vistas = cuenta.get(post.business_id) ?? 0;
    if (vistas >= max) return false;

    cuenta.set(post.business_id, vistas + 1);
    return true;
  });
}

/**
 * Cuánto le queda a algo que termina: "2 h 14 min", "45 min", "menos de un
 * minuto". Null si ya terminó.
 *
 * Es pura para poder usarla en el servidor, que pinta la primera versión, y
 * en el navegador, que la mantiene al día sin recargar.
 */
export function tiempoRestante(
  endsAt: string,
  now: Date = new Date(),
): string | null {
  const minutos = Math.floor(
    (new Date(endsAt).getTime() - now.getTime()) / 60_000,
  );

  if (minutos < 0) return null;
  return duracionTexto(minutos);
}

/** Minutos dichos como se leen: "45 min", "2 h", "1 h 30 min". */
export function duracionTexto(minutos: number): string {
  if (minutos < 1) return "menos de un minuto";
  if (minutos < 60) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

/**
 * ¿Esta publicación termina hoy?
 *
 * Es la pregunta que da sentido a SOLO HOY. Una publicación sin caducidad
 * nunca termina hoy, por muy vigente que esté: lo que crea urgencia es que se
 * acabe, no que exista.
 *
 * El rango del día lo calcula `cityDayRange` en hora de la ciudad, no en la
 * del servidor.
 */
export function endsToday(
  post: Pick<Post, "ends_at">,
  dayEnd: string,
  now = new Date(),
): boolean {
  if (!post.ends_at) return false;

  const ends = new Date(post.ends_at);
  return ends > now && ends <= new Date(dayEnd);
}
