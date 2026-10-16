import { TriangleAlertIcon } from "lucide-react";

import { SectionTitle } from "@/components/brand/section-title";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";

/**
 * El marco de un texto legal: título, fecha y el texto con su tipografía.
 *
 * `borrador` pinta un aviso arriba. Estos textos los escribió quien hizo la
 * web, no un abogado: mientras nadie los haya revisado, lo dicen. Se quita
 * cuando la revisión esté hecha, no antes.
 */
export function DocumentoLegal({
  titulo,
  lead,
  actualizado,
  borrador = false,
  children,
}: {
  titulo: string;
  lead: string;
  /** Fecha de la última versión, ya escrita: «3 de octubre de 2026». */
  actualizado: string;
  borrador?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pantalla className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6 sm:pt-14">
      <SectionTitle as="h1" titulo={titulo} lead={lead} />
      <p className="mt-4 text-sm text-muted-foreground">
        Última actualización: {actualizado}
      </p>

      {borrador && (
        <Alert className="mt-6">
          <TriangleAlertIcon aria-hidden />
          <AlertTitle>Borrador</AlertTitle>
          <AlertDescription>
            Este texto está pendiente de revisión legal y puede cambiar antes de
            la apertura de la web.
          </AlertDescription>
        </Alert>
      )}

      <article className="mt-10 grid gap-4 leading-relaxed text-pretty [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:leading-tight [&_h2]:font-black [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-extrabold [&_li]:pl-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5">
        {children}
      </article>
    </Pantalla>
  );
}

/**
 * Una tabla de dos o tres columnas dentro de un texto legal. Se desplaza de
 * lado en el móvil en vez de empujar la página.
 */
export function TablaLegal({
  columnas,
  filas,
}: {
  columnas: string[];
  filas: React.ReactNode[][];
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna}
                scope="col"
                className="pr-4 pb-2 font-display font-extrabold"
              >
                {columna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i} className="border-t border-border align-top">
              {fila.map((celda, j) => (
                <td key={j} className="py-2.5 pr-4">
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Un dato que falta por decidir. Se ve resaltado a propósito: un hueco
 * discreto en un texto legal acaba publicado sin que nadie lo note.
 */
export function Pendiente({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-marca-ambar/30 px-1 text-foreground">
      [{children}]
    </mark>
  );
}

/** El titular de la web, o el hueco resaltado si aún no está en la configuración. */
export function Titular() {
  return siteConfig.legal.titular ? (
    <strong>{siteConfig.legal.titular}</strong>
  ) : (
    <Pendiente>nombre completo del titular</Pendiente>
  );
}

/** Cómo escribirnos: el WhatsApp de la plataforma y el correo, si lo hay. */
export function Contacto() {
  const { whatsapp } = siteConfig.contact;
  const { correo } = siteConfig.legal;
  // 50377875743 → +503 7787 5743, como se escribe un número en El Salvador.
  const legible = `+${whatsapp.slice(0, 3)} ${whatsapp.slice(3, 7)} ${whatsapp.slice(7)}`;

  return (
    <>
      por WhatsApp al{" "}
      <a
        href={`https://wa.me/${whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {legible}
      </a>{" "}
      o por correo a{" "}
      {correo ? (
        <a href={`mailto:${correo}`}>{correo}</a>
      ) : (
        <Pendiente>correo de contacto</Pendiente>
      )}
    </>
  );
}
