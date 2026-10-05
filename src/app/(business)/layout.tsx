import { headers } from "next/headers";

import { SiteShell } from "@/components/layout/site-shell";
import { requireUser } from "@/features/auth";
import { RUTA_PEDIDA } from "@/lib/forms";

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
  // Con la ruta pedida: quien pulsa «Registrar mi negocio» sin cuenta entra
  // o se registra y vuelve al formulario, no a su perfil.
  await requireUser((await headers()).get(RUTA_PEDIDA) ?? "/mi-negocio");

  return <SiteShell>{children}</SiteShell>;
}
