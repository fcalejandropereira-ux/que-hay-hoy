"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImageIcon, UploadIcon, XIcon } from "lucide-react";
import { cn } from "cn";

import { FieldError } from "@/components/form/field-error";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import { reducirImagen } from "./reducir-imagen";

/**
 * Campo de imagen que se ve antes de guardar.
 *
 * Un `<input type="file">` a secas solo dice el nombre del archivo. Quien sube
 * el logo de su negocio no tiene forma de saber si eligió la foto correcta, si
 * se va a ver recortada, ni —al volver a la pantalla— si la de la vez anterior
 * llegó a subirse. Esto enseña las dos cosas: la imagen que hay guardada y la
 * que está a punto de sustituirla.
 *
 * Al elegir la foto se reduce en el navegador (`reducirImagen`) y es la
 * reducida la que se envía: una foto de móvil sin tocar no cabe en un envío
 * de formulario. Mientras se prepara, el campo no deja enviar el formulario.
 *
 * **La validación de aquí es comodidad, no seguridad.** Avisa del tipo y del
 * peso en el momento de elegir el archivo. Si la imagen no vale, además vacía
 * el campo: antes el aviso salía pero la foto se enviaba igual. El servidor
 * vuelve a comprobar las dos cosas en `uploadBusinessImage` y es esa la que
 * manda: cualquiera puede saltarse esta, porque corre en el navegador.
 */
export function ImageField({
  name,
  label,
  currentUrl,
  maxBytes,
  ladoMaximo = 1600,
  hint,
  aspect = "square",
  errors,
}: {
  name: string;
  label: string;
  /** La imagen que ya está guardada, si la hay. */
  currentUrl?: string | null;
  maxBytes: number;
  /** Lado mayor, en píxeles, al que se reduce la foto antes de subirla. */
  ladoMaximo?: number;
  hint?: string;
  /** `square` para logos y productos, `wide` para portadas. */
  aspect?: "square" | "wide";
  errors?: string[] | undefined;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [archivo, setArchivo] = useState<{
    nombre: string;
    tamano: string;
  } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  // Si se elige otra foto mientras la anterior se reduce, gana la última.
  const eleccion = useRef(0);

  // `createObjectURL` reserva memoria hasta que se revoca a mano. Sin esto,
  // elegir diez fotos seguidas deja diez imágenes retenidas.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const bloquearEnvio = (bloquear: boolean) => {
    // Un campo con `customValidity` impide enviar el formulario: así nadie
    // guarda a medias con la foto aún sin preparar.
    input.current?.setCustomValidity(
      bloquear ? "Espera un momento: estamos preparando la imagen." : "",
    );
  };

  const limpiar = () => {
    eleccion.current++;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setArchivo(null);
    setAviso(null);
    setPreparando(false);
    bloquearEnvio(false);
    if (input.current) input.current.value = "";
  };

  const rechazar = (mensaje: string) => {
    setPreview(null);
    setArchivo(null);
    setAviso(mensaje);
    if (input.current) input.current.value = "";
  };

  const alElegir = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const esta = ++eleccion.current;

    if (preview) URL.revokeObjectURL(preview);

    if (!file) {
      setPreview(null);
      setArchivo(null);
      setAviso(null);
      setPreparando(false);
      bloquearEnvio(false);
      return;
    }

    if (!TIPOS.includes(file.type)) {
      setPreparando(false);
      bloquearEnvio(false);
      rechazar("Ese archivo no es JPG, PNG ni WebP. Elige otro.");
      return;
    }

    setAviso(null);
    setPreview(null);
    setArchivo(null);
    setPreparando(true);
    bloquearEnvio(true);

    const reducida = await reducirImagen(file, { ladoMaximo });
    if (esta !== eleccion.current) return;

    setPreparando(false);
    bloquearEnvio(false);

    if (reducida.size > maxBytes) {
      const mb = (maxBytes / (1024 * 1024)).toFixed(0);
      rechazar(
        `Esa imagen pesa ${formatearPeso(reducida.size)} y el máximo son ${mb} MB. Elige otra.`,
      );
      return;
    }

    if (reducida !== file && input.current) {
      const transferencia = new DataTransfer();
      transferencia.items.add(reducida);
      input.current.files = transferencia.files;
    }

    setPreview(URL.createObjectURL(reducida));
    setArchivo({ nombre: file.name, tamano: formatearPeso(reducida.size) });
  };

  const proporcion = aspect === "wide" ? "aspect-[16/9]" : "aspect-square";
  const mostrada = preview ?? currentUrl ?? null;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>

      <div className="flex items-start gap-4">
        <div
          className={`${proporcion} w-20 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted sm:w-28`}
        >
          {mostrada ? (
            // Es <img> y no next/image a propósito: la vista previa es una URL
            // `blob:` del navegador, que el optimizador no puede procesar.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mostrada}
              alt={
                preview
                  ? "Vista previa de la imagen que acabas de elegir"
                  : `${label}, imagen guardada`
              }
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImageIcon className="size-6" aria-hidden />
            </div>
          )}
        </div>

        <div className="grid min-w-0 flex-1 gap-2">
          {/* El input de archivo del sistema no se deja maquetar y en un móvil
              el navegador corta su texto («Nin…nado»). Se esconde a la vista
              —sigue siendo el que se enfoca, se anuncia y se envía— y lo
              maneja una etiqueta con forma de botón. */}
          <div>
            <input
              ref={input}
              id={id}
              name={name}
              type="file"
              accept={TIPOS.join(",")}
              onChange={alElegir}
              aria-invalid={Boolean(errors?.length) || Boolean(aviso)}
              aria-describedby={`${id}-ayuda`}
              className="peer sr-only"
            />
            <label
              htmlFor={id}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
              )}
            >
              <UploadIcon aria-hidden />
              {mostrada ? "Cambiar imagen" : "Elegir imagen"}
            </label>
          </div>

          <div id={`${id}-ayuda`} className="grid gap-1">
            {preparando ? (
              <p className="text-sm text-muted-foreground" aria-live="polite">
                Preparando la imagen…
              </p>
            ) : aviso ? (
              <p className="text-sm text-destructive">{aviso}</p>
            ) : archivo ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 text-sm">
                  <span className="font-medium">Se subirá al guardar:</span>{" "}
                  <span className="text-muted-foreground">
                    {archivo.nombre} · {archivo.tamano}
                  </span>
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={limpiar}
                >
                  <XIcon aria-hidden />
                  Quitar
                </Button>
              </div>
            ) : currentUrl ? (
              <p className="text-sm text-muted-foreground">
                Esta es la imagen guardada. Elige un archivo solo si quieres
                sustituirla.
              </p>
            ) : hint ? (
              <p className="text-sm text-muted-foreground">{hint}</p>
            ) : null}
          </div>

          <FieldError id={`${id}-error`} errors={errors} />
        </div>
      </div>
    </div>
  );
}

const TIPOS = ["image/jpeg", "image/png", "image/webp"];

function formatearPeso(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
