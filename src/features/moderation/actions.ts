"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

import { isPlatformAdmin } from "./queries";
import {
  hidePostSchema,
  reportSchema,
  resolveReportSchema,
  reviewBusinessSchema,
} from "./schemas";

/**
 * Acciones de moderación.
 *
 * Ninguna escribe directamente en las tablas. Todas llaman a una función
 * `admin_*` de la base de datos, porque el privilegio sobre las columnas que
 * decide la plataforma no lo tiene `authenticated` y no debe tenerlo: dárselo
 * al rol sería dárselo a todos los usuarios. La comprobación que hay aquí
 * arriba es para enseñar un mensaje decente; la que de verdad corta está en la
 * primera línea de cada función.
 */

const NO_AUTORIZADO = "No tienes permiso para hacer esto.";
const FALLO_GENERICO = "No pudimos completar la acción. Inténtalo de nuevo.";

/** Traduce un error de PostgREST al idioma del formulario. */
function mensajeDeError(code: string | undefined, fallback: string): string {
  if (code === "42501") return NO_AUTORIZADO;
  if (code === "23514") return "Falta el motivo de la decisión.";
  if (code === "P0002") return "Ya no existe o alguien se te adelantó.";
  return fallback;
}

/**
 * Refrescar lo que cambia cuando se retira o se publica algo.
 *
 * Una decisión de moderación toca las pantallas públicas y el panel del
 * negocio afectado, no solo el panel de administración.
 */
function revalidarContenidoPublico() {
  revalidatePath("/", "page");
  revalidatePath("/hoy", "page");
  revalidatePath("/negocios", "layout");
  revalidatePath("/categorias", "layout");
  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Público: denunciar
// ---------------------------------------------------------------------------

export async function reportContentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // El formulario manda un solo campo con el objetivo: el negocio entero o
  // una publicación concreta. La tabla espera las dos columnas separadas.
  const target = readField(formData, "target");

  const parsed = reportSchema.safeParse({
    businessId: readField(formData, "businessId"),
    postId: target === "business" ? undefined : target,
    reason: readField(formData, "reason"),
    note: readField(formData, "note") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { businessId, postId, reason, note } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.from("content_reports").insert({
    business_id: postId ? null : businessId,
    post_id: postId ?? null,
    reason,
    note: note ?? null,
    // `reported_by` no se manda: no hay privilegio para escribirla y la pone
    // el servidor. Ver la migración 20260915180200.
  });

  if (error) {
    if (error.code === "23505") {
      return { success: "Ya nos habías avisado de esto. Gracias igualmente." };
    }
    if (error.code === "42501") {
      return { error: "Inicia sesión para poder avisarnos." };
    }
    return { error: FALLO_GENERICO };
  }

  return {
    success: "Gracias. Lo va a revisar una persona del equipo.",
  };
}

// ---------------------------------------------------------------------------
// Administración
// ---------------------------------------------------------------------------

export async function reviewBusinessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const parsed = reviewBusinessSchema.safeParse({
    businessId: readField(formData, "businessId"),
    status: readField(formData, "status"),
    note: readField(formData, "note") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_business", {
    p_business_id: parsed.data.businessId,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });

  if (error) return { error: mensajeDeError(error.code, FALLO_GENERICO) };

  revalidarContenidoPublico();

  return { success: "Estado actualizado." };
}

export async function setBusinessVerifiedAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const businessId = readField(formData, "businessId");
  const verified = readField(formData, "verified") === "true";

  if (!z.uuid().safeParse(businessId).success) {
    return { error: "Negocio no válido." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_business_verified", {
    p_business_id: businessId,
    p_verified: verified,
  });

  if (error) {
    return {
      error: mensajeDeError(
        error.code,
        // El único 23514 posible aquí tiene una causa concreta y conviene
        // decirla, en vez del mensaje genérico sobre motivos.
        error.code === "23514"
          ? "Solo se puede verificar un negocio que ya esté publicado."
          : FALLO_GENERICO,
      ),
    };
  }

  revalidarContenidoPublico();

  return {
    success: verified ? "Negocio verificado." : "Verificación retirada.",
  };
}

export async function setPostHiddenAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const parsed = hidePostSchema.safeParse({
    postId: readField(formData, "postId"),
    hidden: readField(formData, "hidden") === "true",
    note: readField(formData, "note") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_post_hidden", {
    p_post_id: parsed.data.postId,
    p_hidden: parsed.data.hidden,
    p_note: parsed.data.note,
  });

  if (error) return { error: mensajeDeError(error.code, FALLO_GENERICO) };

  revalidarContenidoPublico();

  return {
    success: parsed.data.hidden
      ? "Publicación retirada."
      : "Publicación restituida.",
  };
}

/**
 * Cerrar una denuncia.
 *
 * Dar la razón a quien avisó no retira nada por su cuenta: son dos decisiones
 * distintas y se toman por separado, desde la ficha del negocio o desde la
 * cola de contenido.
 */
export async function resolveReportAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const parsed = resolveReportSchema.safeParse({
    reportId: readField(formData, "reportId"),
    status: readField(formData, "status"),
    note: readField(formData, "note") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_report", {
    p_report_id: parsed.data.reportId,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });

  if (error) return { error: mensajeDeError(error.code, FALLO_GENERICO) };

  revalidatePath("/admin", "layout");

  return { success: "Denuncia cerrada." };
}
