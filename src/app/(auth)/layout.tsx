import Link from "next/link";
import { redirect } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/features/auth";

/**
 * Área de autenticación. Quien ya tiene sesión no tiene nada que hacer aquí,
 * así que se le envía a su perfil.
 */
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (user) {
    redirect("/perfil");
  }

  return (
    // El resplandor ámbar aparece aquí y en la portada, y en ningún otro
    // sitio: las dos son pantallas de puerta, sin contenido que estorbar.
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-14">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex justify-center">
          <Logo size="lg" />
        </Link>
        {children}
      </div>
    </div>
  );
}
