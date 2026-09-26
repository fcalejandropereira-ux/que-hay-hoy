import { SiteShell } from "@/components/layout/site-shell";
import { requireUser } from "@/features/auth";

/**
 * Área del consumidor autenticado.
 *
 * La comprobación de sesión aquí evita que alguien vea una pantalla vacía,
 * pero no es lo que protege los datos: de eso se encargan las políticas RLS.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return <SiteShell>{children}</SiteShell>;
}
