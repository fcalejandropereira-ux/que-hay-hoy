import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { getCurrentUser, SignOutButton } from "@/features/auth";
import {
  requireOnboardedProfile,
  updateProfileAction,
} from "@/features/profiles";
import { ProfileForm } from "@/features/profiles";

export const metadata: Metadata = {
  title: "Mi perfil",
};

export default async function PerfilPage() {
  const profile = await requireOnboardedProfile("/perfil");
  const user = await getCurrentUser();

  return (
    <Pantalla className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
          Mi perfil
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Así te verán los negocios cuando interactúes con ellos.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos públicos</CardTitle>
          <CardDescription>Tu nombre, foto y descripción.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={updateProfileAction}
            profile={profile}
            submitLabel="Guardar cambios"
            pendingLabel="Guardando..."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cuenta</CardTitle>
          <CardDescription>{user?.email}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Link
            href="/actualizar-clave"
            className="text-sm underline underline-offset-4"
          >
            Cambiar contraseña
          </Link>
          <div className="ml-auto">
            <SignOutButton />
          </div>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
