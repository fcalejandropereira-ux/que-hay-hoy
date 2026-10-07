# 0035 — Pantallas de carga con la forma de la página

**Fecha:** 2026-10-07 · **Estado:** aceptada · **Fase:** prelanzamiento

## Contexto

Ninguna ruta tenía `loading.tsx`. Todas las páginas leen de Supabase en el
servidor, así que al tocar un enlace el navegador se quedaba en la página
anterior, sin ninguna señal, hasta que la nueva estaba entera. En un Android
de gama baja con datos móviles eso es uno o dos segundos de «no pasa nada»:
la gente vuelve a tocar o cree que la web no funciona. Los formularios sí
tenían su «Guardando…»; lo que faltaba era la navegación.

## Decisión

- **`loading.tsx` en cada zona**, con la forma de su página (mismo ancho,
  título, tarjetas o cajas donde van) para que al llegar nada salte:
  - `(public)/loading.tsx`, uno para todas las públicas (título, barra de
    búsqueda y listado). La portada y SOLO HOY abren con un cartel y no se
    parecen tanto; no compensa una por pantalla.
  - El perfil de un negocio y la página de una publicación, la suya cada
    una: es lo que más se toca y lo que más se comparte.
  - «Mis negocios», el panel de un negocio (vale para sus subpantallas),
    la administración y «Mi perfil».
- Las piezas en `components/loading/esqueletos.tsx`, sobre `ui/skeleton.tsx`
  (el de shadcn, sin dependencias nuevas). El contenedor anuncia «Cargando…»
  una vez a los lectores de pantalla; los bloques son decorativos. Con
  «reducir movimiento», no laten.
- **La barra de abajo responde al toque** (`useLinkStatus`): si la página
  aún no ha llegado, la pastilla de la pestaña late. Con `loading.tsx` y la
  precarga casi nunca se ve; está para la red lenta, donde la precarga no
  ha terminado.

Se descartó una barra de progreso global arriba de la pantalla: haría falta
una librería o escuchar la navegación a mano, y no dice qué viene.

## Consecuencias

- **Un negocio o categoría que no existe devuelve 200 con `noindex`, no 404.** Con `loading.tsx`, la respuesta empieza a enviarse antes de que la
  página llame a `notFound()`, y el código ya no se puede cambiar. La página
  que se ve es la misma 404 de siempre y Google no la indexa (Next mete el
  `noindex`), pero Search Console puede listarla como «soft 404». Es lo que
  pasará con los negocios de prueba borrados el 2026-10-07 si Google los
  tenía. Si algún día importa el código exacto, la salida es comprobar el
  slug en el proxy.
- Al entrar desde fuera a una zona con sesión (de la portada a
  `/mi-negocio`), el layout comprueba la sesión antes de pintar nada y ahí
  la pantalla de carga no llega a tiempo: se nota como antes, pero solo en
  ese salto.
- Una pantalla nueva con una forma muy distinta de la de su zona debería
  traer su `loading.tsx`.
