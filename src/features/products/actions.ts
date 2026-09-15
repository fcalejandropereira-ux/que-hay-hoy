"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import {
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_MIME_TYPES,
  productSchema,
} from "./schemas";

type Supabase = SupabaseClient<Database>;

const BUCKET = "product-images";

/**
 * Comprueba que el usuario pertenece al negocio.
 *
 * Los productos son contenido: cualquier miembro puede gestionarlos, también
 * el rol editor. Editar los datos del negocio sigue siendo de propietarios y
 * gerentes.
 */
async function requireMembership(
  supabase: Supabase,
  businessId: string,
): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("business_members")
    .select("user_id")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  return data ? user.id : null;
}

function parseProduct(formData: FormData) {
  return productSchema.safeParse({
    name: readField(formData, "name"),
    description: readField(formData, "description") || undefined,
    price: readField(formData, "price"),
    previousPrice: readField(formData, "previousPrice"),
    isAvailable: readField(formData, "isAvailable") === "on",
    isFeatured: readField(formData, "isFeatured") === "on",
  });
}

export async function createProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const parsed = parseProduct(formData);

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();

  if (!(await requireMembership(supabase, businessId))) {
    return { error: "No tienes permiso para gestionar este catálogo." };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { error } = await supabase.from("products").insert({
    business_id: businessId,
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    price: parsed.data.price ?? null,
    previous_price: parsed.data.previousPrice ?? null,
    is_available: parsed.data.isAvailable,
    is_featured: parsed.data.isFeatured,
    ...(imagen ? { image_url: imagen.url } : {}),
  });

  if (error) {
    return { error: "No pudimos guardar el producto. Inténtalo de nuevo." };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  redirect(`/mi-negocio/${businessId}/productos`);
}

export async function updateProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const productId = readField(formData, "productId");
  const parsed = parseProduct(formData);

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();

  if (!(await requireMembership(supabase, businessId))) {
    return { error: "No tienes permiso para gestionar este catálogo." };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { error } = await supabase
    .from("products")
    .update({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      price: parsed.data.price ?? null,
      previous_price: parsed.data.previousPrice ?? null,
      is_available: parsed.data.isAvailable,
      is_featured: parsed.data.isFeatured,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .eq("id", productId)
    .eq("business_id", businessId);

  if (error) {
    return { error: "No pudimos guardar los cambios. Inténtalo de nuevo." };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");

  return { success: "Producto actualizado." };
}

/**
 * Borra un producto.
 *
 * Las publicaciones que lo destacaban sobreviven sin referencia
 * (`on delete set null`): perder el producto no debe borrar el historial de
 * lo que el negocio publicó.
 */
export async function deleteProductAction(formData: FormData): Promise<void> {
  const businessId = readField(formData, "businessId");
  const productId = readField(formData, "productId");

  const supabase = await createClient();

  if (!(await requireMembership(supabase, businessId))) {
    redirect(`/mi-negocio/${businessId}/productos`);
  }

  await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("business_id", businessId);

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  redirect(`/mi-negocio/${businessId}/productos`);
}

/** Sube la imagen del producto si el formulario trae una. */
async function maybeUploadImage(
  supabase: Supabase,
  businessId: string,
  formData: FormData,
): Promise<{ url: string } | { error: string } | null> {
  const file = formData.get("image");

  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (!PRODUCT_IMAGE_MIME_TYPES.includes(file.type)) {
    return { error: "La imagen debe ser JPG, PNG o WebP." };
  }

  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return { error: "La imagen no puede pesar más de 3 MB." };
  }

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  // La ruta empieza por el id del negocio porque es lo que comprueba la
  // política de storage. Dentro, un nombre único por producto.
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
