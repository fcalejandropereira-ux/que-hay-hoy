"use client";

import { useState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormFeedback } from "@/components/form/form-feedback";
import { ImageField } from "@/components/form/image-field";
import { MoneyInput } from "@/components/form/money-input";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FormState } from "@/lib/forms";
import { leerImporte } from "@/lib/money";

import type { Product, ProductCategory } from "../types";
import { MAX_PRODUCT_CATEGORIES, PRODUCT_IMAGE_MAX_BYTES } from "../schemas";
import { discountPercent, formatPrice } from "../utils";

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
  const { state, formProps } = useFormAction(action);
  const [precio, setPrecio] = useState(product?.price?.toString() ?? "");
  const [anterior, setAnterior] = useState(
    product?.previous_price?.toString() ?? "",
  );

  // Los errores de precio del servidor valen para lo que se envió. En cuanto
  // se toca un precio dejan de valer, y manda la comprobación en vivo.
  const [preciosTocados, setPreciosTocados] = useState(false);
  const [estadoVisto, setEstadoVisto] = useState(state);
  if (state !== estadoVisto) {
    setEstadoVisto(state);
    setPreciosTocados(false);
  }
  const erroresPrecio = preciosTocados ? undefined : state.fieldErrors?.price;
  const erroresAnterior = preciosTocados
    ? undefined
    : state.fieldErrors?.previousPrice;

  const actual = leerImporte(precio);
  const antes = leerImporte(anterior);
  const alReves = actual !== null && antes !== null && antes <= actual;
  const seleccionadas = new Set(
    (product?.categories ?? []).map((category) => category.id),
  );

  return (
    <form {...formProps} className="grid gap-5">
      <input type="hidden" name="businessId" value={businessId} />
      {product && <input type="hidden" name="productId" value={product.id} />}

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
          className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
        <FieldError
          id="description-error"
          errors={state.fieldErrors?.description}
        />
      </div>

      <fieldset className="grid gap-3">
        <legend className="sr-only">Precio</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="price">Precio</Label>
            <MoneyInput
              id="price"
              name="price"
              defaultValue={product?.price}
              onValueChange={(valor) => {
                setPrecio(valor);
                setPreciosTocados(true);
              }}
              placeholder="0.00"
              aria-invalid={Boolean(erroresPrecio)}
              aria-describedby={erroresPrecio ? "price-error" : "price-ayuda"}
            />
            {erroresPrecio ? (
              <FieldError id="price-error" errors={erroresPrecio} />
            ) : (
              <p id="price-ayuda" className="text-sm text-muted-foreground">
                Vacío si el precio es a consultar.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="previousPrice">
              Precio antes de la oferta{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
            </Label>
            <MoneyInput
              id="previousPrice"
              name="previousPrice"
              defaultValue={product?.previous_price}
              onValueChange={(valor) => {
                setAnterior(valor);
                setPreciosTocados(true);
              }}
              placeholder="0.00"
              aria-invalid={alReves || Boolean(erroresAnterior)}
              aria-describedby={
                alReves || erroresAnterior
                  ? "previousPrice-error"
                  : "previousPrice-ayuda"
              }
            />
            {alReves && actual !== null ? (
              <FieldError
                id="previousPrice-error"
                errors={[
                  `Tiene que ser mayor que ${formatPrice(actual)}. Si no hay rebaja, déjalo vacío.`,
                ]}
              />
            ) : erroresAnterior ? (
              <FieldError id="previousPrice-error" errors={erroresAnterior} />
            ) : (
              <p
                id="previousPrice-ayuda"
                className="text-sm text-muted-foreground"
              >
                Solo si está rebajado: se muestra tachado.
              </p>
            )}
          </div>
        </div>

        {!alReves && <VistaPrecio actual={actual} antes={antes} />}
      </fieldset>

      <ImageField
        name="image"
        label="Imagen"
        currentUrl={product?.image_url}
        maxBytes={PRODUCT_IMAGE_MAX_BYTES}
        hint="JPG, PNG o WebP. Máximo 3 MB. Opcional."
        errors={state.fieldErrors?.image}
      />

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

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

/**
 * Cómo se verá el precio en el catálogo, mientras se escribe. Así se entiende
 * sin explicaciones qué es el «precio antes de la oferta».
 */
function VistaPrecio({
  actual,
  antes,
}: {
  actual: number | null;
  antes: number | null;
}) {
  if (actual === null && antes === null) return null;

  const rebaja = discountPercent(actual, antes);

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm">
      <span className="text-muted-foreground">Se verá así:</span>
      <span className="text-base font-bold tabular-nums">
        {actual === null ? "Precio a consultar" : formatPrice(actual)}
      </span>
      {rebaja !== null && antes !== null && (
        <>
          <span className="text-muted-foreground tabular-nums line-through">
            {formatPrice(antes)}
          </span>
          <span className="font-semibold text-marca-brasa">-{rebaja}%</span>
        </>
      )}
    </p>
  );
}
