# 0019 — La audiencia se lee por funciones agregadas, no por RLS

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 6

## Contexto

El requisito de privacidad del producto es explícito: un negocio ve **datos de
audiencia agregados, nunca individuales**. La Fase 4 lo implementó de la forma
más contundente posible — `analytics_events` no tiene política de SELECT, así
que por la API no se lee ni una fila — y dejó el problema abierto: entonces,
¿cómo ve un negocio sus números?

RLS decide **qué filas** se leen. No sabe agregar. No hay política que diga
"puedes ver el recuento pero no las filas".

## Decisión

Tres funciones `SECURITY DEFINER` en `public`, que son la **única** vía de
lectura de esa tabla: `business_audience_totals`, `business_audience_daily` y
`business_contact_methods`.

Es la excepción explícita a la regla del proyecto, que dice que lo que expone
la API se deja `SECURITY INVOKER` para que RLS siga aplicándose. Aquí no puede
aplicarse, porque lo que se expone no son filas sino cuentas.

Lo que las hace seguras no es RLS sino tres propiedades, y **las tres tienen
que seguir siendo ciertas** si alguien las toca:

1. **Comprueban la autorización en la primera línea** y abortan con un 42501.
   Nada se lee antes de comprobar.
2. **Devuelven exclusivamente agregados.** Ninguna devuelve una fila de
   eventos, ni un `user_id`, ni un `session_id`.
3. **No construyen SQL dinámico.** La consulta es fija; de fuera solo entran un
   uuid y un número de días, que además se acota entre 1 y 365.

Los advisors de Supabase marcan estas tres funciones con un WARN
(`authenticated_security_definer_function_executable`). Es correcto que lo
hagan y el aviso se acepta a sabiendas: la propia remediación dice «si no es
intencionado». Lo es.

## Se cuentan personas, no visitas

`count(distinct session_id)`, nunca `count(*)`. Es lo que hace que el número
sea honesto:

- Quien recarga el perfil diez veces cuenta **una**.
- Inflar la cifra exige rotar la cookie en cada visita, no solo pulsar F5.

Un contador de visitas a secas habría sido vanidad y además inflable, así que
no se expone: el panel no enseña «1.432 vistas» en ninguna parte.

El identificador de visitante es un uuid aleatorio en una cookie propia,
httpOnly, de 90 días sin renovar. No lleva correo, ni nombre, ni IP, y no se
cruza con nada. Ver `src/lib/visitor.ts`.

## El propio equipo no cuenta

Las tres funciones excluyen los eventos cuyo `user_id` pertenece a
`business_members` del negocio. Un dueño que revisa su perfil cinco veces al
día se estaría contando a sí mismo, y el primer número que vería sería falso.

## Deduplicación en el esquema, no en la aplicación

Un índice único sobre `(session_id, type, occurred_hour, business_id,
category_id, contact_method, query)` con `nulls not distinct` hace que la misma
persona, el mismo evento y la misma hora escriban **una** fila.

Es lo que mantiene la tabla proporcionada al uso real en vez de al número de
pulsaciones de F5. El `nulls not distinct` no es un detalle: sin él, dos
visitas a SOLO HOY — donde `business_id` es null — nunca chocarían, porque en
un índice único dos nulos son distintos por defecto.

El rechazo por duplicado llega a la aplicación como un error cualquiera y se
traga igual que el resto: la fila que hacía falta ya existe.

## Alternativas consideradas

- **Una política de SELECT que filtre por negocio.** Daría acceso a las filas
  crudas, con `user_id` incluido. Es exactamente lo que el requisito prohíbe.
- **Una vista materializada pública con los agregados.** Habría que refrescarla
  y protegerla igual, y además congela las ventanas de tiempo: el selector de
  7/30/90 días dejaría de ser una consulta y pasaría a ser tres vistas.
- **Agregar en la aplicación con la clave de servicio.** Metería una clave con
  permisos totales en el servidor web para algo que Postgres resuelve solo.

## Lo que sigue sin estar resuelto

Quien llame a la API directamente puede rotar el uuid e inflar los números. No
lo arregla ningún permiso: es analítica escrita desde el cliente. La defensa es
limitar la frecuencia en el borde, y eso pertenece a la Fase 8 con el
despliegue real. **Antes de facturar por estos números hay que hacerlo.**

Tampoco se miden impresiones de publicaciones: saber cuánta gente _vio pasar_
una promoción en un feed exige seguimiento de visibilidad en el navegador. La
alternativa honesta hoy es la que hay — visitas al perfil y clics de contacto,
que son hechos, no estimaciones.
