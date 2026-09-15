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

| Grupo        | URL ejemplo              | Audiencia                     | Fase |
| ------------ | ------------------------ | ----------------------------- | ---- |
| `(public)`   | `/`, `/negocios/[slug]`  | Cualquier visitante           | 0 ✓  |
| `(auth)`     | `/login`, `/registro`    | Sin sesión                    | 1 ✓  |
| `(app)`      | `/perfil`, `/onboarding` | Consumidor autenticado        | 1 ✓  |
| `(business)` | `/mi-negocio/[id]`       | Miembros de un negocio        | 2 ✓  |
| `(admin)`    | `/admin/...`             | Administradores de plataforma | 7    |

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

Módulos existentes: `auth`, `profiles`, `categories`, `businesses`. Previstos:
`products`, `posts`, `promotions`, `discovery`, `favorites`, `analytics`,
`admin`.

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

Desde que la cabecera muestra el estado de sesión, todas las rutas se
renderizan bajo demanda. Es lo correcto ahora: casi todo el contenido depende
del usuario.

Cuando el contenido público crezca (Fase 4), habrá que decidir qué partes se
cachean y separar la cabecera del contenido cacheable. Es una decisión de
rendimiento que todavía no tenemos datos para tomar.

---

## 10. Qué NO hay todavía (y es intencional)

No hay librería de estado global, ni ORM, ni capa de caché propia, ni sistema
de tests, ni i18n. Cada una se añadirá cuando una fase concreta la necesite y
se documentará su porqué como ADR. La regla es: **no introducir tecnología sin
un problema presente que la justifique.**
