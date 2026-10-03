# 0032 — Los programas no cuentan como personas

**Fecha:** 2026-10-03 · **Estado:** aceptada · **Fase:** 8

## Contexto

Antes de abrir al público, la tabla `analytics_events` tenía 302 visitantes
distintos. La web solo la habían usado los dos socios. **261 de esos 302
tenían un único evento**: la huella de un programa que pide una página y no
vuelve.

La causa está en el proxy. Para no perder el primer evento de nadie,
`ensureVisitorId` crea el identificador en la primera petición y lo escribe en
la propia petición, antes de que se pinte la página. Un rastreador no guarda
cookies, así que cada página que pide llega sin identificador, recibe uno
nuevo y cuenta como una persona más. Google, Bing, los rastreadores de IA y
las vistas previas de un enlace pegado en WhatsApp o Facebook: todos eran
«personas» en el panel de audiencia.

Es justo la cifra que vende el plan Pro (ADR 0025). Un negocio que paga por
ella y luego no ve clientes deja de creer en la plataforma.

## Decisión

**A un programa no se le da identificador de visitante, y se le quita el que
traiga.** Sin identificador, `recordEvent` no escribe nada (ya era su regla
3). La página se sirve igual: Google la sigue indexando y WhatsApp sigue
sacando la vista previa.

Se reconoce por el agente de usuario, con una expresión regular propia en
`lib/visitor.ts` (`esAutomata`). Un agente vacío también es un programa: un
navegador siempre lo manda.

### Por qué no `userAgent().isBot` de Next.js

Existe y no trae dependencias, pero busca «WhatsApp» en cualquier parte del
agente. La vista previa de un enlace se presenta como `WhatsApp/2.23…`, al
principio; si algún día el navegador integrado de WhatsApp añade su nombre al
final, como hacen Facebook e Instagram, Next.js borraría a las personas que
llegan por el canal que más importa. La expresión propia lo ancla:
`^whatsapp/`.

Tampoco detecta curl, scripts, navegadores sin pantalla ni Lighthouse.

### Por qué no contar solo desde la segunda petición

Esperar a que vuelva la cookie también deja fuera a los rastreadores, pero se
lleva por delante a quien entra desde un enlace, mira un perfil y se va. En
una web que se comparte por WhatsApp, ese es el caso más común.

## Consecuencias

- **Un programa que se haga pasar por un navegador sigue contando.** Contra
  eso quedan la deduplicación por hora (Fase 6) y el límite de frecuencia por
  IP (paso 7 de `DEPLOY.md`). La expresión regular quita el ruido honesto, que
  era casi todo.
- **`(?<!cu)bot`**: «bot» a secas atrapa a los móviles Cubot, que escriben su
  modelo en el agente. La excepción está escrita en la expresión.
- **Los eventos de antes de este cambio no se corrigen**: no se guardó el
  agente de usuario. Se van con la limpieza previa al lanzamiento.

## Comprobado

- 19 agentes de programas (Googlebot, bingbot, GPTBot, ClaudeBot, la vista
  previa de WhatsApp y la de Facebook, TelegramBot, HeadlessChrome, curl,
  python-requests, un agente vacío…) detectados, y 12 de navegadores reales
  —Android de gama baja, Cubot, iPhone, los navegadores integrados de Facebook
  e Instagram, uno con «WhatsApp» al final— sin ningún falso positivo.
- Con el servidor en marcha: Googlebot y la vista previa de WhatsApp reciben
  la portada (200) sin `Set-Cookie`; un Chrome de Android la recibe con
  `qhh_visitante`.
- Contra la base de datos: la misma categoría pedida por Googlebot con una
  cookie válida no escribe ningún evento; pedida por Chrome de Android, sí.
