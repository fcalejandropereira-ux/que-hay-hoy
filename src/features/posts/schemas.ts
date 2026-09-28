import { z } from "zod";

import { promotionSchema } from "@/features/promotions/schemas";

export const postSchema = z
  .object({
    type: z.enum(["announcement", "product", "promotion", "event"], {
      message: "Elige un tipo de publicación.",
    }),
    title: z
      .string()
      .trim()
      .min(3, { message: "El título debe tener al menos 3 caracteres." })
      .max(120, { message: "El título no puede superar los 120 caracteres." }),
    body: z
      .string()
      .trim()
      .max(1000, { message: "El texto no puede superar los 1000 caracteres." })
      .optional(),
    productId: z.union([z.uuid(), z.literal("")]).optional(),
    startsAt: z
      .string()
      .trim()
      .min(1, { message: "Indica cuándo se publica." }),
    endsAt: z.string().trim().optional(),
    status: z.enum(["draft", "published", "archived"]),
  })
  // La base de datos tiene la misma restricción; aquí el mensaje es mejor.
  .refine((data) => data.type !== "product" || Boolean(data.productId), {
    message: "Elige el producto que quieres destacar.",
    path: ["productId"],
  });

/**
 * Los campos propios de una promoción solo se validan cuando el tipo lo es.
 *
 * Se valida aparte en vez de meterlo en `postSchema` porque el formulario
 * envía siempre todos los campos: si el negocio escribe un porcentaje, cambia
 * el tipo a "novedad" y guarda, ese porcentaje sobra y no debe hacer fallar
 * nada.
 */
export { promotionSchema };

/**
 * Cuánto puede durar algo que tiene hora. Es la lista del desplegable, y la
 * acción no acepta otra cifra: así nadie escribe «90000 minutos». La tabla
 * admite de 15 minutos a 24 horas por si un día hace falta ampliarla.
 */
export const DURACIONES_MIN = [
  30, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, 720,
] as const;

export const DURACION_POR_DEFECTO = 120;

/**
 * Cuándo ocurre una publicación (ADR 0030). Lo que no aplica a la forma
 * elegida se ignora: el formulario conserva lo escrito en las otras por si el
 * negocio vuelve a ellas, pero no se guarda.
 */
export const horarioSchema = z
  .object({
    schedule: z.enum(["day", "weekly", "range"], {
      message: "Elige cuándo es.",
    }),
    occursOn: z.string().trim(),
    weekdays: z.array(z.string()),
    conHora: z.boolean(),
    timeStart: z.string().trim(),
    duration: z.string().trim(),
    until: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (data.schedule === "range") return;

    if (data.schedule === "day" && !/^\d{4}-\d{2}-\d{2}$/.test(data.occursOn)) {
      ctx.addIssue({
        code: "custom",
        path: ["occursOn"],
        message: "Elige qué día es.",
      });
    }

    if (data.schedule === "weekly") {
      const dias = data.weekdays.filter((d) => /^[0-6]$/.test(d));
      if (dias.length === 0 || dias.length !== data.weekdays.length) {
        ctx.addIssue({
          code: "custom",
          path: ["weekdays"],
          message: "Elige al menos un día de la semana.",
        });
      }
      if (data.until && !/^\d{4}-\d{2}-\d{2}$/.test(data.until)) {
        ctx.addIssue({
          code: "custom",
          path: ["until"],
          message: "La fecha no es válida.",
        });
      }
    }

    if (data.conHora) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.timeStart)) {
        ctx.addIssue({
          code: "custom",
          path: ["timeStart"],
          message: "Indica a qué hora empieza.",
        });
      }
      if (!DURACIONES_MIN.some((d) => String(d) === data.duration)) {
        ctx.addIssue({
          code: "custom",
          path: ["duration"],
          message: "Elige cuánto dura.",
        });
      }
    }
  });

export const POST_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const POST_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
