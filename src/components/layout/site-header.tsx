import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { Logo, Wordmark } from "@/components/brand/logo";
import { CabeceraViva } from "@/components/layout/cabecera-viva";
import { HeaderNav } from "@/components/layout/header-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/features/profiles/types";

/**
 * Cabecera del sitio. Recibe la sesión ya resuelta en el servidor (la lee
 * `SiteShell`), así que el estado de autenticación llega en el HTML: no hay
 * parpadeo entre «Soy un negocio» y el menú de usuario.
 *
 * **En el móvil** es la barra de una aplicación: el logo en las pantallas de
 * primer nivel y una flecha para volver en las de detalle, el título que se
 * pliega al bajar (`CabeceraViva`) y, a la derecha, la cuenta o «Soy un
 * negocio». La navegación está en la barra de abajo, donde llega el pulgar.
 *
 * **En el ordenador** lleva las secciones y el buscador a la vista.
 *
 * Al bajar, el papel se vuelve translúcido y aparece el filo de abajo; lo
 * hace el navegador con una animación ligada al scroll (`cabecera-sube`, ver
 * `globals.css`), sin escuchar nada en JavaScript. No se mueve al cambiar de
 * pantalla (`view-transition-name: cabecera`).
 */
export function SiteHeader({
  profile,
  esAdmin,
}: {
  profile: Pick<Profile, "display_name" | "avatar_url"> | null;
  esAdmin: boolean;
}) {
  const marca = (
    <Link
      href="/"
      className="pulsable flex min-w-0 shrink-0 items-center gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Logo size="sm" decorative priority className="h-9 w-auto" />
      {/* Entre tableta y ordenador no caben el nombre y la navegación, ni
          en un móvil muy estrecho el nombre y «Soy un negocio»: el logo ya
          dice el nombre, y el texto sigue ahí para los lectores de pantalla
          y los buscadores. */}
      <Wordmark className="text-[1.05rem] max-[340px]:sr-only md:max-lg:sr-only" />
    </Link>
  );

  return (
    <header
      data-no-imprimir
      data-cabecera
      style={{ viewTransitionName: "cabecera" }}
      className="cabecera sticky top-0 z-40"
    >
      {/* --- Móvil --------------------------------------------------------- */}
      <div className="flex h-14 items-center gap-2 px-4 md:hidden">
        <CabeceraViva logo={marca} />

        <div className="flex shrink-0 items-center gap-1">
          {profile ? (
            <UserMenu profile={profile} isAdmin={esAdmin} />
          ) : (
            // Para ver lo que hay no hace falta cuenta: la cuenta es para
            // quien tiene un negocio, y este botón lo dice. No hay «Entrar»
            // ni aquí ni en la barra de abajo (ADR 0038).
            <Link
              href="/para-negocios"
              className="pulsable inline-flex h-9 items-center rounded-full border border-foreground/15 bg-card px-3.5 text-[0.8rem] font-extrabold whitespace-nowrap"
            >
              Soy un negocio
            </Link>
          )}
        </div>
      </div>

      {/* --- Ordenador ----------------------------------------------------- */}
      <div className="mx-auto hidden h-16 w-full max-w-6xl items-center gap-4 px-6 md:flex lg:gap-6">
        {marca}

        <HeaderNav />

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* El buscador: un botón redondo hasta que hay sitio para la
              pastilla con su texto. */}
          <Link
            href="/buscar"
            aria-label="Buscar"
            className="pulsable flex size-10 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-card text-sm text-muted-foreground transition-colors hover:border-foreground/30 xl:w-60 xl:justify-start xl:px-4"
          >
            <SearchIcon className="size-4 shrink-0" aria-hidden />
            <span aria-hidden className="hidden xl:inline">
              Buscar en San Miguel
            </span>
          </Link>

          {profile ? (
            <UserMenu profile={profile} isAdmin={esAdmin} />
          ) : (
            // Solo «Soy un negocio»: un «Entrar» al lado llevaba al mismo
            // sitio y le hacía creer al visitante que necesitaba una cuenta
            // (ADR 0038). El dueño que ya la tiene entra desde
            // /para-negocios.
            <Button asChild className="rounded-full">
              <Link href="/para-negocios">Soy un negocio</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
