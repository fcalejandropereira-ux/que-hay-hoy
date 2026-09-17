"use client";

import { useEffect, useRef } from "react";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import type { FormState } from "@/lib/forms";

/**
 * El resultado de guardar, **junto al botón que lo provocó**.
 *
 * `FormAlert` vive arriba del formulario, y eso funciona en los formularios
 * cortos de acceso. En los del panel no: el de una publicación tiene el botón
 * casi trescientas líneas por debajo de la alerta, así que al guardar desde el
 * final la confirmación se dibujaba fuera de la pantalla y parecía que no
 * había pasado nada. Este componente va abajo, donde está la vista.
 *
 * Hace tres cosas que la alerta de arriba no hacía:
 *
 * 1. **Confirma donde miras.** El mensaje aparece pegado al botón.
 * 2. **Resume los errores de campo.** Antes, un error en un campo de arriba no
 *    producía ningún mensaje abajo: el formulario simplemente no avanzaba.
 * 3. **Lleva el foco al primer campo con error**, que además hace que el
 *    navegador desplace la pantalla hasta él.
 *
 * Deliberadamente **no** es un aviso flotante. Un `toast` se desvanece solo, y
 * la confirmación de que el catálogo de un negocio quedó guardado no debería
 * depender de que estuvieras mirando en ese segundo y medio. Esto se queda
 * hasta el siguiente envío. Además habría significado una dependencia nueva.
 */
export function FormFeedback({ state }: { state: FormState }) {
  const campos = Object.entries(state.fieldErrors ?? {}).filter(
    ([, errores]) => errores && errores.length > 0,
  );
  const cuantos = campos.length;

  // `useActionState` devuelve el MISMO objeto mientras no se vuelva a enviar,
  // así que basta con reaccionar a que cambie para no robar el foco a quien
  // esté corrigiendo un campo a mano.
  const anterior = useRef<FormState | null>(null);

  useEffect(() => {
    if (anterior.current === state) return;
    anterior.current = state;

    if (cuantos === 0) return;

    const primero = document.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    // `preventScroll: false` es el valor por defecto y es justo lo que se
    // quiere: al enfocar, el navegador desplaza la página hasta el campo.
    primero?.focus();
  }, [state, cuantos]);

  if (!state.success && !state.error && cuantos === 0) return null;

  const esError = Boolean(state.error) || cuantos > 0;

  const mensaje =
    state.error ??
    (cuantos > 0
      ? cuantos === 1
        ? "Hay un campo que revisar. Te llevamos hasta él."
        : `Hay ${cuantos} campos que revisar. Te llevamos al primero.`
      : state.success);

  return (
    <Alert
      variant={esError ? "destructive" : "default"}
      // `polite` y no `assertive`: se anuncia al terminar la frase en curso,
      // sin interrumpir a quien use lector de pantalla.
      aria-live="polite"
      className={esError ? undefined : "border-primary/40 bg-accent/40"}
    >
      {esError ? (
        <CircleAlertIcon aria-hidden />
      ) : (
        <CircleCheckIcon className="text-marca-brasa" aria-hidden />
      )}
      <AlertDescription
        className={esError ? undefined : "font-medium text-foreground"}
      >
        {mensaje}
      </AlertDescription>
    </Alert>
  );
}
