import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { requireAdmin } from "@/features/moderation";

/**
 * Área de administración de la plataforma.
 *
 * El grupo `(admin)` estaba reservado desde la Fase 0 y hasta ahora vacío.
 *
 * `requireAdmin` responde 404 —no 403— a quien no lo es: un 403 confirmaría
 * que la ruta existe. Y esto es presentación, no seguridad: aunque alguien se
 * saltara esta comprobación, no vería nada, porque `content_reports` y
 * `moderation_actions` solo tienen política de lectura para administradores y
 * las funciones `admin_*` vuelven a comprobarlo en su primera línea.
 */
const SECCIONES = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/negocios", label: "Negocios" },
  { href: "/admin/publicaciones", label: "Contenido" },
  { href: "/admin/denuncias", label: "Denuncias" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <>
      <SiteHeader />

      <div className="border-b border-border/60 bg-muted/30">
        <nav className="mx-auto flex w-full max-w-4xl gap-4 overflow-x-auto px-6 py-3 text-sm">
          {SECCIONES.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              className="whitespace-nowrap text-muted-foreground hover:text-foreground"
            >
              {seccion.label}
            </Link>
          ))}
        </nav>
      </div>

      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
