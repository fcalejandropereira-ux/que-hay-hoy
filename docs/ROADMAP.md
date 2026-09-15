# Roadmap

El producto se construye por fases. Cada fase se implementa, se prueba y se
verifica que no rompe lo anterior antes de empezar la siguiente.

| Fase  | Contenido                                            | Estado        |
| ----- | ---------------------------------------------------- | ------------- |
| **0** | Fundación y arquitectura                             | **Terminada** |
| **1** | Auth, usuarios, perfiles y onboarding                | **Terminada** |
| **2** | Negocios, perfiles de negocio y panel de negocio     | **Terminada** |
| 3     | Productos, catálogo y publicaciones                  | Siguiente     |
| 4     | Descubrimiento: Home, categorías y búsqueda          | Pendiente     |
| 5     | Promociones, ofertas y contenido temporal (SOLO HOY) | Pendiente     |
| 6     | Analytics                                            | Pendiente     |
| 7     | Admin y moderación                                   | Pendiente     |
| 8     | Lanzamiento MVP y validación real                    | Pendiente     |
| 9     | Monetización                                         | Pendiente     |
| 10    | Recomendaciones avanzadas                            | Pendiente     |
| 11    | IA                                                   | Pendiente     |
| 12    | Expansión geográfica                                 | Pendiente     |

---

## Fase 0 — Fundación (terminada)

Proyecto Next.js 16 con TypeScript estricto, Tailwind v4 y shadcn/ui;
estructura por capas y por dominios; integración con Supabase; variables de
entorno validadas; landing, 404 y `/api/health`; linting, formato y tipos;
documentación de arquitectura, seguridad, modelo de datos y ADRs.

---

## Fase 1 — Auth y perfiles (terminada)

`profiles` creada por trigger, RLS sobre la propia fila, `platform_admins` y
`private.is_platform_admin()`, bucket `avatars`. Registro, login, logout,
recuperación y cambio de contraseña, confirmación por correo, onboarding y
perfil editable.

Aplazado: los intereses del usuario, que dependen de `categories`.

---

## Fase 2 — Negocios (terminada)

**Base de datos**

- `categories`, con jerarquía prevista (`parent_id`) y 18 categorías sembradas.
- `businesses`, con estado y verificación independientes, PostGIS para la
  ubicación y slug generado por trigger a partir del nombre.
- `business_members`: la pertenencia que autoriza todo lo demás. Quien registra
  el negocio queda como propietario por trigger.
- `business_hours` por tramos, para poder cerrar al mediodía.
- Buckets `business-logos` y `business-covers`.

**Aplicación**

- Alta de negocio con lo mínimo: nombre, categoría y dirección.
- Panel del negocio con su estado explicado, edición de datos y horarios.
- Perfil público con logo, portada, categoría, descripción, horarios y botones
  de contacto (WhatsApp, llamar, cómo llegar, web, redes).
- Directorio público con filtro por categoría.

**Decisiones tomadas en esta fase**

- El alta pide solo tres campos; el resto se completa desde el panel. Menos
  fricción para que un negocio entre.
- Los negocios nacen `pending` y solo los ve su equipo. Aprobarlos es una
  sentencia SQL documentada hasta que exista el panel de administración
  (Fase 7).
- Las categorías admiten jerarquía en el esquema, pero se siembran en un solo
  nivel.
- Privilegios por columna para los campos de moderación, ver
  [ADR 0012](decisions/0012-privilegios-por-columna.md).
- Coordenadas con columnas derivadas y captura manual, ver
  [ADR 0013](decisions/0013-coordenadas.md).

**Aplazado a propósito**

- **Gestión de equipo.** El esquema y las políticas ya permiten varios
  miembros con rol, pero no hay pantalla para invitar: hace falta un flujo de
  invitación por correo, y el correo todavía no está resuelto.
- **Mapa interactivo.** Las coordenadas se escriben a mano hasta la Fase 4.
- **Abierto ahora.** Los horarios se muestran, pero no se calcula si el
  negocio está abierto en este momento.

---

## Fase 3 — Productos y publicaciones (siguiente)

Alcance previsto:

- `products` con precio, precio anterior, imagen y disponibilidad.
- `product_categories`, la relación N:M con el catálogo de categorías.
- `posts`: la tabla central de publicaciones con su campo de tipo y, desde el
  principio, `starts_at` y `ends_at`. Ver
  [ADR 0004](decisions/0004-publicaciones-unificadas.md).
- Gestión de productos y publicaciones desde el panel del negocio.
- Productos y publicaciones visibles en el perfil público.

Decisiones a tomar al empezar:

- Si un producto puede existir sin imagen y sin precio.
- Qué tipos de publicación entran en esta fase y cuáles esperan a la Fase 5.
- Si los productos se ordenan a mano o por fecha.

---

## Notas sobre fases posteriores

- La **Fase 6** consume la tabla de eventos, que se diseña en la Fase 4 aunque
  no se explote hasta más tarde.
- La **Fase 7** debe sustituir la aprobación por SQL por un panel real.
- La **Fase 8** exige cerrar tres asuntos: un proveedor de correo real, activar
  la protección contra contraseñas filtradas en Supabase Auth y borrar los
  datos de prueba de `supabase/seed-dev.sql`.
- La **Fase 12** asume que la ciudad nunca se escribió a fuego en la lógica de
  negocio: hoy vive en `src/config/site.ts` y mañana en una tabla `cities`.
