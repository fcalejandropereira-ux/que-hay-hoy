import type { Metadata } from "next";
import Link from "next/link";

import {
  Contacto,
  DocumentoLegal,
  TablaLegal,
  Titular,
} from "@/components/legal/documento-legal";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: `Qué datos guarda ${siteConfig.name}, para qué, con quién se comparten y cómo pedir que se borren.`,
};

/**
 * La política de privacidad.
 *
 * Describe lo que hace el código, no lo que suele decir una política: si
 * cambia lo que se guarda (un evento nuevo, un proveedor nuevo, una cookie),
 * este texto cambia en el mismo commit. Los datos salen de
 * `features/analytics`, `lib/visitor.ts`, `features/auth/leaked-password.ts`,
 * `nearby-button.tsx`, `components/brand/hoja-del-dia.tsx` y los ADR 0019,
 * 0023, 0025, 0026, 0032 y 0037.
 */
export default function PrivacidadPage() {
  return (
    <DocumentoLegal
      titulo="Política de privacidad"
      lead="Qué datos guardamos, para qué y con quién se comparten. Sin letra pequeña."
      actualizado="15 de octubre de 2026"
      borrador
    >
      <p>
        {siteConfig.name} es una cartelera de los negocios de{" "}
        {siteConfig.city.name}. Para funcionar guarda pocos datos, no los vende
        y no los usa para publicidad. Aquí está todo lo que guarda.
      </p>

      <h2>Quién es el responsable</h2>
      <p>
        <Titular />, persona natural con domicilio en {siteConfig.city.name},{" "}
        {siteConfig.city.country}. Para cualquier cosa sobre tus datos puedes
        escribir <Contacto />.
      </p>

      <h2>Qué datos guardamos</h2>
      <h3>Si solo visitas la web</h3>
      <ul>
        <li>
          Una cookie con un identificador al azar. No lleva tu nombre, tu correo
          ni tu dirección IP: sirve para contar personas distintas en vez de
          recargas de página.
        </li>
        <li>
          Qué perfiles de negocio y qué categorías abres, cuándo entras en «Solo
          hoy», lo que escribes en el buscador y qué botones de contacto pulsas
          (WhatsApp, llamar, cómo llegar, web o redes).
        </li>
        <li>
          Los buscadores y las vistas previas de enlaces no reciben esa cookie
          ni cuentan como visitas.
        </li>
      </ul>

      <h3>Si usas «Ver lo que tengo cerca»</h3>
      <p>
        Tu ubicación, solo cuando pulsas el botón y tu navegador te pide
        permiso. Se redondea a unos 110 metros, se usa para ordenar los negocios
        por distancia y no se guarda en nuestra base de datos.
      </p>

      <h3>Si creas una cuenta</h3>
      <ul>
        <li>
          Tu nombre, tu correo y tu contraseña. La contraseña se guarda cifrada:
          nadie, tampoco nosotros, puede leerla.
        </li>
        <li>Si quieres, una foto de perfil y una breve descripción.</li>
        <li>
          Si entras con Google, Google nos manda tu nombre, tu correo y tu foto.
          Usamos el nombre y el correo; la foto no se guarda. No hay contraseña:
          la comprueba Google.
        </li>
        <li>
          Mientras tengas la sesión iniciada, las visitas y búsquedas del punto
          anterior quedan asociadas a tu cuenta.
        </li>
      </ul>

      <h3>Si registras un negocio</h3>
      <p>
        Los datos del negocio que tú decides publicar: nombre, categoría,
        dirección, ubicación, teléfono, WhatsApp, web, redes, horarios, fotos,
        productos y publicaciones. <strong>Son públicos</strong>: la web existe
        para que la gente los vea.
      </p>

      <h3>Si contratas el plan Pro</h3>
      <p>
        El importe, la forma de pago (transferencia o efectivo) y las fechas de
        cada periodo pagado. No guardamos números de tarjeta ni de cuenta
        bancaria.
      </p>

      <h3>Si avisas de un problema</h3>
      <p>
        El motivo, tu comentario y la cuenta desde la que se envió. El negocio
        afectado no sabe quién avisó.
      </p>

      <h3>Registros técnicos</h3>
      <p>
        La empresa que aloja la web registra la dirección IP de cada petición,
        para la seguridad del sitio y para frenar a quien intente abusar de él.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Mostrar la web y mantener tu sesión iniciada.</li>
        <li>
          Dar a cada negocio estadísticas <strong>agregadas</strong>: cuántas
          personas distintas vieron su perfil y cuántas le contactaron. Un
          negocio nunca sabe quién.
        </li>
        <li>
          Enviarte los correos necesarios: confirmar tu cuenta, recuperar tu
          contraseña y avisarte de que tu plan Pro termina. No enviamos
          publicidad.
        </li>
        <li>Revisar los negocios nuevos, moderar contenido y evitar abusos.</li>
        <li>
          Comprobar que tu contraseña no aparece en filtraciones conocidas. Al
          servicio Have I Been Pwned solo le llegan los cinco primeros
          caracteres de una huella de la contraseña; la contraseña no sale de
          nuestro servidor.
        </li>
      </ul>

      <h2>Con quién se comparten</h2>
      <p>
        Solo con los proveedores que hacen funcionar la web, que tratan los
        datos por cuenta nuestra. Sus servidores están fuera de El Salvador:
      </p>
      <TablaLegal
        columnas={["Proveedor", "Para qué", "Dónde"]}
        filas={[
          ["Supabase", "Base de datos, cuentas e imágenes", "Estados Unidos"],
          ["Vercel", "Alojamiento de la web", "Estados Unidos y red global"],
          ["Resend", "Envío de correos", "Estados Unidos"],
          [
            "Google",
            "Entrar con tu cuenta de Google, si eliges hacerlo",
            "Estados Unidos",
          ],
          ["GitHub", "Copias de seguridad semanales", "Estados Unidos"],
          [
            "Have I Been Pwned",
            "Comprobar contraseñas filtradas, con el fragmento de huella descrito arriba",
            "Red global",
          ],
        ]}
      />
      <p>
        Cuando pulsas WhatsApp, llamar o cómo llegar, sales de esta web hacia
        WhatsApp, tu teléfono o Google Maps, y desde ahí se aplican sus propias
        políticas.
      </p>

      <h2>Cookies</h2>
      <TablaLegal
        columnas={["Cookie", "Para qué", "Cuánto dura"]}
        filas={[
          [
            "qhh_visitante",
            "Contar personas distintas",
            "90 días desde la primera visita",
          ],
          [
            "sb-…-auth-token",
            "Mantener tu sesión iniciada",
            "Hasta que cierras la sesión",
          ],
          [
            "qhh_hoja",
            "Que la hoja de ayer del almanaque de Inicio se arranque solo la primera vez que entras cada día. Guarda la fecha, nada más",
            "2 días",
          ],
        ]}
      />
      <p>No usamos cookies de publicidad ni de terceros.</p>

      <h2>Cuánto tiempo los guardamos</h2>
      <ul>
        <li>Tu cuenta y tu negocio: mientras existan.</li>
        <li>Las visitas y búsquedas: 24 meses. Pasado ese plazo se borran.</li>
        <li>Los pagos del plan Pro: el tiempo que exija la ley.</li>
        <li>Las copias de seguridad: 90 días.</li>
      </ul>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedirnos ver, corregir o borrar tus datos, o cerrar tu cuenta,
        escribiendo <Contacto />. Casi todo lo puedes corregir tú desde{" "}
        <Link href="/perfil">tu perfil</Link> o el panel de tu negocio. Hoy no
        hay un botón para borrar la cuenta: lo hacemos nosotros en un plazo de
        30 días desde que nos lo pidas. Si la cuenta gestiona un negocio, te
        preguntaremos antes si quieres retirarlo o pasárselo a otra persona.
      </p>

      <h2>Seguridad</h2>
      <p>
        La web solo funciona con conexión cifrada (HTTPS), las contraseñas se
        guardan cifradas y la base de datos decide, fila por fila, quién puede
        leer y escribir cada dato.
      </p>

      <h2>Menores de edad</h2>
      <p>
        Para crear una cuenta hay que tener al menos 18 años. No recogemos a
        sabiendas datos de menores.
      </p>

      <h2>Cambios</h2>
      <p>
        Si esta política cambia, cambiará la fecha de arriba. Si el cambio es
        importante, te avisaremos por correo antes de que entre en vigor.
      </p>
    </DocumentoLegal>
  );
}
