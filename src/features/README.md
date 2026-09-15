# `src/features` — módulos de dominio

Cada capacidad del producto vive aquí, con todo lo suyo junto. La carpeta está
vacía a propósito: los módulos llegan con su fase.

## Forma de un módulo

```
src/features/businesses/
├── components/     Componentes específicos del dominio
├── queries.ts      Lecturas, para Server Components
├── actions.ts      Escrituras, con la directiva de servidor
├── schemas.ts      Validación de la entrada del usuario
├── types.ts        Tipos derivados de src/types/database.ts
└── index.ts        API pública del módulo
```

## Reglas

- Un feature **no** importa de otro feature salvo a través de su `index.ts`.
- La UI compartida entre dominios va a `src/components/`, no aquí.
- Las consultas devuelven tipos derivados de `database.ts`; no se reescriben a
  mano los tipos de las tablas.
- Toda escritura verifica la pertenencia en el servidor, aunque RLS ya la
  proteja: un error claro es mejor que un fallo silencioso de política.

## Módulos previstos

| Módulo       | Fase |
| ------------ | ---- |
| `auth`       | 1    |
| `profiles`   | 1    |
| `businesses` | 2    |
| `products`   | 3    |
| `posts`      | 3    |
| `discovery`  | 4    |
| `favorites`  | 4    |
| `promotions` | 5    |
| `analytics`  | 6    |
| `admin`      | 7    |
