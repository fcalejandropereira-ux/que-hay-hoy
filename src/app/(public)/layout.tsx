import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/**
 * Layout del área pública: todo lo que un visitante puede ver sin sesión
 * (landing, explorar, negocios, ofertas...).
 *
 * Los futuros grupos de rutas — (auth), (app), (business), (admin) — tendrán
 * su propio layout y su propia navegación. Ver `docs/ARCHITECTURE.md`.
 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
