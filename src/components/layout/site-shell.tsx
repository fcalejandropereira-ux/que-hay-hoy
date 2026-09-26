import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { isPlatformAdmin } from "@/features/moderation";
import { getCurrentProfile } from "@/features/profiles";

/**
 * El marco de las pantallas con navegación: cabecera, contenido, pie y, en
 * el móvil, la barra de abajo.
 *
 * Lo comparten el área pública, la del consumidor y el panel del negocio. La
 * sesión se lee una vez aquí y se reparte: las dos lecturas están cacheadas
 * por petición y van a la vez.
 *
 * El hueco del final existe porque la barra de abajo es fija: sin él, el pie
 * quedaría escondido detrás de ella.
 */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [profile, esAdmin] = await Promise.all([
    getCurrentProfile(),
    isPlatformAdmin(),
  ]);

  return (
    <>
      <SiteHeader profile={profile} esAdmin={esAdmin} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <div
        aria-hidden
        data-no-imprimir
        className="h-[calc(4.25rem+env(safe-area-inset-bottom))] md:hidden"
      />
      <BottomNav conSesion={Boolean(profile)} />
    </>
  );
}
