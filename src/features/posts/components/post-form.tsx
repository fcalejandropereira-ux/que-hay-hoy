"use client";

import { useState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormFeedback } from "@/components/form/form-feedback";
import { ImageField } from "@/components/form/image-field";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { MoneyInput } from "@/components/form/money-input";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Product } from "@/features/products/types";
import type { DiscountType } from "@/features/promotions/types";
import {
  DISCOUNT_TYPE_HINT,
  DISCOUNT_TYPE_LABEL,
} from "@/features/promotions/utils";
import type { FormState } from "@/lib/forms";

import type { Plantilla } from "../plantillas";
import { POST_IMAGE_MAX_BYTES } from "../schemas";
import type { PostType, PostWithPromotion } from "../types";
import {
  POST_TYPES_DISPONIBLES,
  POST_TYPE_LABEL,
  POST_STATUS_LABEL,
} from "../utils";
import { CuandoEs } from "./cuando-es";

type PostAction = (state: FormState, formData: FormData) => Promise<FormState>;

export function PostForm({
  action,
  businessId,
  products,
  post,
  plantilla,
  defaultStartsAt,
  defaultDay,
  submitLabel,
}: {
  action: PostAction;
  businessId: string;
  products: Product[];
  post?: PostWithPromotion;
  /** Valores de partida de una publicación nueva (`PLANTILLAS`). */
  plantilla?: Plantilla;
  defaultStartsAt: string;
  /** Hoy en la ciudad, calculado en el servidor como `defaultStartsAt`. */
  defaultDay: string;
  submitLabel: string;
}) {
  const { state, formProps } = useFormAction(action);
  const [type, setType] = useState<PostType>(
    post?.type ?? plantilla?.type ?? "promotion",
  );
  // Un evento casi siempre tiene hora: al elegirlo se propone «A una hora»,
  // salvo que el negocio ya haya decidido el horario.
  const [conHora, setConHora] = useState(
    post ? post.time_start !== null : Boolean(plantilla?.timeStart),
  );
  // Una plantilla ya decidió el horario, igual que una publicación guardada.
  const [horaTocada, setHoraTocada] = useState(Boolean(post ?? plantilla));
  const [discountType, setDiscountType] = useState<DiscountType>(
    post?.promotion?.discount_type ?? plantilla?.discountType ?? "percentage",
  );

  return (
    <form {...formProps} className="grid gap-5">
      <input type="hidden" name="businessId" value={businessId} />
      {post && <input type="hidden" name="postId" value={post.id} />}

      <div className="grid gap-2">
        <Label htmlFor="type">Tipo</Label>
        <NativeSelect
          id="type"
          name="type"
          value={type}
          onChange={(event) => {
            const nuevo = event.target.value as PostType;
            setType(nuevo);
            if (!horaTocada) setConHora(nuevo === "event");
          }}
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
        <fieldset className="grid gap-4 rounded-xl border border-border p-4">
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
              {discountType === "fixed" ? (
                <MoneyInput
                  id="discountValue"
                  name="discountValue"
                  defaultValue={post?.promotion?.discount_value}
                  placeholder="0.00"
                  aria-invalid={Boolean(state.fieldErrors?.discountValue)}
                />
              ) : (
                <div className="relative">
                  <Input
                    id="discountValue"
                    name="discountValue"
                    type="number"
                    step="1"
                    min="1"
                    max="99"
                    inputMode="numeric"
                    defaultValue={
                      post?.promotion?.discount_value ??
                      plantilla?.discountValue ??
                      ""
                    }
                    placeholder="20"
                    aria-invalid={Boolean(state.fieldErrors?.discountValue)}
                    className="pr-8"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-semibold text-muted-foreground"
                  >
                    %
                  </span>
                </div>
              )}
              <FieldError
                id="discountValue-error"
                errors={state.fieldErrors?.discountValue}
              />
            </div>
          )}

          {discountType === "price" && (
            <div className="grid gap-2">
              <Label htmlFor="promoPrice">Precio con la promoción</Label>
              <MoneyInput
                id="promoPrice"
                name="promoPrice"
                defaultValue={post?.promotion?.promo_price}
                placeholder="0.00"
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
              defaultValue={
                post?.promotion?.conditions ?? plantilla?.conditions ?? ""
              }
              placeholder="Solo para llevar. No acumulable con otras promociones."
              className="w-full resize-y rounded-2xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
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
          defaultValue={post?.title ?? plantilla?.title ?? ""}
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
          defaultValue={post?.body ?? plantilla?.body ?? ""}
          className="w-full resize-y rounded-2xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
        <FieldError id="body-error" errors={state.fieldErrors?.body} />
      </div>

      <ImageField
        name="image"
        label="Imagen"
        currentUrl={post?.image_url}
        maxBytes={POST_IMAGE_MAX_BYTES}
        aspect="wide"
        hint="JPG, PNG o WebP. Opcional."
        errors={state.fieldErrors?.image}
      />

      <CuandoEs
        post={post}
        plantilla={plantilla}
        state={state}
        defaultDay={defaultDay}
        defaultStartsAt={defaultStartsAt}
        conHora={conHora}
        onConHora={(valor) => {
          setConHora(valor);
          setHoraTocada(true);
        }}
      />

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

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
