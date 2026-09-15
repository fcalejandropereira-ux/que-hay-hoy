# 0015 — Búsqueda con el texto completo de PostgreSQL

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 4

## Contexto

El buscador tiene que encontrar un negocio o un producto por su nombre en
español, tal como lo escribe alguien con prisa desde el móvil: sin tildes, en
singular o en plural, a medio teclear.

El proyecto de Supabase tenía tres opciones disponibles:

- **`pg_trgm`**, trigramas: tolera erratas y encuentra subcadenas, pero no
  entiende que "panaderías" y "panadería" son la misma palabra.
- **PGroonga**, un motor de texto completo aparte: muy bueno en idiomas
  distintos del inglés, y una extensión considerable.
- **La búsqueda de texto completo que ya trae PostgreSQL**, con el diccionario
  `spanish` y `unaccent`, ambos disponibles sin instalar nada nuevo.

## Decisión

Se usa la búsqueda de texto completo de PostgreSQL.

Cada tabla buscable tiene una columna `search_vector` generada y almacenada,
con pesos por campo (`A` nombre, `B` descripción, `C` dirección) y un índice
GIN. Lo que teclea una persona se convierte en una `tsquery` de prefijos
(`cafe:* & volcan:*`) dentro de la base de datos, no en la aplicación.

Las funciones que expone la API — `search_businesses()` y `search_products()` —
son **SECURITY INVOKER**, el valor por defecto: se ejecutan con los permisos de
quien llama, así que las políticas RLS de las tablas que leen siguen
aplicándose. Una función de búsqueda `SECURITY DEFINER` habría convertido el
buscador en una puerta trasera para leer lo que RLS oculta.

## Por qué

- Resuelve el problema presente. `unaccent` iguala "café" y "cafe"; el
  diccionario `spanish` iguala "panaderías" y "panadería"; el prefijo `:*`
  encuentra antes de terminar de escribir. Comprobado con las tres.
- No introduce tecnología nueva, que es la regla del proyecto. `unaccent` ya
  estaba instalado desde la Fase 2, para generar los slugs.
- Los pesos ordenan sin reglas en la aplicación: quien busca "café" recibe
  antes el negocio que se llama así que aquel cuya descripción lo menciona.

## Lo que esto no hace

**No tolera erratas.** "ferretria" no encuentra nada. Es el precio de elegir
texto completo en vez de trigramas, y se acepta a sabiendas: en español las
tildes y los plurales fallan mucho más a menudo que las letras cambiadas.

Si las erratas resultan ser un problema real con usuarios reales, `pg_trgm` se
añade **encima** como red de seguridad — "¿querías decir...?" cuando no hay
resultados — sin tocar nada de lo que ya existe. Esa es otra razón para no
haber empezado por PGroonga: sustituirlo después sería rehacer el buscador.

## Detalles que costaron una comprobación

- `unaccent()` está declarada `STABLE`, y una columna generada exige
  `IMMUTABLE`. Hace falta envolverla, que es el modismo documentado de
  PostgreSQL. Es cierto mientras nadie modifique el diccionario; si alguien lo
  hiciera, habría que reconstruir las columnas generadas.
- **La expresión de una columna generada se evalúa con los privilegios de quien
  escribe la fila**, no con los del dueño de la tabla. Sin `grant execute` a
  `authenticated`, crear un producto fallaba con un 42501 desconcertante.
- El ayudante que construye la `tsquery` vive en el esquema `private`, que
  PostgREST no expone. Eso obligó a dar `usage` de ese esquema también a
  `anon`: no lo hace alcanzable desde fuera, solo permite que las funciones
  públicas de búsqueda llamen a sus ayudantes.

## Consecuencias

- Limpiar la entrada es obligatorio y se hace en la base de datos:
  `to_tsquery()` falla con un error de sintaxis en cuanto alguien escribe `&`
  o un paréntesis, y es entrada pública. Hacerlo en la aplicación dejaría la
  puerta abierta a quien llame a la API directamente.
- La consulta se acota a 8 palabras y el límite de resultados a 50 dentro de la
  función: ambos llegan de fuera.
- Las categorías **no** están en el índice. Son 18 filas que ya se cargan en
  memoria, y se buscan allí. Meterlas en el vector habría obligado a mantener
  la columna con un trigger, porque una columna generada no puede mirar otra
  tabla.
- Al añadir una tabla buscable hay que añadirle su `search_vector`, su índice
  GIN y su función. Es repetición, pero explícita: cada tabla decide qué pesa.
