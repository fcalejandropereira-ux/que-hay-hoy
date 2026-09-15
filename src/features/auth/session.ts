import "server-only";

import { redirect } from "next/navigation";

import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";

/**
 * Usuario autenticado, o `null`.
 *
 * Usa `getUser()`, que valida el token contra el servidor de Auth. Nunca
 * `getSession()` en el servidor: esos datos vienen de la cookie y podrían
 * estar manipulados.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

/**
 * Exige sesión. Si no la hay, envía al login recordando a dónde quería ir.
 *
 * Es una comprobación de experiencia de usuario, no la frontera de seguridad:
 * los datos siguen protegidos por RLS aunque alguien salte esta redirección.
 */
export async function requireUser(returnTo?: string): Promise<User> {
  const user = await getCurrentUser();

  if (!user) {
    const next = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/login${next}`);
  }

  return user;
}
