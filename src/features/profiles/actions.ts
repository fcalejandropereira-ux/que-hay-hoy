"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { readField, safeRedirect, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES, profileSchema } from "./schemas";

const AVATARS_BUCKET = "avatars";

/**
 * Guarda los datos del perfil.
 *
 * La comprobación de sesión se repite aquí aunque el layout ya la haga: una
 * Server Action es un endpoint público y no puede confiar en que se haya
 * llegado a ella desde la pantalla esperada.
 */
export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return saveProfile(formData, { completeOnboarding: false });
}

/** Igual que la anterior, pero además da por terminado el onboarding. */
export async function completeOnboardingAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return saveProfile(formData, { completeOnboarding: true });
}

async function saveProfile(
  formData: FormData,
  options: { completeOnboarding: boolean },
): Promise<FormState> {
  const parsed = profileSchema.safeParse({
    displayName: readField(formData, "displayName"),
    bio: readField(formData, "bio") || undefined,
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

  let avatarUrl: string | undefined;
  const avatar = formData.get("avatar");

  if (avatar instanceof File && avatar.size > 0) {
    const uploaded = await uploadAvatar(supabase, user.id, avatar);

    if ("error" in uploaded) {
      return { fieldErrors: { avatar: [uploaded.error] } };
    }

    avatarUrl = uploaded.url;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      bio: parsed.data.bio ?? null,
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
      ...(options.completeOnboarding
        ? { onboarding_completed_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", user.id);

  if (error) {
    return { error: "No pudimos guardar los cambios. Inténtalo de nuevo." };
  }

  revalidatePath("/", "layout");

  if (options.completeOnboarding) {
    redirect(safeRedirect(readField(formData, "next"), "/perfil"));
  }

  return { success: "Perfil actualizado." };
}

/**
 * Sube el avatar al bucket `avatars` y devuelve su URL pública.
 *
 * La ruta empieza por el id del usuario: la política de storage comprueba
 * justamente esa primera carpeta, así que nadie puede escribir en la carpeta
 * de otro aunque manipule la petición.
 */
async function uploadAvatar(
  supabase: SupabaseClient<Database>,
  userId: string,
  file: File,
): Promise<{ url: string } | { error: string }> {
  if (!AVATAR_MIME_TYPES.includes(file.type)) {
    return { error: "La imagen debe ser JPG, PNG o WebP." };
  }

  if (file.size > AVATAR_MAX_BYTES) {
    return { error: "La imagen no puede pesar más de 2 MB." };
  }

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${userId}/${Date.now()}.${extension}`;

  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return { error: "No pudimos subir la imagen. Inténtalo de nuevo." };
  }

  // Se borran los avatares anteriores para no dejar archivos huérfanos
  // ocupando espacio. Si falla, no es motivo para cancelar la operación.
  const { data: previous } = await supabase.storage
    .from(AVATARS_BUCKET)
    .list(userId);

  const obsolete = (previous ?? [])
    .filter((item) => `${userId}/${item.name}` !== path)
    .map((item) => `${userId}/${item.name}`);

  if (obsolete.length > 0) {
    await supabase.storage.from(AVATARS_BUCKET).remove(obsolete);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path);

  return { url: publicUrl };
}
