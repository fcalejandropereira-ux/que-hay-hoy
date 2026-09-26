import { SiteShell } from "@/components/layout/site-shell";
import { requireUser } from "@/features/auth";

/**
 * Área de gestión de negocios.
 *
 * Solo comprueba que haya sesión. Que el usuario pertenezca a un negocio
 * concreto se comprueba en cada pantalla, y de verdad lo garantiza RLS.
 */
export default async function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return <SiteShell>{children}</SiteShell>;
}
