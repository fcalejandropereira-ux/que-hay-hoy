"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { conMensaje } from "@/components/form/flash";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { getPlanStatus } from "@/features/plans/queries";
import {
  hasRoom,
  limitMessage,
  planLimitMessage,
} from "@/features/plans/utils";
import { localInputToIso } from "@/lib/datetime";
import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import {
  POST_IMAGE_MAX_BYTES,
  POST_IMAGE_MIME_TYPES,
  postSchema,
  promotionSchema,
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

  // Antes de subir la imagen: si el plan no deja publicar, la foto se
  // quedaría en el bucket sin publicación que la use. El trigger de la base
  // de datos vuelve a comprobarlo, y es el que manda.
  const sinSitio = await planBlocksPost(businessId, parsed.valores);
  if (sinSitio) return { error: sinSitio };

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { data: creada, error } = await supabase
    .from("posts")
    .insert({
      business_id: businessId,
      ...parsed.valores,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .select("id")
    .single();

  if (error || !creada) {
    return {
      error:
        planLimitMessage(error) ??
        "No pudimos guardar la publicación. Inténtalo de nuevo.",
    };
  }

  if (parsed.valores.type === "promotion") {
    const errores = await syncPromotion(supabase, creada.id, formData);
    if (errores) return { fieldErrors: errores };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  // Lo que se publica aparece en el Home y en su categoría.
  revalidatePath("/", "page");
  revalidatePath("/categorias", "layout");
  redirect(
    conMensaje(`/mi-negocio/${businessId}/publicaciones`, "publicacion-creada"),
  );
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

  const esPromocion = parsed.valores.type === "promotion";

  // Si deja de ser promoción hay que soltar la fila satélite ANTES: la clave
  // ajena compuesta bloquea el cambio de tipo mientras exista.
  if (!esPromocion) {
    await removePromotion(supabase, postId);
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
    return {
      error:
        planLimitMessage(error) ??
        "No pudimos guardar los cambios. Inténtalo de nuevo.",
    };
  }

  // Y si lo es, después: la fila necesita que el post ya sea de tipo promoción.
  if (esPromocion) {
    const errores = await syncPromotion(supabase, postId, formData);
    if (errores) return { fieldErrors: errores };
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

  // Se guarda si de verdad se borró: el mensaje de confirmación tiene que
  // describir lo que pasó, no lo que se intentó.
  const borrada = await isMember(supabase, businessId);

  if (borrada) {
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
  redirect(
    borrada
      ? conMensaje(
          `/mi-negocio/${businessId}/publicaciones`,
          "publicacion-borrada",
        )
      : `/mi-negocio/${businessId}/publicaciones`,
  );
}

/**
 * ¿El plan impide que esta publicación nueva salga vigente? Devuelve el
 * mensaje, o null si hay sitio. Un borrador o algo ya caducado no ocupa sitio.
 */
async function planBlocksPost(
  businessId: string,
  valores: { type: string; status: string; ends_at: string | null },
): Promise<string | null> {
  const vigente =
    valores.status === "published" &&
    (valores.ends_at === null || new Date(valores.ends_at) > new Date());
  if (!vigente) return null;

  const plan = await getPlanStatus(businessId);

  if (!hasRoom(plan.posts)) return limitMessage("posts");
  if (valores.type === "promotion" && !hasRoom(plan.promotions)) {
    return limitMessage("promotions");
  }
  return null;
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

/**
 * Deja la promoción del post exactamente como dice el formulario.
 *
 * Devuelve errores por campo, o null si fue bien.
 *
 * El orden importa y no es intercambiable: la clave ajena compuesta impide
 * cambiar el tipo de una publicación mientras tenga fila en `promotions`. Por
 * eso, cuando deja de ser promoción, primero se borra la fila y después se
 * actualiza el post; y cuando pasa a serlo, al revés.
 */
async function syncPromotion(
  supabase: Supabase,
  postId: string,
  formData: FormData,
): Promise<Record<string, string[]> | null> {
  const parsed = promotionSchema.safeParse({
    discountType: readField(formData, "discountType") || "other",
    discountValue: readField(formData, "discountValue"),
    promoPrice: readField(formData, "promoPrice"),
    conditions: readField(formData, "conditions") || undefined,
    code: readField(formData, "code"),
    stock: readField(formData, "stock"),
  });

  if (!parsed.success) {
    return z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
  }

  const fila = {
    post_id: postId,
    discount_type: parsed.data.discountType,
    discount_value: parsed.data.discountValue ?? null,
    promo_price: parsed.data.promoPrice ?? null,
    conditions: parsed.data.conditions ?? null,
    code: parsed.data.code ? parsed.data.code : null,
    stock: parsed.data.stock ?? null,
  };

  const { error } = await supabase
    .from("promotions")
    .upsert(fila, { onConflict: "post_id" });

  return error
    ? { discountType: ["No pudimos guardar los datos de la promoción."] }
    : null;
}

/** Quita la fila de promoción, si la hay. Necesario antes de cambiar de tipo. */
async function removePromotion(
  supabase: Supabase,
  postId: string,
): Promise<void> {
  await supabase.from("promotions").delete().eq("post_id", postId);
}
