"use client";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { voidSubscriptionAction } from "@/features/plans/actions";

/**
 * Anular un pago registrado por error.
 *
 * No borra: el pago queda en la lista, tachado y con el motivo. Es un libro
 * de caja, y un libro de caja con páginas arrancadas no sirve.
 */
export function VoidSubscriptionForm({
  subscriptionId,
}: {
  subscriptionId: string;
}) {
  const { state, formProps, formKey } = useFormAction(voidSubscriptionAction, {
    vaciarAlGuardar: true,
  });

  return (
    <form key={formKey} {...formProps} className="grid gap-2">
      <input type="hidden" name="subscriptionId" value={subscriptionId} />

      <FormAlert error={state.error} success={state.success} />

      <label htmlFor={`void-${subscriptionId}`} className="sr-only">
        Motivo de la anulación
      </label>
      <input
        id={`void-${subscriptionId}`}
        name="note"
        maxLength={300}
        placeholder="Motivo de la anulación"
        className="h-12 w-full rounded-2xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />
      <FieldError
        id={`void-${subscriptionId}-error`}
        errors={state.fieldErrors?.note}
      />

      <SubmitButton
        variant="outline"
        size="sm"
        pendingLabel="Anulando..."
        className="justify-self-start"
      >
        Anular pago
      </SubmitButton>
    </form>
  );
}
