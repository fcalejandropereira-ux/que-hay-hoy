# ¿Qué hay hoy?

Plataforma local de descubrimiento comercial que conecta consumidores con
negocios de **San Miguel, El Salvador** mediante promociones, productos,
novedades y recomendaciones personalizadas, y que da a los negocios
herramientas de publicación, promoción y analítica.

La pregunta que responde el producto:

> **¿Qué puedo descubrir, comprar o aprovechar hoy en San Miguel?**

---

## Estado actual

**Fase 0 — Fundación.** El proyecto está inicializado y funcionando, pero
todavía no tiene funcionalidad de producto: no hay autenticación, negocios,
productos ni publicaciones. Solo existe una landing mínima que confirma que
la aplicación arranca y que la conexión con Supabase es correcta.

El roadmap completo está en [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## Stack

| Capa            | Tecnología                                       |
| --------------- | ------------------------------------------------ |
| Framework       | Next.js 16 (App Router, React Server Components) |
| Lenguaje        | TypeScript (modo estricto)                       |
| UI              | React 19, Tailwind CSS v4, shadcn/ui (Radix)     |
| Backend / datos | Supabase (PostgreSQL 17, Auth, Storage)          |
| Seguridad       | Row Level Security de PostgreSQL                 |
| Hosting         | Vercel                                           |
| Calidad         | ESLint 9, Prettier, `tsc --noEmit`               |

---

## Requisitos

- **Node.js 20.9 o superior** (probado con Node 24)
- **npm 10 o superior**
- Una cuenta de [Supabase](https://supabase.com) (el proyecto ya está creado,
  ver más abajo)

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
# {"status":"ok", ... "checks":{"supabase":{"ok":true,"httpStatus":200}}}
```

Si `status` es `degraded`, revisa las variables de entorno.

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

---

## Estructura del proyecto

```
que-hay-hoy/
├── docs/                      Documentación viva del proyecto
│   ├── ARCHITECTURE.md        Arquitectura, capas y convenciones
│   ├── DATA-MODEL.md          Modelo de datos conceptual (aún no implementado)
│   ├── ROADMAP.md             Fases del producto
│   ├── SECURITY.md            Modelo de seguridad y RLS
│   └── decisions/             ADRs: decisiones técnicas y su porqué
├── public/                    Assets estáticos
├── src/
│   ├── app/                   Rutas (App Router)
│   │   ├── (public)/          Área pública: landing y, más adelante, explorar
│   │   ├── api/health/        Endpoint de diagnóstico
│   │   ├── layout.tsx         Layout raíz: fuentes, metadata, <html lang="es">
│   │   ├── not-found.tsx      404
│   │   └── globals.css        Tailwind + tokens de diseño de shadcn/ui
│   ├── components/
│   │   ├── layout/            Header y footer del sitio
│   │   └── ui/                Componentes de shadcn/ui (generados por su CLI)
│   ├── config/
│   │   └── site.ts            Nombre, descripción y ciudad activa
│   ├── features/              Módulos de dominio (ver features/README.md)
│   ├── hooks/                 Hooks de React compartidos
│   ├── lib/
│   │   ├── env.ts             Validación de variables de entorno
│   │   ├── utils.ts           Utilidades (cn)
│   │   └── supabase/          Clientes de Supabase (browser, server, sesión)
│   ├── types/
│   │   └── database.ts        Tipos generados desde el esquema (no editar)
│   └── proxy.ts               Refresco de sesión en cada petición (Next 16)
├── supabase/
│   └── migrations/            Migraciones SQL versionadas (vacío en Fase 0)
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
2. Abre el proyecto (o **New project** para crear uno; elige una región
   cercana a El Salvador, por ejemplo `us-east-1`).
3. Ve a **Project Settings → Data API** y copia la **Project URL** a
   `NEXT_PUBLIC_SUPABASE_URL`.
4. Ve a **Project Settings → API Keys** y copia la clave **publishable**
   (`sb_publishable_...`) a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Nunca copies la clave `service_role` / secret a un archivo `NEXT_PUBLIC_*`.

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
