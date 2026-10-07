import type { Instrumentation } from "next";

/**
 * Cada error del servidor —al pintar una página, en una Server Action, en un
 * Route Handler o en el proxy— pasa por aquí y se apunta, con aviso por
 * correo si es nuevo (ADR 0036). Los `notFound()` y `redirect()` no son
 * errores y Next no los manda.
 *
 * El import es dinámico y solo en Node: este archivo también se carga en el
 * runtime edge, donde `lib/errores` no tiene nada que hacer.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { reportarError } = await import("@/lib/errores");

  const mensaje = error instanceof Error ? error.message : String(error);
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : null;

  await reportarError({
    origen: "servidor",
    mensaje,
    ruta: request.path,
    detalle: [
      request.method,
      context.routeType,
      context.routePath,
      digest && `digest ${digest}`,
    ]
      .filter(Boolean)
      .join(" · "),
  });
};
