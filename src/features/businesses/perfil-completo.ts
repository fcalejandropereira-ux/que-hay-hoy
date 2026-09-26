import type { BusinessWithCategory } from "./types";

/**
 * «Completa tu perfil»: lo que le falta a un negocio para que la gente lo
 * encuentre y lo elija.
 *
 * Cada paso dice **por qué** importa en lo que gana el negocio, no en lo que
 * pide el formulario: «sin horario no sales en Abierto ahora» se entiende;
 * «el campo horario está vacío», no. Y cada uno lleva a la pantalla donde se
 * arregla, a un toque.
 *
 * Se calcula con lo que el panel ya tiene cargado. Ningún paso es
 * obligatorio: un negocio sin portada sigue funcionando, solo que peor.
 */
export type PasoPerfil = {
  clave: string;
  hecho: boolean;
  titulo: string;
  porque: string;
  href: string;
};

export function pasosDelPerfil(
  business: Pick<
    BusinessWithCategory,
    | "id"
    | "logo_url"
    | "cover_url"
    | "description"
    | "whatsapp"
    | "phone"
    | "latitude"
    | "longitude"
    | "hours"
  >,
  uso: { productos: number; vigentes: number },
): PasoPerfil[] {
  const base = `/mi-negocio/${business.id}`;

  return [
    {
      clave: "logo",
      hecho: Boolean(business.logo_url),
      titulo: "Sube tu logo",
      porque: "Es lo que se ve en cada tarjeta y junto a cada publicación.",
      href: `${base}/editar`,
    },
    {
      clave: "portada",
      hecho: Boolean(business.cover_url),
      titulo: "Pon una foto de portada",
      porque: "Es la primera impresión de tu perfil.",
      href: `${base}/editar`,
    },
    {
      clave: "descripcion",
      hecho: Boolean(business.description?.trim()),
      titulo: "Cuenta qué ofreces",
      porque: "Dos líneas bastan para que te elijan frente a otro.",
      href: `${base}/editar`,
    },
    {
      clave: "contacto",
      hecho: Boolean(business.whatsapp || business.phone),
      titulo: "Añade tu WhatsApp",
      porque: "Es el botón que más se pulsa de un perfil.",
      href: `${base}/editar`,
    },
    {
      clave: "horario",
      hecho: (business.hours?.length ?? 0) > 0,
      titulo: "Publica tu horario",
      porque: "Sin él no puedes salir en «Abierto ahora».",
      href: `${base}/horarios`,
    },
    {
      clave: "ubicacion",
      hecho: business.latitude !== null && business.longitude !== null,
      titulo: "Marca tu ubicación",
      porque: "Para aparecer a quien busca «Cerca de mí».",
      href: `${base}/editar`,
    },
    {
      clave: "catalogo",
      hecho: uso.productos > 0,
      titulo: "Añade tu primer producto",
      porque: "Lo que vendes, con su foto y su precio.",
      href: `${base}/productos/nuevo`,
    },
    {
      clave: "publicacion",
      hecho: uso.vigentes > 0,
      titulo: "Publica algo para hoy",
      porque: "Lo vigente sale en la portada y en su categoría.",
      href: `${base}/publicaciones/nuevo`,
    },
  ];
}
