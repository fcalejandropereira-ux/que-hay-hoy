"use client";

import { useActionState, useState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Product } from "@/features/products/types";
import type { DiscountType } from "@/features/promotions/types";
import {
  DISCOUNT_TYPE_HINT,
  DISCOUNT_TYPE_LABEL,
} from "@/features/promotions/utils";
import { isoToLocalInput } from "@/lib/datetime";
import { emptyFormState, type FormState } from "@/lib/forms";

import type { PostType, PostWithPromotion } from "../types";
import {
  POST_TYPES_DISPONIBLES,
  POST_TYPE_LABEL,
  POST_STATUS_LABEL,
} from "../utils";

type PostAction = (state: FormState, formData: FormData) => Promise<FormState>;

export function PostForm({
  action,
  businessId,
  products,
  post,
  defaultStartsAt,
  submitLabel,
}: {
  action: PostAction;
  businessId: string;
  products: Product[];
  post?: PostWithPromotion;
  defaultStartsAt: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);
  const [type, setType] = useState<PostType>(post?.type ?? "promotion");
  const [discountType, setDiscountType] = useState<DiscountType>(
    post?.promotion?.discount_type ?? "percentage",
  );

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="businessId" value={businessId} />
      {post && <input type="hidden" name="postId" value={post.id} />}

      <FormAlert error={state.error} success={state.success} />

      <div className="grid gap-2">
        <Label htmlFor="type">Tipo</Label>
        <NativeSelect
          id="type"
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as PostType)}
        >
          {POST_TYPES_DISPONIBLES.map((value) => (
            <option key={value} value={value}>
              {POST_TYPE_LABEL[value]}
            </option>
          ))}
        </NativeSelect>
        <FieldError id="type-error" errors={state.fieldErrors?.type} />
      </div>

      {type === "product" && (
        <div className="grid gap-2">
          <Label htmlFor="productId">Producto que destacas</Label>
          <NativeSelect
            id="productId"
            name="productId"
            defaultValue={post?.product_id ?? ""}
          >
            <option value="" disabled>
              Elige un producto
            </option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </NativeSelect>
          {state.fieldErrors?.productId ? (
            <FieldError
              id="productId-error"
              errors={state.fieldErrors.productId}
            />
          ) : (
            products.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Todavía no tienes productos en el catálogo.
              </p>
            )
          )}
        </div>
      )}

      {type === "promotion" && (
        <fieldset className="grid gap-4 rounded-xl border border-border/60 p-4">
          <legend className="px-1 text-sm font-medium">La oferta</legend>

          <div className="grid gap-2">
            <Label htmlFor="discountType">Tipo de descuento</Label>
            <NativeSelect
              id="discountType"
              name="discountType"
              value={discountType}
              onChange={(event) =>
                setDiscountType(event.target.value as DiscountType)
              }
            >
              {(Object.keys(DISCOUNT_TYPE_LABEL) as DiscountType[]).map(
                (value) => (
                  <option key={value} value={value}>
                    {DISCOUNT_TYPE_LABEL[value]}
                  </option>
                ),
              )}
            </NativeSelect>
            <p className="text-sm text-muted-foreground">
              {DISCOUNT_TYPE_HINT[discountType]}
            </p>
          </div>

          {(discountType === "percentage" || discountType === "fixed") && (
            <div className="grid gap-2">
              <Label htmlFor="discountValue">
                {discountType === "percentage"
                  ? "Porcentaje"
                  : "Cuánto se descuenta"}
              </Label>
              <Input
                id="discountValue"
                name="discountValue"
                type="number"
                step={discountType === "percentage" ? "1" : "0.01"}
                min="0"
                inputMode="decimal"
                defaultValue={post?.promotion?.discount_value ?? ""}
                placeholder={discountType === "percentage" ? "20" : "2.00"}
                aria-invalid={Boolean(state.fieldErrors?.discountValue)}
              />
              <FieldError
                id="discountValue-error"
                errors={state.fieldErrors?.discountValue}
              />
            </div>
          )}

          {discountType === "price" && (
            <div className="grid gap-2">
              <Label htmlFor="promoPrice">Precio con la promoción</Label>
              <Input
                id="promoPrice"
                name="promoPrice"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                defaultValue={post?.promotion?.promo_price ?? ""}
                placeholder="5.00"
                aria-invalid={Boolean(state.fieldErrors?.promoPrice)}
              />
              <FieldError
                id="promoPrice-error"
                errors={state.fieldErrors?.promoPrice}
              />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="conditions">Condiciones</Label>
            <textarea
              id="conditions"
              name="conditions"
              rows={2}
              maxLength={300}
              defaultValue={post?.promotion?.conditions ?? ""}
              placeholder="Solo para llevar. No acumulable con otras promociones."
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <FieldError
              id="conditions-error"
              errors={state.fieldErrors?.conditions}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="code">Código</Label>
              <Input
                id="code"
                name="code"
                defaultValue={post?.promotion?.code ?? ""}
                placeholder="VOLCAN20"
              />
              {state.fieldErrors?.code ? (
                <FieldError id="code-error" errors={state.fieldErrors.code} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Opcional. Lo que el cliente dice en caja.
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="stock">Unidades</Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                step="1"
                min="0"
                inputMode="numeric"
                defaultValue={post?.promotion?.stock ?? ""}
                placeholder="20"
              />
              {state.fieldErrors?.stock ? (
                <FieldError id="stock-error" errors={state.fieldErrors.stock} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Opcional. Vacío significa sin límite.
                </p>
              )}
            </div>
          </div>
        </fieldset>
      )}

      <div className="grid gap-2">
        <Label htmlFor="title">Título</Label>
        <Input
          id="title"
          name="title"
          required
          defaultValue={post?.title ?? ""}
          placeholder="Ya tenemos el café de la nueva cosecha"
          aria-invalid={Boolean(state.fieldErrors?.title)}
        />
        <FieldError id="title-error" errors={state.fieldErrors?.title} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="body">Texto</Label>
        <textarea
          id="body"
          name="body"
          rows={4}
          maxLength={1000}
          defaultValue={post?.body ?? ""}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <FieldError id="body-error" errors={state.fieldErrors?.body} />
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="startsAt">Se publica</Label>
          <Input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            required
            defaultValue={
              post ? isoToLocalInput(post.starts_at) : defaultStartsAt
            }
          />
          <FieldError
            id="startsAt-error"
            errors={state.fieldErrors?.startsAt}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="endsAt">Deja de mostrarse</Label>
          <Input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={post ? isoToLocalInput(post.ends_at) : ""}
          />
          {state.fieldErrors?.endsAt ? (
            <FieldError id="endsAt-error" errors={state.fieldErrors.endsAt} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Opcional. Vacío significa sin caducidad.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="status">Estado</Label>
        <NativeSelect
          id="status"
          name="status"
          defaultValue={post?.status ?? "published"}
        >
          <option value="published">{POST_STATUS_LABEL.published}</option>
          <option value="draft">{POST_STATUS_LABEL.draft}</option>
          <option value="archived">{POST_STATUS_LABEL.archived}</option>
        </NativeSelect>
        <p className="text-sm text-muted-foreground">
          Un borrador solo lo ve tu equipo. Las horas se interpretan en hora de
          El Salvador.
        </p>
      </div>

      <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
    </form>
  );
}
