# 0023 — Las contraseñas filtradas se comprueban aquí, no en Supabase

**Fecha:** 2026-09-16 · **Estado:** aceptada · **Fase:** 8

## Contexto

El guion de lanzamiento (paso 2) daba por hecho que activar **Leaked password
protection** en Supabase era un interruptor. Al ir a hacerlo, no estaba:

> Leaked password protection is available on the Pro Plan and above.

El proyecto está en el plan gratuito —el mismo límite que ya obligó a
reutilizar el proyecto de desarrollo como producción— así que esa casilla no
existe en el panel.

El problema que resolvía sigue estando. Una plataforma donde un negocio guarda
su escaparate y sus métricas no puede aceptar `Contrasena123` como contraseña:
aparece **13.019 veces** en las filtraciones conocidas, y las listas que la
contienen son exactamente las que se usan para entrar en cuentas ajenas.

Las tres salidas que se valoraron:

1. **Pasar a Supabase Pro** (25 $/mes). Resuelve esto y además quita el límite
   de dos proyectos, que es lo que de verdad dolería recuperar.
2. **Endurecer solo las reglas de composición** —mayúsculas, dígitos,
   símbolos—, que sí son gratis.
3. **Comprobarlo nosotros** contra HaveIBeenPwned.

Se eligió la tercera.

## Decisión

`src/features/auth/leaked-password.ts` consulta la API pública de **Pwned
Passwords**, que es gratuita y no pide cuenta, antes de crear la cuenta y
antes de cambiar la contraseña.

### La contraseña no sale del servidor

El método se llama **k-anonimato** y es el mismo que usa Supabase Pro:

1. Se calcula el SHA-1 de la contraseña.
2. Se envían **solo los 5 primeros caracteres** del hash.
3. El servicio devuelve todos los sufijos con ese prefijo —del orden de 800 a
   2.000 hashes—.
4. La comparación se hace aquí.

HaveIBeenPwned no ve la contraseña, ni el hash completo, ni cuál de los
sufijos que devolvió era el buscado. Se envía además la cabecera
`Add-Padding`, que iguala el tamaño de todas las respuestas para que el número
de resultados no delate el prefijo a quien mire el tráfico. Comprobado: las
respuestas llegan con entre 15 y 190 líneas de relleno, y esas vienen con
cuenta 0, así que el analizador las descarta.

SHA-1 está roto para firmar. Aquí no se usa como garantía criptográfica: es el
índice del catálogo y nada más.

### Si el servicio falla, se deja pasar

`contrasenaFiltrada` devuelve `"desconocido"` cuando no puede comprobarlo, y
quien llama deja seguir el registro. **Es deliberado.** Una plataforma que no
deja darse de alta porque un tercero está caído es un problema peor que una
contraseña débil, y convierte a HaveIBeenPwned en un punto único de fallo de
nuestro registro. El tiempo de espera está en 2,5 s; medido, la API responde
entre 90 y 480 ms.

### Longitud sí, reglas de composición no

De paso se sube el mínimo de 8 a **10 caracteres** y se decide **no** exigir
mayúsculas, dígitos ni símbolos. No es dejadez: es la recomendación vigente
del NIST (SP 800-63B). Las reglas de composición empujan a `Password1!`, que
las cumple todas y está en las listas; lo que de verdad funciona es longitud
más comprobación contra filtraciones, y ahora tenemos las dos.

La prueba que lo demuestra: `correcthorsebatterystaple` tiene 25 caracteres y
pasaría cualquier regla imaginable de longitud y composición. Se rechaza,
porque aparece 4.173 veces.

## Lo que esto **no** cubre

Conviene decirlo claro, porque no es equivalente a la opción de pago.

La comprobación vive en nuestras Server Actions. La opción de Supabase Pro
vive en el servidor de autenticación. **Quien llame directamente a la API de
Supabase con la clave publicable se la salta**, igual que se salta el mínimo
de 10 caracteres.

El daño posible es acotado: quien haga eso estaría debilitando **su propia**
cuenta, no la de otro, y no gana ningún acceso que no tuviera. Aun así, para
que el mínimo de longitud sí se aplique pase por donde pase, conviene subirlo
también en el panel de Supabase (**Authentication → Providers → Email →
Minimum password length**), que es gratis y lo aplica el servidor de
autenticación.

Si algún día se pasa a Pro, lo correcto es activar la casilla y **borrar este
módulo**, no dejar los dos.

## Alternativas descartadas

- **Pagar el plan Pro solo por esto.** Se descartó por ahora, no por siempre:
  el día que haga falta un entorno de desarrollo separado, el Pro se paga solo
  y esta decisión se revisa.
- **Una librería de «fortaleza de contraseña»** tipo zxcvbn. Pesa cientos de
  kilobytes en el navegador, puntúa con heurísticas y no sabe nada de
  filtraciones reales. Habría sido una dependencia nueva para un resultado
  peor.
- **Descargar el catálogo entero** (decenas de gigabytes) para no depender de
  un tercero. Desproporcionado para una plataforma de una ciudad.
- **Comprobarlo en el navegador.** Habría dado una respuesta más rápida y
  ningún valor: lo que se salta cualquiera es justo lo que corre en el cliente.

## Consecuencias

- No se añade ninguna dependencia. `fetch` y `crypto.subtle` vienen con la
  plataforma. Sigue en pie la regla de no meter tecnología sin justificarla.
- El registro tarda entre 90 y 480 ms más. Aceptable para algo que se hace
  una vez.
- El módulo lleva `server-only`: si alguien lo importa desde un componente de
  cliente, el build falla en vez de mandar la contraseña al navegador.
- El paso 2 de `docs/DEPLOY.md` deja de depender de una casilla que no existe.
- Comprobado de punta a punta en el formulario real: rechaza por longitud,
  rechaza `Contrasena123`, rechaza `correcthorsebatterystaple` y deja pasar
  una contraseña larga e inédita.
