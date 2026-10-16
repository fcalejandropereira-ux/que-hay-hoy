import type { Metadata } from "next";
import Link from "next/link";

import { FormAlert } from "@/components/form/form-alert";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GoogleButton, LoginForm, googleDisponible } from "@/features/auth";
import { conNext, safeRedirect } from "@/lib/forms";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;

  const nextParam = Array.isArray(searchParams.next)
    ? searchParams.next[0]
    : searchParams.next;
  const next = safeRedirect(nextParam, "/perfil");

  // Un enlace de confirmación que falla casi nunca significa que la cuenta no
  // quedó confirmada: Supabase la confirma antes de redirigir, y lo que falla
  // después es abrir la sesión (enlace ya usado, u otro navegador). Decir
  // «caducado, pide otro» sin decir dónde echaba a la gente. Comprobado el
  // 2026-09-25: tras ese aviso, iniciar sesión funcionaba.
  const enlaceFallido = searchParams.error === "enlace";
  const googleFallido = searchParams.error === "google";
  const conGoogle = await googleDisponible();

  return (
    <Pantalla>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-black">Inicia sesión</CardTitle>
          <CardDescription className="text-base">
            Entra para publicar lo que tiene hoy tu negocio.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4">
          {enlaceFallido && (
            <FormAlert error="Ese enlace ya se usó o caducó. Si estabas confirmando tu cuenta, prueba a iniciar sesión: lo más probable es que ya esté confirmada." />
          )}
          {googleFallido && (
            <FormAlert error="No se pudo entrar con Google. Prueba otra vez, o entra con tu correo." />
          )}
          {conGoogle && <GoogleButton next={next} context="signin" />}
          <LoginForm next={next} />

          {enlaceFallido && (
            <p className="text-center text-sm text-muted-foreground">
              ¿No te deja entrar?{" "}
              <Link
                href="/revisa-tu-correo"
                className="font-semibold text-foreground underline underline-offset-4"
              >
                Pide otro enlace de confirmación
              </Link>
            </p>
          )}

          <p className="text-center text-sm text-muted-foreground">
            ¿Todavía no tienes cuenta?{" "}
            <Link
              href={conNext("/registro", nextParam)}
              className="text-foreground underline underline-offset-4"
            >
              Crear cuenta
            </Link>
          </p>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
