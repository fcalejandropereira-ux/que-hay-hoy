import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";

import { z } from "zod";

import { siteConfig } from "@/config/site";
import {
  POST_TYPE_LABEL,
  diasDeLaSemana,
  getPublicPost,
  horaDe,
  proximaOcurrencia,
  type FeedPost,
} from "@/features/posts";
import { discountBadge } from "@/features/promotions/utils";
import { formatDayLabel, formatWeekdayDay } from "@/lib/datetime";

/**
 * El cartel de una publicación: la imagen de su vista previa cuando el
 * negocio no subió foto (ADR 0040).
 *
 * En San Miguel una promoción viaja por WhatsApp, y la vista previa del
 * enlace es lo único que se ve antes de abrirlo. Con foto, la foto es el
 * anuncio. Sin foto salía el logo del negocio —o el de la casa—, que no dice
 * ni qué es ni cuándo: aquí sale un boleto como los de «Solo hoy», con el
 * día y la hora en el talón, el título en grande y quién lo publica.
 *
 * Todo lo que dice es **absoluto** («Sábado, 14 nov», «Cada martes»), nunca
 * «hoy» ni «empieza en 34 min»: WhatsApp guarda la vista previa y la sigue
 * enseñando días después.
 *
 * Vive fuera de `/api/` a propósito: `robots.txt` cierra `/api/`, y quien
 * pide la imagen de una vista previa (Facebook, por ejemplo) lo respeta.
 *
 * Lee con `getPublicPost`, las mismas condiciones que la página: un
 * borrador, algo retirado o ya terminado es un 404. Y si algo falla al
 * dibujar, manda a la imagen de la marca: una vista previa sin imagen es
 * peor que una genérica.
 */

// Las letras y el logo no dependen de la petición: se leen una vez, al
// cargar el módulo (así lo pide `ImageResponse`). Si un archivo faltara en
// el despliegue, el cartel sale con la letra de fábrica en vez de fallar;
// `outputFileTracingIncludes`, en `next.config.ts`, es quien los incluye.
const negra = readFile(
  join(process.cwd(), "assets/fonts/nunito-900.ttf"),
).catch(() => null);
const gruesa = readFile(
  join(process.cwd(), "assets/fonts/nunito-700.ttf"),
).catch(() => null);
const logo = readFile(join(process.cwd(), "public/marca/logo.svg"))
  .then((svg) => `data:image/svg+xml;base64,${svg.toString("base64")}`)
  .catch(() => null);

const ANCHO = 1200;
const ALTO = 630;

// Las semillas de la marca (`globals.css`). Aquí no hay CSS que heredar.
const AMBAR = "#fbae01";
const TINTA = "#0d0c0a";
const PAPEL = "#fffdf8";
const PARED = "#f7f2e8";
const APAGADO = "#6a604f";

export async function GET(
  request: Request,
  ctx: RouteContext<"/negocios/[slug]/[id]/cartel">,
) {
  const { id } = await ctx.params;

  const post = z.uuid().safeParse(id).success ? await getPublicPost(id) : null;
  if (!post?.business) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const [fuenteNegra, fuenteGruesa, marca] = await Promise.all([
      negra,
      gruesa,
      logo,
    ]);

    return new ImageResponse(<Cartel post={post} logo={marca} />, {
      width: ANCHO,
      height: ALTO,
      fonts: [
        ...(fuenteGruesa
          ? [
              {
                name: "Nunito",
                data: fuenteGruesa,
                weight: 700 as const,
                style: "normal" as const,
              },
            ]
          : []),
        ...(fuenteNegra
          ? [
              {
                name: "Nunito",
                data: fuenteNegra,
                weight: 900 as const,
                style: "normal" as const,
              },
            ]
          : []),
      ],
      headers: {
        // Una hora en la red de Vercel y diez minutos en el navegador: el
        // negocio puede cambiar el título, y lo retirado deja de servirse
        // pronto. Sin esto, `ImageResponse` la marcaría inmutable un año.
        "Cache-Control": "public, max-age=600, s-maxage=3600",
      },
    });
  } catch (error) {
    console.error("No se pudo dibujar el cartel de una publicación", error);
    return NextResponse.redirect(new URL(siteConfig.ogImage, request.url), 302);
  }
}

/** Lo que va en el talón: una línea pequeña arriba y una cifra grande. */
function talonDe(post: FeedPost): {
  arriba: string;
  grande: string;
  abajo?: string;
} {
  const ocurrencia = proximaOcurrencia(post);

  if (ocurrencia) {
    const arriba =
      post.schedule === "weekly" && post.weekdays
        ? diasDeLaSemana(post.weekdays)
        : formatWeekdayDay(ocurrencia.dia);

    if (ocurrencia.todoElDia) {
      return { arriba, grande: "Todo", abajo: "el día" };
    }

    const hora = horaDe(ocurrencia.inicio);
    const espacio = hora.indexOf(" ");
    return {
      arriba,
      grande: hora.slice(0, espacio),
      abajo: hora.slice(espacio + 1),
    };
  }

  // Lo que dura varios días: hasta cuándo, si lo dice.
  if (post.ends_at) {
    return {
      arriba: POST_TYPE_LABEL[post.type],
      grande: formatDayLabel(
        // El día de la ciudad en que termina, no el de UTC.
        new Date(
          Date.parse(post.ends_at) + siteConfig.city.utcOffsetMinutes * 60_000,
        )
          .toISOString()
          .slice(0, 10),
      ),
      abajo: "último día",
    };
  }

  // Ni día ni final: lo que es, y dónde.
  return { arriba: siteConfig.city.name, grande: POST_TYPE_LABEL[post.type] };
}

/**
 * El cuerpo de la cifra del talón: una hora de cuatro signos («6:00») va a
 * todo lo ancho; «12:30» o «18 nov», algo menos; y una palabra («Novedad»,
 * «Producto destacado»), en pequeño y en las líneas que necesite.
 */
function cuerpoDelTalon(largo: number): number {
  if (largo <= 4) return 122;
  if (largo <= 6) return 92;
  return 46;
}

function recortar(texto: string, maximo: number): string {
  const limpio = texto.trim().replace(/\s+/g, " ");
  return limpio.length <= maximo
    ? limpio
    : `${limpio.slice(0, maximo - 1).trimEnd()}…`;
}

/** El cuerpo de la letra del título, según lo largo que sea. */
function cuerpoDelTitulo(largo: number): number {
  if (largo <= 18) return 96;
  if (largo <= 34) return 80;
  if (largo <= 52) return 66;
  return 54;
}

function Cartel({ post, logo }: { post: FeedPost; logo: string | null }) {
  const titulo = recortar(post.title, 78);
  const negocio = recortar(post.business?.name ?? "", 36);
  const oferta = post.promotion ? discountBadge(post.promotion) : null;
  const talon = talonDe(post);
  const ANCHO_TALON = 330;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 48,
        background: PARED,
        fontFamily: "Nunito",
        color: TINTA,
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          flex: 1,
          borderRadius: 44,
          overflow: "hidden",
          background: PAPEL,
          boxShadow: "0 18px 40px -18px rgba(13, 12, 10, 0.45)",
        }}
      >
        {/* --- El talón: cuándo ------------------------------------------- */}
        <div
          style={{
            width: ANCHO_TALON,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 26px",
            background: AMBAR,
            textAlign: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 27,
              fontWeight: 900,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1.15,
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            {talon.arriba}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 14,
              fontSize: cuerpoDelTalon(talon.grande.length),
              fontWeight: 900,
              letterSpacing: talon.grande.length <= 6 ? "-0.05em" : "-0.02em",
              lineHeight: talon.grande.length <= 6 ? 0.95 : 1.05,
              textAlign: "center",
            }}
          >
            {talon.grande}
          </div>
          {talon.abajo && (
            <div
              style={{
                display: "flex",
                marginTop: 8,
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              {talon.abajo}
            </div>
          )}
        </div>

        {/* --- El cuerpo: qué y quién ------------------------------------- */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "46px 52px 40px 60px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: 34,
                fontWeight: 700,
                color: APAGADO,
              }}
            >
              {negocio}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 12,
                fontSize: cuerpoDelTitulo(titulo.length),
                fontWeight: 900,
                letterSpacing: "-0.03em",
                lineHeight: 1.03,
                // Las líneas, parejas: sin esto la última se queda con una
                // palabra suelta.
                textWrap: "balance",
              }}
            >
              {titulo}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element -- lo dibuja `ImageResponse`, no un navegador
                <img src={logo} width={76} height={78} alt="" />
              )}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  marginLeft: logo ? 16 : 0,
                }}
              >
                <div style={{ display: "flex", fontSize: 30, fontWeight: 900 }}>
                  {siteConfig.name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 24,
                    fontWeight: 700,
                    color: APAGADO,
                  }}
                >
                  {siteConfig.city.name}
                </div>
              </div>
            </div>

            {oferta && (
              <div
                style={{
                  display: "flex",
                  padding: "10px 24px 12px",
                  border: `5px solid ${TINTA}`,
                  borderRadius: 20,
                  background: AMBAR,
                  boxShadow: `6px 7px 0 ${TINTA}`,
                  fontSize: 42,
                  fontWeight: 900,
                  transform: "rotate(-4deg)",
                }}
              >
                {oferta}
              </div>
            )}
          </div>
        </div>

        {/* --- El corte del boleto: dos muescas y la línea de puntos ------- */}
        <div
          style={{
            position: "absolute",
            top: 34,
            bottom: 34,
            left: ANCHO_TALON - 2,
            width: 0,
            borderLeft: "4px dashed rgba(13, 12, 10, 0.28)",
          }}
        />
        {[{ top: -28 }, { bottom: -28 }].map((lado, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: ANCHO_TALON - 28,
              width: 56,
              height: 56,
              borderRadius: 28,
              background: PARED,
              ...lado,
            }}
          />
        ))}
      </div>
    </div>
  );
}
