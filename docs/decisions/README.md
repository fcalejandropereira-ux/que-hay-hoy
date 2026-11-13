# Decisiones de arquitectura (ADR)

Cada archivo documenta una decisión que condiciona fases futuras: qué se
decidió, por qué, qué alternativas se descartaron y cómo afecta al futuro.

Una decisión no se borra: si se revierte, se escribe un ADR nuevo que la
sustituya y se marca la anterior como superada.

| #    | Decisión                                                                                                   | Fase |
| ---- | ---------------------------------------------------------------------------------------------------------- | ---- |
| 0001 | [App Router y arquitectura server-first](0001-app-router-server-first.md)                                  | 0    |
| 0002 | [Supabase como backend y RLS como frontera](0002-supabase-backend-y-rls.md)                                | 0    |
| 0003 | [Usuarios y negocios vía business_members](0003-usuarios-y-negocios.md)                                    | 0    |
| 0004 | [Publicaciones unificadas en una tabla](0004-publicaciones-unificadas.md)                                  | 0    |
| 0005 | [Geolocalización con PostGIS](0005-geolocalizacion.md)                                                     | 0    |
| 0006 | [Analytics como flujo central de eventos](0006-analytics-eventos-centralizados.md)                         | 0    |
| 0007 | [Estructura por features](0007-estructura-por-features.md)                                                 | 0    |
| 0008 | [Validación de entorno sin dependencias](0008-validacion-de-entorno.md)                                    | 0    |
| 0009 | [shadcn/ui sobre Radix](0009-ui-shadcn-radix.md)                                                           | 0    |
| 0010 | [Zod para validar la entrada del usuario](0010-validacion-con-zod.md)                                      | 1    |
| 0011 | [El rol de administrador en una tabla aparte](0011-rol-de-administrador.md)                                | 1    |
| 0012 | [Privilegios por columna para moderación](0012-privilegios-por-columna.md)                                 | 2    |
| 0013 | [Coordenadas derivadas y captura manual](0013-coordenadas.md)                                              | 2    |
| 0014 | [Las horas se interpretan en la zona de la ciudad](0014-zona-horaria.md)                                   | 3    |
| 0015 | [Búsqueda con el texto completo de PostgreSQL](0015-busqueda-texto-completo.md)                            | 4    |
| 0016 | [Cercanía sin mapa: geolocalización a petición](0016-ubicacion-del-visitante.md)                           | 4    |
| 0017 | [La promoción es una publicación, y el esquema lo garantiza](0017-promociones-tabla-satelite.md)           | 5    |
| 0018 | [SOLO HOY es lo que se acaba, no lo que hay](0018-solo-hoy.md)                                             | 5    |
| 0019 | [La audiencia se lee por funciones agregadas, no por RLS](0019-audiencia-agregada.md)                      | 6    |
| 0020 | [Moderar es escribir columnas que el dueño no puede tocar](0020-moderacion.md)                             | 7    |
| 0021 | [El borde era el sitio equivocado para limitar la escritura](0021-escritura-de-confianza.md)               | 8    |
| 0022 | [La identidad visual sale del logo, medida](0022-identidad-visual.md)                                      | —    |
| 0023 | [Las contraseñas filtradas se comprueban aquí, no en Supabase](0023-contrasenas-filtradas.md)              | 8    |
| 0024 | [Que el panel diga lo que hizo, y cueste menos rellenarlo](0024-confirmar-lo-guardado.md)                  | 8    |
| 0025 | [El plan es un historial de pagos, y los límites los pone la base de datos](0025-planes-y-cobro-manual.md) | 9    |
| 0026 | [El correo sale por Resend, desde un dominio que solo sirve para eso](0026-correo-con-resend.md)           | 8    |
| 0027 | [La cartelera de la ciudad: rediseño para el móvil que se usa en la calle](0027-rediseno-la-cartelera.md)  | —    |
| 0028 | [El cartel con código QR, y la primera dependencia para dibujarlo](0028-cartel-con-codigo-qr.md)           | —    |
| 0029 | [Aviso de caducidad del plan Pro](0029-aviso-de-caducidad.md)                                              | 9    |
| 0030 | [SOLO HOY es lo que ocurre hoy, con su hora](0030-solo-hoy-es-lo-que-ocurre-hoy.md)                        | —    |
| 0031 | [La portada es un cartel: el logo en vectores, pegado y vivo](0031-portada-el-cartel-de-hoy.md)            | —    |
| 0032 | [Los programas no cuentan como personas](0032-los-automatas-no-cuentan.md)                                 | 8    |
| 0033 | [Los límites del plan Gratis, a la vista de quien no tiene cuenta](0033-limites-del-plan-en-publico.md)    | —    |
| 0034 | [El botón oficial de Google, en la propia web](0034-boton-oficial-de-google.md)                            | —    |
| 0035 | [Pantallas de carga con la forma de la página](0035-pantallas-de-carga.md)                                 | —    |
| 0036 | [Aviso de errores por correo, sin servicio nuevo](0036-aviso-de-errores.md)                                | —    |
| 0037 | [La hoja de hoy: la web como una aplicación del teléfono](0037-la-hoja-de-hoy.md)                          | —    |
| 0038 | [Una puerta para el negocio y una sola agenda](0038-sin-entrar-ni-promociones.md)                          | —    |
| 0039 | [La mecha del día: la hoja de hoy arde hasta medianoche](0039-la-mecha-del-dia.md)                         | —    |
| 0040 | [El dorso de la hoja: revisión general de noviembre](0040-el-dorso-de-la-hoja.md)                          | —    |
