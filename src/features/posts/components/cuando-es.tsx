"use client";

import { useState } from "react";

import { CalendarDaysIcon, CalendarIcon, RepeatIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { FieldError } from "@/components/form/field-error";
import { NativeSelect } from "@/components/form/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WEEKDAYS } from "@/features/businesses/utils";
import { cityDate, isoToLocalInput } from "@/lib/datetime";
import type { FormState } from "@/lib/forms";

import type { Plantilla } from "../plantillas";
import { DURACIONES_MIN, DURACION_POR_DEFECTO } from "../schemas";
import type { PostSchedule, PostWithPromotion } from "../types";
import { duracionTexto } from "../utils";

const FORMAS: {
  valor: PostSchedule;
  titulo: string;
  texto: string;
  icono: React.ReactNode;
}[] = [
  {
    valor: "day",
    titulo: "Un solo día",
    texto: "Sale en «Solo hoy» ese día.",
    icono: <CalendarIcon aria-hidden className="size-4" />,
  },
  {
    valor: "weekly",
    titulo: "Cada semana",
    texto: "Sale sola en «Solo hoy» los días que elijas.",
    icono: <RepeatIcon aria-hidden className="size-4" />,
  },
  {
    valor: "range",
    titulo: "Varios días seguidos",
    texto:
      "Una temporada: se ve en tu perfil y en la portada, no en «Solo hoy».",
    icono: <CalendarDaysIcon aria-hidden className="size-4" />,
  },
];

/**
 * «¿Cuándo es?»: la pregunta que decide si una publicación sale en «Solo
 * hoy» (ADR 0030).
 *
 * Las tres formas se pintan siempre y la que no toca va en un `fieldset`
 * desactivado y oculto: así lo escrito en una no se pierde al probar otra
 * —es lo que se aprendió con los formularios que se vaciaban (ADR 0027)—, y
 * lo desactivado ni se envía ni bloquea el envío con un `required`.
 */
export function CuandoEs({
  post,
  plantilla,
  state,
  defaultDay,
  defaultStartsAt,
  conHora,
  onConHora,
}: {
  post?: PostWithPromotion;
  plantilla?: Plantilla;
  state: FormState;
  /** Hoy en la ciudad, calculado en el servidor. */
  defaultDay: string;
  defaultStartsAt: string;
  conHora: boolean;
  onConHora: (valor: boolean) => void;
}) {
  const [forma, setForma] = useState<PostSchedule>(
    post?.schedule ?? plantilla?.schedule ?? "day",
  );
  const errores = state.fieldErrors ?? {};

  // La fecha «hasta» se guarda como la medianoche del día siguiente; aquí se
  // enseña el día que escribió el negocio.
  const hastaGuardado =
    post?.schedule === "weekly" && post.ends_at
      ? cityDate(new Date(Date.parse(post.ends_at) - 1))
      : "";

  return (
    <fieldset className="grid gap-5 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-medium">¿Cuándo es?</legend>

      <div className="grid gap-2 sm:grid-cols-3">
        {FORMAS.map((opcion) => (
          <label
            key={opcion.valor}
            className="flex cursor-pointer flex-col gap-1 rounded-2xl border border-input bg-card p-3 transition-colors has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
          >
            <span className="flex items-center gap-2 font-semibold">
              <input
                type="radio"
                name="schedule"
                value={opcion.valor}
                checked={forma === opcion.valor}
                onChange={() => setForma(opcion.valor)}
                className="size-4 accent-primary"
              />
              {opcion.icono}
              {opcion.titulo}
            </span>
            <span className="text-sm text-muted-foreground">
              {opcion.texto}
            </span>
          </label>
        ))}
      </div>

      {/* --- Un solo día ------------------------------------------------ */}
      <fieldset
        disabled={forma !== "day"}
        hidden={forma !== "day"}
        className="grid gap-2"
      >
        <Label htmlFor="occursOn">Qué día</Label>
        <Input
          id="occursOn"
          name="occursOn"
          type="date"
          required
          defaultValue={post?.occurs_on ?? defaultDay}
          aria-invalid={Boolean(errores.occursOn)}
        />
        <FieldError id="occursOn-error" errors={errores.occursOn} />
      </fieldset>

      {/* --- Cada semana ------------------------------------------------ */}
      <fieldset
        disabled={forma !== "weekly"}
        hidden={forma !== "weekly"}
        className="grid gap-4"
      >
        <div className="grid gap-2">
          <span id="weekdays-label" className="text-sm font-medium">
            Qué días
          </span>
          <div
            role="group"
            aria-labelledby="weekdays-label"
            className="grid grid-cols-7 gap-1.5"
          >
            {WEEKDAYS.map((dia) => (
              <label
                key={dia.value}
                className="flex h-11 cursor-pointer items-center justify-center rounded-2xl border border-input bg-card text-sm font-semibold transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
              >
                <input
                  type="checkbox"
                  name="weekdays"
                  value={dia.value}
                  defaultChecked={
                    (post ?? plantilla)?.weekdays?.includes(dia.value) ?? false
                  }
                  className="sr-only"
                />
                <span aria-hidden>{dia.short}</span>
                <span className="sr-only">{dia.label}</span>
              </label>
            ))}
          </div>
          <FieldError id="weekdays-error" errors={errores.weekdays} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="until">Hasta</Label>
          <Input
            id="until"
            name="until"
            type="date"
            defaultValue={hastaGuardado}
            aria-invalid={Boolean(errores.until)}
          />
          {errores.until ? (
            <FieldError id="until-error" errors={errores.until} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Opcional. Vacío: todas las semanas, hasta que la quites.
            </p>
          )}
        </div>
      </fieldset>

      {/* --- La hora, para un día y para cada semana --------------------- */}
      <fieldset
        disabled={forma === "range"}
        hidden={forma === "range"}
        className="grid gap-4"
      >
        <div className="grid gap-2">
          <span id="horario-label" className="text-sm font-medium">
            Horario
          </span>
          <div
            role="radiogroup"
            aria-labelledby="horario-label"
            className="grid grid-cols-2 gap-2"
          >
            {[
              { valor: false, texto: "Todo el día" },
              { valor: true, texto: "A una hora" },
            ].map((opcion) => (
              <label
                key={opcion.texto}
                className="flex h-11 cursor-pointer items-center gap-2 rounded-2xl border border-input bg-card px-3 font-semibold transition-colors has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
              >
                <input
                  type="radio"
                  name="horario"
                  value={opcion.valor ? "hora" : "todo"}
                  checked={conHora === opcion.valor}
                  onChange={() => onConHora(opcion.valor)}
                  className="size-4 accent-primary"
                />
                {opcion.texto}
              </label>
            ))}
          </div>
        </div>

        <fieldset
          disabled={!conHora}
          hidden={!conHora}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="grid gap-2">
            <Label htmlFor="timeStart">Empieza a las</Label>
            <Input
              id="timeStart"
              name="timeStart"
              type="time"
              required
              defaultValue={
                post?.time_start?.slice(0, 5) ?? plantilla?.timeStart ?? ""
              }
              aria-invalid={Boolean(errores.timeStart)}
            />
            <FieldError id="timeStart-error" errors={errores.timeStart} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="duration">Dura</Label>
            <NativeSelect
              id="duration"
              name="duration"
              defaultValue={String(
                post?.duration_minutes ??
                  plantilla?.durationMinutes ??
                  DURACION_POR_DEFECTO,
              )}
              aria-invalid={Boolean(errores.duration)}
            >
              {DURACIONES_MIN.map((minutos) => (
                <option key={minutos} value={minutos}>
                  {duracionTexto(minutos)}
                </option>
              ))}
            </NativeSelect>
            <FieldError id="duration-error" errors={errores.duration} />
          </div>
        </fieldset>

        <p className="flex items-start gap-2 rounded-xl bg-secondary/60 p-3 text-sm">
          <Chispas className="mt-0.5" />
          <span>
            {conHora
              ? "Cuando falte menos de una hora, tu publicación avisa en «Solo hoy»: «Empieza en 45 min». Y mientras dure, «Ahora mismo»."
              : "Sale en «Solo hoy» todo el día. Si tiene hora, ponla: a la gente le avisamos cuando está a punto de empezar."}
          </span>
        </p>
      </fieldset>

      {/* --- Varios días seguidos ---------------------------------------- */}
      <fieldset
        disabled={forma !== "range"}
        hidden={forma !== "range"}
        className="grid gap-2"
      >
        <Label htmlFor="endsAt">Deja de mostrarse</Label>
        <Input
          id="endsAt"
          name="endsAt"
          type="datetime-local"
          // También si hoy es de un día o semanal: al pasarla a varios días,
          // sigue terminando cuando terminaba en vez de quedarse sin fin sin
          // que el negocio lo vea.
          defaultValue={post ? isoToLocalInput(post.ends_at) : ""}
          aria-invalid={Boolean(errores.endsAt)}
        />
        {errores.endsAt ? (
          <FieldError id="endsAt-error" errors={errores.endsAt} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Opcional. Vacío significa sin caducidad.
          </p>
        )}
      </fieldset>

      {/* --- Cuándo se ve, para las tres --------------------------------- */}
      <div className="grid gap-2">
        <Label htmlFor="startsAt">Se publica</Label>
        <Input
          id="startsAt"
          name="startsAt"
          type="datetime-local"
          required
          defaultValue={
            post ? isoToLocalInput(post.starts_at) : defaultStartsAt
          }
          aria-invalid={Boolean(errores.startsAt)}
        />
        {errores.startsAt ? (
          <FieldError id="startsAt-error" errors={errores.startsAt} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {forma === "range"
              ? "Desde cuándo se ve."
              : "Desde cuándo se ve en tu perfil y en la portada. Déjalo así para anunciarlo ya."}
          </p>
        )}
      </div>
    </fieldset>
  );
}
