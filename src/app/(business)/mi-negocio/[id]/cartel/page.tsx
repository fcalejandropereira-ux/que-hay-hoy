import type { Metadata } from "next";
import Link from "next/link";

import { ArrowLeftIcon, DownloadIcon, TriangleAlertIcon } from "lucide-react";

import { Logo, Wordmark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Pantalla } from "@/components/layout/pantalla";
import { requireMyBusiness } from "@/features/businesses";
import { PrintButton } from "@/features/businesses/components/print-button";
import { qrSvg } from "@/features/businesses/qr";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Cartel con código QR",
};

/**
 * El cartel del negocio: su nombre y un código QR que lleva a su perfil,
 * listo para imprimir y pegar en el mostrador, la puerta o la mesa.
 *
 * Es la manera más barata de que los clientes que ya pasan por la tienda
 * lleguen a la plataforma, y de que el negocio los vuelva a ver en su
 * audiencia. Se imprime con el diálogo normal del navegador (que también
 * guarda en PDF), y el código se descarga suelto para ponerlo en un menú o un
 * volante. Ver ADR 0028.
 *
 * El enlace del código es el del sitio en producción (`NEXT_PUBLIC_SITE_URL`),
 * no el de la página desde la que se imprime: un cartel impreso tiene que
 * seguir funcionando aunque se imprima desde una vista previa.
 */
export default async function CartelPage(
  props: PageProps<"/mi-negocio/[id]/cartel">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);

  const url = `${env.siteUrl}/negocios/${business.slug}`;
  const svg = qrSvg(url, `Código QR del perfil de ${business.name}`);
  const descarga = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const direccionVisible = url.replace(/^https?:\/\//, "");

  return (
    <Pantalla className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 print:m-0 print:max-w-none print:p-0">
      {/* Una hoja entera y sin márgenes del navegador: el cartel ya trae los
          suyos. */}
      <style>{`@page { size: A4 portrait; margin: 0; }`}</style>

      <div data-no-imprimir>
        <Link
          href={`/mi-negocio/${business.id}`}
          className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          Panel del negocio
        </Link>

        <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
          Tu cartel con código QR
        </h1>
        <p className="mt-2 max-w-2xl text-lg text-pretty text-muted-foreground">
          Imprímelo y ponlo donde lo vean tus clientes: el mostrador, la puerta,
          las mesas. Al escanearlo llegan a tu perfil, con tus promociones de
          hoy y tu WhatsApp.
        </p>

        {business.status !== "approved" && (
          <p className="mt-5 flex max-w-2xl gap-3 rounded-2xl border border-primary/50 bg-accent p-4 text-sm">
            <TriangleAlertIcon
              className="mt-0.5 size-4 shrink-0 text-marca-brasa"
              aria-hidden
            />
            Tu negocio todavía está en revisión. El código ya está listo, pero
            quien lo escanee verá «no encontrado» hasta que lo aprobemos.
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          <PrintButton />
          <Button asChild variant="outline" size="lg">
            <a href={descarga} download={`qr-${business.slug}.svg`}>
              <DownloadIcon aria-hidden />
              Descargar solo el código
            </a>
          </Button>
        </div>
      </div>

      {/* --- El cartel ------------------------------------------------------
          Proporción de un A4. `print-color-adjust` obliga a imprimir el
          fondo ámbar: los navegadores se lo saltan por defecto para ahorrar
          tinta. */}
      <article
        aria-label={`Cartel de ${business.name}`}
        className="marca-grano mx-auto mt-10 flex w-full max-w-[34rem] flex-col items-center overflow-hidden rounded-[2rem] bg-primary p-[7%] text-center text-primary-foreground shadow-2xl shadow-marca-tinta/20 [print-color-adjust:exact] sm:aspect-[210/297] print:mt-0 print:h-[297mm] print:w-[210mm] print:max-w-none print:rounded-none print:shadow-none"
      >
        <div className="flex items-center gap-2.5">
          <Logo size="sm" decorative className="h-11 w-auto print:h-20" />
          <Wordmark className="text-xl print:text-4xl" />
        </div>

        <p className="sello mt-[8%] opacity-80 print:text-lg">
          Encuéntranos en
        </p>
        <p className="mt-2 font-display text-[clamp(2rem,7vw,3.25rem)] leading-[0.98] font-black text-balance print:text-[3.6rem]">
          {business.name}
        </p>

        <div
          className="mt-[7%] w-[62%] rounded-[1.5rem] border-[3px] border-marca-tinta bg-background p-[3%] shadow-[6px_7px_0_var(--marca-tinta)] print:w-[66%] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          // El SVG lo genera `qrSvg` a partir de la URL del propio negocio:
          // no hay texto de nadie dentro que pudiera inyectar nada.
          dangerouslySetInnerHTML={{ __html: svg }}
        />

        <p className="mt-[7%] max-w-[80%] text-lg leading-snug font-semibold text-pretty print:text-2xl">
          Escanea y mira nuestras promociones de hoy, el horario y cómo
          escribirnos.
        </p>

        <p className="mt-auto pt-4 font-mono text-xs break-all opacity-70 print:text-sm">
          {direccionVisible}
        </p>
      </article>
    </Pantalla>
  );
}
