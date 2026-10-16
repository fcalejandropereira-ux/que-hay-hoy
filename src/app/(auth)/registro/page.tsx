import { Pantalla } from "@/components/layout/pantalla";
import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GoogleButton, SignUpForm, googleDisponible } from "@/features/auth";
import { conNext, safeRedirect } from "@/lib/forms";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default async function RegistroPage(props: PageProps<"/registro">) {
  const searchParams = await props.searchParams;
  const nextParam = Array.isArray(searchParams.next)
    ? searchParams.next[0]
    : searchParams.next;
  // A dónde iba quien llegó aquí: casi siempre, a registrar su negocio.
  const next = safeRedirect(nextParam, "");
  const conGoogle = await googleDisponible();

  return (
    <Pantalla>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-black">Crea tu cuenta</CardTitle>
          <CardDescription className="text-base">
            Con una cuenta registras tu negocio y publicas lo que tiene hoy.
            Para ver lo que hay en la ciudad no hace falta.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4">
          {conGoogle && (
            <GoogleButton next={next || "/onboarding"} context="signup">
              <p className="text-center text-xs text-pretty text-muted-foreground">
                Al continuar aceptas los{" "}
                <Link
                  href="/terminos"
                  className="font-medium text-foreground underline underline-offset-2"
                >
                  términos de uso
                </Link>{" "}
                y la{" "}
                <Link
                  href="/privacidad"
                  className="font-medium text-foreground underline underline-offset-2"
                >
                  política de privacidad
                </Link>
                .
              </p>
            </GoogleButton>
          )}
          <SignUpForm next={next} />

          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <Link
              href={conNext("/login", next)}
              className="text-foreground underline underline-offset-4"
            >
              Iniciar sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
