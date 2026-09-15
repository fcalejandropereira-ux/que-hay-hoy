import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { requireUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

import type { Profile } from "./types";

/**
 * Perfil del usuario autenticado, o `null` si no hay sesión.
 *
 * Envuelto en `cache` para que varios componentes de la misma página no
 * repitan la consulta.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // RLS ya limita la consulta al propio perfil; el filtro por id está para
  // que la intención quede explícita al leer el código.
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return data;
});

/** Exige sesión y perfil. Envía al login si falta la sesión. */
export async function requireProfile(returnTo?: string): Promise<Profile> {
  const user = await requireUser(returnTo);
  const profile = await getCurrentProfile();

  if (!profile) {
    // El trigger handle_new_user garantiza que exista. Si no está, algo va mal
    // en la base de datos y es mejor cortar la sesión que seguir a ciegas.
    throw new Error(`El usuario ${user.id} no tiene perfil asociado.`);
  }

  return profile;
}

/** Exige además que el onboarding esté terminado. */
export async function requireOnboardedProfile(
  returnTo?: string,
): Promise<Profile> {
  const profile = await requireProfile(returnTo);

  if (!profile.onboarding_completed_at) {
    redirect("/onboarding");
  }

  return profile;
}
