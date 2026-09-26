import { z } from "zod";

import { prepararImporte } from "@/lib/money";

/**
 * Los límites coinciden con las restricciones CHECK de la tabla `products`.
 *
 * Precio e imagen son opcionales a propósito: muchos negocios ofrecen
 * servicios con precio a consultar, y exigir una cifra haría que se inventen
 * números o que no publiquen nada.
 */

/**
 * Campo de precio: vacío significa "sin precio", no cero. Admite `$15` o
 * `15,50` (ver `lib/money.ts`).
 */
function priceField(nombre: string) {
  return z.preprocess(
    prepararImporte,
    z.coerce
      .number({ message: `${nombre} debe ser un número.` })
      .min(0, { message: `${nombre} no puede ser negativo.` })
      .max(99999999, { message: `${nombre} es demasiado alto.` })
      .optional(),
  );
}

/** Cuántas categorías admite un producto. El mismo número lo impone un trigger. */
export const MAX_PRODUCT_CATEGORIES = 3;

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "El nombre debe tener al menos 2 caracteres." })
      .max(100, { message: "El nombre no puede superar los 100 caracteres." }),
    description: z
      .string()
      .trim()
      .max(600, {
        message: "La descripción no puede superar los 600 caracteres.",
      })
      .optional(),
    price: priceField("El precio"),
    previousPrice: priceField("El precio anterior"),
    isAvailable: z.boolean(),
    isFeatured: z.boolean(),
    // El tope no es cosmético: sin él, marcar las 18 categorías sería la forma
    // más barata de aparecer en todas partes. La base de datos lo impone
    // también, porque un límite que solo vive en el formulario no es un límite.
    categoryIds: z
      .array(z.uuid({ message: "Categoría no válida." }))
      .max(MAX_PRODUCT_CATEGORIES, {
        message: `Elige como máximo ${MAX_PRODUCT_CATEGORIES} categorías.`,
      }),
  })
  .refine(
    (data) =>
      data.previousPrice === undefined ||
      data.price === undefined ||
      data.previousPrice > data.price,
    {
      message:
        "El precio antes de la oferta tiene que ser mayor que el precio actual. Si no hay rebaja, déjalo vacío.",
      path: ["previousPrice"],
    },
  );

export const PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const PRODUCT_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
