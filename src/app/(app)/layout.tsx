import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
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

  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
