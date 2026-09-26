"use client";

import { useState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addSubscriptionAction } from "@/features/plans/actions";
import {
  PAYMENT_METHOD_LABEL,
  PRO_MONTHLY_PRICE,
} from "@/features/plans/utils";
import type { PaymentMethod } from "@/features/plans/types";

const METODOS: PaymentMethod[] = ["transfer", "cash", "other"];
const MESES = [1, 3, 6, 12] as const;

/**
 * Registrar un pago recibido fuera de la web.
 *
 * El importe se propone a partir de los meses, pero se puede cambiar: un
 * descuento pactado o un primer mes regalado se registran como lo que son.
 */
export function SubscriptionForm({ businessId }: { businessId: string }) {
  const { state, formProps, formKey } = useFormAction(addSubscriptionAction, {
    vaciarAlGuardar: true,
  });
  const [meses, setMeses] = useState<number>(1);
  const [importe, setImporte] = useState<string>(PRO_MONTHLY_PRICE.toFixed(2));

  return (
    <form key={formKey} {...formProps} className="grid gap-4">
      <input type="hidden" name="businessId" value={businessId} />

      <FormAlert error={state.error} success={state.success} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="months">Meses</Label>
          <NativeSelect
            id="months"
            name="months"
            value={meses}
            onChange={(event) => {
              const valor = Number(event.target.value);
              setMeses(valor);
              setImporte((valor * PRO_MONTHLY_PRICE).toFixed(2));
            }}
          >
            {MESES.map((valor) => (
              <option key={valor} value={valor}>
                {valor} {valor === 1 ? "mes" : "meses"}
              </option>
            ))}
          </NativeSelect>
          <FieldError id="months-error" errors={state.fieldErrors?.months} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="amount">Importe (USD)</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={importe}
            onChange={(event) => setImporte(event.target.value)}
          />
          <FieldError id="amount-error" errors={state.fieldErrors?.amount} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="paymentMethod">Cómo pagó</Label>
          <NativeSelect
            id="paymentMethod"
            name="paymentMethod"
            defaultValue="transfer"
          >
            {METODOS.map((valor) => (
              <option key={valor} value={valor}>
                {PAYMENT_METHOD_LABEL[valor]}
              </option>
            ))}
          </NativeSelect>
          <FieldError
            id="paymentMethod-error"
            errors={state.fieldErrors?.paymentMethod}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="subscription-note">Nota (opcional)</Label>
        <Input
          id="subscription-note"
          name="note"
          maxLength={300}
          placeholder="Referencia de la transferencia, descuento pactado..."
        />
        {state.fieldErrors?.note ? (
          <FieldError id="note-error" errors={state.fieldErrors.note} />
        ) : (
          <p className="text-sm text-muted-foreground">
            El negocio ve este pago en su panel, nota incluida.
          </p>
        )}
      </div>

      <SubmitButton
        pendingLabel="Registrando..."
        className="justify-self-start"
      >
        Registrar pago
      </SubmitButton>
    </form>
  );
}
