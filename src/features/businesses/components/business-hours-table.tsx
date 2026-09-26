import { cn } from "cn";

import { diaDeHoy } from "../apertura";
import type { BusinessHour } from "../types";
import { WEEKDAYS, formatTime, groupHoursByWeekday } from "../utils";

/**
 * El horario de la semana, con el día de hoy marcado: es la fila que se busca
 * primero y no hay por qué obligar a nadie a saber qué día es.
 */
export function BusinessHoursTable({
  hours,
}: {
  hours: Pick<BusinessHour, "weekday" | "opens_at" | "closes_at">[];
}) {
  if (hours.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Este negocio todavía no ha publicado sus horarios.
      </p>
    );
  }

  const byWeekday = groupHoursByWeekday(hours as BusinessHour[]);
  const hoy = diaDeHoy();

  return (
    <dl className="grid gap-0.5 text-sm">
      {WEEKDAYS.map((day) => {
        const tramos = byWeekday.get(day.value) ?? [];
        const esHoy = day.value === hoy;

        return (
          <div
            key={day.value}
            className={cn(
              "flex justify-between gap-4 rounded-lg px-3 py-2",
              esHoy && "bg-accent font-semibold",
            )}
          >
            <dt className={esHoy ? "text-foreground" : "text-muted-foreground"}>
              {day.label}
              {esHoy && <span className="sr-only"> (hoy)</span>}
            </dt>
            <dd className="text-right tabular-nums">
              {tramos.length === 0
                ? "Cerrado"
                : tramos
                    .map(
                      (t) =>
                        `${formatTime(t.opens_at)} – ${formatTime(t.closes_at)}`,
                    )
                    .join(" y ")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
