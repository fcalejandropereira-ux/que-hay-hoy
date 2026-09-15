import { z } from "zod";

/**
 * Los esquemas repiten lo que ya impone la base de datos.
 *
 * No es redundancia inútil: la restricción de la base de datos es la que
 * manda —es la que no se puede saltar— y esta validación existe para
 * convertirla en un mensaje que se entienda, antes de gastar un viaje al
 * servidor. Si alguna vez discrepan, la que tiene razón es la de abajo.
 */

export const REPORT_REASONS = [
  "spam",
  "inappropriate",
  "misleading",
  "closed",
  "other",
] as const;

/**
 * Una denuncia apunta al negocio o a una de sus publicaciones, nunca a los
 * dos. El formulario manda un solo campo con el objetivo elegido y aquí se
 * separa, que es lo que espera la tabla.
 */
export const reportSchema = z.object({
  businessId: z.uuid({ message: "Negocio no válido." }),
  postId: z.uuid({ message: "Publicación no válida." }).optional(),
  reason: z.enum(REPORT_REASONS, { message: "Elige un motivo." }),
  note: z
    .string()
    .trim()
    .max(500, { message: "El detalle no puede superar los 500 caracteres." })
    .optional(),
});

export const reviewBusinessSchema = z
  .object({
    businessId: z.uuid({ message: "Negocio no válido." }),
    status: z.enum(["pending", "approved", "rejected", "suspended"], {
      message: "Estado no válido.",
    }),
    note: z
      .string()
      .trim()
      .max(500, { message: "El motivo no puede superar los 500 caracteres." })
      .optional(),
  })
  // El mismo requisito que la función `admin_review_business` impone en la
  // base de datos: no se retira nada sin decir por qué.
  .refine(
    (valores) =>
      !["rejected", "suspended"].includes(valores.status) ||
      Boolean(valores.note),
    {
      path: ["note"],
      message: "Escribe el motivo: el negocio lo va a leer en su panel.",
    },
  );

export const hidePostSchema = z
  .object({
    postId: z.uuid({ message: "Publicación no válida." }),
    hidden: z.boolean(),
    note: z
      .string()
      .trim()
      .max(500, { message: "El motivo no puede superar los 500 caracteres." })
      .optional(),
  })
  .refine((valores) => !valores.hidden || Boolean(valores.note), {
    path: ["note"],
    message: "Escribe el motivo: el negocio lo va a leer en su panel.",
  });

export const resolveReportSchema = z.object({
  reportId: z.uuid({ message: "Denuncia no válida." }),
  status: z.enum(["accepted", "dismissed"], {
    message: "Una denuncia se acepta o se descarta.",
  }),
  note: z
    .string()
    .trim()
    .max(500, { message: "La nota no puede superar los 500 caracteres." })
    .optional(),
});
