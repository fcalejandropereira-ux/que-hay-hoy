"use client";

import { CheckIcon, XIcon } from "lucide-react";

import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { resolveReportAction } from "@/features/moderation/actions";

/**
 * Cerrar una denuncia.
 *
 * Los dos botones envían el mismo formulario con un valor distinto, así que
 * la nota que se haya escrito acompaña a cualquiera de las dos decisiones.
 * Dar la razón no retira nada por su cuenta: eso se decide en la ficha del
 * negocio o en la cola de contenido, a propósito.
 */
export function ResolveReportForm({ reportId }: { reportId: string }) {
  const { state, formProps, formKey } = useFormAction(resolveReportAction, {
    vaciarAlGuardar: true,
  });

  return (
    <form key={formKey} {...formProps} className="grid gap-2">
      <input type="hidden" name="reportId" value={reportId} />

      <FormAlert error={state.error} success={state.success} />

      <label htmlFor={`nota-${reportId}`} className="sr-only">
        Nota interna
      </label>
      <input
        id={`nota-${reportId}`}
        name="note"
        maxLength={500}
        placeholder="Nota para el registro (opcional)"
        className="h-12 w-full rounded-2xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />

      <div className="flex flex-wrap gap-2">
        <SubmitButton
          name="status"
          value="accepted"
          size="sm"
          pendingLabel="Guardando..."
        >
          <CheckIcon aria-hidden />
          Tiene razón
        </SubmitButton>
        <SubmitButton
          name="status"
          value="dismissed"
          variant="outline"
          size="sm"
          pendingLabel="Guardando..."
        >
          <XIcon aria-hidden />
          Descartar
        </SubmitButton>
      </div>
    </form>
  );
}
