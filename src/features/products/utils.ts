/**
 * El Salvador usa el dólar estadounidense, así que la moneda es implícita.
 * Si algún día hubiera varias, este es el único sitio que habría que tocar.
 */
const formatter = new Intl.NumberFormat("es-SV", {
  style: "currency",
  currency: "USD",
});

export function formatPrice(value: number | null): string | null {
  return value === null ? null : formatter.format(value);
}

/** Porcentaje de descuento, para la etiqueta del precio tachado. */
export function discountPercent(
  price: number | null,
  previousPrice: number | null,
): number | null {
  if (price === null || previousPrice === null || previousPrice <= price) {
    return null;
  }

  return Math.round(((previousPrice - price) / previousPrice) * 100);
}
