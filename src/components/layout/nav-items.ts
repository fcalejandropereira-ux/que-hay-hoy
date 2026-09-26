/**
 * Las secciones de la navegación principal, compartidas por la cabecera del
 * ordenador y la barra de abajo del móvil, para que las dos digan lo mismo.
 *
 * `activa` decide si una ruta pertenece a la sección: una categoría es parte
 * de «Negocios», y el panel del negocio es parte de «Cuenta».
 */
export type Seccion = "inicio" | "hoy" | "buscar" | "negocios" | "cuenta";

export function seccionDe(pathname: string): Seccion | null {
  if (pathname === "/") return "inicio";
  if (pathname.startsWith("/hoy")) return "hoy";
  if (pathname.startsWith("/buscar")) return "buscar";
  if (pathname.startsWith("/negocios") || pathname.startsWith("/categorias")) {
    return "negocios";
  }
  if (
    pathname.startsWith("/perfil") ||
    pathname.startsWith("/mi-negocio") ||
    pathname.startsWith("/actualizar-clave") ||
    pathname.startsWith("/onboarding")
  ) {
    return "cuenta";
  }
  return null;
}
