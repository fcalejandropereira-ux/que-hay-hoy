# 0011 — El rol de administrador vive en una tabla aparte

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 1

## Contexto

La plataforma necesitará administradores que aprueben negocios, verifiquen
cuentas y moderen contenido (Fase 7). Aunque el panel de administración llegue
mucho más tarde, las políticas RLS de las fases 2 a 6 tendrán que preguntar
"¿este usuario es administrador?", así que la primitiva hay que decidirla ya.

## Decisión

El rol vive en la tabla `public.platform_admins` (`user_id`, `granted_at`,
`granted_by`, `note`), no en una columna de `profiles`.

La tabla tiene RLS activado **sin ninguna política** y sin privilegios para
`anon` ni `authenticated`: con la clave publicable no se puede ni leer ni
escribir. Solo se modifica con la clave secreta o desde el dashboard.

La comprobación se hace con `private.is_platform_admin(uid)`, una función
`security definer` en el esquema `private`, que PostgREST no expone como API.

## Alternativas consideradas

- **Una columna `role` en `profiles`**: es lo más rápido de escribir y lo más
  peligroso. Un usuario puede actualizar su propio perfil, así que esa columna
  sería una vía directa para que cualquiera se hiciera administrador. Habría
  que blindarla con triggers o privilegios por columna: más complejidad que
  usar una tabla aparte.
- **El rol dentro del JWT**: se lee sin consultar la base de datos, pero queda
  obsoleto cuando cambia la pertenencia y es difícil de revocar al instante.
- **La función en el esquema `public`**: quedaba publicada como
  `/rest/v1/rpc/is_platform_admin` y permitía comprobar si un id concreto es
  administrador. Los advisors de Supabase lo marcaron y se corrigió moviéndola
  a `private`.

## Consecuencias

- Un fallo en las políticas de `profiles` no puede convertirse en una escalada
  de privilegios: el dato del rol está en otra tabla inaccesible.
- Las políticas de `profiles` podrán comprobar "es admin" sin referenciarse a
  sí mismas, que provocaría recursión infinita en RLS.
- Las políticas que usen `private.is_platform_admin()` deben declararse
  `to authenticated`: el rol anónimo no tiene permiso para ejecutarla, y es
  correcto que sea así porque un visitante sin sesión nunca es administrador.
- Dar acceso de administrador es insertar una fila a mano. Es deliberado: debe
  ser una acción consciente y poco frecuente, no algo que la aplicación pueda
  hacer sola.
