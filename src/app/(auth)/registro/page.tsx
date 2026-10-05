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

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default async function RegistroPage() {
  const conGoogle = await googleDisponible();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-black">Crea tu cuenta</CardTitle>
        <CardDescription className="text-base">
          Descubre lo que pasa hoy en los negocios de San Miguel.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        {conGoogle && (
          <GoogleButton next="/onboarding" context="signup">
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
        <SignUpForm />

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link
            href="/login"
            className="text-foreground underline underline-offset-4"
          >
            Iniciar sesión
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
