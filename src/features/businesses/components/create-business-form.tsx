"use client";

import { FieldError } from "@/components/form/field-error";
import { FormFeedback } from "@/components/form/form-feedback";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Category } from "@/features/categories/types";

import { createBusinessAction } from "../actions";

/**
 * Alta de negocio. Solo pide lo imprescindible para que exista y pueda
 * revisarse; el resto (contacto, redes, imágenes, horarios, ubicación) se
 * completa después desde el panel.
 */
export function CreateBusinessForm({ categories }: { categories: Category[] }) {
  const { state, formProps } = useFormAction(createBusinessAction);

  return (
    <form {...formProps} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="name">Nombre del negocio</Label>
        <Input
          id="name"
          name="name"
          required
          placeholder="Cafetería El Volcán"
          aria-invalid={Boolean(state.fieldErrors?.name)}
          aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
        />
        <FieldError id="name-error" errors={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="categoryId">Categoría</Label>
        <NativeSelect
          id="categoryId"
          name="categoryId"
          required
          defaultValue=""
          aria-invalid={Boolean(state.fieldErrors?.categoryId)}
          aria-describedby={
            state.fieldErrors?.categoryId ? "categoryId-error" : undefined
          }
        >
          <option value="" disabled>
            Elige una categoría
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </NativeSelect>
        <FieldError
          id="categoryId-error"
          errors={state.fieldErrors?.categoryId}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="address">Dirección</Label>
        <Input
          id="address"
          name="address"
          required
          placeholder="Avenida Roosevelt Sur 123, San Miguel"
          aria-invalid={Boolean(state.fieldErrors?.address)}
          aria-describedby={
            state.fieldErrors?.address ? "address-error" : undefined
          }
        />
        <FieldError id="address-error" errors={state.fieldErrors?.address} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Descripción (opcional)</Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={1000}
          placeholder="Qué ofreces y qué te distingue."
          className="w-full resize-y rounded-2xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          aria-describedby={
            state.fieldErrors?.description ? "description-error" : undefined
          }
        />
        <FieldError
          id="description-error"
          errors={state.fieldErrors?.description}
        />
      </div>

      <p className="text-sm text-muted-foreground">
        Al registrarlo quedará en revisión. Mientras tanto podrás completar sus
        datos, pero todavía no será visible para el público. Registrarlo supone
        aceptar las{" "}
        {/* En otra pestaña: aquí se perdería lo ya escrito en el formulario. */}
        <a
          href="/terminos#negocios"
          target="_blank"
          className="font-medium text-foreground underline underline-offset-2"
        >
          condiciones para negocios
        </a>
        .
      </p>

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel="Registrando...">
          Registrar negocio
        </SubmitButton>
      </div>
    </form>
  );
}
