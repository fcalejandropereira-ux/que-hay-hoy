import { CircleCheckIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Confirmación de una acción que terminó navegando a otra pantalla.
 *
 * Crear un producto o borrar una publicación no dejan al usuario donde estaba:
 * redirigen a la lista. `FormFeedback` no sirve ahí, porque el formulario que
 * devolvía el mensaje ya no existe. El mensaje viaja en la URL
 * (`?hecho=producto-creado`) y lo pinta la pantalla de destino.
 *
 * Se usa una clave y no el texto entero **a propósito**: si la página
 * imprimiera lo que venga en el parámetro, cualquiera podría mandar un enlace
 * que enseñara el mensaje que quisiera dentro del panel de un negocio, con la
 * pinta de venir de nosotros. Una clave desconocida no pinta nada.
 */
const MENSAJES = {
  "negocio-creado":
    "Negocio creado. Ya puedes completar su perfil; lo revisaremos antes de publicarlo.",
  "producto-creado": "Producto añadido a tu catálogo.",
  "producto-borrado": "Producto eliminado del catálogo.",
  "publicacion-creada": "Publicación creada.",
  "publicacion-borrada": "Publicación eliminada.",
} as const;

export type ClaveFlash = keyof typeof MENSAJES;

/** La ruta con el mensaje enganchado, para usar en `redirect()`. */
export function conMensaje(ruta: string, clave: ClaveFlash): string {
  return `${ruta}?hecho=${clave}`;
}

export function Flash({ clave }: { clave: string | string[] | undefined }) {
  const valor = Array.isArray(clave) ? clave[0] : clave;

  if (!valor || !(valor in MENSAJES)) return null;

  const mensaje = MENSAJES[valor as ClaveFlash];

  return (
    <Alert
      aria-live="polite"
      className="mb-6 border-primary/40 bg-accent/40 text-foreground"
    >
      <CircleCheckIcon className="text-marca-brasa" aria-hidden />
      <AlertDescription className="font-medium text-foreground">
        {mensaje}
      </AlertDescription>
    </Alert>
  );
}
