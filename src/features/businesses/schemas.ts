import { z } from "zod";

/**
 * Los límites coinciden con las restricciones CHECK de la tabla `businesses`.
 * La base de datos es la que manda; el esquema solo da un mensaje mejor.
 */

const name = z
  .string()
  .trim()
  .min(2, { message: "El nombre debe tener al menos 2 caracteres." })
  .max(80, { message: "El nombre no puede superar los 80 caracteres." });

const address = z
  .string()
  .trim()
  .min(5, { message: "Escribe una dirección de al menos 5 caracteres." })
  .max(200, { message: "La dirección no puede superar los 200 caracteres." });

const description = z
  .string()
  .trim()
  .max(1000, {
    message: "La descripción no puede superar los 1000 caracteres.",
  })
  .optional();

const categoryId = z.uuid({ message: "Elige una categoría." });

/** Teléfono salvadoreño o internacional, escrito con la libertad habitual. */
const phone = z
  .string()
  .trim()
  .regex(/^[+0-9()\s-]{8,20}$/, {
    message: "Escribe un teléfono válido, por ejemplo 2660 1234.",
  })
  .optional()
  .or(z.literal(""));

// `z.url()` a secas da por buena cualquier URL que entienda el navegador,
// también `javascript:alert(1)` o `data:text/html,…`: solo web y con dominio.
const url = z
  .url({
    protocol: /^https?$/,
    hostname: z.regexes.domain,
    message: "Escribe una dirección web completa, con https://",
  })
  .max(200)
  .optional()
  .or(z.literal(""));

/** Acepta @usuario, usuario o la URL completa; se normaliza en la acción. */
const handle = z
  .string()
  .trim()
  .max(100, { message: "El usuario es demasiado largo." })
  .optional()
  .or(z.literal(""));

/**
 * Coordenada opcional.
 *
 * El campo vacío significa "sin coordenadas", no "cero": por eso se convierte a
 * undefined antes de validar el número, y los mensajes distinguen entre no ser
 * un número y estar fuera de rango.
 */
function coordinate(min: number, max: number, nombre: string) {
  return z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.coerce
      .number({ message: nombre + " debe ser un número." })
      .min(min, {
        message: nombre + " debe estar entre " + min + " y " + max + ".",
      })
      .max(max, {
        message: nombre + " debe estar entre " + min + " y " + max + ".",
      })
      .optional(),
  );
}

/** Alta: lo mínimo para que el negocio exista y pueda revisarse. */
export const createBusinessSchema = z.object({
  name,
  categoryId,
  address,
  description,
});

/** Edición: todo lo demás se completa desde el panel. */
export const updateBusinessSchema = z.object({
  name,
  categoryId,
  address,
  description,
  phone,
  whatsapp: phone,
  website: url,
  instagram: handle,
  facebook: handle,
  latitude: coordinate(-90, 90, "La latitud"),
  longitude: coordinate(-180, 180, "La longitud"),
});

/** Un tramo horario tal como llega del formulario. */
export const hourRangeSchema = z
  .object({
    weekday: z.coerce.number().int().min(0).max(6),
    opensAt: z.string().regex(/^\d{2}:\d{2}$/),
    closesAt: z.string().regex(/^\d{2}:\d{2}$/),
  })
  .refine((r) => r.opensAt !== r.closesAt, {
    message: "La hora de apertura y la de cierre no pueden ser iguales.",
  });

export const BUSINESS_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const COVER_MAX_BYTES = 5 * 1024 * 1024;
