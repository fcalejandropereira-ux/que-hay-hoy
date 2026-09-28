/**
 * Reduce una foto en el navegador antes de subirla.
 *
 * Un envío de formulario tiene techo: Next corta las Server Actions a partir
 * del `bodySizeLimit` (next.config.ts) y Vercel no deja pasar nada de más de
 * 4,5 MB. Una foto hecha con el móvil pesa de 3 a 8 MB, así que sin esto
 * subir la portada del negocio era subir la pantalla de error (pasó el
 * 2026-09-26).
 *
 * Ninguna imagen de la web se muestra a más de ~2000 px, así que se escala al
 * lado máximo que necesita cada campo y se recomprime hasta quedar por debajo
 * de `objetivoBytes`. Si la foto ya es pequeña, se deja tal cual (así un logo
 * PNG con transparencia no cambia).
 *
 * Nunca falla: si el navegador no sabe decodificarla, devuelve el archivo
 * original y la comprobación de tamaño de siempre decide.
 */
export async function reducirImagen(
  archivo: File,
  {
    ladoMaximo,
    objetivoBytes = OBJETIVO_BYTES,
  }: { ladoMaximo: number; objetivoBytes?: number },
): Promise<File> {
  if (!TIPOS_REDUCIBLES.includes(archivo.type)) return archivo;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(archivo);
  } catch {
    return archivo;
  }

  try {
    const escala = Math.min(
      1,
      ladoMaximo / Math.max(bitmap.width, bitmap.height),
    );
    if (escala === 1 && archivo.size <= objetivoBytes) return archivo;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    const contexto = canvas.getContext("2d");
    if (!contexto) return archivo;
    contexto.imageSmoothingQuality = "high";
    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // WebP conserva la transparencia de un PNG y pesa menos que JPEG. Safari
    // antiguo no sabe codificarlo y devuelve PNG en su lugar: entonces JPEG,
    // salvo que el original fuera PNG (JPEG pintaría de negro lo transparente).
    for (const calidad of [0.85, 0.75, 0.6]) {
      let blob = await aBlob(canvas, "image/webp", calidad);
      if (blob?.type !== "image/webp") {
        blob =
          archivo.type === "image/png"
            ? await aBlob(canvas, "image/png")
            : await aBlob(canvas, "image/jpeg", calidad);
      }
      if (!blob) return archivo;

      const ultima = calidad === 0.6 || blob.type === "image/png";
      if (blob.size <= objetivoBytes || ultima) {
        // Si recomprimir no ha ganado nada, mejor el original.
        if (blob.size >= archivo.size) return archivo;
        const extension = blob.type.split("/")[1].replace("jpeg", "jpg");
        const nombre = archivo.name.replace(/\.[^.]*$/, "") || "imagen";
        return new File([blob], `${nombre}.${extension}`, {
          type: blob.type,
          lastModified: Date.now(),
        });
      }
    }
    return archivo;
  } finally {
    bitmap.close();
  }
}

/** Por imagen. Dos en un mismo formulario (logo y portada) caben de sobra. */
const OBJETIVO_BYTES = 1024 * 1024;

const TIPOS_REDUCIBLES = ["image/jpeg", "image/png", "image/webp"];

function aBlob(
  canvas: HTMLCanvasElement,
  tipo: string,
  calidad?: number,
): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, calidad));
}
