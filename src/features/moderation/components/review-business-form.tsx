"use client";

import { useActionState, useState } from "react";

import { BadgeCheckIcon, BadgeXIcon } from "lucide-react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { Label } from "@/components/ui/label";
import { BUSINESS_STATUS_LABEL } from "@/features/businesses/utils";
import type { BusinessStatus } from "@/features/businesses/types";
import {
  reviewBusinessAction,
  setBusinessVerifiedAction,
} from "@/features/moderation/actions";
import { emptyFormState } from "@/lib/forms";

const ESTADOS: BusinessStatus[] = [
  "pending",
  "approved",
  "rejected",
  "suspended",
];

/**
 * Aviso de lo que implica cada estado, escrito en consecuencias y no en
 * definiciones. Quien revisa tiene que saber qué le pasa al negocio antes de
 * pulsar, no después.
 */
const CONSECUENCIA: Record<BusinessStatus, string> = {
  pending: "Vuelve a la cola. Deja de verse en público.",
  approved:
    "Se publica: aparece en el directorio, en el Home y en su categoría.",
  rejected: "No se publica. Su equipo sigue viéndolo y puede corregirlo.",
  suspended:
    "Se retira del público con todo su contenido: publicaciones, productos y promociones.",
};

export function ReviewBusinessForm({
  businessId,
  status,
  isVerified,
}: {
  businessId: string;
  status: BusinessStatus;
  isVerified: boolean;
}) {
  const [state, formAction] = useActionState(
    reviewBusinessAction,
    emptyFormState,
  );
  const [verifyState, verifyAction] = useActionState(
    setBusinessVerifiedAction,
    emptyFormState,
  );
  const [elegido, setElegido] = useState<BusinessStatus>(status);

  const exigeMotivo = elegido === "rejected" || elegido === "suspended";

  return (
    <div className="grid gap-6">
      <form action={formAction} className="grid gap-4">
        <input type="hidden" name="businessId" value={businessId} />

        <FormAlert error={state.error} success={state.success} />

        <div className="grid gap-2">
          <Label htmlFor="status">Estado</Label>
          <NativeSelect
            id="status"
            name="status"
            value={elegido}
            onChange={(event) =>
              setElegido(event.target.value as BusinessStatus)
            }
          >
            {ESTADOS.map((value) => (
              <option key={value} value={value}>
                {BUSINESS_STATUS_LABEL[value]}
              </option>
            ))}
          </NativeSelect>
          <p className="text-sm text-muted-foreground">
            {CONSECUENCIA[elegido]}
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="note">Motivo {exigeMotivo ? "" : "(opcional)"}</Label>
          <textarea
            id="note"
            name="note"
            rows={3}
            maxLength={500}
            placeholder="Falta la dirección exacta y el teléfono no contesta."
            className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
          {state.fieldErrors?.note ? (
            <FieldError id="note-error" errors={state.fieldErrors.note} />
          ) : (
            <p className="text-sm text-muted-foreground">
              El negocio lo lee en su panel. Escribe algo que le sirva para
              corregirlo.
            </p>
          )}
        </div>

        <SubmitButton pendingLabel="Guardando...">
          Guardar decisión
        </SubmitButton>
      </form>

      {/*
        La verificación es una decisión aparte, no un paso del mismo
        formulario: el estado dice si el negocio se ve, la verificación dice
        que es quien dice ser. Mezclarlas haría que aprobar verificara.
      */}
      <form action={verifyAction} className="grid gap-3 border-t pt-6">
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="verified" value={String(!isVerified)} />

        <FormAlert error={verifyState.error} success={verifyState.success} />

        <div>
          <p className="text-sm font-medium">
            {isVerified ? "Negocio verificado" : "Sin verificar"}
          </p>
          <p className="text-sm text-muted-foreground">
            Verificar dice que has comprobado que el negocio existe y es de
            quien dice ser. No es un premio al contenido ni cambia el orden en
            ninguna pantalla.
          </p>
        </div>

        <SubmitButton
          variant="outline"
          size="sm"
          pendingLabel="Guardando..."
          className="justify-self-start"
        >
          {isVerified ? (
            <>
              <BadgeXIcon aria-hidden />
              Retirar la verificación
            </>
          ) : (
            <>
              <BadgeCheckIcon aria-hidden />
              Verificar
            </>
          )}
        </SubmitButton>
      </form>
    </div>
  );
}
