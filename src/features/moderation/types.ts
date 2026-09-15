import type { BusinessWithCategory } from "@/features/businesses/types";
import type { Post } from "@/features/posts/types";
import type { Enums, Tables } from "@/types/database";

export type ContentReport = Tables<"content_reports">;
export type ReportReason = Enums<"report_reason">;
export type ReportStatus = Enums<"report_status">;

export type ModerationActionRow = Tables<"moderation_actions">;
export type ModerationActionType = Enums<"moderation_action">;

/** Referencias mínimas: en las colas se enseña el nombre y se enlaza, nada más. */
export type BusinessRef = Pick<
  BusinessWithCategory,
  "id" | "name" | "slug" | "status"
>;
export type PostRef = Pick<Post, "id" | "title" | "is_hidden" | "business_id">;

/**
 * Una denuncia con su objetivo resuelto.
 *
 * `business` y `post` son excluyentes: la base de datos garantiza que hay
 * exactamente uno. Pueden llegar nulos aunque el identificador exista, porque
 * RLS decide qué ve quien consulta: si el negocio denunciado ya se suspendió
 * o la publicación pasó a borrador, el administrador ve la denuncia sin su
 * contenido.
 */
export type ReportWithTarget = ContentReport & {
  business: BusinessRef | null;
  post: PostRef | null;
};

export type ModerationEntry = ModerationActionRow & {
  business: Pick<BusinessRef, "id" | "name" | "slug"> | null;
  post: Pick<PostRef, "id" | "title"> | null;
};

/** Publicación en la cola de contenido: fuera del perfil hay que decir de quién es. */
export type PostForReview = Post & {
  business: Pick<BusinessRef, "id" | "name" | "slug"> | null;
};

/** Los cuatro números de la portada del panel. */
export type AdminCounts = {
  negociosPendientes: number;
  negociosPublicados: number;
  denunciasPendientes: number;
  publicacionesRetiradas: number;
};
