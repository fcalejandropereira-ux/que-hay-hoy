import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-20 sm:py-28">
      <div className="flex flex-col items-start gap-6">
        <Badge variant="secondary">
          {siteConfig.city.name}, {siteConfig.city.country}
        </Badge>

        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          {siteConfig.name}
        </h1>

        <p className="max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
          {siteConfig.tagline} Promociones, productos, novedades y eventos de
          los negocios de tu ciudad, en un solo lugar.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/negocios">Explorar negocios</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/mi-negocio/nuevo">Registrar mi negocio</Link>
          </Button>
        </div>
      </div>

      <div className="border-t border-border/60 pt-8">
        <p className="text-sm text-muted-foreground">
          Estamos construyendo la plataforma. Esta pantalla confirma que la
          fundación del proyecto está funcionando; el Home definitivo llegará en
          la fase de descubrimiento.
        </p>
      </div>
    </div>
  );
}
