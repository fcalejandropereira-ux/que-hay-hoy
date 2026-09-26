"use client";

import { useState } from "react";

import { CheckIcon, CopyIcon, TicketIcon } from "lucide-react";

/**
 * El código de una promoción, que se copia con un toque.
 *
 * Quien lo va a usar lo tiene que enseñar en caja o escribir en un chat: un
 * código que obliga a apuntarlo a mano es un código que no se usa.
 */
export function PromoCode({ code }: { code: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(code);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sin portapapeles el código sigue a la vista, que es lo importante.
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="relative z-10 inline-flex items-center gap-2 rounded-xl border-2 border-dashed border-foreground/25 bg-background px-3 py-1.5 text-sm transition-colors hover:border-foreground/50"
      aria-label={`Copiar el código ${code}`}
    >
      <TicketIcon className="size-4 text-marca-brasa" aria-hidden />
      <span className="font-mono font-semibold tracking-wider">{code}</span>
      {copiado ? (
        <CheckIcon className="size-4 text-abierto" aria-hidden />
      ) : (
        <CopyIcon className="size-3.5 text-muted-foreground" aria-hidden />
      )}
      <span className="sr-only" role="status">
        {copiado ? "Código copiado" : ""}
      </span>
    </button>
  );
}
