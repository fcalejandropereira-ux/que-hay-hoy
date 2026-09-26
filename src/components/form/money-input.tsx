"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { leerImporte } from "@/lib/money";
import { cn } from "cn";

/**
 * Campo de importe en dólares: el `$` va dibujado delante y lo que se escribe
 * es solo la cifra.
 *
 * Es texto y no `type="number"` a propósito (ver `lib/money.ts`): admite
 * `15`, `15,50` o `$15`, y al salir del campo lo deja escrito como `15.00`,
 * que es como se verá publicado. `inputMode="decimal"` saca en el móvil el
 * teclado numérico con el separador decimal.
 */
export function MoneyInput({
  defaultValue,
  onValueChange,
  onBlur,
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  defaultValue?: number | string | null;
  /** Cada cambio, como texto; para vistas previas como la del precio tachado. */
  onValueChange?: (texto: string) => void;
}) {
  const [texto, setTexto] = useState(() => {
    if (defaultValue === null || defaultValue === undefined) return "";
    const numero = Number(defaultValue);
    return Number.isFinite(numero) ? numero.toFixed(2) : String(defaultValue);
  });

  function cambiar(valor: string) {
    setTexto(valor);
    onValueChange?.(valor);
  }

  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-semibold text-muted-foreground"
      >
        $
      </span>
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        onChange={(event) => cambiar(event.target.value)}
        onBlur={(event) => {
          const numero = leerImporte(texto);
          if (numero !== null) cambiar(numero.toFixed(2));
          onBlur?.(event);
        }}
        className={cn("pl-7 tabular-nums", className)}
        {...props}
      />
    </div>
  );
}
