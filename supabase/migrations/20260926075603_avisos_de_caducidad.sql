-- =============================================================================
-- Fase 9 — Aviso de caducidad del plan Pro
--
-- Un correo al dueño siete días antes de que termine su Pro y otro el día que
-- termina. Lo manda una tarea diaria del servidor web (`/api/cron/avisos-de-plan`),
-- que pregunta aquí a quién le toca y apunta aquí a quién se lo mandó.
-- Ver docs/decisions/0029-aviso-de-caducidad.md.
--
-- Por qué funciones SECURITY DEFINER expuestas: la tarea no tiene sesión de
-- nadie, y lo que necesita —el correo del dueño— vive en `auth.users`, que
-- ningún rol de la API puede leer. Las dos funciones empiezan comprobando
-- `private.trusted_writer()`: solo las atiende quien presenta el secreto que
-- comparten el servidor web y la base de datos (ADR 0021). Sin él, 42501.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Qué se ha enviado
--
-- Una fila por aviso mandado. La clave incluye el final del periodo: si el
-- negocio renueva, el periodo nuevo termina otro día y vuelve a tocar aviso.
-- Es también el rastro de lo que hizo la tarea.
-- ---------------------------------------------------------------------------
create table public.plan_expiry_notices (
  business_id uuid not null references public.businesses (id) on delete cascade,
  kind text not null,
  period_ends_at timestamptz not null,
  sent_at timestamptz not null default now(),

  primary key (business_id, kind, period_ends_at),
  constraint plan_expiry_notices_kind check (kind in ('antes', 'vencido'))
);

comment on table public.plan_expiry_notices is
  'Avisos de caducidad del plan Pro ya enviados. Evita repetirlos y deja rastro de la tarea diaria.';
comment on column public.plan_expiry_notices.kind is
  'antes: siete días antes de que termine. vencido: el día que terminó.';

alter table public.plan_expiry_notices enable row level security;

revoke all on public.plan_expiry_notices from anon, authenticated;
grant select on public.plan_expiry_notices to authenticated;

create policy "La administración ve los avisos enviados"
  on public.plan_expiry_notices for select
  to authenticated
  using ((select private.is_platform_admin()));

-- ---------------------------------------------------------------------------
-- A quién le toca aviso hoy
--
-- El final que cuenta es el del último periodo no anulado: si ya renovó, su
-- Pro termina más tarde y todavía no toca nada.
--
-- «vencido» mira hasta tres días atrás, no solo hoy: si la tarea de un día
-- falla, la del siguiente todavía lo manda. La tabla de arriba impide que
-- salga dos veces.
-- ---------------------------------------------------------------------------
create or replace function public.plan_expiry_notices_due()
returns table (
  business_id uuid,
  business_name text,
  owner_email text,
  owner_name text,
  kind text,
  period_ends_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.trusted_writer() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return query
  with fin as (
    select s.business_id, max(s.ends_at) as ends_at
    from public.subscriptions s
    where s.voided_at is null
    group by s.business_id
  ),
  toca as (
    select
      f.business_id,
      f.ends_at,
      case
        when f.ends_at > now() and f.ends_at <= now() + interval '7 days'
          then 'antes'
        when f.ends_at <= now() and f.ends_at > now() - interval '3 days'
          then 'vencido'
      end as kind
    from fin f
  )
  select
    b.id,
    b.name,
    u.email::text,
    coalesce(p.display_name, ''),
    t.kind,
    t.ends_at
  from toca t
  join public.businesses b on b.id = t.business_id
  join public.business_members m
    on m.business_id = b.id and m.role = 'owner'
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = u.id
  where t.kind is not null
    and b.status = 'approved'
    and u.email is not null
    and not exists (
      select 1
      from public.plan_expiry_notices n
      where n.business_id = t.business_id
        and n.kind = t.kind
        and n.period_ends_at = t.ends_at
    );
end;
$$;

comment on function public.plan_expiry_notices_due is
  'Avisos de caducidad pendientes, con el correo del dueño. Solo para el servidor web (x-qhh-write).';

-- ---------------------------------------------------------------------------
-- Apuntar un aviso enviado
--
-- Se llama después de que el correo salió, no antes: si el envío falla, el
-- aviso sigue pendiente y lo reintenta la tarea del día siguiente.
-- ---------------------------------------------------------------------------
create or replace function public.mark_plan_expiry_notice_sent(
  p_business_id uuid,
  p_kind text,
  p_period_ends_at timestamptz
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.trusted_writer() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  insert into public.plan_expiry_notices (business_id, kind, period_ends_at)
  values (p_business_id, p_kind, p_period_ends_at)
  on conflict do nothing;
end;
$$;

comment on function public.mark_plan_expiry_notice_sent is
  'Deja constancia de un aviso de caducidad enviado. Solo para el servidor web (x-qhh-write).';

-- La tarea llega sin sesión, así que como `anon`; quien decide es el secreto.
revoke execute on function public.plan_expiry_notices_due() from public;
revoke execute on function public.mark_plan_expiry_notice_sent(uuid, text, timestamptz) from public;
grant execute on function public.plan_expiry_notices_due() to anon, authenticated;
grant execute on function public.mark_plan_expiry_notice_sent(uuid, text, timestamptz) to anon, authenticated;
