import { QrCodeDataType, encode } from "uqr";

/**
 * El código QR del cartel de un negocio, como SVG.
 *
 * `uqr` solo calcula la matriz; el dibujo es nuestro, con los tres ojos
 * redondeados como las curvas del logo. Los puntos de datos se quedan
 * cuadrados y enteros a propósito: redondearlos o separarlos es lo primero
 * que hace fallar a los lectores de móviles baratos.
 *
 * Tres decisiones que no son de gusto:
 *
 * · **Corrección de errores Q (25 %).** Aguanta un cartel arrugado, un
 *   reflejo o una esquina tapada con cinta.
 * · **Margen de cuatro módulos**, el que pide la norma: sin él, un QR pegado
 *   al borde de un papel de color no se lee.
 * · **Tinta sobre blanco, siempre.** Es el único color literal de la
 *   aplicación y no depende del tema: un lector distingue claro y oscuro, y
 *   el ámbar de la marca se lee como claro. Ver ADR 0028.
 */
export function qrSvg(valor: string, etiqueta: string): string {
  const qr = encode(valor, { ecc: "Q", border: 0 });
  const n = qr.size;
  const margen = 4;
  const total = n + margen * 2;

  let datos = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!qr.data[y][x]) continue;
      if (qr.types[y][x] === QrCodeDataType.Position) continue;
      datos += `M${x + margen} ${y + margen}h1v1h-1z`;
    }
  }

  const ojo = (x: number, y: number) =>
    `<rect x="${x + margen + 0.5}" y="${y + margen + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="#0d0c0a" stroke-width="1"/>` +
    `<rect x="${x + margen + 2}" y="${y + margen + 2}" width="3" height="3" rx="0.9" fill="#0d0c0a"/>`;

  const titulo = etiqueta
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" role="img" aria-label="${titulo}" shape-rendering="crispEdges">` +
    `<title>${titulo}</title>` +
    `<rect width="${total}" height="${total}" fill="#ffffff"/>` +
    `<path d="${datos}" fill="#0d0c0a"/>` +
    `<g shape-rendering="geometricPrecision">${ojo(0, 0)}${ojo(n - 7, 0)}${ojo(0, n - 7)}</g>` +
    `</svg>`
  );
}
