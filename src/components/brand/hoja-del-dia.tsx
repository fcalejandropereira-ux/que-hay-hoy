import Link from "next/link";
import { cookies } from "next/headers";

import { cn } from "cn";

import { addDays, cityDate, weekdayOf } from "@/lib/datetime";

import css from "./hoja.module.css";
import { MarcarHoja } from "./marcar-hoja";
import { Reloj } from "./reloj";

/**
 * La hoja del almanaque: la cara de «¿Qué hay hoy?».
 *
 * El taco de calendario que los negocios regalan en diciembre —la farmacia,
 * la ferretería, la panadería— con el día en grande, una hoja por día. Es la
 * respuesta más corta a la pregunta del logo: hoy es jueves 15, son las
 * ocho y veinte, y esto es lo que hay. Debajo de la perforación van las
 * notas del día (`notas`).
 *
 * **La primera vez que se abre la web cada día, la hoja de ayer se arranca**
 * y cae, y queda la de hoy: el gesto de cada mañana con el almanaque de la
 * cocina. La cookie `qhh-hoja` recuerda el último día arrancado, así que el
 * servidor ya sabe si tiene que pintar la hoja de ayer encima: ni parpadea
 * ni se repite al volver a Inicio. Con `prefers-reduced-motion` no se pinta.
 *
 * Es papel: no cambia de noche, y en una cabecera oscura es lo que brilla.
 */
const COOKIE = "qhh-hoja";

const mesFormato = new Intl.DateTimeFormat("es-SV", {
  timeZone: "UTC",
  month: "long",
});

const diaFormato = new Intl.DateTimeFormat("es-SV", {
  timeZone: "UTC",
  weekday: "long",
});

function aFecha(dia: string): Date {
  const [year, month, day] = dia.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export async function HojaDelDia({
  ahora,
  notas,
  href,
  etiqueta,
  forzarArranque = false,
  mini = false,
  className,
}: {
  ahora: Date;
  notas?: React.ReactNode;
  /** Si la hoja es un enlace, a dónde lleva. */
  href?: string;
  /** El texto del enlace para un lector de pantalla. */
  etiqueta?: string;
  /** En desarrollo, para ver el gesto sin esperar a mañana. */
  forzarArranque?: boolean;
  /** La versión pequeña, sin notas. */
  mini?: boolean;
  className?: string;
}) {
  const hoy = cityDate(ahora);
  const ultima = (await cookies()).get(COOKIE)?.value;
  const arrancar = !mini && (forzarArranque || ultima !== hoy);

  const contenido = (
    <>
      <span className={css.carton}>
        <span className={css.mes}>
          {mayuscula(mesFormato.format(aFecha(hoy)))}
        </span>
        <span className={css.anio}>{hoy.slice(0, 4)}</span>
      </span>
      <span aria-hidden className={css.grapas} />
      <span className={cn(css.taco, arrancar && css.arrancando)}>
        <Pagina
          dia={hoy}
          ahora={ahora}
          notas={mini ? undefined : notas}
          hoy
          mini={mini}
        />
        {arrancar && (
          <Pagina
            dia={addDays(hoy, -1)}
            ahora={ahora}
            notas={mini ? undefined : <span aria-hidden>&nbsp;</span>}
            className={css.ayer}
          />
        )}
      </span>
      {arrancar && <MarcarHoja dia={hoy} cookie={COOKIE} />}
    </>
  );

  const clases = cn(css.almanaque, mini && css.mini, className);

  return href ? (
    <Link href={href} aria-label={etiqueta} className={clases}>
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  );
}

function Pagina({
  dia,
  ahora,
  notas,
  hoy = false,
  mini = false,
  className,
}: {
  dia: string;
  ahora: Date;
  notas?: React.ReactNode;
  hoy?: boolean;
  /** Solo el número y el día de la semana, uno encima del otro. */
  mini?: boolean;
  className?: string;
}) {
  const fecha = aFecha(dia);
  const domingo = weekdayOf(dia) === 0;

  return (
    <span
      aria-hidden={hoy ? undefined : true}
      className={cn(
        css.pagina,
        hoy && css.hoy,
        domingo && css.domingo,
        className,
      )}
    >
      <span className={css.numero}>{Number(dia.slice(8))}</span>
      <span className={css.lado}>
        <span className={css.dia}>{mayuscula(diaFormato.format(fecha))}</span>
        {mini ? null : hoy ? (
          <>
            <span className={css.hora}>
              <span aria-hidden className={cn("en-vivo", css.vivo)} />
              <Reloj inicial={ahora.toISOString()} />
            </span>
            <span className={css.ciudad}>San Miguel</span>
          </>
        ) : (
          <span className={css.ciudad}>San Miguel</span>
        )}
      </span>
      {notas !== undefined && (
        <>
          <span aria-hidden className={css.perforacion} />
          <span className={css.notas}>{notas}</span>
        </>
      )}
    </span>
  );
}
