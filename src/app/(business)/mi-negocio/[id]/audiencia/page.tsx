import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AudienceChart,
  CONTACT_METHOD_LABEL,
  getAudienceDaily,
  getAudienceTotals,
  getContactBreakdown,
  variacion,
} from "@/features/analytics";
import { requireMyBusiness } from "@/features/businesses";
import { PlanLimitNotice, getPlanStatus } from "@/features/plans";

export const metadata: Metadata = {
  title: "Audiencia",
};

const PERIODOS = [7, 30, 90] as const;

function leerDias(valor: string | string[] | undefined): number {
  const crudo = Array.isArray(valor) ? valor[0] : valor;
  const numero = Number(crudo);
  return PERIODOS.includes(numero as (typeof PERIODOS)[number]) ? numero : 30;
}

/**
 * Audiencia de un negocio.
 *
 * Todo lo que se ve aquí sale de funciones agregadas de la base de datos. La
 * tabla de eventos no tiene política de lectura y no la va a tener: un negocio
 * ve cuánta gente vino, nunca quién. Ver `docs/SECURITY.md` y el ADR 0019.
 */
export default async function AudienciaPage(
  props: PageProps<"/mi-negocio/[id]/audiencia">,
) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;
  const { business } = await requireMyBusiness(id);
  const plan = await getPlanStatus(business.id);

  // El plan Gratis ve los totales de sus últimos días y nada más. La base de
  // datos ya recorta el periodo y niega la serie y el desglose (ADR 0025);
  // aquí solo se evita pedir lo que se sabe que va a negarse.
  const limite = plan.audienceDays;
  const dias =
    limite === null ? leerDias(searchParams.dias) : Math.min(limite, 7);
  const completo = limite === null;

  const [totales, serie, metodos] = await Promise.all([
    getAudienceTotals(business.id, dias),
    completo ? getAudienceDaily(business.id, dias) : [],
    completo ? getContactBreakdown(business.id, dias) : [],
  ]);

  const sinDatos = totales.personas === 0 && totales.contactos === 0;

  return (
    <Pantalla className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <Link
          href={`/mi-negocio/${business.id}`}
          className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
        >
          ← {business.name}
        </Link>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
          Audiencia
        </h1>
      </div>

      {completo ? (
        <nav aria-label="Periodo" className="flex flex-wrap gap-2">
          {PERIODOS.map((periodo) => (
            <Badge
              key={periodo}
              asChild
              variant={periodo === dias ? "default" : "outline"}
            >
              <Link
                href={`/mi-negocio/${business.id}/audiencia?dias=${periodo}`}
              >
                {periodo} días
              </Link>
            </Badge>
          ))}
        </nav>
      ) : (
        <p className="text-sm text-muted-foreground">Últimos {dias} días.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Metrica
          titulo="Personas que vieron tu negocio"
          valor={totales.personas}
          previo={totales.personasPrevias}
          dias={dias}
        />
        <Metrica
          titulo="Personas que te contactaron"
          valor={totales.contactos}
          previo={totales.contactosPrevios}
          dias={dias}
        />
      </div>

      {!completo && (
        <PlanLimitNotice businessId={business.id}>
          Con Pro ves 30 y 90 días, cuánta gente vino cada día y si te
          escribieron por WhatsApp, te llamaron o fueron a tu web.
        </PlanLimitNotice>
      )}

      {sinDatos ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Todavía no hay datos</CardTitle>
            <CardDescription>
              {business.status === "approved"
                ? "Tu negocio está publicado, pero aún no ha recibido visitas en este periodo. Publicar una promoción es la forma más rápida de aparecer en la portada."
                : "Tu negocio todavía no es visible al público, así que no puede recibir visitas."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        completo && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Día a día</CardTitle>
              <CardDescription>
                Personas distintas que vieron tu negocio cada día.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AudienceChart dias={serie} />
            </CardContent>
          </Card>
        )
      )}

      {metodos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cómo te contactaron</CardTitle>
            <CardDescription>
              Personas distintas que pulsaron cada botón.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2">
              {metodos.map((metodo) => (
                <li
                  key={metodo.metodo}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span>{CONTACT_METHOD_LABEL[metodo.metodo]}</span>
                  <span className="font-medium">{metodo.personas}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Qué miden estos números</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-muted-foreground">
          <p>
            Contamos <strong>personas</strong>, no visitas: quien abre tu perfil
            diez veces en una hora cuenta una vez.
          </p>
          <p>
            Tu propio equipo no cuenta. Revisar tu perfil no infla tus números.
          </p>
          <p>
            No sabemos quién te visitó, y tú tampoco lo verás nunca aquí: solo
            guardamos cuántos, no quiénes.
          </p>
        </CardContent>
      </Card>
    </Pantalla>
  );
}

function Metrica({
  titulo,
  valor,
  previo,
  dias,
}: {
  titulo: string;
  valor: number;
  previo: number;
  dias: number;
}) {
  const cambio = variacion(valor, previo);

  return (
    <Card>
      <CardHeader>
        <CardDescription>{titulo}</CardDescription>
        <CardTitle className="text-3xl tabular-nums">{valor}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          {cambio === null
            ? `En los ${dias} días anteriores no hubo con qué comparar.`
            : `${cambio >= 0 ? "+" : ""}${cambio}% frente a los ${dias} días anteriores.`}
        </p>
      </CardContent>
    </Card>
  );
}
