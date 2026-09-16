# ¿Qué hay hoy?

Plataforma local de descubrimiento comercial que conecta consumidores con
negocios de **San Miguel, El Salvador** mediante promociones, productos,
novedades y recomendaciones personalizadas, y que da a los negocios
herramientas de publicación, promoción y analítica.

La pregunta que responde el producto:

> **¿Qué puedo descubrir, comprar o aprovechar hoy en San Miguel?**

---

## Estado actual

**Fase 7 terminada — admin y moderación.** Un negocio puede registrarse,
completar sus datos y horarios, publicar su catálogo, contar novedades y lanzar
promociones. Se le encuentra por búsqueda, por categoría y por cercanía, y
`/hoy` enseña lo que está a punto de acabarse. Ve cuánta gente le vio y cuánta
le contactó, siempre en agregado: personas distintas, nunca quiénes.

Y la plataforma ya tiene quien la gobierne: **aprobar un alta dejó de ser una
sentencia SQL**. En `/admin` se revisan los negocios que esperan, se retira
contenido sin borrarlo y se atienden los avisos del público. Cada decisión
queda firmada, fechada y con su motivo, que el negocio lee en su panel.

**Fase 8 en curso — lanzamiento.** La parte de código está hecha: la escritura
de analítica dejó de aceptar a cualquiera que copie la clave publicable,
hay cabeceras de seguridad, `robots.txt` y `sitemap.xml`. Lo que queda no es
código —proyecto de producción, correo, dominio— y está paso a paso en
[`docs/DEPLOY.md`](docs/DEPLOY.md).

**La web ya tiene cara.** La identidad visual sale del logo —ámbar, tinta y
las dos chispas, medidos sobre sus píxeles— y vive en cuatro variables de
`src/app/globals.css`, así que viste a la vez el sitio público, el panel del
negocio y la administración. Ver
[ADR 0022](docs/decisions/0022-identidad-visual.md).

El roadmap completo está en [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## Stack

| Capa            | Tecnología                                         |
| --------------- | -------------------------------------------------- |
| Framework       | Next.js 16 (App Router, React Server Components)   |
| Lenguaje        | TypeScript (modo estricto)                         |
| UI              | React 19, Tailwind CSS v4, shadcn/ui (Radix)       |
| Tipografía      | Nunito (titulares) y Geist (cuerpo), vía next/font |
| Validación      | Zod, dentro de Server Actions                      |
| Backend / datos | Supabase (PostgreSQL 17, Auth, Storage)            |
| Seguridad       | Row Level Security de PostgreSQL                   |
| Hosting         | Vercel (pendiente de configurar)                   |
| Calidad         | ESLint 9, Prettier, tsc --noEmit                   |

---

## Requisitos

- **Node.js 20.9 o superior** (probado con Node 24)
- **npm 10 o superior**
- Acceso al proyecto de Supabase (ya creado, ver más abajo)

---

## Cómo ejecutarlo localmente

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
#    y completar los valores (ver la sección siguiente)

# 3. Levantar el servidor de desarrollo
npm run dev
```

La aplicación queda en <http://localhost:3000>.

Para comprobar que la conexión con Supabase funciona:

```bash
curl http://localhost:3000/api/health
```

Debe responder `status: ok`. Si responde `degraded`, revisa las variables de
entorno.

### Entrar con una cuenta de prueba

La base de datos de desarrollo tiene dos cuentas ya confirmadas:

| Correo                       | Contraseña           |
| ---------------------------- | -------------------- |
| `prueba.fase1@quehayhoy.dev` | `Prueba-Fase1-2026!` |
| `prueba.ajeno@quehayhoy.dev` | `Prueba-Ajeno-2026!` |

Se crean con [`supabase/seed-dev.sql`](supabase/seed-dev.sql) y hay que
borrarlas antes del lanzamiento.

La base de datos de desarrollo tiene además dos negocios de prueba:
**Cafe El Volcan** (de Ana, publicado y verificado) y **Ferreteria La Union**
(de Beto, en revisión, así que solo la ve él).

> **Registrarte con tu propio correo no funcionará todavía.** Supabase exige
> confirmación por correo y el SMTP integrado está limitado a unos pocos
> envíos por hora. Para probar el registro de principio a fin, desactiva
> temporalmente la confirmación en
> **Dashboard → Authentication → Sign In / Providers → Email → Confirm email**.
> Antes de producción hay que configurar un proveedor de correo real.

---

## Variables de entorno

Todas están documentadas en [`.env.example`](.env.example). `.env.local` no se
versiona nunca.

| Variable                               | Obligatoria | Descripción                                       |
| -------------------------------------- | ----------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí          | URL del proyecto (`https://<ref>.supabase.co`)    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí          | Clave publicable (`sb_publishable_...`)           |
| `NEXT_PUBLIC_SITE_URL`                 | No          | URL canónica. Por defecto `http://localhost:3000` |

La clave publicable **es pública por diseño**: viaja al navegador. La seguridad
real la imponen las políticas RLS de PostgreSQL, nunca el cliente.
Ver [`docs/SECURITY.md`](docs/SECURITY.md).

Si falta una variable obligatoria, la aplicación falla al arrancar con un
mensaje explícito en vez de con un error críptico más adelante.

---

## Scripts

| Script                 | Qué hace                                                   |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo                                     |
| `npm run build`        | Build de producción                                        |
| `npm run start`        | Sirve el build de producción                               |
| `npm run lint`         | ESLint                                                     |
| `npm run lint:fix`     | ESLint con autofix                                         |
| `npm run format`       | Formatea con Prettier                                      |
| `npm run format:check` | Verifica formato sin escribir                              |
| `npm run typecheck`    | Comprobación de tipos                                      |
| `npm run check`        | typecheck + lint + format:check (ejecutar antes de commit) |
| `npm run db:types`     | Regenera `src/types/database.ts` desde Supabase            |

Además, `node scripts/marca.mjs` regenera los archivos del logo (favicon,
icono de iOS, tarjeta para compartir) a partir del original en
`scripts/marca/`. Se ejecuta a mano cuando cambia el logo, no en cada build:
los resultados están versionados.

---

## Estructura del proyecto

```
que-hay-hoy/
├── docs/                      Documentación viva del proyecto
│   ├── ARCHITECTURE.md        Arquitectura, capas y convenciones
│   ├── DATA-MODEL.md          Modelo de datos
│   ├── DEPLOY.md              Guion de despliegue y lanzamiento
│   ├── ROADMAP.md             Fases del producto
│   ├── SECURITY.md            Modelo de seguridad y RLS
│   └── decisions/             ADRs: decisiones técnicas y su porqué
├── src/
│   ├── app/                   Rutas (App Router)
│   │   ├── (public)/          Home, SOLO HOY, buscador, categorías y perfiles
│   │   ├── (auth)/            Login, registro, recuperar contraseña
│   │   ├── (app)/             Área autenticada: perfil, onboarding
│   │   ├── (business)/        Panel del negocio: datos, horarios, audiencia
│   │   ├── (admin)/           Panel de plataforma: altas, contenido, avisos
│   │   ├── auth/callback/     Aterrizaje de los enlaces de correo
│   │   └── api/               Diagnóstico y registro de clics de contacto
│   ├── components/
│   │   ├── brand/             Logo, chispas y encabezado de sección
│   │   ├── form/              Botón de envío, errores de campo, avisos
│   │   ├── layout/            Cabecera, pie y menú de usuario
│   │   └── ui/                Componentes de shadcn/ui
│   ├── config/site.ts         Nombre, descripción y ciudad activa
│   ├── features/              Dominio: auth, profiles, categories,
│   │                          businesses, products, posts, promotions,
│   │                          discovery, analytics, moderation
│   ├── lib/                   env, forms y clientes de Supabase
│   ├── types/database.ts      Tipos generados desde el esquema (no editar)
│   └── proxy.ts               Refresco de sesión en cada petición
├── public/marca/              El logo tal como lo sirve la web
├── scripts/
│   ├── marca.mjs              Genera favicon, icono de iOS y tarjeta social
│   └── marca/                 El logo original, material de partida
├── supabase/
│   ├── migrations/            Migraciones SQL versionadas
│   └── seed-dev.sql           Cuentas de prueba (solo desarrollo)
└── .env.example               Plantilla de variables de entorno
```

Las convenciones de dónde va cada cosa están en
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Configurar Supabase

Ya existe un proyecto creado para desarrollo: **`que-hay-hoy`**
(`yppodpymouneydmuqxtx`, región `us-east-1`, plan gratuito).

Para obtener sus credenciales o crear uno nuevo:

1. Entra a [supabase.com/dashboard](https://supabase.com/dashboard).
2. Abre el proyecto, o pulsa **New project** para crear uno; elige una región
   cercana a El Salvador, por ejemplo `us-east-1`.
3. Ve a **Project Settings → Data API** y copia la **Project URL** a
   `NEXT_PUBLIC_SUPABASE_URL`.
4. Ve a **Project Settings → API Keys** y copia la clave **publishable**
   a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Nunca copies la clave secreta a una variable `NEXT_PUBLIC_*`.

Las migraciones y los tipos se manejan con la CLI de Supabase:

```bash
npx supabase login          # una sola vez
npm run db:types            # regenera src/types/database.ts
```

Detalles en [`supabase/README.md`](supabase/README.md).

---

## Flujo de trabajo

El producto se construye **por fases** (ver [`docs/ROADMAP.md`](docs/ROADMAP.md)).
Cada fase se implementa, se prueba y se verifica que no rompe lo anterior antes
de pasar a la siguiente.

Antes de cada commit:

```bash
npm run check
```

Toda decisión técnica que condicione fases futuras se documenta como un ADR en
[`docs/decisions/`](docs/decisions/).
