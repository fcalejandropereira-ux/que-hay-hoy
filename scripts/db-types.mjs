/**
 * Regenera `src/types/database.ts` desde el esquema de Supabase.
 *
 * Existe este script en vez de una sola línea en package.json por una razón
 * concreta: `supabase gen types ... > src/types/database.ts` vacía el archivo
 * ANTES de ejecutar el comando. Si la CLI no está instalada o falla, el
 * resultado es un archivo generado de cero bytes y un typecheck lleno de
 * errores que no tienen nada que ver con el cambio que se estaba haciendo.
 *
 * Aquí la salida se captura en memoria y solo se escribe si el comando
 * terminó bien y el contenido se parece a lo que debe ser.
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const PROJECT_ID = "yppodpymouneydmuqxtx";
const DESTINO = "src/types/database.ts";

const resultado = spawnSync(
  "npx",
  [
    "-y",
    "supabase@latest",
    "gen",
    "types",
    "typescript",
    "--project-id",
    PROJECT_ID,
    "--schema",
    "public",
  ],
  { encoding: "utf8", shell: process.platform === "win32" },
);

if (resultado.status !== 0) {
  console.error(
    resultado.stderr ||
      resultado.error?.message ||
      "fallo al generar los tipos",
  );
  console.error(`\n${DESTINO} no se ha tocado.`);
  process.exit(1);
}

const tipos = resultado.stdout;

if (!tipos.includes("export type Database")) {
  console.error("La salida no parece un archivo de tipos. No se escribe nada.");
  process.exit(1);
}

writeFileSync(DESTINO, tipos);
console.log(`${DESTINO} regenerado (${tipos.length} caracteres).`);
console.log("Recuerda pasar prettier: npx prettier --write " + DESTINO);
