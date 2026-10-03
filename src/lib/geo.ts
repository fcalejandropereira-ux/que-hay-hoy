/**
 * Utilidades geográficas de la aplicación.
 *
 * El filtro y el orden por cercanía los hace PostGIS en la base de datos, que
 * es quien tiene el índice. Aquí solo queda lo que necesita la interfaz: leer
 * unas coordenadas de la URL y decir "a 450 m".
 */

export type Coordinates = { lat: number; lng: number };

const RADIO_TIERRA_M = 6_371_000;

/**
 * Distancia en metros entre dos puntos, por la fórmula del haversine.
 *
 * PostGIS calcula sobre el elipsoide WGS84 y esto sobre una esfera, así que
 * los dos números no coinciden al milímetro. La diferencia a escala de ciudad
 * está por debajo del 0,5 %: irrelevante para una etiqueta que dice "a 450 m",
 * y la razón de no repetir aquí el cálculo exacto es que el orden de la lista
 * ya lo decidió la base de datos.
 */
export function distanceMeters(from: Coordinates, to: Coordinates): number {
  const radianes = (grados: number) => (grados * Math.PI) / 180;

  const dLat = radianes(to.lat - from.lat);
  const dLng = radianes(to.lng - from.lng);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radianes(from.lat)) *
      Math.cos(radianes(to.lat)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** "a 450 m", "a 1,2 km". Nunca más precisión de la que el dato soporta. */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `a ${Math.round(meters / 10) * 10} m`;
  }

  const km = meters / 1000;
  return `a ${km.toFixed(1).replace(".", ",")} km`;
}

/**
 * Recorta una coordenada a tres decimales, unos 110 metros.
 *
 * La ubicación del visitante viaja en la URL, así que acaba en el historial
 * del navegador y en los registros del servidor. Tres decimales bastan para
 * ordenar por cercanía en una ciudad y no señalan el portal de nadie.
 */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Lee `?lat=&lng=` de la URL. Devuelve null si falta o no es válido. */
export function parseCoordinates(
  lat: string | undefined,
  lng: string | undefined,
): Coordinates | null {
  if (lat === undefined || lng === undefined) return null;

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) return null;
  if (parsedLat < -90 || parsedLat > 90) return null;
  if (parsedLng < -180 || parsedLng > 180) return null;

  return { lat: parsedLat, lng: parsedLng };
}

/**
 * Saca unas coordenadas de lo que alguien pega en el panel: los dos números
 * que enseña Google Maps al mantener pulsado un sitio («13.4833, -88.1833») o
 * la dirección de una página de Google Maps.
 *
 * En una dirección manda el alfiler (`!3d…!4d…`) sobre el centro de la
 * pantalla (`@…,…`): quien comparte un local quiere el local, no el encuadre.
 * Los enlaces cortos (`maps.app.goo.gl`) no traen números y dan null.
 */
export function extraerCoordenadas(texto: string): Coordinates | null {
  const alfiler = texto.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const par = texto.match(/(-?\d{1,2}\.\d+)\s*[,\s]\s*(-?\d{1,3}\.\d+)/);
  const encontrado = alfiler ?? par;

  return encontrado ? parseCoordinates(encontrado[1], encontrado[2]) : null;
}
