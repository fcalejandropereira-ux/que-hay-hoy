-- El nombre del perfil, también para quien entra con Google.
--
-- El registro por correo manda `display_name`; Google no, manda `full_name`
-- y `name`. Sin esto, quien entra con Google se llamaba como la primera
-- parte de su correo. El orden: lo que escribió la persona, lo que dice
-- Google, y el correo como último recurso. Lo demás no cambia.
--
-- `create or replace` conserva los permisos: la función sigue sin poder
-- invocarse por la API (20260915120100_endurecer_funciones).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), '')
  );

  -- Respeta la restricción de longitud de profiles_display_name_longitud.
  if v_display_name is null or char_length(v_display_name) < 2 then
    v_display_name := 'Usuario';
  elsif char_length(v_display_name) > 60 then
    v_display_name := left(v_display_name, 60);
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name)
  on conflict (id) do nothing;

  return new;
end;
$$;
