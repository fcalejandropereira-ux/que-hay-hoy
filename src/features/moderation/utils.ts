import type { ModerationActionType, ReportReason, ReportStatus } from "./types";

/**
 * Los motivos, en el idioma de quien denuncia.
 *
 * Son cinco y no quince a propósito: una lista larga hace que la gente elija
 * el primero que suene parecido, y entonces el motivo deja de informar. Para
 * lo que no encaja está "Otra cosa" y el campo de texto.
 */
export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  spam: "Spam o publicidad repetida",
  inappropriate: "Contenido ofensivo o fuera de lugar",
  misleading: "La oferta no es lo que dice",
  closed: "El negocio ya no existe o no está ahí",
  other: "Otra cosa",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pending: "Pendiente",
  accepted: "Con razón",
  dismissed: "Descartada",
};

/**
 * Cada actuación, contada como una frase.
 *
 * El registro lo lee una persona, no una máquina: "Publicó el negocio" se
 * entiende sin tener que saber qué significa `business_approved`.
 */
export const MODERATION_ACTION_LABEL: Record<ModerationActionType, string> = {
  business_pending: "Devolvió el negocio a revisión",
  business_approved: "Publicó el negocio",
  business_rejected: "Rechazó el negocio",
  business_suspended: "Suspendió el negocio",
  business_verified: "Verificó el negocio",
  business_unverified: "Retiró la verificación",
  post_hidden: "Retiró la publicación",
  post_restored: "Restituyó la publicación",
  report_accepted: "Dio la razón a una denuncia",
  report_dismissed: "Descartó una denuncia",
};

/**
 * Quién firmó una actuación.
 *
 * `profiles` solo deja leer la fila propia, así que el panel no puede poner
 * el nombre de otro administrador sin abrir esa tabla a toda la
 * administración. Leer el perfil de cualquier usuario es un permiso mucho
 * mayor que el que esta fase necesita, así que el registro dice si fuiste tú
 * o alguien más del equipo, y el identificador queda guardado para cuando
 * haga falta de verdad.
 */
export function nombreDelActor(
  actorId: string | null,
  currentUserId: string,
): string {
  if (!actorId) return "Una cuenta que ya no existe";
  return actorId === currentUserId ? "Tú" : "Otra persona del equipo";
}
