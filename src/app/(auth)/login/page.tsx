import type { Metadata } from "next";
import Link from "next/link";

import { FormAlert } from "@/components/form/form-alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/features/auth";
import { safeRedirect } from "@/lib/forms";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;

  const nextParam = Array.isArray(searchParams.next)
    ? searchParams.next[0]
    : searchParams.next;
  const next = safeRedirect(nextParam, "/perfil");

  const linkError =
    searchParams.error === "enlace"
      ? "El enlace ya no es válido o ha caducado. Solicita uno nuevo."
      : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inicia sesión</CardTitle>
        <CardDescription>
          Entra para guardar negocios, productos y promociones.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <FormAlert error={linkError} />
        <LoginForm next={next} />

        <p className="text-center text-sm text-muted-foreground">
          ¿Todavía no tienes cuenta?{" "}
          <Link
            href="/registro"
            className="text-foreground underline underline-offset-4"
          >
            Crear cuenta
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
