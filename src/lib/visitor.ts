import type { NextRequest, NextResponse } from "next/server";

/**
 * Identidad de visitante para la analítica.
 *
 * Es un uuid aleatorio en una cookie propia. No identifica a ninguna persona:
 * no lleva correo, ni nombre, ni IP, y no se cruza con nada. Existe para una
 * sola cosa — poder contar **personas** en vez de recargas — y sin ella los
 * números que ve un negocio serían el número de veces que alguien pulsó F5.
 *
 * Decisiones que la acompañan:
 *
 * · **httpOnly**: ningún script de la página puede leerla. La analítica se
 *   escribe desde el servidor, así que el navegador no la necesita.
 * · **90 días y sin renovar**: caduca 90 días después de la primera visita,
 *   no 90 días después de la última. Es una ventana dura en vez de un
 *   seguimiento indefinido.
 * · **Sin consentimiento previo**, porque es propia, no identifica y no se
 *   comparte. Si el producto sale de El Salvador (Fase 12) habrá que revisarlo:
 *   en la UE una cookie de analítica sí requiere consentimiento.
 */
export const VISITOR_COOKIE = "qhh_visitante";

const NOVENTA_DIAS_EN_SEGUNDOS = 60 * 60 * 24 * 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Descarta un valor manipulado en vez de mandárselo a Postgres. */
export function parseVisitorId(value: string | undefined): string | null {
  return value && UUID.test(value) ? value : null;
}

/**
 * Devuelve el identificador de visitante, creándolo si no existe.
 *
 * Lo escribe también en `request.cookies` **antes** de que se construya la
 * respuesta: así los Server Components de esta misma petición ya lo ven, y no
 * hace falta esperar a la siguiente navegación para registrar el primer
 * evento.
 */
export function ensureVisitorId(request: NextRequest): {
  visitorId: string;
  esNuevo: boolean;
} {
  const actual = parseVisitorId(request.cookies.get(VISITOR_COOKIE)?.value);

  if (actual) {
    return { visitorId: actual, esNuevo: false };
  }

  const visitorId = crypto.randomUUID();
  request.cookies.set(VISITOR_COOKIE, visitorId);

  return { visitorId, esNuevo: true };
}

/** Fija la cookie en la respuesta. Solo hace falta la primera vez. */
export function setVisitorCookie(
  response: NextResponse,
  visitorId: string,
): void {
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: NOVENTA_DIAS_EN_SEGUNDOS,
  });
}
