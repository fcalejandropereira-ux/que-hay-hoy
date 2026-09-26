import Link from "next/link";

import { ClockAlertIcon, MessageCircleIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/datetime";
import { cn } from "cn";

import { enlaceRenovar, type AvisoDePlan } from "../utils";

/**
 * El aviso de caducidad en el panel: lo mismo que dice el correo (ADR 0029),
 * donde el dueño lo ve aunque no abra el correo.
 *
 * Solo se pinta cuando toca: siete días antes de terminar y hasta treinta
 * después. Fuera de eso, el plan no es asunto de la portada del panel.
 */
export function PlanExpiryNotice({
  aviso,
  businessId,
  businessName,
  conEnlaceAlPlan = true,
}: {
  aviso: AvisoDePlan | null;
  businessId: string;
  businessName: string;
  /** En la propia página del plan sobra el enlace a ella. */
  conEnlaceAlPlan?: boolean;
}) {
  if (!aviso) return null;

  const fecha = formatDate(aviso.fin);
  const whatsapp = enlaceRenovar(businessName);

  const titulo =
    aviso.tipo === "termina"
      ? aviso.dias <= 1
        ? "Tu plan Pro termina en menos de un día"
        : `Tu plan Pro termina en ${aviso.dias} días`
      : "Tu plan Pro terminó";
  const texto =
    aviso.tipo === "termina"
      ? `Termina el ${fecha}. Si lo renuevas antes, los días nuevos se suman a continuación: no pierdes ninguno.`
      : `Terminó el ${fecha} y ahora estás en el plan Gratis. Lo publicado sigue visible, pero no puedes añadir más por encima de sus límites.`;

  return (
    <section
      role="status"
      className="flex flex-col gap-4 rounded-2xl border border-primary/50 bg-accent/40 p-5 sm:flex-row sm:items-center"
    >
      <ClockAlertIcon
        className="size-6 shrink-0 text-marca-brasa"
        aria-hidden
      />
      <div className="grid flex-1 gap-1">
        <p className="font-bold">{titulo}</p>
        <p className="text-sm text-muted-foreground">{texto}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ size: "default" }))}
          >
            <MessageCircleIcon aria-hidden />
            Renovar por WhatsApp
          </a>
        )}
        {conEnlaceAlPlan && (
          <Link
            href={`/mi-negocio/${businessId}/plan`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Ver mi plan
          </Link>
        )}
      </div>
    </section>
  );
}
