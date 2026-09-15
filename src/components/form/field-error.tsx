/**
 * Mensaje de error de un campo. No renderiza nada si el campo es válido.
 *
 * El `id` permite enlazarlo con el input mediante `aria-describedby`, para que
 * los lectores de pantalla anuncien el error junto al campo.
 */
export function FieldError({
  id,
  errors,
}: {
  id: string;
  errors?: string[] | undefined;
}) {
  if (!errors || errors.length === 0) return null;

  return (
    <p id={id} className="text-sm text-destructive">
      {errors[0]}
    </p>
  );
}
