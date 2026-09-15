-- ===========================================================================
-- Usuarios de prueba — SOLO PARA DESARROLLO
--
-- Por qué existe este archivo:
-- El SMTP integrado de Supabase está muy limitado y la confirmación por
-- correo está activada, así que no se pueden crear cuentas de prueba por el
-- flujo normal de registro. Este script las inserta directamente, ya
-- confirmadas, para poder probar login, onboarding, perfil y las políticas
-- RLS con dos usuarios distintos.
--
-- NO ejecutar nunca contra la base de datos de producción.
-- Antes del lanzamiento (Fase 8), borrar estas cuentas:
--   delete from auth.users where email like '%@quehayhoy.dev';
--
-- Cuentas que crea:
--   prueba.fase1@quehayhoy.dev / Prueba-Fase1-2026!   (Ana Prueba)
--   prueba.ajeno@quehayhoy.dev / Prueba-Ajeno-2026!   (Beto Ajeno)
--   prueba.admin@quehayhoy.dev / Prueba-Admin-2026!   (Carmen Administradora)
--
-- La tercera es administradora de la plataforma. Existe para poder probar el
-- panel de la Fase 7 sin tocar la base de datos a mano. Borrarla antes del
-- lanzamiento no es opcional: es una cuenta con permiso para publicar,
-- suspender y retirar contenido de cualquiera.
--
-- El perfil NO se crea aquí: lo crea el trigger handle_new_user. Que estas
-- cuentas acaben teniendo perfil es, de hecho, la prueba de que funciona.
-- ===========================================================================

create or replace function public.seed_dev_user(
  p_email text,
  p_password text,
  p_display_name text
)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  if exists (select 1 from auth.users where email = p_email) then
    select id into v_id from auth.users where email = p_email;
    return v_id;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(), 'authenticated', 'authenticated',
    p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('display_name', p_display_name),
    '', '', '', ''
  )
  returning id into v_id;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id,
    jsonb_build_object('sub', v_id::text, 'email', p_email),
    'email', p_email, now(), now(), now()
  );

  return v_id;
end;
$$;

select public.seed_dev_user(
  'prueba.fase1@quehayhoy.dev', 'Prueba-Fase1-2026!', 'Ana Prueba'
);
select public.seed_dev_user(
  'prueba.ajeno@quehayhoy.dev', 'Prueba-Ajeno-2026!', 'Beto Ajeno'
);

-- Administradora de la plataforma (Fase 7). El alta en `platform_admins` es
-- la única vía: no hay pantalla para concederse el rol, y no debe haberla.
insert into public.platform_admins (user_id, note)
select
  public.seed_dev_user(
    'prueba.admin@quehayhoy.dev',
    'Prueba-Admin-2026!',
    'Carmen Administradora'
  ),
  'Cuenta de prueba: borrar antes del lanzamiento'
on conflict (user_id) do nothing;

-- La función auxiliar no debe quedarse en la base de datos.
drop function public.seed_dev_user(text, text, text);
