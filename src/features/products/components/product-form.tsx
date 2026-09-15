"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emptyFormState, type FormState } from "@/lib/forms";

import type { Product, ProductCategory } from "../types";
import { MAX_PRODUCT_CATEGORIES } from "../schemas";

type ProductAction = (
  state: FormState,
  formData: FormData,
) => Promise<FormState>;

export function ProductForm({
  action,
  businessId,
  categories,
  product,
  submitLabel,
}: {
  action: ProductAction;
  businessId: string;
  /** Catálogo completo de categorías, que llega resuelto desde el servidor. */
  categories: ProductCategory[];
  product?: Product & { categories?: ProductCategory[] | null };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);
  const seleccionadas = new Set(
    (product?.categories ?? []).map((category) => category.id),
  );

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="businessId" value={businessId} />
      {product && <input type="hidden" name="productId" value={product.id} />}

      <FormAlert error={state.error} success={state.success} />

      <div className="grid gap-2">
        <Label htmlFor="name">Nombre</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={product?.name ?? ""}
          placeholder="Pizza familiar"
          aria-invalid={Boolean(state.fieldErrors?.name)}
        />
        <FieldError id="name-error" errors={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Descripción</Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={600}
          defaultValue={product?.description ?? ""}
          placeholder="Ingredientes, tamaño, qué incluye."
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <FieldError
          id="description-error"
          errors={state.fieldErrors?.description}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="price">Precio</Label>
          <Input
            id="price"
            name="price"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={product?.price ?? ""}
            placeholder="15.00"
          />
          {state.fieldErrors?.price ? (
            <FieldError id="price-error" errors={state.fieldErrors.price} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Déjalo vacío si es a consultar.
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="previousPrice">Precio anterior</Label>
          <Input
            id="previousPrice"
            name="previousPrice"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={product?.previous_price ?? ""}
            placeholder="20.00"
          />
          {state.fieldErrors?.previousPrice ? (
            <FieldError
              id="previousPrice-error"
              errors={state.fieldErrors.previousPrice}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Se muestra tachado. Solo si es mayor que el actual.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="image">Imagen</Label>
        <Input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
        {state.fieldErrors?.image ? (
          <FieldError id="image-error" errors={state.fieldErrors.image} />
        ) : (
          <p className="text-sm text-muted-foreground">
            JPG, PNG o WebP. Máximo 3 MB. Opcional.
          </p>
        )}
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Categorías</legend>
        <p className="text-sm text-muted-foreground">
          Dónde debe encontrarse este producto. Hasta {MAX_PRODUCT_CATEGORIES},
          y pueden ser distintas de la categoría de tu negocio: una tienda de
          barrio que vende pan aparece en panaderías.
        </p>

        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                name="categoryIds"
                value={category.id}
                defaultChecked={seleccionadas.has(category.id)}
                className="size-4 accent-primary"
              />
              {category.name}
            </label>
          ))}
        </div>

        <FieldError
          id="categoryIds-error"
          errors={state.fieldErrors?.categoryIds}
        />
      </fieldset>

      <div className="grid gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isAvailable"
            defaultChecked={product?.is_available ?? true}
            className="size-4 accent-primary"
          />
          Disponible
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={product?.is_featured ?? false}
            className="size-4 accent-primary"
          />
          Destacado, aparece primero en tu catálogo
        </label>
      </div>

      <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
    </form>
  );
}
