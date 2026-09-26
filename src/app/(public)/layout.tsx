import { SiteShell } from "@/components/layout/site-shell";

/**
 * Layout del área pública: todo lo que un visitante puede ver sin sesión
 * (portada, SOLO HOY, negocios, categorías, buscador).
 *
 * Cada grupo de rutas tiene su propio layout y su propia comprobación de
 * sesión; el marco visual es el mismo. Ver `docs/ARCHITECTURE.md`.
 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}
