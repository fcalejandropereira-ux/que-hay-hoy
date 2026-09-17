import { z } from "zod";

/**
 * Validación de los formularios de autenticación.
 *
 * Se aplica siempre en el servidor, dentro de las Server Actions. El navegador
 * puede validar antes por comodidad, pero nunca es la validación real.
 */

const email = z
  .email({ message: "Escribe un correo electrónico válido." })
  .trim()
  .toLowerCase();

/**
 * Fortaleza de la contraseña: longitud y nada más.
 *
 * No hay reglas de «una mayúscula, un número y un símbolo» a propósito. Lo
 * que consiguen en la práctica es que la gente escriba `Password1!` —que
 * cumple las tres— y luego la reutilice en todas partes. La recomendación
 * vigente del NIST (SP 800-63B) es justo la contraria: exigir longitud,
 * quitar las reglas de composición y **comprobar la contraseña contra las
 * filtraciones conocidas**.
 *
 * Eso último es lo que hace `mensajeSiEstaFiltrada` en las acciones, y es lo
 * que permite que aquí no haga falta nada más. Ver ADR 0023.
 *
 * El tope de 72 no es nuestro: es el límite de bcrypt, que es lo que usa
 * Supabase por debajo. Más caracteres se ignorarían en silencio.
 */
const password = z
  .string()
  .min(10, { message: "La contraseña debe tener al menos 10 caracteres." })
  .max(72, { message: "La contraseña no puede superar los 72 caracteres." });

const displayName = z
  .string()
  .trim()
  .min(2, { message: "El nombre debe tener al menos 2 caracteres." })
  .max(60, { message: "El nombre no puede superar los 60 caracteres." });

export const signInSchema = z.object({
  email,
  // En el login no se aplican reglas de fortaleza: solo se comprueba que haya
  // algo. Las reglas cambian con el tiempo y no deben bloquear a quien ya
  // tiene una cuenta creada con una contraseña anterior.
  password: z.string().min(1, { message: "Escribe tu contraseña." }),
});

export const signUpSchema = z
  .object({
    displayName,
    email,
    password,
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });

export const requestPasswordResetSchema = z.object({ email });

export const updatePasswordSchema = z
  .object({
    password,
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });
