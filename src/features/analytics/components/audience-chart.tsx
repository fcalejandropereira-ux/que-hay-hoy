import { formatDayLabel } from "@/lib/datetime";

import type { AudienceDay } from "../types";

/**
 * Serie diaria de personas, en barras.
 *
 * Son barras de CSS y no una librería de gráficas: un solo valor por día, sin
 * ejes, sin zoom y sin interacción. Traer una dependencia de visualización
 * para esto sería introducir tecnología sin un problema que la justifique.
 *
 * La gráfica es decorativa para un lector de pantalla — `aria-hidden` — y
 * debajo va la misma información en una tabla, que es lo que de verdad se
 * puede leer en voz alta.
 */
export function AudienceChart({ dias }: { dias: AudienceDay[] }) {
  const maximo = Math.max(1, ...dias.map((d) => d.personas));

  return (
    <div className="grid gap-3">
      <div
        className="flex h-32 items-end gap-0.5"
        role="img"
        aria-label={`Personas por día durante los últimos ${dias.length} días.`}
      >
        {dias.map((dia) => (
          <div
            key={dia.dia}
            className="flex-1 rounded-t-sm bg-primary/70"
            style={{
              height: `${Math.max(2, (dia.personas / maximo) * 100)}%`,
            }}
            title={`${formatDayLabel(dia.dia)}: ${dia.personas} ${
              dia.personas === 1 ? "persona" : "personas"
            }`}
            aria-hidden
          />
        ))}
      </div>

      {dias.length > 0 && (
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatDayLabel(dias[0].dia)}</span>
          <span>{formatDayLabel(dias[dias.length - 1].dia)}</span>
        </div>
      )}
    </div>
  );
}
