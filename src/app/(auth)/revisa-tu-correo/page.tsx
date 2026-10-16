import { Pantalla } from "@/components/layout/pantalla";
import type { Metadata } from "next";
import Link from "next/link";

import { MailCheckIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ResendConfirmationForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Revisa tu correo",
};

/**
 * Después de registrarse.
 *
 * Desde la revisión del 2026-09-25 tiene salida: si el correo no llega, se
 * puede pedir otro aquí mismo en vez de tener que registrarse de nuevo.
 */
export default async function RevisaTuCorreoPage(
  props: PageProps<"/revisa-tu-correo">,
) {
  const searchParams = await props.searchParams;
  const email = Array.isArray(searchParams.email)
    ? searchParams.email[0]
    : searchParams.email;

  return (
    <Pantalla>
      <Card>
        <CardHeader>
          <span className="marca-mancha mb-2 flex size-14 items-center justify-center">
            <MailCheckIcon className="size-6 text-marca-tinta" aria-hidden />
          </span>
          <CardTitle className="text-2xl font-black">
            Revisa tu correo
          </CardTitle>
          <CardDescription className="text-base">
            {email ? (
              <>
                Si{" "}
                <span className="font-semibold text-foreground">{email}</span>{" "}
                no tenía cuenta, te enviamos un enlace para confirmarla.
              </>
            ) : (
              "Te enviamos un enlace para confirmar tu cuenta."
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5">
          <p className="text-sm text-muted-foreground">
            Ábrelo para terminar de crear tu cuenta. Si no lo encuentras en unos
            minutos, revisa la carpeta de correo no deseado o pide otro aquí:
          </p>

          <ResendConfirmationForm email={email} />

          <p className="text-center text-sm text-muted-foreground">
            ¿Ya la confirmaste?{" "}
            <Link
              href="/login"
              className="font-semibold text-foreground underline underline-offset-4"
            >
              Inicia sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
