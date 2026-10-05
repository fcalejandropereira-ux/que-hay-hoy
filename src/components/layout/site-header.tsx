import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { Logo, Wordmark } from "@/components/brand/logo";
import { HeaderNav } from "@/components/layout/header-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/features/profiles/types";

/**
 * Cabecera del sitio. Recibe la sesión ya resuelta en el servidor (la lee
 * `SiteShell`), así que el estado de autenticación llega en el HTML: no hay
 * parpadeo entre «Entrar» y el menú de usuario.
 *
 * En el móvil se queda en lo mínimo —la marca y la cuenta— porque la
 * navegación está en la barra de abajo, donde llega el pulgar. En el
 * ordenador lleva las secciones y el buscador.
 */
export function SiteHeader({
  profile,
  esAdmin,
}: {
  profile: Pick<Profile, "display_name" | "avatar_url"> | null;
  esAdmin: boolean;
}) {
  return (
    <header
      data-no-imprimir
      className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl"
    >
      {/* El filo de la marca. Tres píxeles que firman cada pantalla. */}
      <div
        aria-hidden
        className="h-[3px] bg-gradient-to-r from-marca-chispa via-marca-ambar to-marca-brasa"
      />

      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo size="sm" decorative className="h-9 w-auto" />
          {/* Entre tableta y ordenador no caben el nombre y la navegación, ni
              en un móvil muy estrecho el nombre y «Soy un negocio»: el logo
              ya dice el nombre, y el texto sigue ahí para los lectores de
              pantalla y los buscadores. */}
          <Wordmark className="text-lg max-[359px]:sr-only md:max-lg:sr-only" />
        </Link>

        <div className="ml-4 hidden md:block">
          <HeaderNav />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden rounded-full md:inline-flex"
          >
            <Link href="/buscar" aria-label="Buscar">
              <SearchIcon aria-hidden />
            </Link>
          </Button>

          {profile ? (
            <UserMenu profile={profile} isAdmin={esAdmin} />
          ) : (
            <>
              {/* En el móvil, «Entrar» ya está en la barra de abajo. */}
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="hidden h-9 md:inline-flex"
              >
                <Link href="/login">Entrar</Link>
              </Button>
              {/* Para ver lo que hay no hace falta cuenta: la cuenta es para
                  quien tiene un negocio, y este botón lo dice. También en el
                  móvil, que es donde está casi todo el mundo. */}
              <Button asChild size="sm" className="h-9">
                <Link href="/para-negocios">Soy un negocio</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
