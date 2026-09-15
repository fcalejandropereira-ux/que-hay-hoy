"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { Category } from "@/features/categories/types";
import { emptyFormState } from "@/lib/forms";

import { updateBusinessAction } from "../actions";
import type { BusinessWithCategory } from "../types";

export function EditBusinessForm({
  business,
  categories,
}: {
  business: BusinessWithCategory;
  categories: Category[];
}) {
  const [state, formAction] = useActionState(
    updateBusinessAction,
    emptyFormState,
  );

  return (
    <form action={formAction} className="grid gap-6">
      <input type="hidden" name="businessId" value={business.id} />

      <FormAlert error={state.error} success={state.success} />

      <section className="grid gap-5">
        <h2 className="text-sm font-medium">Datos básicos</h2>

        <div className="grid gap-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            name="name"
            required
            defaultValue={business.name}
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
          <FieldError id="name-error" errors={state.fieldErrors?.name} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="categoryId">Categoría</Label>
          <NativeSelect
            id="categoryId"
            name="categoryId"
            required
            defaultValue={business.category_id}
          >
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
          <Label htmlFor="description">Descripción</Label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={1000}
            defaultValue={business.description ?? ""}
            className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <FieldError
            id="description-error"
            errors={state.fieldErrors?.description}
          />
        </div>
      </section>

      <Separator />

      <section className="grid gap-5">
        <h2 className="text-sm font-medium">Imágenes</h2>

        <div className="grid gap-2">
          <Label htmlFor="logo">Logo</Label>
          <Input
            id="logo"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          {state.fieldErrors?.logo ? (
            <FieldError id="logo-error" errors={state.fieldErrors.logo} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Cuadrado, máximo 2 MB.
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="cover">Portada</Label>
          <Input
            id="cover"
            name="cover"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          {state.fieldErrors?.cover ? (
            <FieldError id="cover-error" errors={state.fieldErrors.cover} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Apaisada, máximo 5 MB.
            </p>
          )}
        </div>
      </section>

      <Separator />

      <section className="grid gap-5">
        <h2 className="text-sm font-medium">Contacto</h2>

        <div className="grid gap-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={business.phone ?? ""}
            placeholder="2660 1234"
          />
          <FieldError id="phone-error" errors={state.fieldErrors?.phone} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="whatsapp">WhatsApp</Label>
          <Input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            defaultValue={business.whatsapp ?? ""}
            placeholder="7777 1234"
          />
          <FieldError
            id="whatsapp-error"
            errors={state.fieldErrors?.whatsapp}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="website">Sitio web</Label>
          <Input
            id="website"
            name="website"
            type="url"
            defaultValue={business.website ?? ""}
            placeholder="https://mi-negocio.com"
          />
          <FieldError id="website-error" errors={state.fieldErrors?.website} />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="instagram">Instagram</Label>
            <Input
              id="instagram"
              name="instagram"
              defaultValue={business.instagram ?? ""}
              placeholder="minegocio"
            />
            <FieldError
              id="instagram-error"
              errors={state.fieldErrors?.instagram}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="facebook">Facebook</Label>
            <Input
              id="facebook"
              name="facebook"
              defaultValue={business.facebook ?? ""}
              placeholder="minegocio"
            />
            <FieldError
              id="facebook-error"
              errors={state.fieldErrors?.facebook}
            />
          </div>
        </div>
      </section>

      <Separator />

      <section className="grid gap-5">
        <h2 className="text-sm font-medium">Ubicación</h2>

        <div className="grid gap-2">
          <Label htmlFor="address">Dirección</Label>
          <Input
            id="address"
            name="address"
            required
            defaultValue={business.address}
          />
          <FieldError id="address-error" errors={state.fieldErrors?.address} />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="latitude">Latitud</Label>
            <Input
              id="latitude"
              name="latitude"
              inputMode="decimal"
              defaultValue={business.latitude ?? ""}
              placeholder="13.4833"
            />
            <FieldError
              id="latitude-error"
              errors={state.fieldErrors?.latitude}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="longitude">Longitud</Label>
            <Input
              id="longitude"
              name="longitude"
              inputMode="decimal"
              defaultValue={business.longitude ?? ""}
              placeholder="-88.1833"
            />
            <FieldError
              id="longitude-error"
              errors={state.fieldErrors?.longitude}
            />
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Las coordenadas permiten que la gente te encuentre por cercanía. En
          Google Maps, haz clic derecho sobre tu local y copia los dos números
          que aparecen arriba del menú.
        </p>
      </section>

      <SubmitButton pendingLabel="Guardando...">Guardar cambios</SubmitButton>
    </form>
  );
}
