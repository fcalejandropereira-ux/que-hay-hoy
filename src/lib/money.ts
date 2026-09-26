/**
 * Importes escritos a mano, como los escribe la gente.
 *
 * Un campo `type="number"` rechaza en silencio `$15` y, según el idioma del
 * teléfono, también `15,50`: el navegador manda el campo vacío y el precio
 * desaparece sin aviso. Por eso los importes se piden como texto y se limpian
 * aquí, con la misma función en el navegador y en el servidor.
 *
 * Acepta `15`, `15.5`, `15,50`, `$15`, `$ 1,500.00` y `1.500,00`. En El
 * Salvador el decimal es el punto, pero una coma con uno o dos dígitos detrás
 * solo puede ser un decimal.
 */
export function normalizarImporte(texto: string): string {
  let limpio = texto.replace(/US\$|USD|\$|\s/gi, "");

  const comas = (limpio.match(/,/g) ?? []).length;
  const puntos = (limpio.match(/\./g) ?? []).length;

  if (comas > 0 && puntos > 0) {
    // El último separador es el decimal: `1,500.00` o `1.500,00`.
    const decimalEsComa = limpio.lastIndexOf(",") > limpio.lastIndexOf(".");
    limpio = decimalEsComa
      ? limpio.replace(/\./g, "").replace(",", ".")
      : limpio.replace(/,/g, "");
  } else if (comas === 1 && /,\d{1,2}$/.test(limpio)) {
    limpio = limpio.replace(",", ".");
  } else {
    limpio = limpio.replace(/,/g, "");
  }

  return limpio;
}

/** El importe como número, o `null` si está vacío o no se entiende. */
export function leerImporte(texto: string): number | null {
  const limpio = normalizarImporte(texto);
  if (limpio === "" || !/^\d+(\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
}

/**
 * Para los esquemas de Zod: deja el texto listo para `z.coerce.number()`.
 * Vacío pasa a `undefined` (sin precio, no cero); lo que no se entiende se
 * deja tal cual para que la validación dé su mensaje.
 */
export function prepararImporte(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  if (valor.trim() === "") return undefined;
  return normalizarImporte(valor);
}
