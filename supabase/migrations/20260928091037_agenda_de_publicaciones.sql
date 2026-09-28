-- ===========================================================================
-- «Solo hoy», de verdad: cuándo ocurre una publicación
--
-- Hasta hoy, «Solo hoy» era lo que *terminaba* hoy (ADR 0018): una promoción
-- de un mes salía en su último día, y un evento no podía decir a qué hora
-- empezaba ni cuánto duraba. El dueño lo pidió el 2026-09-28: «Solo hoy» es
-- lo que es de hoy —un evento, una oferta de un día— y la promoción de todos
-- los martes tiene que salir sola cada martes, sin volver a publicarla.
-- Ver ADR 0030.
--
-- Tres formas de ocurrir, en `schedule`:
--
--   range   varios días seguidos: una temporada. Es lo que había y no sale en
--           «Solo hoy». Todas las publicaciones anteriores quedan así.
--   day     un solo día (`occurs_on`), con o sin hora.
--   weekly  cada semana, los días de `weekdays`, con o sin hora.
--
-- La hora es de pared, en la zona de la ciudad (`time_start`), y va siempre
-- con su duración (`duration_minutes`). Sin hora, es todo el día.
--
-- `starts_at` y `ends_at` siguen diciendo cuándo se VE la publicación, y de
-- ellos dependen RLS, los límites del plan y el feed; nada de eso cambia.
-- Para `day`, `ends_at` lo calcula la base de datos: es el final de lo que se
-- anuncia. Así una publicación de un día desaparece cuando termina, la
-- escriba quien la escriba, y ocupa su hueco del plan justo hasta entonces.
--
-- Una promoción de cada semana es UNA fila, no una por semana: no hay tarea
-- programada que las cree, ni copias que moderar, ni un hueco del plan por
-- cada martes. Qué día toca lo calcula la aplicación.
-- ===========================================================================

create type public.post_schedule as enum (
  'range',   -- varios días seguidos: no sale en «Solo hoy»
  'day',     -- un solo día
  'weekly'   -- los mismos días cada semana
);

alter table public.posts
  add column schedule public.post_schedule not null default 'range',
  add column occurs_on date,
  add column weekdays smallint[],
  add column time_start time,
  add column duration_minutes integer;

comment on column public.posts.schedule is
  'Como ocurre: range (varios dias, no sale en Solo hoy), day (un dia) o weekly (cada semana).';
comment on column public.posts.occurs_on is
  'Solo para day: el dia del calendario de la ciudad en que ocurre.';
comment on column public.posts.weekdays is
  'Solo para weekly: dias de la semana en que ocurre, 0 = domingo (la convencion de business_hours).';
comment on column public.posts.time_start is
  'Hora de pared de la ciudad a la que empieza. Null = todo el dia.';
comment on column public.posts.duration_minutes is
  'Cuanto dura desde time_start. Va siempre con la hora.';

-- Cada forma exige sus datos y prohíbe los de las otras.
--
-- Cada rama lleva sus `is not null` explícitos: un CHECK que evalúa a NULL
-- **pasa**, y sin ellos se colaría una publicación de un día sin día.
-- `array_position(…, null)` porque un NULL dentro del array tampoco lo
-- rechazaría `<@` por sí solo en todos los casos.
alter table public.posts
  add constraint posts_horario_coherente check (
    case schedule
      when 'range' then
        occurs_on is null
        and weekdays is null
        and time_start is null
        and duration_minutes is null
      when 'day' then
        occurs_on is not null
        and weekdays is null
      when 'weekly' then
        occurs_on is null
        and weekdays is not null
        and array_ndims(weekdays) = 1
        and cardinality(weekdays) between 1 and 7
        and weekdays <@ '{0,1,2,3,4,5,6}'::smallint[]
        and array_position(weekdays, null) is null
    end
  ),
  add constraint posts_hora_con_duracion
    check ((time_start is null) = (duration_minutes is null)),
  add constraint posts_duracion_razonable
    check (duration_minutes is null or duration_minutes between 15 and 1440);

-- ---------------------------------------------------------------------------
-- El final de lo que es de un día lo pone la base de datos
--
-- Todo el día: hasta la medianoche de la ciudad. Con hora: la hora más su
-- duración, aunque cruce la medianoche (una noche de 21:00 a 02:00).
--
-- El nombre no es casual: los triggers BEFORE se disparan por orden
-- alfabético, y este tiene que ir antes que `posts_limites_del_plan`, que
-- decide si la publicación ocupa hueco mirando `ends_at`.
-- ---------------------------------------------------------------------------
create or replace function public.set_post_day_end()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.schedule = 'day' and new.occurs_on is not null then
    new.ends_at := case
      when new.time_start is null then
        (new.occurs_on + 1)::timestamp at time zone 'America/El_Salvador'
      else
        ((new.occurs_on + new.time_start) at time zone 'America/El_Salvador')
          + make_interval(mins => new.duration_minutes)
    end;
  end if;

  return new;
end;
$$;

create trigger posts_horario_fija_el_fin
  before insert or update on public.posts
  for each row execute function public.set_post_day_end();

revoke execute on function public.set_post_day_end() from public, anon, authenticated;

-- «Solo hoy» busca por día; lo demás no tiene `occurs_on`.
create index posts_occurs_on_idx
  on public.posts (occurs_on)
  where occurs_on is not null;

-- Los campos nuevos son del negocio, como el resto de la vigencia
-- (privilegios por columna desde la Fase 7).
grant insert (schedule, occurs_on, weekdays, time_start, duration_minutes)
  on public.posts to authenticated;
grant update (schedule, occurs_on, weekdays, time_start, duration_minutes)
  on public.posts to authenticated;
