# 0002 — Supabase como backend y RLS como frontera de seguridad

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

El producto necesita autenticación, base de datos relacional, almacenamiento de
imágenes y, más adelante, geoconsultas y analítica. Es un proyecto de un equipo
pequeño que debe llegar a usuarios reales sin dedicar meses a infraestructura.

## Decisión

Usar **Supabase** (PostgreSQL 17, Auth y Storage) y poner la autorización en
las **políticas Row Level Security** de PostgreSQL, no en la aplicación.

También: usar la **clave publicable** (`sb_publishable_...`) en lugar de la
clave `anon` heredada, y **no** incorporar por ahora ningún cliente con clave
secreta.

## Alternativas consideradas

- **Backend propio (Node/Nest + Postgres)**: control total, pero multiplica el
  trabajo de infraestructura y de autenticación sin aportar nada que el
  producto necesite hoy.
- **Firebase**: excelente tiempo de arranque, pero su modelo de documentos
  encaja mal con un catálogo relacional (negocios, productos, categorías,
  promociones) y con las consultas geográficas y agregadas que vendrán.
- **Autorización solo en la aplicación**: más simple de escribir, pero un único
  fallo de comprobación expone datos de todos los negocios.

## Consecuencias

- La seguridad no depende de recordar una comprobación en cada pantalla: si la
  política no lo permite, la base de datos no lo devuelve.
- Escribir cada tabla cuesta más (hay que pensar sus políticas), y ese coste es
  intencional.
- Las claves publicables se rotan de forma independiente y sin reescribir JWTs.
- Si algún día hiciera falta migrar, la parte difícil (el esquema) es
  PostgreSQL estándar y es portable; lo específico de Supabase queda aislado en
  `src/lib/supabase/`.
