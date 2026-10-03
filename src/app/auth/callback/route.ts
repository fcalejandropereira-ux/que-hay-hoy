import { NextResponse, type NextRequest } from "next/server";

import type { EmailOtpType } from "@supabase/supabase-js";

import { safeRedirect } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

/**
 * Punto de aterrizaje de los enlaces enviados por correo —confirmación de
 * cuenta y restablecimiento de contraseña— y de la vuelta de Google.
 *
 * Acepta las dos formas que puede tomar el enlace según la plantilla de correo
 * configurada en Supabase:
 * - `?code=...`            flujo PKCE (plantilla por defecto)
 * - `?token_hash=&type=`   plantilla basada en token_hash
 *
 * En ambos casos, si la verificación funciona queda la sesión establecida en
 * cookies y se continúa a `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeRedirect(searchParams.get("next"), "/");

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Google vuelve con `error` si la persona cancela o algo falla allí. No es
  // un enlace caducado y el aviso no debe decir que lo es.
  if (searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=google", origin));
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  // Enlace caducado, ya usado o manipulado.
  return NextResponse.redirect(new URL("/login?error=enlace", origin));
}
