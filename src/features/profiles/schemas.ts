import { z } from "zod";

/**
 * Los límites coinciden con las restricciones CHECK de la tabla `profiles`.
 * Si cambian aquí, hay que cambiarlos también en una migración: la base de
 * datos es la que manda.
 */
export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, { message: "El nombre debe tener al menos 2 caracteres." })
    .max(60, { message: "El nombre no puede superar los 60 caracteres." }),
  bio: z
    .string()
    .trim()
    .max(280, {
      message: "La descripción no puede superar los 280 caracteres.",
    })
    .optional(),
});

/** Límites del avatar. Deben coincidir con los del bucket `avatars`. */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
