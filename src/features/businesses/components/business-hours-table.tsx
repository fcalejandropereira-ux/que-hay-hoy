import type { BusinessHour } from "../types";
import { WEEKDAYS, formatTime, groupHoursByWeekday } from "../utils";

export function BusinessHoursTable({ hours }: { hours: BusinessHour[] }) {
  if (hours.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Este negocio todavía no ha publicado sus horarios.
      </p>
    );
  }

  const byWeekday = groupHoursByWeekday(hours);

  return (
    <dl className="grid gap-2 text-sm">
      {WEEKDAYS.map((day) => {
        const tramos = byWeekday.get(day.value) ?? [];

        return (
          <div key={day.value} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{day.label}</dt>
            <dd className="text-right">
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
