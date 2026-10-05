"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { env } from "@/lib/env";
import { conNext, readField, safeRedirect, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

import { authErrorMessage } from "./errors";
import { mensajeSiEstaFiltrada } from "./leaked-password";
import {
  requestPasswordResetSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "./schemas";

/**
 * Acciones de autenticación.
 *
 * Todas validan en el servidor y devuelven un `FormState` que el formulario
 * consume con `useActionState`. Las redirecciones se hacen fuera de bloques
 * try/catch: `redirect()` funciona lanzando una excepción de control.
 */

export async function signInAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = signInSchema.safeParse({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: authErrorMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect(safeRedirect(readField(formData, "next"), "/perfil"));
}

export async function signUpAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = signUpSchema.safeParse({
    displayName: readField(formData, "displayName"),
    email: readField(formData, "email"),
    password: readField(formData, "password"),
    passwordConfirm: readField(formData, "passwordConfirm"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  // Va después de Zod y antes de crear nada: no tiene sentido preguntarle a
  // un tercero por una contraseña que ni siquiera pasa la longitud mínima.
  const filtrada = await mensajeSiEstaFiltrada(parsed.data.password);
  if (filtrada) {
    return { fieldErrors: { password: [filtrada] } };
  }

  // El perfil primero y, si se venía de algún sitio, después allí.
  const onboarding = conNext("/onboarding", readField(formData, "next"));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // El trigger handle_new_user lee display_name de estos metadatos.
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(onboarding)}`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error) };
  }

  // Si el proyecto no exige confirmación por correo, el registro ya devuelve
  // sesión y se puede continuar directamente.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(onboarding);
  }

  // Cuando el correo ya está registrado, Supabase responde con un usuario sin
  // identidades en lugar de un error, precisamente para que no se pueda
  // averiguar quién tiene cuenta. Mostramos el mismo mensaje en ambos casos.
  redirect(`/revisa-tu-correo?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordResetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: readField(formData, "email"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: `${env.siteUrl}/auth/callback?next=/actualizar-clave` },
  );

  // Solo se informa del límite de envíos, que no revela nada sobre la cuenta.
  if (error && error.code === "over_email_send_rate_limit") {
    return { error: authErrorMessage(error) };
  }

  // Respuesta idéntica exista o no la cuenta: no se puede deducir quién está
  // registrado en la plataforma.
  return {
    success:
      "Si existe una cuenta con ese correo, te enviamos un enlace para restablecer la contraseña.",
  };
}

/**
 * Vuelve a mandar el correo de confirmación.
 *
 * No existía: quien no encontraba el correo, o abría un enlace caducado, se
 * quedaba sin salida — la pantalla le decía «solicita uno nuevo» y no había
 * dónde. Añadido en la revisión del 2026-09-25.
 *
 * Igual que la recuperación, responde lo mismo exista o no la cuenta, y esté
 * confirmada o no: no se puede usar para averiguar quién está registrado.
 * Supabase limita los reenvíos por dirección, y ese límite sí se dice.
 */
export async function resendConfirmationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: readField(formData, "email"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${env.siteUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (
    error &&
    (error.code === "over_email_send_rate_limit" ||
      error.code === "over_request_rate_limit")
  ) {
    return { error: authErrorMessage(error) };
  }

  return {
    success:
      "Si esa cuenta está pendiente de confirmar, te enviamos un enlace nuevo. Revisa también la carpeta de correo no deseado.",
  };
}

export async function updatePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updatePasswordSchema.safeParse({
    password: readField(formData, "password"),
    passwordConfirm: readField(formData, "passwordConfirm"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  // También al cambiarla: si no, bastaría con pedir un enlace de recuperación
  // para poner la contraseña filtrada que el registro acaba de rechazar.
  const filtrada = await mensajeSiEstaFiltrada(parsed.data.password);
  if (filtrada) {
    return { fieldErrors: { password: [filtrada] } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: authErrorMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect("/perfil");
}

/**
 * «Continuar con Google»: pide a Supabase la dirección de Google y manda allí.
 *
 * Google vuelve a `/auth/callback` con un `code` (PKCE), que el callback ya
 * sabe canjear: es el mismo camino que un enlace de confirmación. La primera
 * vez crea la cuenta, confirmada, y el perfil lo crea el trigger de siempre;
 * `requireProfile` la lleva después al onboarding.
 *
 * Es el único formulario de autenticación sin `useFormAction`: no tiene
 * campos que conservar, y si algo falla la respuesta es una página, no un
 * aviso dentro del formulario.
 */
export async function signInWithGoogleAction(formData: FormData) {
  const next = safeRedirect(readField(formData, "next"), "/perfil");
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    redirect("/login?error=google");
  }

  redirect(data.url);
}

const googleIdTokenSchema = z.object({
  credential: z.string().min(1).max(4096),
  nonce: z.string().min(16).max(128),
});

/**
 * Lo que recibe el botón oficial de Google (y One Tap): un token de
 * identidad firmado por Google, que Supabase comprueba y convierte en sesión.
 *
 * No hay redirección a supabase.co: Google habla con la web y la web con
 * Supabase por detrás (ADR 0034). El `nonce` es el original; Google firmó
 * su SHA-256, y Supabase comprueba que casan, así que un token robado no
 * sirve sin el nonce de la página que lo pidió.
 *
 * Igual que `signInWithGoogleAction`, la primera vez crea la cuenta y el
 * trigger el perfil con el nombre de Google. Si todo va bien redirige; si
 * no, devuelve el aviso para que el botón lo enseñe sin salir de la página.
 */
export async function signInWithGoogleIdTokenAction(input: {
  credential: string;
  nonce: string;
  next: string;
}): Promise<{ error: string }> {
  const fallo = {
    error:
      "No se pudo entrar con Google. Prueba otra vez, o entra con tu correo.",
  };

  const parsed = googleIdTokenSchema.safeParse(input);
  if (!parsed.success) return fallo;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: parsed.data.credential,
    nonce: parsed.data.nonce,
  });

  if (error) {
    console.error("[auth] signInWithIdToken", error.code, error.message);
    return fallo;
  }

  revalidatePath("/", "layout");
  redirect(safeRedirect(input.next, "/perfil"));
}
