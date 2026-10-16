import Link from "next/link";

import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { isPlatformAdmin } from "@/features/moderation";
import { getCurrentProfile } from "@/features/profiles";
import { enMuestra } from "@/lib/muestra";

/**
 * El marco de las pantallas con navegación: cabecera, contenido, pie y, en
 * el móvil, la barra de abajo.
 *
 * Lo comparten el área pública, la del consumidor y el panel del negocio. La
 * sesión se lee una vez aquí y se reparte: las dos lecturas están cacheadas
 * por petición y van a la vez.
 *
 * El hueco del final existe porque la barra de abajo flota: sin él, el pie
 * quedaría escondido detrás de ella.
 */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [profile, esAdmin, muestra] = await Promise.all([
    getCurrentProfile(),
    isPlatformAdmin(),
    enMuestra(),
  ]);

  return (
    <>
      <SiteHeader profile={profile} esAdmin={esAdmin} />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
      {muestra && <AvisoDeMuestra />}
      <div
        aria-hidden
        data-no-imprimir
        className="h-[calc(5.75rem+env(safe-area-inset-bottom))] bg-marca-tinta md:hidden"
      />
      <BottomNav conSesion={Boolean(profile)} />
    </>
  );
}

/**
 * Solo en desarrollo, con el modo muestra encendido: que nadie confunda los
 * negocios inventados con los de verdad.
 */
function AvisoDeMuestra() {
  return (
    <Link
      href="?muestra=0"
      prefetch={false}
      data-no-imprimir
      className="dark block bg-marca-chispa px-4 py-2 text-center text-xs font-extrabold text-marca-tinta"
    >
      Estás viendo datos de muestra (negocios inventados) · quitar
    </Link>
  );
}
