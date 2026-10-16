@AGENTS.md

# ¿Qué hay hoy?

Plataforma local de descubrimiento comercial para San Miguel, El Salvador.

Fase actual: **9 terminada** (monetización, ADR 0025 y 0029). La 8 tiene sus
nueve comprobaciones hechas (ADR 0026) y la web vive en `quehayhoysv.com`. El 2026-09-25 hubo una revisión general y un
rediseño completo (ADR 0027 y 0028, y su sección en el ROADMAP), y el
2026-10-15 otro, «la hoja de hoy», que la convierte en una aplicación del
teléfono (ADR 0037: `<Pantalla>`, cabeceras, transiciones y el modo muestra
de desarrollo). Lo que queda
de la 8 son ajustes de panel, en
[`docs/DEPLOY.md`](docs/DEPLOY.md).
Lee [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) antes de escribir código.

## Cómo se trabaja aquí

El producto se construye **por fases** ([`docs/ROADMAP.md`](docs/ROADMAP.md)).
Cada instrucción corresponde a una fase concreta. No adelantes fases
posteriores: si algo hace falta antes de tiempo para no bloquear la
arquitectura, dilo y justifícalo.

Al terminar una fase: probarla, verificar que no rompe lo anterior, explicar
qué se construyó y señalar las decisiones pendientes.

## Reglas no negociables

- **La autorización vive en RLS**, no en el frontend. Toda tabla nueva nace con
  Row Level Security activado y políticas explícitas.
  Ver [`docs/SECURITY.md`](docs/SECURITY.md).
- Ningún secreto en variables `NEXT_PUBLIC_*`. Los secretos viven en
  `src/lib/env-server.ts`, que lleva `server-only`.
- **La clave publicable no autoriza a escribir.** `analytics_events` y
  `content_reports` exigen la cabecera `x-qhh-write`, que pone la fábrica del
  cliente de servidor. El cliente de navegador no la lleva y no debe llevarla
  (ADR 0021).
- El esquema cambia solo por migraciones en `supabase/migrations/`, nunca a
  mano desde el dashboard.
- `src/types/database.ts` está generado: se regenera con `npm run db:types`, no
  se edita.
- Nada de tecnologías nuevas sin un problema presente que las justifique. Si se
  añade una, se documenta como ADR en `docs/decisions/`.
- Estilos con tokens (`bg-background`, `text-muted-foreground`), nunca colores
  literales. La marca son cuatro semillas al principio de `globals.css`
  (ADR 0022): sobre ámbar se escribe en **tinta**, nunca en blanco, y el rojo
  chispa —la variante `hoy` de `Badge`— significa solo «termina hoy».
- Los titulares llevan la tipografía del logo por una regla de `@layer base`.
  Una pantalla nueva no tiene que hacer nada para verse de la casa.
- Los componentes de cliente no importan del `index.ts` de un feature: ese
  barrel arrastra código de servidor al navegador. Importa el módulo concreto.
- Las migraciones son append-only: una aplicada no se edita, se corrige con
  otra encima.
- RLS decide qué filas, no qué columnas. Si una tabla tiene campos que decide
  la plataforma (estado, verificación), hay que retirar el privilegio de esas
  columnas a `authenticated`.
- Una sola política permisiva por rol y acción: varias se evalúan todas en
  cada consulta.
- Las funciones que expone la API se dejan **SECURITY INVOKER** (el valor por
  defecto), para que RLS siga aplicándose. `SECURITY DEFINER` solo para
  ayudantes internos, para devolver agregados que RLS no sabe expresar
  (ADR 0019) y para escribir columnas cuyo privilegio no se le puede dar al rol
  `authenticated` entero (ADR 0020). En esos casos: autorización en la primera
  línea, alcance acotado, nada de SQL dinámico y rastro de la actuación.
- Lo que decide la plataforma —estado, verificación, retirada— es una columna
  distinta de la que controla el negocio. Si se reutilizara la suya, desharía
  la decisión en dos clics.
- La visibilidad de una tabla que cuelga de otra se delega con una subconsulta
  a la tabla padre, en vez de reescribir sus reglas de estado.
- Un CHECK que evalúa a NULL **pasa**. Si una rama exige que haya un dato, hay
  que escribir `is not null` explícitamente.
- **Nada de `upsert` de PostgREST en una tabla con privilegios de UPDATE por
  columna.** Se traduce a `ON CONFLICT DO UPDATE SET` con todas las columnas,
  también la clave, y Postgres rechaza la sentencia entera. Actualizar y, si
  no había fila, insertar. Así se perdieron las ofertas de todas las
  promociones hasta 2026-09-25 (nota del ADR 0017).
- Una sección oscura es `className="dark"`: los tokens cambian solos. Y
  `buttonVariants` fuera de `Button` va siempre dentro de `cn(...)` (ADR 0027).
- **Un formulario con Server Action usa `useFormAction`**, nunca
  `useActionState` + `<form action={...}>` a pelo: React 19 vacía todos los
  campos en cada envío, también cuando la acción devuelve un error. Un importe
  se pide con `MoneyInput` y se valida con `prepararImporte` (`lib/money.ts`),
  nunca con `type="number"`, que descarta `$15` en silencio.
- **Una foto se sube con `ImageField`** (o pasando por `reducirImagen`): una
  Server Action no admite más de 4 MB por envío y una foto de móvil pesa más.
- **SOLO HOY es lo que ocurre hoy, y eso se decide en
  `features/posts/agenda.ts` y en ningún otro sitio** (ADR 0030).
  `starts_at`/`ends_at` dicen cuándo se ve una publicación; `schedule`,
  `occurs_on`, `weekdays`, `time_start` y `duration_minutes`, cuándo pasa.
  En la agenda, brasa es «empieza pronto» y el verde, «ahora mismo».

## Dónde va cada cosa

| Qué                        | Dónde                     |
| -------------------------- | ------------------------- |
| Rutas y pantallas          | `src/app/<grupo>/`        |
| Lógica de dominio          | `src/features/<dominio>/` |
| UI compartida              | `src/components/`         |
| Componentes de shadcn/ui   | `src/components/ui/`      |
| Clientes de Supabase, env  | `src/lib/`                |
| Configuración del producto | `src/config/site.ts`      |
| SQL                        | `supabase/migrations/`    |

## Antes de cada commit

```bash
npm run check    # typecheck + lint + format:check
```
