# Arquitectura

Documento vivo. Describe cómo está organizado el proyecto y **dónde va cada
cosa**, para que añadir una fase nueva no obligue a reorganizar lo existente.

---

## 1. Principio rector: server-first

La aplicación usa el **App Router** de Next.js con React Server Components.

- Los datos se leen en el **servidor** por defecto (Server Components).
- Las escrituras se hacen con **Server Actions** o Route Handlers.
- `"use client"` solo donde hace falta interactividad real (formularios,
  menús, mapas, favoritos optimistas).

Consecuencia práctica: **no construimos una capa de API propia** para el CRUD.
El cliente de Supabase en el servidor habla directo con PostgreSQL y las
políticas RLS deciden qué puede leerse o escribirse. Ver
[`decisions/0001-app-router-server-first.md`](decisions/0001-app-router-server-first.md).

---

## 2. Capas

```
┌─────────────────────────────────────────────────────────┐
│ src/app          Rutas, layouts, pantallas              │  ← qué se ve
├─────────────────────────────────────────────────────────┤
│ src/features     Dominio: queries, actions, componentes │  ← qué hace
├─────────────────────────────────────────────────────────┤
│ src/components   UI compartida (ui/ de shadcn, layout/) │  ← con qué se ve
│ src/lib          Supabase, env, utilidades              │  ← con qué habla
├─────────────────────────────────────────────────────────┤
│ Supabase         PostgreSQL + RLS + Auth + Storage      │  ← la verdad
└─────────────────────────────────────────────────────────┘
```

Regla de dependencias: `app` → `features` → `components`/`lib`.
Nunca al revés, y `features` no importa de otro `features` salvo a través de
su índice público (`features/<x>/index.ts`).

---

## 3. Routing

Usamos **grupos de rutas** (carpetas entre paréntesis) para separar audiencias
sin ensuciar las URLs. Los grupos marcados con ✓ ya existen; el resto se
añadirá en su fase correspondiente:

| Grupo        | URL ejemplo                  | Audiencia                     | Fase |
| ------------ | ---------------------------- | ----------------------------- | ---- |
| `(public)`   | `/`, `/negocios/[slug]`      | Cualquier visitante           | 0 ✓  |
| `(public)`   | `/buscar`, `/categorias`     | Cualquier visitante           | 4 ✓  |
| `(public)`   | `/hoy`                       | Cualquier visitante           | 5 ✓  |
| `(public)`   | `/negocios/[slug]/[id]`      | Cualquier visitante           | ✓    |
| `(business)` | `/mi-negocio/[id]/audiencia` | Miembros de un negocio        | 6 ✓  |
| `(auth)`     | `/login`, `/registro`        | Sin sesión                    | 1 ✓  |
| `(app)`      | `/perfil`, `/onboarding`     | Consumidor autenticado        | 1 ✓  |
| `(business)` | `/mi-negocio/[id]`           | Miembros de un negocio        | 2 ✓  |
| `(admin)`    | `/admin/...`                 | Administradores de plataforma | 7 ✓  |

Cada grupo tiene su propio `layout.tsx` con su navegación y su comprobación de
sesión. La comprobación en el layout es **defensa en profundidad**, no la
frontera de seguridad: la frontera real es RLS.

---

## 4. `src/features` — módulos de dominio

Cada capacidad del producto vive en su propia carpeta, con todo lo suyo junto:

```
src/features/businesses/
├── components/          Componentes específicos del dominio
├── queries.ts           Lecturas (Server Components)
├── actions.ts           Escrituras ("use server")
├── schemas.ts           Validación de entrada
├── types.ts             Tipos derivados de database.ts
└── index.ts             API pública del módulo
```

Motivo: una fase = uno o dos módulos nuevos. Se puede leer, revisar o
reescribir un módulo completo sin recorrer toda la aplicación. Ver
[`decisions/0007-estructura-por-features.md`](decisions/0007-estructura-por-features.md).

Módulos existentes: `auth`, `profiles`, `categories`, `businesses`,
`products`, `posts`, `promotions`, `discovery`, `analytics`. Previstos:
`favorites`, `admin`.

**El `index.ts` es la API del módulo para el servidor.** Un componente de
cliente no puede importarlo, porque reexporta consultas y helpers de sesión que
solo existen en el servidor: debe importar el módulo concreto
(`@/features/profiles/utils`). Los módulos de servidor llevan
`import "server-only"` para que ese error salte con un mensaje claro en vez de
como un fallo confuso del bundler.

---

## 5. Acceso a datos

Tres clientes de Supabase, uno por contexto de ejecución:

| Archivo                   | Dónde se usa                                       |
| ------------------------- | -------------------------------------------------- |
| `lib/supabase/server.ts`  | Server Components, Server Actions, Route Handlers  |
| `lib/supabase/client.ts`  | Client Components (`"use client"`)                 |
| `lib/supabase/session.ts` | Solo desde `src/proxy.ts`, para refrescar el token |

Los tres actúan **en nombre del usuario**: las políticas RLS se aplican
siempre. No existe (todavía) un cliente con `service_role`; cuando haga falta
para tareas de administración, se añadirá aislado y marcado `server-only`.

`src/proxy.ts` (antes `middleware.ts`, renombrado en Next.js 16) solo refresca
la sesión. No toma decisiones de autorización.

---

## 6. Datos y migraciones

- El esquema se versiona como SQL en [`supabase/migrations/`](../supabase/migrations).
- Los tipos TypeScript se **generan** desde el esquema (`npm run db:types`);
  `src/types/database.ts` nunca se edita a mano.
- El modelo conceptual completo está en [`DATA-MODEL.md`](DATA-MODEL.md).

---

## 7. UI

- **Tailwind CSS v4** con tokens de diseño definidos como variables CSS en
  `src/app/globals.css`.
- **shadcn/ui** (base Radix, preset Nova): los componentes se copian al
  repositorio en `src/components/ui/` y son nuestros; se pueden modificar.
- Nada de colores literales en los componentes: siempre tokens
  (`bg-background`, `text-muted-foreground`, `border-border`...), para que el
  tema oscuro y un futuro rebranding sean un cambio de una sola capa.

### La marca

Los colores salen **medidos del logo**, no elegidos: ámbar `#fbae01` (el 70 %
de la marca), tinta `#0d0c0a`, y las dos chispas, roja `#f82940` y naranja
`#ed5d01`. Viven como cuatro semillas al principio de `globals.css` y de ahí
se derivan todos los tokens de shadcn/ui, así que el sitio público, el panel
del negocio y la administración se repintan a la vez.

| Qué                        | Dónde                                              |
| -------------------------- | -------------------------------------------------- |
| Semillas y tokens          | `src/app/globals.css`                              |
| Logo, chispas, nombre      | `src/components/brand/logo.tsx`                    |
| Encabezado de sección      | `src/components/brand/section-title.tsx`           |
| Fila de categorías         | `src/features/categories/components/category-rail` |
| Cabecera, barra de abajo   | `src/components/layout/` (`site-shell.tsx`)        |
| El dorso de la hoja        | `src/components/brand/dorso-de-la-hoja.tsx`        |
| Refrán, luna y fechas      | `src/lib/almanaque.ts` (puro, sin servicios)       |
| Cartel para compartir      | `src/app/(public)/negocios/[slug]/[id]/cartel/`    |
| Generación de los archivos | `scripts/marca.mjs` (a mano, no en cada build)     |

Dos reglas que no son de gusto:

- **Sobre ámbar se escribe en tinta, nunca en blanco.** Blanco da 1,9:1.
- **El rojo chispa solo significa «termina hoy».** Es la variante `hoy` de
  `Badge`. Usarla para otra cosa la vacía de significado.

Cinco gestos de marca, todos en CSS y todos apagados con
`prefers-reduced-motion`: el sol de las pantallas de puerta, el grano del
papel, **la etiqueta** (la pegatina de precio, solo para ofertas), la
tarjeta que se levanta y el latido de la chispa — que es lo único que se
mueve por su cuenta en toda la web.

Desde el rediseño ([ADR 0027](decisions/0027-rediseno-la-cartelera.md)):

- **Una sección de noche es una sección con la clase `dark`.** Todos los
  tokens cambian dentro, así que no hace falta pintar nada a mano.
- **En el móvil la navegación está abajo**, en una barra fija; el perfil de
  un negocio la sustituye por su barra de contacto
  (`data-barra-acciones`).
- **Botones de 40 px y campos de 44 px con letra de 16 px**, para el dedo y
  para que el iPhone no haga zoom al escribir.
- **`buttonVariants` fuera de `Button`, siempre dentro de `cn(...)`.**

Ver [ADR 0022](decisions/0022-identidad-visual.md).

---

## 8. Formularios

Los formularios son HTML normal apuntando a Server Actions, sin librería de
formularios:

- La acción valida con Zod y devuelve un `FormState` (`src/lib/forms.ts`).
- El componente lo consume con `useActionState` y pinta los errores por campo.
- `SubmitButton` lee `useFormStatus`, así que el estado de envío no se duplica
  en cada pantalla.

Funcionan aunque el JavaScript no haya cargado, y la validación vive en un solo
sitio: el servidor. Ver [ADR 0010](decisions/0010-validacion-con-zod.md).

---

## 9. Renderizado y caché

Todas las rutas se renderizan bajo demanda. Hay dos razones, y ninguna es
provisional:

- La cabecera muestra el estado de sesión, así que depende del usuario.
- Desde la Fase 4, el contenido público depende de **cuándo** se pide: el Home
  enseña lo que está vigente en este momento, y una publicación caduca a una
  hora concreta. Una página cacheada enseñaría una oferta terminada.
- Desde la Fase 5 eso deja de ser un matiz: `/hoy` existe precisamente para
  enseñar lo que está a punto de expirar. Cachearla sería enseñar lo contrario
  de lo que promete.

Cachear el contenido público exigiría separar la cabecera del cuerpo y elegir
un tiempo de revalidación más corto que la promoción más corta. Es una decisión
de rendimiento que sigue sin poder tomarse sin datos de tráfico reales, y el
sitio para tomarla es la Fase 8, con el lanzamiento.

## 10. Búsqueda y cercanía

Las dos viven en la base de datos, no en la aplicación:

- **Búsqueda**: columnas `search_vector` generadas, índice GIN y las funciones
  `search_businesses()` / `search_products()`. Ver
  [ADR 0015](decisions/0015-busqueda-texto-completo.md).
- **Cercanía**: `businesses_near()` con `ST_DWithin` sobre el índice GiST. Ver
  [ADR 0016](decisions/0016-ubicacion-del-visitante.md).

Las tres son **SECURITY INVOKER**: se ejecutan con los permisos de quien llama,
así que RLS sigue aplicándose. Es la razón de que ninguna repita las reglas de
visibilidad.

## 11. Analítica

Un solo flujo de eventos (`analytics_events`), escrito desde `recordEvent()`
dentro de `after()`: la escritura ocurre cuando la respuesta ya se envió, y
cualquier fallo se traga. Perder una métrica es un problema menor; perder una
pantalla no lo es.

**Escritura.** Cada evento lleva un `session_id` que sale de una cookie propia
puesta por `src/proxy.ts`. Sin ese identificador no se escribe nada: una fila
sin él no contaría para ninguna métrica. Los clics de contacto sacan al
visitante de la aplicación, así que se registran desde un endpoint
(`POST /api/eventos/contacto`) al que el navegador llama con `keepalive`.

**Lectura.** La tabla no tiene política de SELECT y no la va a tener. Un
negocio ve su audiencia por tres funciones agregadas `SECURITY DEFINER`, que
son la excepción documentada a la regla de la sección 10. Ver
[ADR 0019](decisions/0019-audiencia-agregada.md).

---

## 12. Qué NO hay todavía (y es intencional)

No hay librería de estado global, ni ORM, ni capa de caché propia, ni sistema
de tests, ni i18n, ni **librería de mapas**. Cada una se añadirá cuando una
fase concreta la necesite y se documentará su porqué como ADR. La regla es:
**no introducir tecnología sin un problema presente que la justifique.**

La de mapas es la que está más cerca de hacer falta: mientras las coordenadas
de un negocio se escriban a mano, casi ninguno las tendrá y el listado por
cercanía enseñará muy poco. Ver
[ADR 0016](decisions/0016-ubicacion-del-visitante.md).
