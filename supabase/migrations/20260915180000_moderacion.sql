-- ===========================================================================
-- Fase 7 — Moderación
--
-- Hasta ahora aprobar un negocio era una sentencia SQL escrita a mano. Esta
-- migración le da a la plataforma las tres piezas que le faltaban:
--
--   1. denuncias      quién avisa de qué, desde el sitio público
--   2. ocultación     una publicación puede retirarse sin borrarla
--   3. registro       qué hizo cada administrador, cuándo y por qué
--
-- Todo lo que decide la plataforma sigue la regla de la Fase 2: el privilegio
-- sobre esas columnas no se le da a `authenticated`. RLS decide qué filas, no
-- qué columnas; ocultar el botón no es seguridad.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1. La publicación se puede ocultar sin tocar lo que controla el negocio
--
-- `status` es del negocio: borrador, publicada, archivada. Si la moderación
-- reutilizara esa columna, el negocio podría deshacer la decisión en dos
-- clics. Por eso la ocultación es una columna aparte, igual que `status` y
-- `is_verified` son independientes en `businesses`.
-- ---------------------------------------------------------------------------
alter table public.posts
  add column is_hidden boolean not null default false,
  add column hidden_note text;

comment on column public.posts.is_hidden is
  'Retirada por la plataforma. La decide la moderacion, no el negocio: el equipo la ve pero no puede escribirla.';
comment on column public.posts.hidden_note is
  'Motivo de la retirada. Se le muestra al negocio para que sepa por que.';

create index posts_ocultas_idx on public.posts (created_at desc) where is_hidden;

-- Privilegios por columna. `posts` tenía el permiso por defecto sobre TODAS
-- sus columnas, así que además de dejar fuera is_hidden y hidden_note se
-- aprovecha para quitar las que nunca debió poder escribir un cliente:
-- id, created_by y las marcas de tiempo. Hasta hoy, quien creaba una
-- publicación podía atribuírsela a otra persona pasando `created_by`.
revoke insert, update on public.posts from anon, authenticated;
revoke delete on public.posts from anon;

grant insert (
  business_id, type, title, body, image_url, product_id,
  starts_at, ends_at, status
) on public.posts to authenticated;

-- business_id tampoco está en el update: una publicación no cambia de negocio.
grant update (
  type, title, body, image_url, product_id,
  starts_at, ends_at, status
) on public.posts to authenticated;

-- Lo público deja de incluir lo retirado. La rama del equipo no se toca a
-- propósito: el negocio tiene que poder ver que su publicación está oculta y
-- leer el motivo.
alter policy "Las publicaciones vigentes son públicas" on public.posts
  using (
    status = 'published'
    and not is_hidden
    and starts_at <= now()
    and (ends_at is null or ends_at > now())
    and exists (select 1 from public.businesses b where b.id = business_id)
  );

-- Se añade la rama de administración a la política que ya existía en vez de
-- crear una cuarta: varias políticas permisivas se evalúan todas en cada
-- consulta. La administración ve lo publicado aunque esté oculto o caducado
-- (si no, no podría restituirlo) pero NO ve los borradores: moderar lo que un
-- negocio todavía no ha enseñado a nadie no es moderar, es fisgonear.
alter policy "Visibilidad de publicaciones para usuarios con sesión" on public.posts
  using (
    (
      status = 'published'
      and not is_hidden
      and starts_at <= now()
      and (ends_at is null or ends_at > now())
      and exists (select 1 from public.businesses b where b.id = business_id)
    )
    or private.is_business_member(business_id)
    or (private.is_platform_admin() and status = 'published')
  );

-- ---------------------------------------------------------------------------
-- 2. Denuncias
--
-- Dos claves ajenas anulables y una restricción de "exactamente una", en vez
-- de un par (tipo, id) polimórfico. Cuesta una columna más y a cambio la base
-- de datos garantiza que el objetivo existe y arrastra el borrado.
-- ---------------------------------------------------------------------------
create type public.report_reason as enum (
  'spam',           -- contenido repetido o publicidad de otra cosa
  'inappropriate',  -- ofensivo o fuera de lugar
  'misleading',     -- la oferta no es lo que dice
  'closed',         -- el negocio ya no existe o no está donde dice
  'other'
);

create type public.report_status as enum ('pending', 'accepted', 'dismissed');

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),

  business_id uuid references public.businesses (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,

  reason public.report_reason not null,
  note text,

  status public.report_status not null default 'pending',
  reported_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),

  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  resolution_note text,

  constraint content_reports_un_objetivo check (
    (business_id is not null)::int + (post_id is not null)::int = 1
  ),
  constraint content_reports_note_longitud
    check (note is null or char_length(note) <= 500),
  -- Pendiente y resuelta no pueden contradecirse. Los dos lados son booleanos
  -- que nunca son nulos, así que este CHECK no se puede escapar por NULL.
  constraint content_reports_resolucion_coherente
    check ((status = 'pending') = (resolved_at is null))
);

comment on table public.content_reports is
  'Denuncias del publico sobre un negocio o una publicacion. Solo las lee la administracion.';

-- La misma persona no denuncia dos veces lo mismo. `nulls not distinct` es
-- imprescindible: por defecto dos nulos se consideran distintos y la columna
-- del objetivo que no se usa es nula siempre, así que sin esto el índice no
-- llegaría a chocar nunca.
create unique index content_reports_unico
  on public.content_reports (reported_by, business_id, post_id)
  nulls not distinct;

create index content_reports_pendientes_idx
  on public.content_reports (created_at desc) where status = 'pending';
create index content_reports_business_id_idx on public.content_reports (business_id);
create index content_reports_post_id_idx on public.content_reports (post_id);
create index content_reports_resolved_by_idx
  on public.content_reports (resolved_by) where resolved_by is not null;

-- El autor de la denuncia lo pone el servidor. El `coalesce` solo deja pasar
-- otro valor cuando no hay sesión, que es el caso del rol de servicio: un
-- usuario autenticado siempre queda registrado como sí mismo.
create or replace function public.set_report_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.reported_by := coalesce((select auth.uid()), new.reported_by);
  return new;
end;
$$;

create trigger content_reports_set_defaults
  before insert on public.content_reports
  for each row execute function public.set_report_defaults();

revoke execute on function public.set_report_defaults() from public, anon, authenticated;

revoke insert, update, delete on public.content_reports from anon, authenticated;
grant insert (business_id, post_id, reason, note)
  on public.content_reports to authenticated;

alter table public.content_reports enable row level security;

-- Solo se puede denunciar lo que se puede ver: las subconsultas pasan por las
-- políticas de businesses y posts, así que nadie averigua qué hay ahí dentro
-- probando identificadores.
create policy "Con sesión se puede denunciar lo que se ve"
  on public.content_reports for insert
  to authenticated
  with check (
    reported_by = (select auth.uid())
    and (business_id is null
         or exists (select 1 from public.businesses b where b.id = business_id))
    and (post_id is null
         or exists (select 1 from public.posts p where p.id = post_id))
  );

-- Ni siquiera quien denuncia vuelve a leer su denuncia: su contenido habla de
-- terceros y no hay nada que devolver salvo la decisión, que ya se ve en el
-- propio contenido.
create policy "Solo la administración lee las denuncias"
  on public.content_reports for select
  to authenticated
  using (private.is_platform_admin());

-- Sin políticas de UPDATE ni DELETE: resolver una denuncia pasa por la
-- función de la migración siguiente, que además deja rastro.

-- ---------------------------------------------------------------------------
-- 3. Registro de actuaciones
--
-- Quién decidió qué. Sin esto, "este negocio está suspendido" es un estado sin
-- autor ni fecha, y una plataforma que retira contenido tiene que poder decir
-- por qué lo hizo.
-- ---------------------------------------------------------------------------
create type public.moderation_action as enum (
  'business_pending',
  'business_approved',
  'business_rejected',
  'business_suspended',
  'business_verified',
  'business_unverified',
  'post_hidden',
  'post_restored',
  'report_accepted',
  'report_dismissed'
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),

  -- No arrastra el borrado de la cuenta: un registro de auditoría que
  -- desaparece con quien lo generó no sirve de nada.
  actor_id uuid references auth.users (id) on delete set null,
  action public.moderation_action not null,

  business_id uuid references public.businesses (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  report_id uuid references public.content_reports (id) on delete set null,

  note text,
  created_at timestamptz not null default now()
);

comment on table public.moderation_actions is
  'Registro de lo que hace la administracion. Solo lo escriben las funciones admin_*.';

create index moderation_actions_recientes_idx
  on public.moderation_actions (created_at desc);
create index moderation_actions_actor_id_idx on public.moderation_actions (actor_id);
create index moderation_actions_business_id_idx on public.moderation_actions (business_id);
create index moderation_actions_post_id_idx on public.moderation_actions (post_id);
create index moderation_actions_report_id_idx on public.moderation_actions (report_id);

alter table public.moderation_actions enable row level security;

revoke insert, update, delete on public.moderation_actions from anon, authenticated;

create policy "Solo la administración lee el registro"
  on public.moderation_actions for select
  to authenticated
  using (private.is_platform_admin());

-- ---------------------------------------------------------------------------
-- 4. Saber si una misma es administradora
--
-- `platform_admins` nació sin ninguna política, y la función que lo comprueba
-- vive en `private`, que no se expone por la API. Correcto para las políticas,
-- pero deja a la aplicación sin forma de saber si debe enseñar el panel.
--
-- La solución no es exponer la función: tomaba un uid cualquiera y habría
-- vuelto a ser un buscador de administradores, que es justo lo que se corrigió
-- en la Fase 1. Se deja leer una sola fila, la propia.
-- ---------------------------------------------------------------------------
grant select (user_id) on public.platform_admins to authenticated;

create policy "Cada quien ve su propia fila de administrador"
  on public.platform_admins for select
  to authenticated
  using (user_id = (select auth.uid()));
