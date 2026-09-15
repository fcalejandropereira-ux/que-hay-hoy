import Link from "next/link";
import { redirect } from "next/navigation";

import { siteConfig } from "@/config/site";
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
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-8 block text-center text-lg font-semibold tracking-tight"
        >
          {siteConfig.name}
        </Link>
        {children}
      </div>
    </div>
  );
}
