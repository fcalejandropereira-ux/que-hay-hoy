# `src/features` — módulos de dominio

Cada capacidad del producto vive aquí, con todo lo suyo junto.

## Forma de un módulo

```
src/features/profiles/
├── components/     Componentes específicos del dominio
├── queries.ts      Lecturas, para Server Components
├── actions.ts      Escrituras, con la directiva de servidor
├── schemas.ts      Validación de la entrada del usuario (Zod)
├── types.ts        Tipos derivados de src/types/database.ts
├── utils.ts        Funciones puras, seguras en cliente y servidor
└── index.ts        API pública del módulo, para el servidor
```

## Reglas

- Un feature **no** importa de otro feature salvo a través de su `index.ts`.
- La UI compartida entre dominios va a `src/components/`, no aquí.
- Las consultas devuelven tipos derivados de `database.ts`; no se reescriben a
  mano los tipos de las tablas.
- Toda escritura verifica la sesión y la pertenencia en el servidor, aunque RLS
  ya la proteja: una Server Action es un endpoint público y no puede dar por
  hecho que se ha llegado a ella desde la pantalla esperada.

### El `index.ts` es la API del módulo para el servidor

Un componente de cliente **no puede** importar del `index.ts`: ese barrel
reexporta consultas y helpers de sesión que solo existen en el servidor, y
arrastrarlos al navegador rompe el build.

Desde un componente de cliente, importa el módulo concreto:

```ts
// ✗ en un componente "use client"
import { initials } from "@/features/profiles";

// ✓
import { initials } from "@/features/profiles/utils";
import type { Profile } from "@/features/profiles/types";
import { signOutAction } from "@/features/auth/actions"; // "use server": sí vale
```

Los módulos de solo servidor llevan `import "server-only"` para que el error
salte con un mensaje claro en vez de como un fallo confuso del bundler.

## Módulos

| Módulo       | Fase | Estado       |
| ------------ | ---- | ------------ |
| `auth`       | 1    | Implementado |
| `profiles`   | 1    | Implementado |
| `categories` | 2    | Implementado |
| `businesses` | 2    | Implementado |
| `products`   | 3    | Implementado |
| `posts`      | 3    | Implementado |
| `discovery`  | 4    | Implementado |
| `analytics`  | 4    | Implementado |
| `promotions` | 5    | Implementado |
| `moderation` | 7    | Implementado |
| `favorites`  | 9    | Pendiente    |

`moderation` es lo que en el plan de la Fase 0 se llamaba `admin`. El nombre
cambió porque el módulo tiene dos caras y solo una es el panel: la otra es el
botón de aviso del perfil público, que usa cualquiera. Separarlas en dos
módulos habría obligado a que uno importara del otro para compartir los mismos
motivos y las mismas etiquetas.

### Cuatro módulos que no siguen la forma habitual

`discovery` **no tiene `queries.ts`**, y es deliberado: buscar negocios es
asunto del módulo `businesses`, y buscar productos del de `products`. Lo que
vive aquí son las piezas que el descubrimiento comparte entre pantallas y que
no pertenecen a ningún dominio: el buscador y el botón de cercanía.

`analytics` **lee solo agregados**. Su `queries.ts` no consulta la tabla: llama
a funciones de la base de datos que devuelven cuentas y nunca filas. La tabla
sigue sin política de SELECT.

`promotions` **no tiene `queries.ts` ni `actions.ts`**: una promoción no
existe sin su publicación, así que quien la lee y la escribe es `posts`, que
es dueño del formulario y del ciclo de vida. Aquí viven su vocabulario — los
tipos de descuento, cómo se resume en una etiqueta — y su presentación.

`moderation` **no escribe ninguna tabla directamente**. Su `actions.ts` llama a
funciones `admin_*` de la base de datos, porque el privilegio sobre las
columnas que decide la plataforma no lo tiene `authenticated` y no debe
tenerlo. La única escritura normal del módulo es la denuncia, y aun ahí el
autor lo pone el servidor. Ver
[ADR 0020](../../docs/decisions/0020-moderacion.md).
