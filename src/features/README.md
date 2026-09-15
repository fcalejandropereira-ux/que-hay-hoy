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
| `discovery`  | 4    | Pendiente    |
| `favorites`  | 4    | Pendiente    |
| `promotions` | 5    | Pendiente    |
| `analytics`  | 6    | Pendiente    |
| `admin`      | 7    | Pendiente    |
