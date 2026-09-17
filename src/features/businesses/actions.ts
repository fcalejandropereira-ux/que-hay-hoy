"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { conMensaje } from "@/components/form/flash";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import {
  BUSINESS_IMAGE_MIME_TYPES,
  COVER_MAX_BYTES,
  LOGO_MAX_BYTES,
  createBusinessSchema,
  updateBusinessSchema,
} from "./schemas";
import { normalizeHandle } from "./utils";

type Supabase = SupabaseClient<Database>;

const ROLES_QUE_EDITAN = ["owner", "manager"] as const;

/**
 * Da de alta un negocio.
 *
 * El id se genera aquí y se envía en la inserción en lugar de pedirlo con
 * RETURNING: cuando PostgreSQL evalúa la política de lectura del RETURNING, el
 * trigger que da de alta al propietario todavía no se ha ejecutado y la fila
 * aún no es "suya". Ver la migración 20260915130400_alta_negocio_id.sql.
 */
export async function createBusinessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createBusinessSchema.safeParse({
    name: readField(formData, "name"),
    categoryId: readField(formData, "categoryId"),
    address: readField(formData, "address"),
    description: readField(formData, "description") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
  }

  const id = crypto.randomUUID();

  const { error } = await supabase.from("businesses").insert({
    id,
    name: parsed.data.name,
    category_id: parsed.data.categoryId,
    address: parsed.data.address,
    description: parsed.data.description ?? null,
  });

  if (error) {
    return {
      error: "No pudimos registrar el negocio. Inténtalo de nuevo.",
    };
  }

  revalidatePath("/mi-negocio");
  redirect(conMensaje(`/mi-negocio/${id}`, "negocio-creado"));
}

/**
 * Comprueba que el usuario puede editar el negocio.
 *
 * Se repite aunque RLS ya lo impida: una Server Action es un endpoint público
 * y conviene devolver un error claro en vez de un fallo silencioso de política.
 */
async function canEditBusiness(
  supabase: Supabase,
  businessId: string,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("business_members")
    .select("role")
    .eq("business_id", businessId)
    .eq("user_id", userId)
    .maybeSingle();

  return data
    ? (ROLES_QUE_EDITAN as readonly string[]).includes(data.role)
    : false;
}

/** Guarda los datos del negocio, incluidos logo, portada y coordenadas. */
export async function updateBusinessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");

  const parsed = updateBusinessSchema.safeParse({
    name: readField(formData, "name"),
    categoryId: readField(formData, "categoryId"),
    address: readField(formData, "address"),
    description: readField(formData, "description") || undefined,
    phone: readField(formData, "phone"),
    whatsapp: readField(formData, "whatsapp"),
    website: readField(formData, "website"),
    instagram: readField(formData, "instagram"),
    facebook: readField(formData, "facebook"),
    latitude: readField(formData, "latitude"),
    longitude: readField(formData, "longitude"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
  }

  if (!(await canEditBusiness(supabase, businessId, user.id))) {
    return { error: "No tienes permiso para editar este negocio." };
  }

  const { latitude, longitude } = parsed.data;

  // Las coordenadas solo se guardan si están las dos: media coordenada no
  // ubica nada. `location` es la fuente de verdad; latitude y longitude son
  // columnas generadas a partir de ella.
  const location =
    typeof latitude === "number" && typeof longitude === "number"
      ? `SRID=4326;POINT(${longitude} ${latitude})`
      : null;

  const images: { logo_url?: string; cover_url?: string } = {};

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    const uploaded = await uploadBusinessImage(
      supabase,
      businessId,
      logo,
      "business-logos",
      LOGO_MAX_BYTES,
    );
    if ("error" in uploaded) return { fieldErrors: { logo: [uploaded.error] } };
    images.logo_url = uploaded.url;
  }

  const cover = formData.get("cover");
  if (cover instanceof File && cover.size > 0) {
    const uploaded = await uploadBusinessImage(
      supabase,
      businessId,
      cover,
      "business-covers",
      COVER_MAX_BYTES,
    );
    if ("error" in uploaded)
      return { fieldErrors: { cover: [uploaded.error] } };
    images.cover_url = uploaded.url;
  }

  const { error } = await supabase
    .from("businesses")
    .update({
      name: parsed.data.name,
      category_id: parsed.data.categoryId,
      address: parsed.data.address,
      description: parsed.data.description ?? null,
      phone: parsed.data.phone || null,
      whatsapp: parsed.data.whatsapp || null,
      website: parsed.data.website || null,
      instagram: parsed.data.instagram
        ? normalizeHandle(parsed.data.instagram)
        : null,
      facebook: parsed.data.facebook
        ? normalizeHandle(parsed.data.facebook)
        : null,
      location,
      ...images,
    })
    .eq("id", businessId);

  if (error) {
    return { error: "No pudimos guardar los cambios. Inténtalo de nuevo." };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");

  return { success: "Datos del negocio actualizados." };
}

/**
 * Sustituye los horarios del negocio por los del formulario.
 *
 * Se borra y se vuelve a insertar en vez de comparar tramo a tramo: son pocas
 * filas y así el resultado siempre coincide con lo que se ve en pantalla.
 */
export async function saveBusinessHoursAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
  }

  if (!(await canEditBusiness(supabase, businessId, user.id))) {
    return { error: "No tienes permiso para editar este negocio." };
  }

  const rows: {
    business_id: string;
    weekday: number;
    opens_at: string;
    closes_at: string;
  }[] = [];

  for (let weekday = 0; weekday <= 6; weekday += 1) {
    if (readField(formData, `closed-${weekday}`) === "on") continue;

    for (const turno of [1, 2]) {
      const opensAt = readField(formData, `opens-${weekday}-${turno}`);
      const closesAt = readField(formData, `closes-${weekday}-${turno}`);

      if (!opensAt || !closesAt) continue;

      if (opensAt === closesAt) {
        return {
          error:
            "Hay un tramo con la misma hora de apertura y de cierre. Revísalo.",
        };
      }

      rows.push({
        business_id: businessId,
        weekday,
        opens_at: opensAt,
        closes_at: closesAt,
      });
    }
  }

  const { error: deleteError } = await supabase
    .from("business_hours")
    .delete()
    .eq("business_id", businessId);

  if (deleteError) {
    return { error: "No pudimos guardar los horarios. Inténtalo de nuevo." };
  }

  if (rows.length > 0) {
    const { error: insertError } = await supabase
      .from("business_hours")
      .insert(rows);

    if (insertError) {
      return { error: "No pudimos guardar los horarios. Inténtalo de nuevo." };
    }
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");

  return { success: "Horarios actualizados." };
}

/**
 * Sube una imagen del negocio. La ruta empieza por el id del negocio porque
 * es lo que comprueba la política de storage.
 */
async function uploadBusinessImage(
  supabase: Supabase,
  businessId: string,
  file: File,
  bucket: "business-logos" | "business-covers",
  maxBytes: number,
): Promise<{ url: string } | { error: string }> {
  if (!BUSINESS_IMAGE_MIME_TYPES.includes(file.type)) {
    return { error: "La imagen debe ser JPG, PNG o WebP." };
  }

  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return { error: `La imagen no puede pesar más de ${mb} MB.` };
  }

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${businessId}/${Date.now()}.${extension}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return { error: "No pudimos subir la imagen. Inténtalo de nuevo." };
  }

  // Se limpian las versiones anteriores para no acumular archivos huérfanos.
  const { data: previous } = await supabase.storage
    .from(bucket)
    .list(businessId);

  const obsolete = (previous ?? [])
    .map((item) => `${businessId}/${item.name}`)
    .filter((item) => item !== path);

  if (obsolete.length > 0) {
    await supabase.storage.from(bucket).remove(obsolete);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);

  return { url: publicUrl };
}
