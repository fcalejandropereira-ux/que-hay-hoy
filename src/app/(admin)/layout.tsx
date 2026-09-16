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

      <div className="border-b border-border bg-secondary">
        <nav className="mx-auto flex w-full max-w-4xl gap-1 overflow-x-auto px-1 py-2 text-sm sm:px-3">
          {SECCIONES.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              className="rounded-4xl px-3 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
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
