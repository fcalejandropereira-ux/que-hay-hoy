/**
 * Genera los recursos de marca a partir del logo original.
 *
 * Se ejecuta a mano cuando cambia el logo (`node scripts/marca.mjs`), no en
 * cada build: los resultados están versionados. Así el despliegue no depende
 * de que `sharp` funcione en el servidor, y el repositorio guarda exactamente
 * lo que se sirve.
 *
 * Fuente: `scripts/marca/logo-original.png`, el archivo tal como lo entregó
 * el cliente. Vive fuera de `public/` a propósito: es material de partida, no
 * algo que el sitio sirva. Si hay un original nuevo, pásalo como argumento y
 * el script lo guardará ahí recortado:
 *
 *     node scripts/marca.mjs "C:/ruta/al/logo-nuevo.png"
 *
 * Ver `docs/decisions/0022-identidad-visual.md`.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const RAIZ = path.resolve(import.meta.dirname, "..");
const ORIGEN =
  process.argv[2] ?? path.join(RAIZ, "scripts/marca/logo-original.png");

/** Los colores del logo, medidos sobre sus píxeles. No inventados. */
const AMBAR = "#fbae01";
const TINTA = "#141210";
const CHISPA = "#f82940";
const BRASA = "#ed5d01";
const PAPEL = "#fdfaf3";

const destinos = [];

async function escribir(relativo, buffer) {
  const salida = path.join(RAIZ, relativo);
  await mkdir(path.dirname(salida), { recursive: true });
  // Se escribe el búfer tal cual: pasarlo otra vez por `sharp().toFile()`
  // lo recodificaría con los ajustes por omisión y tiraría por la borda la
  // paleta y la compresión elegidas más abajo.
  await writeFile(salida, buffer);
  destinos.push([relativo, buffer.length]);
}

// El original trae un margen transparente distinto en cada lado. Recortarlo
// primero es lo que permite centrar el resto con precisión.
const marca = await sharp(ORIGEN).trim({ threshold: 10 }).png().toBuffer();
const { width, height } = await sharp(marca).metadata();

// 1. El original recortado, sin pérdida. No se sirve: es de donde sale todo
//    lo demás, y quedarse sin él obligaría a pedirle otra vez el logo al
//    cliente. Pesa lo que pesa porque el archivo trae ruido de exportación.
await escribir(
  "scripts/marca/logo-original.png",
  await sharp(marca).png({ compressionLevel: 9 }).toBuffer(),
);

// 2. El logo en mapa de bits. La web ya no lo usa —sirve el vector de
//    `public/marca/logo.svg` (ADR 0031)—, pero se sigue generando para lo que
//    no entiende SVG, como un correo, y para no romper un enlace que ya
//    apunte a él. Si cambia el logo, el vector hay que trazarlo otra vez.
await escribir(
  "public/marca/logo.webp",
  await sharp(marca)
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 92 })
    .toBuffer(),
);

// 3. El favicon. Cuadrado con aire alrededor: a 16 px, un logo que toca los
//    bordes se convierte en una mancha.
const ladoIcono = 256;
const aire = 18;
await escribir(
  "src/app/icon.png",
  await sharp({
    create: {
      width: ladoIcono,
      height: ladoIcono,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: await sharp(marca)
          .resize({
            width: ladoIcono - aire * 2,
            height: ladoIcono - aire * 2,
            fit: "inside",
          })
          .toBuffer(),
        gravity: "center",
      },
    ])
    // Arte plano: 64 colores no se distinguen de los miles del original, y
    // el archivo pasa de 80 kB a menos de 10.
    .png({ compressionLevel: 9, palette: true, colours: 64, effort: 10 })
    .toBuffer(),
);

// 4. El icono de iOS. Ahí la transparencia se compone sobre negro, así que
//    lleva el papel detrás en vez de dejarlo al azar.
await escribir(
  "src/app/apple-icon.png",
  await sharp({
    create: { width: 180, height: 180, channels: 4, background: PAPEL },
  })
    .composite([
      {
        input: await sharp(marca)
          .resize({ width: 150, height: 150, fit: "inside" })
          .toBuffer(),
        gravity: "center",
      },
    ])
    .png({ compressionLevel: 9, palette: true })
    .toBuffer(),
);

// 4b. Los iconos de la web instalada (`app/manifest.ts`). Android pide 192 y
//     512. Con el papel detrás, como el de iOS: un icono transparente sale
//     sobre el color que elija cada lanzador. El «maskable» deja el logo
//     dentro del círculo central del 80 %, porque Android lo recorta con la
//     forma que use el teléfono (círculo, gota, cuadrado).
async function iconoSobrePapel(lado, proporcion) {
  const logo = Math.round(lado * proporcion);
  return sharp({
    create: { width: lado, height: lado, channels: 4, background: PAPEL },
  })
    .composite([
      {
        input: await sharp(marca)
          .resize({ width: logo, height: logo, fit: "inside" })
          .toBuffer(),
        gravity: "center",
      },
    ])
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
}

await escribir("public/marca/icono-192.png", await iconoSobrePapel(192, 0.84));
await escribir("public/marca/icono-512.png", await iconoSobrePapel(512, 0.84));
await escribir(
  "public/marca/icono-maskable-512.png",
  await iconoSobrePapel(512, 0.62),
);

// 4c. El logo para la pantalla de acceso de Google (Google Auth Platform →
//     Branding): cuadrado de 120 px, con el papel detrás. Google lo recorta
//     en círculo, así que el logo deja margen. No lo sirve la web: se sube a
//     mano al panel de Google.
await escribir(
  "scripts/marca/logo-google-120.png",
  await iconoSobrePapel(120, 0.74),
);

// 5. La tarjeta que se ve al compartir un enlace. Sin texto añadido: el
//    nombre ya está dentro del logo, y así no depende de qué tipografías
//    tenga instaladas la máquina que ejecute este script.
const OG = { w: 1200, h: 630 };
const logoOg = 360;
const fondo = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${OG.w}" height="${OG.h}">
  <defs>
    <radialGradient id="sol" cx="50%" cy="46%" r="62%">
      <stop offset="0%" stop-color="${AMBAR}" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="${AMBAR}" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="${AMBAR}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="${PAPEL}"/>
  <rect width="100%" height="100%" fill="url(#sol)"/>
  <g stroke-linecap="round" fill="none" opacity="0.9">
    <path d="M905 250 L975 150" stroke="${CHISPA}" stroke-width="30"/>
    <path d="M950 318 L1050 262" stroke="${BRASA}" stroke-width="30"/>
    <path d="M960 400 L1070 415" stroke="${CHISPA}" stroke-width="30"/>
  </g>
  <g stroke-linecap="round" fill="none" opacity="0.55">
    <path d="M232 322 L162 222" stroke="${BRASA}" stroke-width="22"/>
    <path d="M196 392 L96 336" stroke="${CHISPA}" stroke-width="22"/>
  </g>
  <rect y="${OG.h - 14}" width="100%" height="14" fill="${AMBAR}"/>
  <rect y="${OG.h - 14}" width="34%" height="14" fill="${TINTA}"/>
</svg>`);

await escribir(
  "src/app/opengraph-image.png",
  await sharp(fondo)
    .composite([
      {
        input: await sharp(marca)
          .resize({ width: logoOg, height: logoOg, fit: "inside" })
          .toBuffer(),
        gravity: "center",
      },
    ])
    .png({ compressionLevel: 9, palette: true })
    .toBuffer(),
);

console.log(`origen: ${path.relative(RAIZ, ORIGEN)} (${width}x${height})`);
for (const [relativo, bytes] of destinos) {
  console.log(`  ${relativo.padEnd(34)} ${(bytes / 1024).toFixed(1)} kB`);
}
