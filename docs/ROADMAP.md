# Roadmap

El producto se construye por fases. Cada fase se implementa, se prueba y se
verifica que no rompe lo anterior antes de empezar la siguiente.

| Fase  | Contenido                                            | Estado        |
| ----- | ---------------------------------------------------- | ------------- |
| **0** | Fundación y arquitectura                             | **Terminada** |
| 1     | Auth, usuarios, perfiles y onboarding                | Siguiente     |
| 2     | Negocios, perfiles de negocio y dashboard de negocio | Pendiente     |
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

Incluye:

- Proyecto Next.js 16 y TypeScript estricto, con Tailwind v4 y shadcn/ui.
- Estructura de carpetas por capas y por dominios.
- Integración con Supabase: clientes de servidor y de navegador, refresco de
  sesión, tipos generados y proyecto creado.
- Variables de entorno validadas y documentadas.
- Landing mínima, página 404 y endpoint de diagnóstico `/api/health`.
- Linting, formato y comprobación de tipos.
- Documentación: arquitectura, seguridad, modelo de datos y ADRs.

Deliberadamente **no** incluye ninguna tabla, ninguna política RLS ni ninguna
pantalla de producto.

---

## Fase 1 — Auth y perfiles (siguiente)

Alcance previsto:

- Registro e inicio de sesión con Supabase Auth.
- Tabla `profiles` enlazada a `auth.users`, creada por trigger y con RLS desde
  el primer día.
- Rutas del grupo `(auth)` y área autenticada mínima.
- Onboarding básico: nombre, avatar e intereses iniciales.
- Primer conjunto de políticas RLS y bucket `avatars` en Storage.

Decisiones a tomar al empezar esa fase:

- Métodos de autenticación: email y contraseña, magic link, Google.
- Si el rol `admin` vive como columna en `profiles` o como tabla aparte.
- Qué campos mínimos exige el onboarding antes de dejar usar la app.

---

## Notas sobre fases posteriores

- La **Fase 2** introduce PostGIS y la relación `business_members`. Es la que
  más condiciona el resto del modelo de datos.
- La **Fase 5** depende de que las publicaciones tengan fechas de inicio y de
  expiración desde la Fase 3: ese campo se diseña antes de necesitarlo.
- La **Fase 6** consume la tabla de eventos, que se diseña en la Fase 4 aunque
  no se explote hasta más tarde.
- La **Fase 12** asume que la ciudad nunca se escribió a fuego en la lógica de
  negocio: hoy vive en `src/config/site.ts` y mañana en una tabla `cities`.
