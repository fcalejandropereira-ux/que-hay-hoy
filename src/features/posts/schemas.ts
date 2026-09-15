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
    startsAt: z.string().trim().min(1, { message: "Indica cuándo empieza." }),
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

export const POST_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const POST_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
