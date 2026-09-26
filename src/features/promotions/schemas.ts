import { z } from "zod";

import { prepararImporte } from "@/lib/money";

/**
 * Campos propios de una promoción.
 *
 * Las reglas replican el CHECK `promotions_valor_coherente` de la tabla. La
 * base de datos es la que manda; esto solo da un mensaje mejor que un
 * `23514 violates check constraint`.
 */

/**
 * Campo numérico opcional: vacío significa "sin valor", no cero. Los importes
 * admiten `$2` o `2,50` (ver `lib/money.ts`).
 */
function numeroOpcional(nombre: string, max: number) {
  return z.preprocess(
    prepararImporte,
    z.coerce
      .number({ message: `${nombre} debe ser un número.` })
      .min(0, { message: `${nombre} no puede ser negativo.` })
      .max(max, { message: `${nombre} es demasiado alto.` })
      .optional(),
  );
}

export const promotionSchema = z
  .object({
    discountType: z.enum(["percentage", "fixed", "price", "freebie", "other"], {
      message: "Elige qué tipo de descuento es.",
    }),
    discountValue: numeroOpcional("El descuento", 99999999),
    promoPrice: numeroOpcional("El precio promocional", 99999999),
    conditions: z
      .string()
      .trim()
      .max(300, {
        message: "Las condiciones no pueden superar los 300 caracteres.",
      })
      .optional(),
    code: z
      .string()
      .trim()
      .min(2, { message: "El código debe tener al menos 2 caracteres." })
      .max(24, { message: "El código no puede superar los 24 caracteres." })
      .optional()
      .or(z.literal("")),
    stock: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.coerce
        .number({ message: "Las unidades deben ser un número." })
        .int({ message: "Las unidades deben ser un número entero." })
        .min(0, { message: "Las unidades no pueden ser negativas." })
        .max(1000000, { message: "Son demasiadas unidades." })
        .optional(),
    ),
  })
  .superRefine((data, ctx) => {
    const exigir = (
      campo: "discountValue" | "promoPrice",
      valor: number | undefined,
      mensaje: string,
    ) => {
      if (valor === undefined) {
        ctx.addIssue({ code: "custom", path: [campo], message: mensaje });
      }
    };

    if (data.discountType === "percentage") {
      exigir("discountValue", data.discountValue, "Indica el porcentaje.");
      if (
        data.discountValue !== undefined &&
        (data.discountValue < 1 || data.discountValue > 99)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["discountValue"],
          message: "El porcentaje debe estar entre 1 y 99.",
        });
      }
    }

    if (data.discountType === "fixed") {
      exigir(
        "discountValue",
        data.discountValue,
        "Indica cuánto se descuenta.",
      );
      if (data.discountValue === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["discountValue"],
          message: "Un descuento de cero no es un descuento.",
        });
      }
    }

    if (data.discountType === "price") {
      exigir("promoPrice", data.promoPrice, "Indica el precio promocional.");
    }
  });
