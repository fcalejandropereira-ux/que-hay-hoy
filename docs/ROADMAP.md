# Roadmap

El producto se construye por fases. Cada fase se implementa, se prueba y se
verifica que no rompe lo anterior antes de empezar la siguiente.

| Fase  | Contenido                                            | Estado        |
| ----- | ---------------------------------------------------- | ------------- |
| **0** | Fundación y arquitectura                             | **Terminada** |
| **1** | Auth, usuarios, perfiles y onboarding                | **Terminada** |
| 2     | Negocios, perfiles de negocio y dashboard de negocio | Siguiente     |
| 3     | Productos, catálogo y publicaciones                  | Pendiente     |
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

- Proyecto Next.js 16 y TypeScript estricto, con Tailwind v4 y shadcn/ui.
- Estructura de carpetas por capas y por dominios.
- Integración con Supabase: clientes de servidor y de navegador, refresco de
  sesión, tipos generados y proyecto creado.
- Variables de entorno validadas y documentadas.
- Landing mínima, página 404 y endpoint de diagnóstico `/api/health`.
- Linting, formato y comprobación de tipos.
- Documentación: arquitectura, seguridad, modelo de datos y ADRs.

---

## Fase 1 — Auth y perfiles (terminada)

**Base de datos** (tres migraciones en `supabase/migrations/`)

- `profiles`, 1:1 con `auth.users`, creada por el trigger `handle_new_user`:
  nunca puede existir un usuario autenticado sin perfil.
- RLS: cada usuario solo lee y modifica su propio perfil.
- `platform_admins` y `private.is_platform_admin()`, la primitiva que usarán
  las políticas de las fases siguientes. Ver
  [ADR 0011](decisions/0011-rol-de-administrador.md).
- Bucket `avatars` en Storage, con políticas por carpeta de usuario.

**Aplicación**

- Registro, inicio de sesión y cierre de sesión con correo y contraseña.
- Recuperación y cambio de contraseña.
- Confirmación de cuenta por correo, con `/auth/callback` compatible con los
  dos formatos de enlace que puede generar Supabase.
- Onboarding: nombre y foto antes de entrar al resto de la aplicación.
- Pantalla de perfil con edición de nombre, descripción y avatar.
- Cabecera con menú de usuario, resuelta en el servidor.

**Decisiones tomadas en esta fase**

- Autenticación solo con correo y contraseña. Google se añadirá más adelante:
  el modelo de datos no cambia, `auth.identities` ya contempla varios
  proveedores para un mismo usuario.
- El rol de administrador vive en una tabla aparte, no en `profiles`.
- Zod para validar formularios, sin `react-hook-form`. Ver
  [ADR 0010](decisions/0010-validacion-con-zod.md).

**Aplazado a propósito**

- **Intereses del usuario.** El onboarding iba a pedirlos, pero los intereses
  son categorías y la tabla `categories` no existe hasta la Fase 2. Pedirlos
  ahora como texto libre generaría datos que habría que migrar. Se añadirán al
  onboarding cuando existan categorías reales.
- **Perfiles públicos.** Hoy un usuario solo puede leer su propio perfil.
  Cuando haga falta mostrar quién publicó algo, se abrirá con una vista de
  columnas limitadas, no abriendo la tabla entera.

---

## Fase 2 — Negocios (siguiente)

Alcance previsto:

- Tabla `businesses` con estado (`pending`, `approved`, `rejected`,
  `suspended`) y verificación independiente del estado.
- `business_members` con rol, la única vía de autorización sobre un negocio.
- `business_hours` y `categories`.
- PostGIS: ubicación como `geography(Point, 4326)` con índice GiST.
- Alta de negocio, perfil público del negocio y dashboard básico.
- Buckets `business-logos` y `business-covers`.

Decisiones a tomar al empezar:

- Qué datos son obligatorios para dar de alta un negocio.
- Si un negocio recién creado queda `pending` y quién lo aprueba mientras no
  exista el panel de administración (Fase 7).
- Si las categorías son un árbol o una lista plana en esta primera versión.

---

## Notas sobre fases posteriores

- La **Fase 5** depende de que las publicaciones tengan fechas de inicio y de
  expiración desde la Fase 3: ese campo se diseña antes de necesitarlo.
- La **Fase 6** consume la tabla de eventos, que se diseña en la Fase 4 aunque
  no se explote hasta más tarde.
- La **Fase 8** exige cerrar dos asuntos que hoy están pendientes: un
  proveedor de correo real (el SMTP integrado de Supabase no sirve para
  producción) y borrar las cuentas de prueba de `supabase/seed-dev.sql`.
- La **Fase 12** asume que la ciudad nunca se escribió a fuego en la lógica de
  negocio: hoy vive en `src/config/site.ts` y mañana en una tabla `cities`.
