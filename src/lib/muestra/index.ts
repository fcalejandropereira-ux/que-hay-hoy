import "server-only";

import { cookies } from "next/headers";

import { COOKIE_MUESTRA } from "./cookie";

/**
 * El modo muestra: la web llena de negocios inventados, **solo en
 * desarrollo**.
 *
 * Existe para diseñar y para enseñar la web a un negocio antes de que haya
 * contenido de verdad. La base de datos no se toca: las consultas públicas
 * añaden estos datos a los suyos mientras la cookie esté puesta. Se enciende
 * con `?muestra=1` en cualquier dirección y se apaga con `?muestra=0` (lo
 * hace el proxy). En producción esta función siempre dice que no, haya
 * cookie o no.
 */
export async function enMuestra(): Promise<boolean> {
  if (process.env.NODE_ENV !== "development") return false;
  return (await cookies()).get(COOKIE_MUESTRA)?.value === "1";
}
