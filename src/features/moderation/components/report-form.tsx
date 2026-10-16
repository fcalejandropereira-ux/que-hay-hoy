"use client";

import { FlagIcon } from "lucide-react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { NativeSelect } from "@/components/form/native-select";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Label } from "@/components/ui/label";
// Los componentes de cliente importan del módulo concreto, no del index del
// feature: ese barrel arrastra las consultas de servidor al navegador.
import { reportContentAction } from "@/features/moderation/actions";
import { REPORT_REASON_LABEL } from "@/features/moderation/utils";
import type { ReportReason } from "@/features/moderation/types";

/**
 * Avisar de un problema, desde el perfil público.
 *
 * Va dentro de un `<details>` y no de un diálogo modal por dos razones. La
 * primera es que un diálogo accesible de verdad significa traer
 * `@radix-ui/react-dialog`, y una dependencia nueva pide una justificación
 * mejor que "queda más moderno". La segunda es que un desplegable nativo ya
 * hace lo que hace falta: se abre con el teclado, se cierra con Escape y no
 * atrapa el foco.
 *
 * Un solo desplegable elige qué se denuncia —el negocio o una de sus
 * publicaciones— porque poner un botón de denuncia en cada tarjeta llenaría
 * la pantalla de una acción que casi nadie usa.
 */
export function ReportForm({
  businessId,
  posts,
}: {
  businessId: string;
  posts: { id: string; title: string }[];
}) {
  const { state, formProps, formKey } = useFormAction(reportContentAction, {
    vaciarAlGuardar: true,
  });

  return (
    <details className="group rounded-2xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm text-muted-foreground hover:text-foreground">
        <FlagIcon className="size-4" aria-hidden />
        Avisar de un problema
      </summary>

      <form
        key={formKey}
        {...formProps}
        className="grid gap-4 border-t px-4 py-4"
      >
        <input type="hidden" name="businessId" value={businessId} />

        <FormAlert error={state.error} success={state.success} />

        {posts.length > 0 && (
          <div className="grid gap-2">
            <Label htmlFor="target">Qué quieres reportar</Label>
            <NativeSelect id="target" name="target" defaultValue="business">
              <option value="business">Este negocio</option>
              {posts.map((post) => (
                <option key={post.id} value={post.id}>
                  {post.title}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
        {posts.length === 0 && (
          <input type="hidden" name="target" value="business" />
        )}

        <div className="grid gap-2">
          <Label htmlFor="reason">Motivo</Label>
          <NativeSelect id="reason" name="reason" defaultValue="misleading">
            {(Object.keys(REPORT_REASON_LABEL) as ReportReason[]).map(
              (reason) => (
                <option key={reason} value={reason}>
                  {REPORT_REASON_LABEL[reason]}
                </option>
              ),
            )}
          </NativeSelect>
          <FieldError id="reason-error" errors={state.fieldErrors?.reason} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="note">Cuéntanos más</Label>
          <textarea
            id="note"
            name="note"
            rows={3}
            maxLength={500}
            placeholder="Qué pasó exactamente."
            className="w-full resize-y rounded-2xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
          {state.fieldErrors?.note ? (
            <FieldError id="note-error" errors={state.fieldErrors.note} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Opcional, pero ayuda. Lo lee una persona del equipo.
            </p>
          )}
        </div>

        <SubmitButton pendingLabel="Enviando...">Enviar aviso</SubmitButton>
      </form>
    </details>
  );
}
