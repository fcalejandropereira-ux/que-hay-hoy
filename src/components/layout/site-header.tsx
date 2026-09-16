import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { Chispas, Logo, Wordmark } from "@/components/brand/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { isPlatformAdmin } from "@/features/moderation";
import { getCurrentProfile } from "@/features/profiles";

/**
 * Cabecera del sitio. Lee la sesión en el servidor, así que el estado de
 * autenticación llega ya resuelto en el HTML: no hay parpadeo entre
 * "iniciar sesión" y el menú de usuario.
 *
 * El logo va a la izquierda y «Hoy» es el único enlace destacado: la marca
 * entera se llama «¿Qué hay hoy?» y lo de hoy es lo que la gente viene a ver.
 */
export async function SiteHeader() {
  // Las dos lecturas son independientes y las dos están cacheadas por
  // petición, así que van a la vez en lugar de una detrás de otra.
  const [profile, esAdmin] = await Promise.all([
    getCurrentProfile(),
    isPlatformAdmin(),
  ]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      {/* El filo ámbar. Un detalle de dos píxeles que firma cada pantalla. */}
      <div
        aria-hidden
        className="h-[3px] bg-gradient-to-r from-marca-chispa via-marca-ambar to-marca-brasa"
      />

      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-7">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Logo size="xs" decorative />
            <Wordmark className="hidden sm:inline" />
          </Link>

          <nav className="flex items-center gap-3 text-sm text-muted-foreground sm:gap-5">
            <Link
              href="/hoy"
              className="flex items-center gap-1 font-semibold text-foreground hover:text-marca-brasa"
            >
              <Chispas className="size-3.5" />
              Hoy
            </Link>
            <Link href="/negocios" className="hover:text-foreground">
              Negocios
            </Link>
            {/* Se esconde en pantallas estrechas: con cuatro enlaces y el logo,
                un móvil de 360 px se queda sin sitio. */}
            <Link
              href="/categorias"
              className="hidden hover:text-foreground sm:inline"
            >
              Categorías
            </Link>
            <Link
              href="/buscar"
              className="hover:text-foreground"
              aria-label="Buscar"
            >
              <SearchIcon className="size-4" aria-hidden />
            </Link>
          </nav>
        </div>

        {profile ? (
          <UserMenu profile={profile} isAdmin={esAdmin} />
        ) : (
          // Dos botones no caben en un móvil de 360 px junto al logo y a la
          // navegación, y la cabecera entera acababa más ancha que la pantalla.
          // En pantalla estrecha se queda solo «Entrar»: a registrarse se llega
          // igual desde esa misma pantalla y desde la llamada de la portada.
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/registro">Crear cuenta</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
