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
import { readField, readFields, type FormState } from "@/lib/forms";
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
    categoryIds: readFields(formData, "categoryIds"),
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

  // Antes de subir la imagen, para no dejarla huérfana si el plan no deja
  // añadir más. El trigger de la base de datos es el que de verdad lo impide.
  if (!hasRoom((await getPlanStatus(businessId)).products)) {
    return { error: limitMessage("products") };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  // Se pide el id de vuelta para poder clasificarlo. El RETURNING pasa por la
  // política de lectura de products, que un miembro del negocio cumple.
  const { data: creado, error } = await supabase
    .from("products")
    .insert({
      business_id: businessId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      price: parsed.data.price ?? null,
      previous_price: parsed.data.previousPrice ?? null,
      is_available: parsed.data.isAvailable,
      is_featured: parsed.data.isFeatured,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .select("id")
    .single();

  if (error || !creado) {
    return {
      error:
        planLimitMessage(error) ??
        "No pudimos guardar el producto. Inténtalo de nuevo.",
    };
  }

  const categorias = await syncCategories(
    supabase,
    creado.id,
    parsed.data.categoryIds,
  );

  if (categorias) {
    return { fieldErrors: { categoryIds: [categorias] } };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  revalidatePath("/categorias", "layout");
  redirect(
    conMensaje(`/mi-negocio/${businessId}/productos`, "producto-creado"),
  );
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

  const categorias = await syncCategories(
    supabase,
    productId,
    parsed.data.categoryIds,
  );

  if (categorias) {
    return { fieldErrors: { categoryIds: [categorias] } };
  }

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  revalidatePath("/categorias", "layout");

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
    // Sin mensaje: aquí no se ha borrado nada. Confirmar un borrado que no
    // ocurrió es peor que no decir nada.
    redirect(`/mi-negocio/${businessId}/productos`);
  }

  await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("business_id", businessId);

  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  revalidatePath("/categorias", "layout");
  redirect(
    conMensaje(`/mi-negocio/${businessId}/productos`, "producto-borrado"),
  );
}

/**
 * Deja las categorías del producto exactamente como dice el formulario.
 *
 * Se borra y se vuelve a insertar en vez de calcular la diferencia: la tabla
 * no tiene nada más que las dos claves, son tres filas como mucho, y así no
 * hay que mantener la lógica de qué sobra y qué falta. Devuelve un mensaje si
 * algo falla, o null si fue bien.
 *
 * Las dos operaciones pasan por RLS: solo afectan a productos del negocio al
 * que pertenece quien las ejecuta.
 */
async function syncCategories(
  supabase: Supabase,
  productId: string,
  categoryIds: string[],
): Promise<string | null> {
  const { error: errorBorrado } = await supabase
    .from("product_categories")
    .delete()
    .eq("product_id", productId);

  if (errorBorrado) {
    return "No pudimos actualizar las categorías del producto.";
  }

  if (categoryIds.length === 0) return null;

  const { error } = await supabase.from("product_categories").insert(
    categoryIds.map((categoryId) => ({
      product_id: productId,
      category_id: categoryId,
    })),
  );

  return error ? "No pudimos guardar las categorías del producto." : null;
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
