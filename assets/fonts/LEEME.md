# Letras para las imágenes que dibuja el servidor

`nunito-700.ttf` y `nunito-900.ttf` son **Nunito** (Bold y Black), la letra de
los titulares de la web, en el subconjunto latino: 231 signos, con los del
español (¿ ¡ ñ á « » · …).

Las usa solo el cartel de una publicación sin foto
(`src/app/(public)/negocios/[slug]/[id]/cartel/route.tsx`, ADR 0040). La web
en sí no las toca: sus letras las sirve `next/font` desde el layout raíz.
Están aquí porque `ImageResponse` necesita el archivo de la letra —en `ttf`,
`otf` o `woff`; no admite `woff2` ni letras variables— y lo lee del disco.

- **De dónde salen:** Fontsource (`@fontsource/nunito` 5.3.0), que publica
  las de Google Fonts ya separadas por peso:
  `https://cdn.jsdelivr.net/fontsource/fonts/nunito@latest/latin-900-normal.ttf`
  (y `latin-700-normal.ttf`). Descargadas el 2026-11-13.
- **Licencia:** SIL Open Font License 1.1 (<https://openfontlicense.org>).
  Copyright 2014 The Nunito Project Authors
  (<https://github.com/googlefonts/nunito>). Permite usarlas, incluirlas y
  redistribuirlas con el producto, con este aviso.
- **En Vercel** las incluye `outputFileTracingIncludes`, en `next.config.ts`.
  Si se cambia el nombre de un archivo, hay que cambiarlo allí y en la ruta.
