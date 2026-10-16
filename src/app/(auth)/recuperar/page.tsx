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
import { RequestResetForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

export default function RecuperarPage() {
  return (
    <Pantalla>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-black">
            Recupera tu contraseña
          </CardTitle>
          <CardDescription className="text-base">
            Te enviaremos un enlace para crear una contraseña nueva.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4">
          <RequestResetForm />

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
    </Pantalla>
  );
}
