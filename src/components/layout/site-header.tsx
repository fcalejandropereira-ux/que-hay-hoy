import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { isPlatformAdmin } from "@/features/moderation";
import { getCurrentProfile } from "@/features/profiles";

/**
 * Cabecera del sitio. Lee la sesión en el servidor, así que el estado de
 * autenticación llega ya resuelto en el HTML: no hay parpadeo entre
 * "iniciar sesión" y el menú de usuario.
 */
export async function SiteHeader() {
  // Las dos lecturas son independientes y las dos están cacheadas por
  // petición, así que van a la vez en lugar de una detrás de otra.
  const [profile, esAdmin] = await Promise.all([
    getCurrentProfile(),
    isPlatformAdmin(),
  ]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <Link href="/" className="truncate font-semibold tracking-tight">
            {siteConfig.name}
          </Link>

          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="/hoy" className="font-medium hover:text-foreground">
              Hoy
            </Link>
            <Link href="/negocios" className="hover:text-foreground">
              Negocios
            </Link>
            <Link href="/categorias" className="hover:text-foreground">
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
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/registro">Crear cuenta</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
