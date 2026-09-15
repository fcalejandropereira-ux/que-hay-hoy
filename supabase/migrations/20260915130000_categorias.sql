-- ===========================================================================
-- Fase 2 — Categorías
--
-- El esquema admite jerarquía (parent_id) aunque el catálogo inicial sea de un
-- solo nivel: así añadir subcategorías más adelante no obliga a migrar.
--
-- Las categorías son datos de referencia: las gestiona la plataforma, no los
-- negocios. Lectura pública, escritura solo para administradores.
-- ===========================================================================

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  parent_id uuid references public.categories (id) on delete restrict,
  -- Nombre de un icono de lucide-react, para que la interfaz no tenga que
  -- mantener su propio diccionario de categoría a icono.
  icon text,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint categories_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint categories_name_longitud check (char_length(name) between 2 and 60),
  constraint categories_sin_autoreferencia check (parent_id is null or parent_id <> id)
);

comment on table public.categories is
  'Catálogo de categorías de negocios y productos. Datos de referencia gestionados por la plataforma.';

create index categories_parent_id_idx on public.categories (parent_id);
create index categories_orden_idx on public.categories (position, name);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

-- Cualquiera puede leer las categorías activas: son la base de la navegación
-- pública del catálogo.
create policy "Las categorías activas son públicas"
  on public.categories for select
  to anon, authenticated
  using (is_active);

-- Los administradores ven también las desactivadas y pueden gestionarlas.
create policy "Los administradores leen todas las categorías"
  on public.categories for select
  to authenticated
  using (private.is_platform_admin());

create policy "Los administradores gestionan las categorías"
  on public.categories for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- ---------------------------------------------------------------------------
-- Catálogo inicial para San Miguel
--
-- Se siembra en la migración a propósito: son datos de referencia de los que
-- depende el alta de negocios, no contenido de usuarios.
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, icon, position) values
  ('restaurantes',        'Restaurantes',             'UtensilsCrossed',  10),
  ('comida-rapida',       'Comida rápida',            'Sandwich',         20),
  ('cafeterias',          'Cafeterías',               'Coffee',           30),
  ('panaderias',          'Panaderías y reposterías', 'CakeSlice',        40),
  ('bares',               'Bares y vida nocturna',    'Beer',             50),
  ('supermercados',       'Supermercados y abarrotes','ShoppingCart',     60),
  ('ropa',                'Ropa y calzado',           'Shirt',            70),
  ('belleza',             'Belleza y cuidado personal','Scissors',        80),
  ('salud',               'Salud y farmacias',        'HeartPulse',       90),
  ('tecnologia',          'Tecnología',               'Smartphone',      100),
  ('hogar',               'Hogar y muebles',          'Sofa',            110),
  ('ferreteria',          'Ferretería y construcción','Hammer',          120),
  ('automotriz',          'Automotriz',               'Car',             130),
  ('gimnasios',           'Gimnasios y deporte',      'Dumbbell',        140),
  ('entretenimiento',     'Entretenimiento',          'Ticket',          150),
  ('educacion',           'Educación',                'GraduationCap',   160),
  ('mascotas',            'Mascotas',                 'PawPrint',        170),
  ('servicios',           'Servicios profesionales',  'Briefcase',       180);
