import type { Metadata } from "next";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { requireUser, UpdatePasswordForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Cambiar contraseña",
};

export default async function ActualizarClavePage() {
  await requireUser("/actualizar-clave");

  return (
    <Pantalla className="mx-auto w-full max-w-md px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
          <CardDescription>
            Elige una contraseña nueva para tu cuenta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UpdatePasswordForm />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
