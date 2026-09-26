import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignUpForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default function RegistroPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-black">Crea tu cuenta</CardTitle>
        <CardDescription className="text-base">
          Descubre lo que pasa hoy en los negocios de San Miguel.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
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
