import { z } from "zod";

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

export const POST_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const POST_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
