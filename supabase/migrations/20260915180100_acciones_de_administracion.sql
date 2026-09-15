-- ===========================================================================
-- Fase 7 — Las acciones de la administración
--
-- Un administrador es un usuario `authenticated` como cualquier otro. No tiene
-- —ni debe tener— privilegio de escritura sobre `businesses.status`,
-- `posts.is_hidden` ni `content_reports.status`: si se lo diéramos al rol, se
-- lo estaríamos dando a todos los usuarios, y lo único que separaría a un
-- negocio de aprobarse a sí mismo sería una política. Los privilegios de
-- columna son por rol, no por fila.
--
-- Por eso moderar pasa por funciones SECURITY DEFINER. Es la misma excepción
-- documentada en el ADR 0019 y con las mismas tres garantías:
--
--   1. la autorización es la primera línea del cuerpo
--   2. la función hace una sola cosa, acotada y sin parámetros de tabla
--   3. nada de SQL dinámico
--
-- Y una cuarta propia de esta fase: toda actuación deja rastro en
-- `moderation_actions`, en la misma transacción que el cambio. No hay forma de
-- cambiar un estado sin firmarlo.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- La comprobación, en un solo sitio
-- ---------------------------------------------------------------------------
create or replace function private.require_platform_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null
     or not exists (select 1 from public.platform_admins pa where pa.user_id = v_uid)
  then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return v_uid;
end;
$$;

comment on function private.require_platform_admin is
  'Corta la ejecucion si quien llama no es administrador. Devuelve su uid para firmar la actuacion.';

revoke execute on function private.require_platform_admin() from public, anon;
grant execute on function private.require_platform_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Revisar el alta de un negocio
--
-- Rechazar o suspender exige motivo. Un negocio que se entera de que no está
-- publicado y no sabe por qué no puede corregir nada, y la plataforma no puede
-- defender una decisión que no escribió.
-- ---------------------------------------------------------------------------
create or replace function public.admin_review_business(
  p_business_id uuid,
  p_status public.business_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  v_admin := private.require_platform_admin();

  if p_status in ('rejected', 'suspended') and v_note is null then
    raise exception 'Rechazar o suspender exige un motivo'
      using errcode = '23514';
  end if;

  update public.businesses
     set status = p_status,
         status_note = v_note
   where id = p_business_id;

  if not found then
    raise exception 'El negocio no existe' using errcode = 'P0002';
  end if;

  insert into public.moderation_actions (actor_id, action, business_id, note)
  values (
    v_admin,
    (case p_status
       when 'approved'  then 'business_approved'
       when 'rejected'  then 'business_rejected'
       when 'suspended' then 'business_suspended'
       else 'business_pending'
     end)::public.moderation_action,
    p_business_id,
    v_note
  );
end;
$$;

comment on function public.admin_review_business is
  'Cambia el estado de un negocio y deja rastro. Solo administradores.';

-- ---------------------------------------------------------------------------
-- Verificar
--
-- Estado y verificación son dos cosas distintas desde la Fase 2: el estado
-- decide si se ve, la verificación dice que el negocio es quien dice ser. Lo
-- que sí se exige es que no se pueda verificar algo que no está publicado.
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_business_verified(
  p_business_id uuid,
  p_verified boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_status public.business_status;
begin
  v_admin := private.require_platform_admin();

  select b.status into v_status
    from public.businesses b
   where b.id = p_business_id;

  if v_status is null then
    raise exception 'El negocio no existe' using errcode = 'P0002';
  end if;

  if p_verified and v_status <> 'approved' then
    raise exception 'Solo se verifica un negocio publicado'
      using errcode = '23514';
  end if;

  update public.businesses
     set is_verified = p_verified
   where id = p_business_id;

  insert into public.moderation_actions (actor_id, action, business_id)
  values (
    v_admin,
    (case when p_verified then 'business_verified' else 'business_unverified' end)
      ::public.moderation_action,
    p_business_id
  );
end;
$$;

comment on function public.admin_set_business_verified is
  'Concede o retira la insignia de verificado. Solo administradores.';

-- ---------------------------------------------------------------------------
-- Retirar o restituir una publicación
--
-- Retirar exige motivo por lo mismo que rechazar: el negocio lo va a leer en
-- su panel.
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_post_hidden(
  p_post_id uuid,
  p_hidden boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_business uuid;
begin
  v_admin := private.require_platform_admin();

  if p_hidden and v_note is null then
    raise exception 'Retirar una publicación exige un motivo'
      using errcode = '23514';
  end if;

  update public.posts
     set is_hidden = p_hidden,
         hidden_note = case when p_hidden then v_note else null end
   where id = p_post_id
  returning business_id into v_business;

  if v_business is null then
    raise exception 'La publicación no existe' using errcode = 'P0002';
  end if;

  insert into public.moderation_actions
    (actor_id, action, business_id, post_id, note)
  values (
    v_admin,
    (case when p_hidden then 'post_hidden' else 'post_restored' end)
      ::public.moderation_action,
    v_business,
    p_post_id,
    v_note
  );
end;
$$;

comment on function public.admin_set_post_hidden is
  'Retira del publico una publicacion sin borrarla, o la restituye. Solo administradores.';

-- ---------------------------------------------------------------------------
-- Resolver una denuncia
--
-- Resolver es cerrar el aviso, no actuar sobre el contenido: son dos
-- decisiones distintas y se toman por separado. Dar por buena una denuncia no
-- retira nada automáticamente, porque quien modera tiene que poder decir "sí,
-- tienes razón" y elegir qué hace con ello.
-- ---------------------------------------------------------------------------
create or replace function public.admin_resolve_report(
  p_report_id uuid,
  p_status public.report_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_business uuid;
  v_post uuid;
begin
  v_admin := private.require_platform_admin();

  if p_status = 'pending' then
    raise exception 'Una denuncia se acepta o se descarta' using errcode = '23514';
  end if;

  update public.content_reports
     set status = p_status,
         resolved_by = v_admin,
         resolved_at = now(),
         resolution_note = v_note
   where id = p_report_id
     and status = 'pending'
  returning business_id, post_id into v_business, v_post;

  if not found then
    raise exception 'La denuncia no existe o ya estaba resuelta'
      using errcode = 'P0002';
  end if;

  insert into public.moderation_actions
    (actor_id, action, business_id, post_id, report_id, note)
  values (
    v_admin,
    (case when p_status = 'accepted' then 'report_accepted' else 'report_dismissed' end)
      ::public.moderation_action,
    v_business,
    v_post,
    p_report_id,
    v_note
  );
end;
$$;

comment on function public.admin_resolve_report is
  'Cierra una denuncia como aceptada o descartada. No actua sobre el contenido.';

-- ---------------------------------------------------------------------------
-- Privilegios
--
-- Se conceden a `authenticated` entero porque no hay un rol de base de datos
-- por administrador: la puerta es la primera línea de cada función, no el
-- GRANT. Los avisos del linter sobre estas funciones son esperados y están
-- documentados en supabase/README.md.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.admin_review_business(uuid, public.business_status, text),
  public.admin_set_business_verified(uuid, boolean),
  public.admin_set_post_hidden(uuid, boolean, text),
  public.admin_resolve_report(uuid, public.report_status, text)
  from public, anon;

grant execute on function
  public.admin_review_business(uuid, public.business_status, text),
  public.admin_set_business_verified(uuid, boolean),
  public.admin_set_post_hidden(uuid, boolean, text),
  public.admin_resolve_report(uuid, public.report_status, text)
  to authenticated;
