import { z } from "zod";

import { prepararImporte } from "@/lib/money";

/** Repite lo que exige `admin_add_subscription`, para dar mensajes claros. */
export const addSubscriptionSchema = z.object({
  businessId: z.uuid({ message: "Negocio no válido." }),
  months: z.coerce
    .number({ message: "Indica los meses." })
    .int({ message: "Los meses van enteros." })
    .min(1, { message: "Al menos un mes." })
    .max(12, { message: "Como mucho doce meses de una vez." }),
  amount: z.preprocess(
    prepararImporte,
    z.coerce
      .number({ message: "Indica el importe." })
      .min(0, { message: "El importe no puede ser negativo." })
      .max(10000, { message: "Revisa el importe." }),
  ),
  paymentMethod: z.enum(["transfer", "cash", "other"], {
    message: "Elige cómo pagó.",
  }),
  note: z
    .string()
    .trim()
    .max(300, { message: "La nota no puede superar los 300 caracteres." })
    .optional(),
});

export const voidSubscriptionSchema = z.object({
  subscriptionId: z.uuid({ message: "Pago no válido." }),
  note: z
    .string()
    .trim()
    .min(3, { message: "Escribe por qué se anula." })
    .max(300, { message: "El motivo no puede superar los 300 caracteres." }),
});
