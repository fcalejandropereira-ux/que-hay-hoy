import type { Metadata } from "next";
import Link from "next/link";

import {
  Contacto,
  DocumentoLegal,
  Titular,
} from "@/components/legal/documento-legal";
import { siteConfig } from "@/config/site";
import { PRO_MONTHLY_PRICE, formatUsd } from "@/features/plans";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: `Las reglas de ${siteConfig.name} para quien la visita y para los negocios que publican en ella, con los planes Gratis y Pro.`,
};

/**
 * Los términos de uso, con las condiciones para negocios dentro (`#negocios`).
 *
 * Como la política de privacidad, describen lo que hace la plataforma: el
 * alta en revisión (Fase 2), la moderación con motivo (ADR 0020), los planes y
 * el cobro manual (ADR 0025), el aviso de caducidad (ADR 0029) y que bajar de
 * plan no oculta nada.
 *
 * Los límites del plan Gratis no se escriben aquí: viven solo en
 * `private.plan_limit()` (ADR 0025) y se enseñan en la página del plan de
 * cada negocio. El precio sí, desde la misma constante que usan los correos.
 */
export default function TerminosPage() {
  const precio = formatUsd(PRO_MONTHLY_PRICE);

  return (
    <DocumentoLegal
      titulo="Términos de uso"
      lead={`Las reglas para usar ${siteConfig.name}, y las condiciones para los negocios que publican en ella.`}
      actualizado="3 de octubre de 2026"
      borrador
    >
      <p>
        Al usar esta web aceptas estos términos. Si tienes un negocio en ella,
        también las <a href="#negocios">condiciones para negocios</a> de más
        abajo. Lo que hacemos con tus datos está en la{" "}
        <Link href="/privacidad">política de privacidad</Link>.
      </p>

      <h2>Qué es {siteConfig.name}</h2>
      <p>
        Una cartelera de los negocios de {siteConfig.city.name}: sus
        promociones, productos, novedades y eventos. La ofrece <Titular />,
        persona natural con domicilio en {siteConfig.city.name},{" "}
        {siteConfig.city.country}.
      </p>
      <p>
        <strong>No vendemos nada.</strong> Lo que compras o contratas, lo
        compras o contratas directamente al negocio, y es el negocio quien
        responde de su producto, su precio y su servicio.
      </p>

      <h2>Usar la web</h2>
      <p>
        Mirar la web es gratis y no hace falta cuenta. Lo que no se permite:
      </p>
      <ul>
        <li>
          Usar programas para copiar el contenido en masa o para inflar las
          estadísticas de un negocio.
        </li>
        <li>
          Intentar entrar en cuentas ajenas o saltarse los límites de la web.
        </li>
        <li>Publicar o denunciar contenido falso a sabiendas.</li>
      </ul>

      <h2>Tu cuenta</h2>
      <ul>
        <li>Hay que tener al menos 18 años.</li>
        <li>Los datos que nos des tienen que ser verdaderos.</li>
        <li>
          Eres responsable de tu contraseña y de lo que se haga con tu cuenta.
        </li>
        <li>Una cuenta puede gestionar varios negocios.</li>
      </ul>

      <h2 id="negocios" className="scroll-mt-24">
        Condiciones para negocios
      </h2>

      <h3>Alta y revisión</h3>
      <p>
        Cada negocio nuevo se revisa antes de ser público. Podemos rechazar un
        alta, y si lo hacemos te decimos por qué en tu panel. Quien registra el
        negocio declara que lo representa o que tiene permiso para hacerlo.
      </p>

      <h3>Lo que publicas</h3>
      <ul>
        <li>
          Tiene que ser verdad: precios, descuentos, condiciones, horarios y
          fotos.
        </li>
        <li>
          Una promoción publicada se respeta tal como se anunció mientras esté
          vigente, dentro de las condiciones y las unidades que indicaste.
        </li>
        <li>Necesitas los derechos de las fotos y los textos que subes.</li>
        <li>
          No se permiten productos o servicios ilegales ni contenido engañoso,
          ofensivo o que vulnere derechos de otras personas.
        </li>
      </ul>
      <p>
        Lo publicado sigue siendo tuyo. Nos das permiso para mostrarlo en la
        web, en el cartel con código QR de tu negocio y en los canales de la
        plataforma (redes sociales y WhatsApp) para dar a conocer lo que
        ofreces. Ese permiso termina cuando lo borras o retiras tu negocio.
      </p>

      <h3>Moderación</h3>
      <p>
        Podemos retirar una publicación o suspender un negocio que incumpla
        estas condiciones. Retirar no es borrar: la publicación se queda en tu
        panel con el motivo, y puedes escribirnos para que lo revisemos.
      </p>

      <h3>Estadísticas</h3>
      <p>
        Las cifras de audiencia cuentan personas distintas, siempre en agregado,
        y dejan fuera a los buscadores y programas conocidos. Son una estimación
        honesta, no una garantía de ventas.
      </p>

      <h3>Planes y pagos</h3>
      <ul>
        <li>
          <strong>Gratis</strong>: perfil, catálogo, publicaciones y
          estadísticas básicas, con límites que ves en la página del plan de tu
          negocio.
        </li>
        <li>
          <strong>Pro</strong>: {precio} al mes, IVA incluido. Sin esos límites
          y con las estadísticas completas.
        </li>
        <li>
          Pro se paga por adelantado, por transferencia o en efectivo. El
          periodo empieza cuando registramos el pago o, si renuevas antes de
          tiempo, cuando termina el que tienes.
        </li>
        <li>
          <strong>No se renueva solo.</strong> Te avisamos por correo siete días
          antes y el día que termina.
        </li>
        <li>
          Cuando Pro termina, lo que ya tenías publicado sigue publicado. Solo
          no podrás añadir más mientras estés por encima de los límites de
          Gratis.
        </li>
        <li>
          Si el precio cambia, lo avisamos con 30 días de antelación, y nunca
          afecta a un periodo ya pagado.
        </li>
      </ul>

      <h3>Devoluciones</h3>
      <ul>
        <li>
          <strong>Ocho días para probar.</strong> La primera vez que contratas
          Pro, si en los 8 días siguientes al pago decides que no te sirve, te
          devolvemos el importe completo. Basta con escribirnos.
        </li>
        <li>
          Pasados esos 8 días no se devuelve la parte del mes que queda, pero
          Pro sigue activo hasta el final del periodo pagado.
        </li>
        <li>
          Si pagaste dos veces o de más por error, te devolvemos la diferencia
          completa.
        </li>
        <li>
          Si dejamos de ofrecer Pro o cerramos la web, te devolvemos la parte de
          los días que falten.
        </li>
        <li>
          Si suspendemos tu negocio por incumplir estas condiciones, no hay
          devolución, salvo que la suspensión resulte un error nuestro.
        </li>
        <li>
          Devolvemos por transferencia, o en efectivo si pagaste así, como mucho
          10 días hábiles después de que lo pidas.
        </li>
      </ul>

      <h3>Darse de baja</h3>
      <p>
        Puedes pedirnos que retiremos tu negocio en cualquier momento,
        escribiendo <Contacto />.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        La información de cada negocio es responsabilidad de ese negocio.
        Hacemos lo posible por que la web funcione bien y esté disponible, pero
        puede tener fallos o interrupciones, y no respondemos de los tratos
        entre quien visita la web y los negocios.
      </p>
      <p>
        Si ves algo que no está bien, cada perfil tiene un botón para avisar de
        un problema.
      </p>

      <h2>Cambios en estos términos</h2>
      <p>
        Si cambian, cambiará la fecha de arriba. Si el cambio es importante, lo
        avisaremos por correo antes de que entre en vigor.
      </p>

      <h2>Ley aplicable</h2>
      <p>
        Estos términos se rigen por las leyes de El Salvador. Para cualquier
        desacuerdo, primero escríbenos <Contacto />: casi todo se arregla así.
      </p>
    </DocumentoLegal>
  );
}
