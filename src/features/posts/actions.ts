"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { localInputToIso } from "@/lib/datetime";
import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import {
  POST_IMAGE_MAX_BYTES,
  POST_IMAGE_MIME_TYPES,
  postSchema,
} from "./schemas";

type Supabase = SupabaseClient<Database>;

const BUCKET = "post-images";

async function isMember(
  supabase: Supabase,
  businessId: string,
): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from("business_members")
    .select("user_id")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  return Boolean(data);
}

/**
 * Convierte el formulario en las columnas de la tabla.
 *
 * Las fechas llegan como hora de pared sin zona y se interpretan en la zona de
 * la ciudad, no en la del servidor. Ver `src/lib/datetime.ts`.
 */
function parsePost(formData: FormData) {
  const parsed = postSchema.safeParse({
    type: readField(formData, "type"),
    title: readField(formData, "title"),
    body: readField(formData, "body") || undefined,
    productId: readField(formData, "productId"),
    startsAt: readField(formData, "startsAt"),
    endsAt: readField(formData, "endsAt") || undefined,
    status: readField(formData, "status"),
  });

  if (!parsed.success) {
    return { errores: z.flattenError(parsed.error).fieldErrors };
  }

  const startsAt = localInputToIso(parsed.data.startsAt);
  if (!startsAt) {
    return { errores: { startsAt: ["La fecha de inicio no es válida."] } };
  }

  let endsAt: string | null = null;
  if (parsed.data.endsAt) {
    endsAt = localInputToIso(parsed.data.endsAt);
    if (!endsAt) {
      return { errores: { endsAt: ["La fecha de fin no es válida."] } };
    }
    if (new Date(endsAt) <= new Date(startsAt)) {
      return {
        errores: { endsAt: ["La fecha de fin debe ser posterior al inicio."] },
      };
    }
  }

  return {
    valores: {
      type: parsed.data.type,
      title: parsed.data.title,
      body: parsed.data.body ?? null,
      product_id:
        parsed.data.type === "product" ? (parsed.data.productId ?? null) : null,
      starts_at: startsAt,
      ends_at: endsAt,
      status: parsed.data.status,
    },
  };
}

export async function createPostAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const parsed = parsePost(formData);

  if ("errores" in parsed) {
    return { fieldErrors: parsed.errores };
  }

  const supabase = await createClient();

  if (!(await isMember(supabase, businessId))) {
    return { error: "No tienes permiso para publicar en este negocio." };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { error } = await supabase.from("posts").insert({
    business_id: businessId,
    ...parsed.valores,
    ...(imagen ? { image_url: imagen.url } : {}),
  });

  if (error) {
    return { error: "No pudimos guardar la publicación. Inténtalo de nuevo." };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  // Lo que se publica aparece en el Home y en su categoría.
  revalidatePath("/", "page");
  revalidatePath("/categorias", "layout");
  redirect(`/mi-negocio/${businessId}/publicaciones`);
}

export async function updatePostAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const postId = readField(formData, "postId");
  const parsed = parsePost(formData);

  if ("errores" in parsed) {
    return { fieldErrors: parsed.errores };
  }

  const supabase = await createClient();

  if (!(await isMember(supabase, businessId))) {
    return { error: "No tienes permiso para publicar en este negocio." };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { error } = await supabase
    .from("posts")
    .update({
      ...parsed.valores,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .eq("id", postId)
    .eq("business_id", businessId);

  if (error) {
    return { error: "No pudimos guardar los cambios. Inténtalo de nuevo." };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  // Lo que se publica aparece en el Home y en su categoría.
  revalidatePath("/", "page");
  revalidatePath("/categorias", "layout");

  return { success: "Publicación actualizada." };
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const businessId = readField(formData, "businessId");
  const postId = readField(formData, "postId");

  const supabase = await createClient();

  if (await isMember(supabase, businessId)) {
    await supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("business_id", businessId);
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  // Lo que se publica aparece en el Home y en su categoría.
  revalidatePath("/", "page");
  revalidatePath("/categorias", "layout");
  redirect(`/mi-negocio/${businessId}/publicaciones`);
}

async function maybeUploadImage(
  supabase: Supabase,
  businessId: string,
  formData: FormData,
): Promise<{ url: string } | { error: string } | null> {
  const file = formData.get("image");

  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (!POST_IMAGE_MIME_TYPES.includes(file.type)) {
    return { error: "La imagen debe ser JPG, PNG o WebP." };
  }

  if (file.size > POST_IMAGE_MAX_BYTES) {
    return { error: "La imagen no puede pesar más de 3 MB." };
  }

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${businessId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return { error: "No pudimos subir la imagen. Inténtalo de nuevo." };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return { url: publicUrl };
}
