import Link from "next/link";

import { ShieldIcon } from "lucide-react";

import { SiteShell } from "@/components/layout/site-shell";
import { requireAdmin } from "@/features/moderation";

/**
 * Área de administración de la plataforma.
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
  { href: "/admin/errores", label: "Errores" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <SiteShell>
      <div className="dark border-b border-border bg-background text-foreground">
        <nav className="mx-auto flex w-full max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm sm:px-6">
          <span className="mr-2 flex shrink-0 items-center gap-1.5 font-semibold text-marca-ambar">
            <ShieldIcon className="size-4" aria-hidden />
            Administración
          </span>
          {SECCIONES.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              className="rounded-full px-3 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {seccion.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </SiteShell>
  );
}
