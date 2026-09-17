"use client";

import { useActionState } from "react";

import { FormFeedback } from "@/components/form/form-feedback";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emptyFormState } from "@/lib/forms";

import { saveBusinessHoursAction } from "../actions";
import type { BusinessHour } from "../types";
import { WEEKDAYS, groupHoursByWeekday } from "../utils";

/** "09:00:00" llega de la base de datos; el input de hora quiere "09:00". */
function toInputTime(value: string | undefined): string {
  return value ? value.slice(0, 5) : "";
}

export function HoursForm({
  businessId,
  hours,
}: {
  businessId: string;
  hours: BusinessHour[];
}) {
  const [state, formAction] = useActionState(
    saveBusinessHoursAction,
    emptyFormState,
  );

  const byWeekday = groupHoursByWeekday(hours);

  return (
    <form action={formAction} className="grid gap-6">
      <input type="hidden" name="businessId" value={businessId} />

      <div className="grid gap-4">
        {WEEKDAYS.map((day) => {
          const tramos = byWeekday.get(day.value) ?? [];
          const cerrado = tramos.length === 0;

          return (
            <fieldset
              key={day.value}
              className="grid gap-3 rounded-lg border border-border p-4 has-[input[type=checkbox]:checked]:opacity-60"
            >
              <legend className="sr-only">{day.label}</legend>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium">{day.label}</span>

                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    name={`closed-${day.value}`}
                    defaultChecked={cerrado}
                    className="size-4 accent-primary"
                  />
                  Cerrado
                </label>
              </div>

              {[1, 2].map((turno) => {
                const tramo = tramos[turno - 1];

                return (
                  <div
                    key={turno}
                    className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
                  >
                    <div className="grid gap-1.5">
                      <Label
                        htmlFor={`opens-${day.value}-${turno}`}
                        className="text-xs text-muted-foreground"
                      >
                        {turno === 1 ? "Abre" : "Abre (segundo turno)"}
                      </Label>
                      <Input
                        id={`opens-${day.value}-${turno}`}
                        name={`opens-${day.value}-${turno}`}
                        type="time"
                        defaultValue={toInputTime(tramo?.opens_at)}
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <Label
                        htmlFor={`closes-${day.value}-${turno}`}
                        className="text-xs text-muted-foreground"
                      >
                        Cierra
                      </Label>
                      <Input
                        id={`closes-${day.value}-${turno}`}
                        name={`closes-${day.value}-${turno}`}
                        type="time"
                        defaultValue={toInputTime(tramo?.closes_at)}
                      />
                    </div>
                  </div>
                );
              })}
            </fieldset>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground">
        El segundo turno solo hace falta si cierras a mediodía. Deja ambas horas
        vacías si no lo usas.
      </p>

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel="Guardando...">
          Guardar horarios
        </SubmitButton>
      </div>
    </form>
  );
}
