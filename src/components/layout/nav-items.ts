/**
 * Las secciones de la navegación principal, compartidas por la cabecera del
 * ordenador y la barra de abajo del móvil, para que las dos digan lo mismo.
 *
 * `seccionDe` decide si una ruta pertenece a la sección: el panel del
 * negocio es parte de «Cuenta». El último hueco de la barra de abajo depende
 * de la sesión (ADR 0038): «Categorías» para el visitante, que no necesita
 * cuenta, y «Cuenta» para quien ya ha entrado. Con sesión, una categoría es
 * parte de «Negocios»; sin ella, `/login` no marca ninguna pestaña.
 */
export type Seccion =
  "inicio" | "hoy" | "buscar" | "negocios" | "categorias" | "cuenta";

export function seccionDe(
  pathname: string,
  conSesion: boolean,
): Seccion | null {
  if (pathname === "/") return "inicio";
  if (pathname.startsWith("/hoy")) return "hoy";
  if (pathname.startsWith("/buscar")) return "buscar";
  if (pathname.startsWith("/negocios")) return "negocios";
  if (pathname.startsWith("/categorias")) {
    return conSesion ? "negocios" : "categorias";
  }
  if (!conSesion) return null;
  if (
    pathname.startsWith("/perfil") ||
    pathname.startsWith("/mi-negocio") ||
    pathname.startsWith("/actualizar-clave") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/registro")
  ) {
    return "cuenta";
  }
  return null;
}

/**
 * A dónde lleva «volver» en una pantalla de detalle, o null si la pantalla
 * es de primer nivel (las de la barra de abajo), que en vez de flecha llevan
 * el logo.
 *
 * Es el destino de reserva: si se llegó navegando dentro de la web, volver
 * es volver de verdad (`router.back()`), con el scroll donde estaba. Esto es
 * para quien entró directo desde un enlace compartido.
 */
export function volverDesde(pathname: string): string | null {
  const partes = pathname.split("/").filter(Boolean);
  const [raiz, uno, dos] = partes;

  if (raiz === "negocios" && dos) return `/negocios/${uno}`;
  if (raiz === "negocios" && uno) return "/negocios";
  if (raiz === "categorias" && uno) return "/categorias";
  if (raiz === "mi-negocio" && uno && uno !== "nuevo") {
    return partes.length > 2 ? `/mi-negocio/${uno}` : "/mi-negocio";
  }
  if (raiz === "mi-negocio" && uno === "nuevo") return "/mi-negocio";
  if (raiz === "admin" && uno) return "/admin";
  if (
    raiz === "para-negocios" ||
    raiz === "privacidad" ||
    raiz === "terminos"
  ) {
    return "/";
  }
  if (raiz === "actualizar-clave" || raiz === "mi-negocio") return "/perfil";
  return null;
}
