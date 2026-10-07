-- ===========================================================================
-- Prelanzamiento — Aviso de errores (ADR 0036)
--
-- Hasta ahora un fallo solo dejaba rastro en los registros de Vercel, que
-- nadie mira a diario: la primera noticia de un error era un usuario que lo
-- contaba, si lo contaba. Aquí se guarda cada error del servidor y del
-- navegador, y la propia función decide si merece un correo.
--
-- Se escribe solo por la función, y solo con el secreto del servidor
-- (`private.trusted_writer`, ADR 0021): la tabla no tiene política de
-- INSERT. La lee únicamente la administración de la plataforma.
-- ===========================================================================

create table public.app_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  origen text not null check (origen in ('servidor', 'navegador')),
  -- Lo que agrupa «el mismo error»: el origen y el principio del mensaje. La
  -- ruta no entra, o un fallo en el perfil de cada negocio sería un error
  -- distinto por negocio.
  firma text not null,
  mensaje text not null check (char_length(mensaje) <= 1000),
  ruta text check (char_length(ruta) <= 300),
  detalle text check (char_length(detalle) <= 500),
  avisado boolean not null default false
);

comment on table public.app_errors is
  'Errores de la aplicación (servidor y navegador). Se escriben por report_app_error; solo los lee la administración.';

create index app_errors_created_at_idx on public.app_errors (created_at desc);
create index app_errors_firma_idx on public.app_errors (firma, created_at desc);

alter table public.app_errors enable row level security;

create policy "La administración ve los errores"
  on public.app_errors for select
  to authenticated
  using ((select private.is_platform_admin()));

revoke insert, update, delete on public.app_errors from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Apuntar un error y decidir si se avisa
--
-- Devuelve true si hay que mandar el correo: la primera vez que aparece un
-- error en una hora, y como mucho 10 correos por hora en total. Un fallo que
-- se repite mil veces es un correo, no mil.
--
-- El tope de 500 filas por hora existe porque los errores del navegador
-- entran por una ruta pública: alguien podría llamarla en bucle. Pasado el
-- tope no se apunta nada más hasta la hora siguiente.
--
-- Borra de paso lo que tenga más de 90 días: es un aviso, no un archivo.
-- ---------------------------------------------------------------------------
create or replace function public.report_app_error(
  p_origen text,
  p_mensaje text,
  p_ruta text default null,
  p_detalle text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mensaje text := left(coalesce(nullif(trim(p_mensaje), ''), 'Error sin mensaje'), 1000);
  v_firma text := md5(p_origen || ':' || left(v_mensaje, 200));
  v_avisar boolean;
begin
  if not private.trusted_writer() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  if (
    select count(*) from public.app_errors
    where created_at > now() - interval '1 hour'
  ) >= 500 then
    return false;
  end if;

  v_avisar :=
    not exists (
      select 1 from public.app_errors
      where firma = v_firma
        and avisado
        and created_at > now() - interval '1 hour'
    )
    and (
      select count(*) from public.app_errors
      where avisado and created_at > now() - interval '1 hour'
    ) < 10;

  insert into public.app_errors (origen, firma, mensaje, ruta, detalle, avisado)
  values (p_origen, v_firma, v_mensaje, left(p_ruta, 300), left(p_detalle, 500), v_avisar);

  delete from public.app_errors where created_at < now() - interval '90 days';

  return v_avisar;
end;
$$;

comment on function public.report_app_error is
  'Apunta un error y dice si hay que avisar por correo. Solo para el servidor web (x-qhh-write).';

revoke execute on function public.report_app_error(text, text, text, text) from public;
grant execute on function public.report_app_error(text, text, text, text) to anon, authenticated;
