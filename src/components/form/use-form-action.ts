"use client";

import { unstable_rethrow } from "next/navigation";
import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from "react";

import { emptyFormState, type FormState } from "@/lib/forms";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * `useActionState` sin que el formulario se vacíe al enviarlo.
 *
 * Con `<form action={fn}>`, React 19 **resetea todos los campos** en cuanto
 * se envía, haya salido bien o mal. Al que se equivocaba en un solo campo se
 * le borraba todo lo demás —nombre, descripción, categorías, la imagen— y
 * encima veía los textos de ejemplo en su lugar, que parecían sus datos.
 * Pasó el 2026-09-26 al añadir un producto, y afectaba a todos los
 * formularios de la aplicación.
 *
 * La salida es la que documenta React: cancelar el envío nativo en `onSubmit`
 * y lanzar la acción dentro de una transición. React ve el envío cancelado y
 * no resetea, pero sigue marcando el formulario como pendiente, así que
 * `useFormStatus` (el `SubmitButton`) funciona igual. El `action` se queda
 * para que el formulario siga enviándose sin JavaScript.
 *
 * `vaciarAlGuardar` es para los formularios que se rellenan una y otra vez,
 * como una denuncia o un pago: tras guardar bien, la `key` cambia y el
 * formulario se vuelve a montar limpio. El resto se queda con lo guardado a
 * la vista.
 *
 * Si la acción **falla** en vez de devolver un error —se corta la conexión,
 * el envío es demasiado grande, el servidor revienta—, `useActionState` lo
 * lanzaría a la pantalla de error y el formulario se desmontaría con todo lo
 * escrito. Pasó el 2026-09-26 al guardar un negocio con una foto de más de
 * 1 MB. Aquí se convierte en un aviso dentro del propio formulario; las
 * redirecciones de Next (`redirect`, `notFound`) se dejan pasar con
 * `unstable_rethrow`, porque también viajan como excepciones.
 */
export function useFormAction(
  action: Action,
  { vaciarAlGuardar = false }: { vaciarAlGuardar?: boolean } = {},
) {
  const [state, formAction, pending] = useActionState(
    async (previo: FormState, formData: FormData): Promise<FormState> => {
      try {
        return await action(previo, formData);
      } catch (error) {
        unstable_rethrow(error);
        console.error(error);
        return { error: ERROR_DE_ENVIO };
      }
    },
    emptyFormState,
  );

  // Ajuste de estado durante el render (el patrón que recomienda React) para
  // contar los envíos correctos sin un efecto ni un render de más.
  const [anterior, setAnterior] = useState(state);
  const [version, setVersion] = useState(0);
  if (state !== anterior) {
    setAnterior(state);
    if (vaciarAlGuardar && state.success && !state.error) {
      setVersion((valor) => valor + 1);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // El botón que envió cuenta: los formularios con varios botones
    // (aprobar / rechazar) mandan su `name` y `value`.
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => formAction(formData));
  }

  // `key` va aparte: React avisa si llega dentro de un objeto esparcido.
  return {
    state,
    pending,
    formKey: version,
    formProps: { action: formAction, onSubmit },
  };
}

const ERROR_DE_ENVIO =
  "No pudimos guardar. Revisa tu conexión y vuelve a pulsar el botón: lo que escribiste sigue aquí.";
