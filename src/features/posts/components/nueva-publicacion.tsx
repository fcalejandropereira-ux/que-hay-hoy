"use client";

import { useState } from "react";

import { cn } from "cn";

import type { Product } from "@/features/products/types";
import type { FormState } from "@/lib/forms";

import { PLANTILLAS, plantillaPorId } from "../plantillas";
import { PostForm } from "./post-form";

type PostAction = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * El formulario de una publicación nueva, con las plantillas encima.
 *
 * Elegir una plantilla vuelve a montar el formulario (`key`) con sus valores
 * de partida: los campos son no controlados y solo leen el valor inicial. Por
 * eso cambiar de plantilla descarta lo que se hubiera escrito, y el aviso lo
 * dice antes de que pase.
 *
 * `plantillaInicial` permite llegar ya con una elegida desde un enlace
 * (`?plantilla=menu-del-dia`).
 */
export function NuevaPublicacion({
  plantillaInicial,
  ...formProps
}: {
  plantillaInicial?: string;
  action: PostAction;
  businessId: string;
  products: Product[];
  defaultStartsAt: string;
  defaultDay: string;
  submitLabel: string;
}) {
  const [elegida, setElegida] = useState(plantillaPorId(plantillaInicial)?.id);
  const plantilla = plantillaPorId(elegida);

  return (
    <div className="grid gap-6">
      <section aria-labelledby="plantillas-titulo" className="grid gap-3">
        <div>
          <h2 id="plantillas-titulo" className="text-sm font-medium">
            Empieza con una plantilla
          </h2>
          <p className="text-sm text-muted-foreground">
            Rellena el formulario por ti; cambia lo que quieras antes de
            publicar.
            {plantilla && " Elegir otra borra lo que hayas escrito."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PLANTILLAS.map((opcion) => {
            const activa = opcion.id === elegida;
            return (
              <button
                key={opcion.id}
                type="button"
                aria-pressed={activa}
                onClick={() => setElegida(activa ? undefined : opcion.id)}
                className={cn(
                  "flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  activa
                    ? "border-primary bg-accent"
                    : "border-input bg-card hover:bg-muted",
                )}
              >
                <span className="font-semibold">{opcion.nombre}</span>
                <span className="text-xs text-muted-foreground">
                  {opcion.cuando}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <PostForm
        key={elegida ?? "en-blanco"}
        plantilla={plantilla}
        {...formProps}
      />
    </div>
  );
}
