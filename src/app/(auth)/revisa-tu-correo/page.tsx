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

export const metadata: Metadata = {
  title: "Revisa tu correo",
};

export default async function RevisaTuCorreoPage(
  props: PageProps<"/revisa-tu-correo">,
) {
  const searchParams = await props.searchParams;
  const email = Array.isArray(searchParams.email)
    ? searchParams.email[0]
    : searchParams.email;

  return (
    <Card>
      <CardHeader>
        <MailCheckIcon className="size-6 text-muted-foreground" aria-hidden />
        <CardTitle>Revisa tu correo</CardTitle>
        <CardDescription>
          {email
            ? `Si ${email} no tenía cuenta, te enviamos un enlace para confirmarla.`
            : "Te enviamos un enlace para confirmar tu cuenta."}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <p className="text-sm text-muted-foreground">
          Abre el enlace desde este mismo dispositivo para terminar de crear tu
          cuenta. Si no lo encuentras, revisa la carpeta de correo no deseado.
        </p>

        <p className="text-center text-sm text-muted-foreground">
          <Link
            href="/login"
            className="text-foreground underline underline-offset-4"
          >
            Volver a iniciar sesión
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
