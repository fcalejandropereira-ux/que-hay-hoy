import "server-only";

/**
 * Variables de entorno **secretas**. Nunca llegan al navegador.
 *
 * Están separadas de `@/lib/env` a propósito. Aquel archivo lo puede importar
 * cualquier componente, también uno de cliente; este lleva `server-only`, así
 * que si alguien lo importa desde el navegador el build falla con un mensaje
 * claro en vez de empaquetar un secreto en el bundle.
 *
 * Ninguna variable de aquí puede llamarse `NEXT_PUBLIC_*`: ese prefijo es
 * exactamente lo que hace que Next.js las sustituya en el código del cliente.
 *
 * Ver `docs/decisions/0008-validacion-de-entorno.md` y
 * `docs/decisions/0021-escritura-de-confianza.md`.
 */

function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === "") {
    // Igual que en `env.ts`, solo los nombres que empiezan por `QHH_`, nunca
    // los valores: aquí sí son secretos. Basta para distinguir "no la puse"
    // de "la escribí distinta".
    const nombres = Object.keys(process.env)
      .filter((clave) => clave.startsWith("QHH_"))
      .sort();

    throw new Error(
      `[env] Falta la variable de entorno secreta ${name}. ` +
        `En local: copia .env.example a .env.local y completa sus valores. ` +
        `En el despliegue: panel del proveedor, y sin el prefijo NEXT_PUBLIC_. ` +
        `Variables QHH_* que este proceso sí ve: ` +
        `${nombres.length > 0 ? nombres.join(", ") : "ninguna"}.`,
    );
  }
  return value.trim();
}

export const serverEnv = {
  /**
   * Secreto que comparten este servidor y la base de datos.
   *
   * Viaja en la cabecera `x-qhh-write` de servidor a Supabase y es lo único
   * que distingue una escritura nuestra de la de cualquiera que copie la clave
   * publicable del HTML. Sin él, la analítica y las denuncias se rechazan con
   * un 42501.
   *
   * Tiene que valer lo mismo que la fila `write_token` de `private.app_secrets`
   * en el proyecto de Supabase al que apunte esta instancia.
   *
   * **Es un getter, y eso importa.** Al leerse solo cuando alguien lo usa, el
   * secreto hace falta al atender una petición y no al construir. Así se puede
   * marcar como sensible en el panel del despliegue —que es lo correcto para
   * un secreto de verdad— sin que el build se caiga por no poder verlo.
   *
   * Lo contrario pasa con las `NEXT_PUBLIC_*` de `./env`: esas Next.js las
   * incrusta en el JavaScript del navegador, así que tienen que estar
   * disponibles al construir y marcarlas como sensibles es una contradicción.
   */
  get writeToken(): string {
    return required("QHH_WRITE_TOKEN", process.env.QHH_WRITE_TOKEN);
  },

  /**
   * Clave de la API de Resend, para los correos que manda la aplicación (los
   * de Auth los manda Supabase por SMTP con la suya). Opcional: sin ella los
   * avisos no salen y la tarea lo dice en su respuesta, pero nada se rompe.
   * Ver `docs/decisions/0029-aviso-de-caducidad.md`.
   */
  get resendApiKey(): string | undefined {
    return process.env.RESEND_API_KEY?.trim() || undefined;
  },

  /**
   * Secreto con el que Vercel firma sus tareas programadas: lo manda como
   * `Authorization: Bearer <CRON_SECRET>`. Sin él, la ruta de la tarea no
   * atiende a nadie.
   */
  get cronSecret(): string | undefined {
    return process.env.CRON_SECRET?.trim() || undefined;
  },
} as const;
