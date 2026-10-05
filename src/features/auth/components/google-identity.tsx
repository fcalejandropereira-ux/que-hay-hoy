"use client";

import Script from "next/script";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";

import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";

import { signInWithGoogleIdTokenAction } from "../actions";

/**
 * El botón oficial de Google, y One Tap, en la propia web (ADR 0034).
 *
 * Google habla con quehayhoysv.com, no con supabase.co: su ventana dice
 * «Inicia sesión en quehayhoysv.com». Devuelve un token de identidad que
 * `signInWithGoogleIdTokenAction` canjea en Supabase por una sesión.
 *
 * Mientras el script de Google no ha pintado su botón se ve `children`, el
 * formulario de siempre, que funciona sin JavaScript. Si el script no carga
 * (sin red, un bloqueador), se queda ese y no se pierde nada.
 */
export function GoogleIdentity({
  clientId,
  next,
  context,
  oneTap,
  children,
}: {
  clientId: string;
  next: string;
  /** Cambia el texto de One Tap: «Inicia sesión» o «Regístrate». */
  context: "signin" | "signup";
  /** Además del botón, el aviso de Google con la cuenta que ya tiene abierta. */
  oneTap: boolean;
  children: React.ReactNode;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [scriptListo, setScriptListo] = useState(false);
  const [pintado, setPintado] = useState(false);
  const [error, setError] = useState<string>();
  const [entrando, startTransition] = useTransition();

  const nonce = useRef("");

  // Google llama a la función que se le dio al inicializar; como evento de
  // efecto, ve siempre el `next` de este render sin volver a inicializar.
  const alRecibir = useEffectEvent((credential: string) => {
    setError(undefined);
    startTransition(async () => {
      const resultado = await signInWithGoogleIdTokenAction({
        credential,
        nonce: nonce.current,
        next,
      });
      // Si fue bien, la acción ya redirigió y no se llega aquí.
      setError(resultado.error);
    });
  });

  useEffect(() => {
    const div = contenedor.current;
    const id = window.google?.accounts.id;
    if (!scriptListo || !div || !id) return;

    let cancelado = false;

    void (async () => {
      const { original, cifrado } = await crearNonce();
      if (cancelado) return;
      nonce.current = original;

      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => alRecibir(credential),
        nonce: cifrado,
        context,
        ux_mode: "popup",
        auto_select: false,
        cancel_on_tap_outside: true,
        itp_support: true,
        // Chrome ya solo enseña One Tap a través de FedCM.
        use_fedcm_for_prompt: true,
      });

      id.renderButton(div, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        locale: "es",
        // Google pide el ancho en píxeles, entre 200 y 400. Se mide el padre:
        // este div sigue oculto hasta que el botón está pintado.
        width: Math.min(
          400,
          Math.max(200, Math.floor(div.parentElement?.offsetWidth ?? 0)),
        ),
      });
      setPintado(true);

      if (oneTap) id.prompt();
    })();

    return () => {
      cancelado = true;
      // Que One Tap no se quede abierto en la siguiente pantalla.
      window.google?.accounts.id.cancel();
    };
  }, [scriptListo, clientId, context, oneTap]);

  return (
    <div className="grid gap-2">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptListo(true)}
      />

      {error && <FormAlert error={error} />}

      {/* El botón de Google es un iframe de 44 px; la altura fija evita el salto al aparecer. */}
      <div
        ref={contenedor}
        className={pintado && !entrando ? "flex h-11 justify-center" : "hidden"}
      />

      {entrando && (
        <Button variant="outline" size="lg" className="w-full" disabled>
          Entrando con Google…
        </Button>
      )}

      {!pintado && children}
    </div>
  );
}

/**
 * Un nonce de un solo uso: el original va a Supabase y su SHA-256, en
 * hexadecimal, a Google, que lo firma dentro del token.
 */
async function crearNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const original = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const huella = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(original),
  );
  const cifrado = Array.from(new Uint8Array(huella))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return { original, cifrado };
}

/** Lo poco que se usa de Google Identity Services, sin añadir un paquete de tipos. */
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(opciones: {
            client_id: string;
            callback: (respuesta: { credential: string }) => void;
            nonce?: string;
            context?: "signin" | "signup" | "use";
            ux_mode?: "popup" | "redirect";
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            itp_support?: boolean;
            use_fedcm_for_prompt?: boolean;
          }): void;
          renderButton(
            padre: HTMLElement,
            opciones: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number;
              locale?: string;
            },
          ): void;
          prompt(): void;
          cancel(): void;
        };
      };
    };
  }
}
