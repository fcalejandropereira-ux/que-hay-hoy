-- ===========================================================================
-- Fase 8 — La escritura de analítica y denuncias deja de ser anónima
--
-- El plan que arrastraban las Fases 4 y 6 decía "limitar la frecuencia en el
-- borde". Al ir a hacerlo resultó que el borde es el sitio equivocado, y se
-- comprobó: 25 peticiones anónimas directas a PostgREST, con la clave
-- publicable que está en el HTML de cualquier página, subieron la audiencia de
-- un negocio de 16 personas a 41. Ninguna de esas peticiones pasó por la
-- aplicación, así que ningún límite puesto en la aplicación las habría visto.
--
-- El problema no es la frecuencia: es que `anon` podía escribir en absoluto.
-- La clave publicable es pública por diseño, así que "quien tenga la clave"
-- no distingue a nuestro servidor de cualquier otra persona.
--
-- Lo que sí distingue es un secreto que solo tiene el servidor. Toda la
-- escritura de analítica ya salía de nuestro servidor —`recordEvent` corre en
-- un Server Component y el endpoint de contacto es un Route Handler, y no hay
-- ni un solo uso del cliente de navegador en el código— así que exigirlo no
-- rompe ningún camino legítimo.
--
-- El secreto viaja en una cabecera que el navegador nunca ve: se añade en
-- `src/lib/supabase/server.ts`, del servidor a Supabase.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Dónde vive el secreto
--
-- En `private`, que PostgREST no expone, y sin ningún privilegio para `anon`
-- ni `authenticated`: la tabla es inalcanzable desde la API por dos motivos
-- independientes, no por uno.
-- ---------------------------------------------------------------------------
create table private.app_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

comment on table private.app_secrets is
  'Secretos compartidos entre el servidor web y la base de datos. Inalcanzable desde la API.';

revoke all on private.app_secrets from anon, authenticated;

-- ---------------------------------------------------------------------------
-- La comprobación
--
-- Falla cerrada en todos los casos raros: si la cabecera no viene, si
-- `request.headers` no está definido —porque no se llegó por PostgREST sino
-- por una sesión SQL— o si el secreto no está puesto, devuelve false.
--
-- No se concede EXECUTE a nadie por la API porque vive en `private`, que no se
-- expone. El GRANT existe solo para que las políticas, que se evalúan con los
-- privilegios de quien consulta, puedan llamarla dentro de la base de datos.
-- ---------------------------------------------------------------------------
create or replace function private.trusted_writer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.app_secrets s
    where s.key = 'write_token'
      and s.value = coalesce(
        nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-qhh-write',
        ''
      )
  );
$$;

comment on function private.trusted_writer is
  'Cierto solo si quien escribe presenta el secreto que comparten el servidor web y la base de datos.';

revoke execute on function private.trusted_writer() from public;
grant execute on function private.trusted_writer() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Las dos escrituras que venían de fuera
--
-- Se añade la exigencia a las políticas que ya existían en vez de crear otras:
-- varias políticas permisivas se evalúan todas, y además una segunda política
-- sería una segunda puerta, que es justo lo contrario de lo que se busca.
--
-- El resto de las condiciones se conserva tal cual. Que el negocio tenga que
-- ser visible sigue importando: el secreto dice de dónde viene la escritura,
-- no sobre qué puede escribir.
-- ---------------------------------------------------------------------------
alter policy "Cualquiera registra eventos" on public.analytics_events
  with check (
    private.trusted_writer()
    and (
      business_id is null
      or exists (select 1 from public.businesses b where b.id = business_id)
    )
  );

alter policy "Con sesión se puede denunciar lo que se ve" on public.content_reports
  with check (
    private.trusted_writer()
    and reported_by = (select auth.uid())
    and (business_id is null
         or exists (select 1 from public.businesses b where b.id = business_id))
    and (post_id is null
         or exists (select 1 from public.posts p where p.id = post_id))
  );

-- ---------------------------------------------------------------------------
-- El valor
--
-- Se pone aquí para que un proyecto nuevo arranque funcionando. Rotarlo es
-- cambiar esta fila y la variable `QHH_WRITE_TOKEN` del despliegue, en ese
-- orden: entre las dos cosas se pierden eventos, no se corrompe nada.
--
-- El valor de desarrollo NO sirve para producción. Al crear el proyecto real
-- hay que generar otro:  node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
-- ---------------------------------------------------------------------------
insert into private.app_secrets (key, value)
values ('write_token', 'TVFkNv0-CUBNBTOXQbVnpNrpJcgKFhein0PeebZX2Z0')
on conflict (key) do nothing;
