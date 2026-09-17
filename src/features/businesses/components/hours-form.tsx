"use client";

import { useActionState, useState } from "react";
import { CopyIcon, PlusIcon, XIcon } from "lucide-react";

import { FormFeedback } from "@/components/form/form-feedback";
import { SubmitButton } from "@/components/form/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emptyFormState } from "@/lib/forms";

import { saveBusinessHoursAction } from "../actions";
import type { BusinessHour } from "../types";
import { WEEKDAYS, groupHoursByWeekday } from "../utils";

/**
 * Horarios de la semana.
 *
 * Rellenar esto a mano son siete días por cuatro horas: treinta y cinco campos
 * para decir «de ocho a nueve, y los domingos cerrado». La mayoría de los
 * negocios abren casi igual todos los días, así que lo que ahorra el trabajo no
 * es un campo mejor, es **poder copiar un día a los demás**.
 *
 * Las otras dos molestias eran ruido en pantalla:
 *
 * - El segundo turno estaba siempre visible, aunque solo lo necesita quien
 *   cierra a mediodía. Ahora aparece cuando se pide.
 * - Un día marcado como cerrado seguía enseñando sus cuatro horas vacías.
 *   Ahora desaparecen: si está cerrado, no hay nada que rellenar.
 *
 * Los nombres de los campos son los mismos que antes
 * (`closed-N`, `opens-N-T`, `closes-N-T`), así que `saveBusinessHoursAction`
 * no cambia: esto es solo la interfaz.
 */

type Turno = { abre: string; cierra: string };
type Dia = { cerrado: boolean; turnos: Turno[] };

/** "09:00:00" llega de la base de datos; el input de hora quiere "09:00". */
function toInputTime(value: string | undefined): string {
  return value ? value.slice(0, 5) : "";
}

const VACIO: Turno = { abre: "", cierra: "" };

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

  const [semana, setSemana] = useState<Record<number, Dia>>(() => {
    const byWeekday = groupHoursByWeekday(hours);
    const inicial: Record<number, Dia> = {};

    for (const day of WEEKDAYS) {
      const tramos = byWeekday.get(day.value) ?? [];
      inicial[day.value] = {
        cerrado: tramos.length === 0,
        turnos:
          tramos.length === 0
            ? [{ ...VACIO }]
            : tramos.map((t) => ({
                abre: toInputTime(t.opens_at),
                cierra: toInputTime(t.closes_at),
              })),
      };
    }

    return inicial;
  });

  /** Qué día se acaba de copiar, para poder decirlo en pantalla. */
  const [copiado, setCopiado] = useState<number | null>(null);

  const cambiarDia = (weekday: number, cambio: Partial<Dia>) => {
    setCopiado(null);
    setSemana((antes) => ({
      ...antes,
      [weekday]: { ...antes[weekday], ...cambio },
    }));
  };

  const cambiarTurno = (
    weekday: number,
    indice: number,
    campo: keyof Turno,
    valor: string,
  ) => {
    setCopiado(null);
    setSemana((antes) => {
      const turnos = antes[weekday].turnos.map((t, i) =>
        i === indice ? { ...t, [campo]: valor } : t,
      );
      return { ...antes, [weekday]: { ...antes[weekday], turnos } };
    });
  };

  /**
   * Copia este día al resto de la semana. Es la función que justifica todo
   * este componente: convierte treinta y cinco campos en dos.
   *
   * Copia también el «cerrado», porque copiar el horario de un día abierto a
   * uno marcado como cerrado y dejarlo cerrado no haría nada visible y
   * parecería que el botón está roto.
   */
  const copiarALosDemas = (weekday: number) => {
    setSemana((antes) => {
      const origen = antes[weekday];
      const copia: Record<number, Dia> = {};

      for (const day of WEEKDAYS) {
        copia[day.value] =
          day.value === weekday
            ? origen
            : {
                cerrado: origen.cerrado,
                turnos: origen.turnos.map((t) => ({ ...t })),
              };
      }

      return copia;
    });
    setCopiado(weekday);
  };

  return (
    <form action={formAction} className="grid gap-6">
      <input type="hidden" name="businessId" value={businessId} />

      <div className="grid gap-3">
        {WEEKDAYS.map((day) => {
          const dia = semana[day.value];
          const tieneAlgo = dia.turnos.some((t) => t.abre || t.cierra);

          return (
            <fieldset
              key={day.value}
              className="grid gap-3 rounded-lg border border-border p-4"
            >
              <legend className="sr-only">{day.label}</legend>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span className="text-sm font-medium">{day.label}</span>

                <div className="flex items-center gap-1">
                  {!dia.cerrado && tieneAlgo && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copiarALosDemas(day.value)}
                    >
                      <CopyIcon aria-hidden />
                      Copiar a los demás
                    </Button>
                  )}

                  <label className="ml-1 flex items-center gap-2 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      name={`closed-${day.value}`}
                      checked={dia.cerrado}
                      onChange={(e) =>
                        cambiarDia(day.value, { cerrado: e.target.checked })
                      }
                      className="size-4 accent-primary"
                    />
                    Cerrado
                  </label>
                </div>
              </div>

              {/* Un día cerrado no tiene horas que enseñar. */}
              {!dia.cerrado && (
                <div className="grid gap-3">
                  {dia.turnos.map((turno, i) => (
                    <div key={i} className="grid gap-1">
                      <div className="grid grid-cols-2 items-end gap-3">
                        <div className="grid gap-1.5">
                          <Label
                            htmlFor={`opens-${day.value}-${i + 1}`}
                            className="text-xs text-muted-foreground"
                          >
                            {i === 0 ? "Abre" : "Vuelve a abrir"}
                          </Label>
                          <Input
                            id={`opens-${day.value}-${i + 1}`}
                            name={`opens-${day.value}-${i + 1}`}
                            type="time"
                            value={turno.abre}
                            onChange={(e) =>
                              cambiarTurno(day.value, i, "abre", e.target.value)
                            }
                          />
                        </div>

                        <div className="grid gap-1.5">
                          <div className="flex items-end justify-between gap-2">
                            <Label
                              htmlFor={`closes-${day.value}-${i + 1}`}
                              className="text-xs text-muted-foreground"
                            >
                              Cierra
                            </Label>
                            {i === 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  cambiarDia(day.value, {
                                    turnos: [dia.turnos[0]],
                                  })
                                }
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                              >
                                <XIcon className="size-3" aria-hidden />
                                Quitar turno
                              </button>
                            )}
                          </div>
                          <Input
                            id={`closes-${day.value}-${i + 1}`}
                            name={`closes-${day.value}-${i + 1}`}
                            type="time"
                            value={turno.cierra}
                            onChange={(e) =>
                              cambiarTurno(
                                day.value,
                                i,
                                "cierra",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      </div>

                      {turno.abre && turno.abre === turno.cierra && (
                        <p className="text-xs text-destructive">
                          Abre y cierra a la misma hora. Revísalo.
                        </p>
                      )}
                    </div>
                  ))}

                  {dia.turnos.length === 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="justify-self-start"
                      onClick={() =>
                        cambiarDia(day.value, {
                          turnos: [dia.turnos[0], { ...VACIO }],
                        })
                      }
                    >
                      <PlusIcon aria-hidden />
                      Cierro a mediodía
                    </Button>
                  )}
                </div>
              )}

              {copiado === day.value && (
                <p aria-live="polite" className="text-xs text-marca-brasa">
                  Copiado a los otros seis días. Marca como cerrados los que no
                  abras.
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel="Guardando...">
          Guardar horarios
        </SubmitButton>
      </div>
    </form>
  );
}
