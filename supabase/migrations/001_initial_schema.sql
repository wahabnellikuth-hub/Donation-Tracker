-- ============================================================================
-- Chundamanna Mahallu House Construction Fund
-- Supabase PostgreSQL Schema, Storage, Realtime & Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Admin Users & Helper Function
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and is_active = true
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Core Project, Material Categories & Contributors
-- ----------------------------------------------------------------------------
create table if not exists public.project_info (
  id text primary key default 'main',
  title_ml text not null,
  title_en text not null,
  heading_ml text not null,
  heading_en text not null,
  intro_ml text not null,
  intro_en text not null,
  details_ml text not null,
  details_en text not null,
  location_ml text not null default 'ചുണ്ടമണ്ണ മഹല്ല്',
  location_en text not null default 'Chundamanna Mahallu',
  target_amount numeric(14,2) not null default 1500000,
  bank_name text not null default '',
  account_number text not null default '',
  ifsc_code text not null default '',
  upi_id text not null default '',
  whatsapp_number text not null default '',
  whatsapp_message_ml text not null default '',
  whatsapp_message_en text not null default '',
  organizer_name_ml text not null default '',
  organizer_name_en text not null default '',
  organizer_phone text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.material_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ml text not null,
  name_en text not null,
  unit_ml text not null,
  unit_en text not null,
  target_qty numeric(12,2) not null default 0,
  collected_qty numeric(12,2) not null default 0,
  unit_price numeric(12,2) not null default 0,
  estimated_budget numeric(14,2) not null default 0,
  collected_amount numeric(14,2) not null default 0,
  display_order integer not null default 0,
  is_active boolean not null default true,
  icon text not null default 'package',
  updated_at timestamptz not null default now()
);

create index if not exists idx_material_categories_order
  on public.material_categories(display_order asc);

create table if not exists public.contributors (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.material_categories(id) on delete set null,
  contributor_name text not null,
  is_anonymous boolean not null default false,
  quantity numeric(12,2) not null default 0,
  amount numeric(14,2) not null default 0,
  note_ml text not null default '',
  note_en text not null default '',
  contributed_at timestamptz not null default now(),
  is_verified boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_contributors_category
  on public.contributors(category_id);
create index if not exists idx_contributors_date
  on public.contributors(contributed_at desc);

-- ----------------------------------------------------------------------------
-- 3. Viewer Configuration Tables (Draft & Published Stages)
-- ----------------------------------------------------------------------------
create table if not exists public.viewer_settings (
  stage text primary key check (stage in ('draft', 'published')),
  default_language text not null default 'ml' check (default_language in ('ml', 'en')),
  font_family text not null default 'Noto Sans Malayalam' check (font_family in ('Noto Sans Malayalam', 'Manjari')),
  number_format text not null default 'indian' check (number_format in ('indian', 'standard', 'compact')),
  progress_bar_style text not null default 'gradient' check (progress_bar_style in ('rounded', 'striped', 'gradient', 'minimal')),
  show_financial_amounts boolean not null default true,
  show_contributor_names boolean not null default true,
  show_estimated_budgets boolean not null default true,
  carousel_settings jsonb not null default '{
    "autoScroll": true,
    "transitionDurationMs": 500,
    "waitTimeMs": 2000,
    "navigationMode": "both",
    "cardsVisible": 3,
    "cardBgColor": "#ffffff",
    "cardTextColor": "#1c1917",
    "titleSize": "lg",
    "showTargetQty": true,
    "showCollectedQty": true,
    "showRemainingQty": true,
    "showEstimatedBudget": true,
    "showPercentage": true,
    "showUnitPrice": true,
    "showLastUpdated": true,
    "showProgressBar": true
  }'::jsonb,
  donor_settings jsonb not null default '{
    "showNames": true,
    "showQuantities": true,
    "showAmounts": true,
    "showAnonymous": true,
    "sortBy": "latest",
    "maxDisplayCount": 10,
    "showViewAll": true
  }'::jsonb,
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.viewer_sections (
  id uuid primary key default gen_random_uuid(),
  stage text not null check (stage in ('draft', 'published')),
  section_key text not null check (section_key in (
    'hero_banner',
    'project_intro',
    'collection_progress',
    'live_materials',
    'contributor_list',
    'collection_summary',
    'donate_whatsapp',
    'project_info',
    'footer'
  )),
  title_ml text not null,
  title_en text not null,
  subtitle_ml text not null default '',
  subtitle_en text not null default '',
  description_ml text not null default '',
  description_en text not null default '',
  is_active boolean not null default true,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  background_color text not null default '#ffffff',
  text_color text not null default '#1c1917',
  font_size text not null default 'md' check (font_size in ('sm', 'md', 'lg', 'xl')),
  heading_alignment text not null default 'left' check (heading_alignment in ('left', 'center', 'right')),
  card_style text not null default 'elevated' check (card_style in ('elevated', 'outlined', 'soft', 'flat')),
  display_style text not null default 'standard',
  number_format text not null default 'inherit' check (number_format in ('inherit', 'indian', 'standard', 'compact')),
  progress_bar_style text not null default 'inherit' check (progress_bar_style in ('inherit', 'rounded', 'striped', 'gradient', 'minimal')),
  show_financial_amounts boolean not null default true,
  show_contributor_names boolean not null default true,
  show_estimated_budgets boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (stage, section_key)
);

create index if not exists idx_viewer_sections_stage_order
  on public.viewer_sections(stage, sort_order asc);

create table if not exists public.banner_settings (
  stage text primary key check (stage in ('draft', 'published')),
  is_active boolean not null default true,
  image_url text not null default '',
  storage_path text not null default '',
  heading_ml text not null default 'നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം',
  heading_en text not null default 'A Home Built Together by Our Community',
  subtitle_ml text not null default 'ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ പദ്ധതി',
  subtitle_en text not null default 'Chundamanna Mahallu House Construction Fund',
  description_ml text not null default '',
  description_en text not null default '',
  height_px integer not null default 420 check (height_px between 220 and 720),
  display_style text not null default 'overlay' check (display_style in ('overlay', 'split', 'minimal', 'gradient')),
  text_alignment text not null default 'center' check (text_alignment in ('left', 'center', 'right')),
  text_color text not null default '#ffffff',
  brightness integer not null default 85 check (brightness between 20 and 150),
  overlay_opacity integer not null default 50 check (overlay_opacity between 0 and 90),
  image_fit text not null default 'cover' check (image_fit in ('cover', 'contain')),
  image_position text not null default 'center' check (image_position in ('center', 'top', 'bottom')),
  schedule_enabled boolean not null default false,
  schedule_start timestamptz,
  schedule_end timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.viewer_translations (
  id uuid primary key default gen_random_uuid(),
  stage text not null check (stage in ('draft', 'published')),
  translation_key text not null,
  text_ml text not null,
  text_en text not null,
  category text not null default 'general',
  updated_at timestamptz not null default now(),
  unique (stage, translation_key)
);

create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Transactional Publish & Reset Functions
-- ----------------------------------------------------------------------------
create or replace function public.publish_viewer_changes()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Permission denied: only active admins can publish changes.';
  end if;

  -- 1. Publish viewer_settings
  insert into public.viewer_settings (
    stage, default_language, font_family, number_format, progress_bar_style,
    show_financial_amounts, show_contributor_names, show_estimated_budgets,
    carousel_settings, donor_settings, updated_at, published_at
  )
  select
    'published', default_language, font_family, number_format, progress_bar_style,
    show_financial_amounts, show_contributor_names, show_estimated_budgets,
    carousel_settings, donor_settings, v_now, v_now
  from public.viewer_settings
  where stage = 'draft'
  on conflict (stage) do update set
    default_language = excluded.default_language,
    font_family = excluded.font_family,
    number_format = excluded.number_format,
    progress_bar_style = excluded.progress_bar_style,
    show_financial_amounts = excluded.show_financial_amounts,
    show_contributor_names = excluded.show_contributor_names,
    show_estimated_budgets = excluded.show_estimated_budgets,
    carousel_settings = excluded.carousel_settings,
    donor_settings = excluded.donor_settings,
    updated_at = v_now,
    published_at = v_now;

  -- Update draft published_at timestamp as well
  update public.viewer_settings set published_at = v_now where stage = 'draft';

  -- 2. Publish banner_settings
  insert into public.banner_settings (
    stage, is_active, image_url, storage_path, heading_ml, heading_en,
    subtitle_ml, subtitle_en, description_ml, description_en, height_px,
    display_style, text_alignment, text_color, brightness, overlay_opacity,
    image_fit, image_position, schedule_enabled, schedule_start, schedule_end, updated_at
  )
  select
    'published', is_active, image_url, storage_path, heading_ml, heading_en,
    subtitle_ml, subtitle_en, description_ml, description_en, height_px,
    display_style, text_alignment, text_color, brightness, overlay_opacity,
    image_fit, image_position, schedule_enabled, schedule_start, schedule_end, v_now
  from public.banner_settings
  where stage = 'draft'
  on conflict (stage) do update set
    is_active = excluded.is_active,
    image_url = excluded.image_url,
    storage_path = excluded.storage_path,
    heading_ml = excluded.heading_ml,
    heading_en = excluded.heading_en,
    subtitle_ml = excluded.subtitle_ml,
    subtitle_en = excluded.subtitle_en,
    description_ml = excluded.description_ml,
    description_en = excluded.description_en,
    height_px = excluded.height_px,
    display_style = excluded.display_style,
    text_alignment = excluded.text_alignment,
    text_color = excluded.text_color,
    brightness = excluded.brightness,
    overlay_opacity = excluded.overlay_opacity,
    image_fit = excluded.image_fit,
    image_position = excluded.image_position,
    schedule_enabled = excluded.schedule_enabled,
    schedule_start = excluded.schedule_start,
    schedule_end = excluded.schedule_end,
    updated_at = v_now;

  -- 3. Publish viewer_sections atomically
  delete from public.viewer_sections where stage = 'published';
  insert into public.viewer_sections (
    stage, section_key, title_ml, title_en, subtitle_ml, subtitle_en,
    description_ml, description_en, is_active, is_visible, sort_order,
    background_color, text_color, font_size, heading_alignment, card_style,
    display_style, number_format, progress_bar_style, show_financial_amounts,
    show_contributor_names, show_estimated_budgets, updated_at
  )
  select
    'published', section_key, title_ml, title_en, subtitle_ml, subtitle_en,
    description_ml, description_en, is_active, is_visible, sort_order,
    background_color, text_color, font_size, heading_alignment, card_style,
    display_style, number_format, progress_bar_style, show_financial_amounts,
    show_contributor_names, show_estimated_budgets, v_now
  from public.viewer_sections
  where stage = 'draft';

  -- 4. Publish viewer_translations atomically
  delete from public.viewer_translations where stage = 'published';
  insert into public.viewer_translations (
    stage, translation_key, text_ml, text_en, category, updated_at
  )
  select
    'published', translation_key, text_ml, text_en, category, v_now
  from public.viewer_translations
  where stage = 'draft';

  return v_now;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.project_info enable row level security;
alter table public.material_categories enable row level security;
alter table public.contributors enable row level security;
alter table public.viewer_settings enable row level security;
alter table public.viewer_sections enable row level security;
alter table public.banner_settings enable row level security;
alter table public.viewer_translations enable row level security;
alter table public.security_audit_logs enable row level security;

-- admin_users: admin only
create policy "Admins can view admin_users"
  on public.admin_users for select
  using (public.is_admin());

create policy "Admins can manage admin_users"
  on public.admin_users for all
  using (public.is_admin())
  with check (public.is_admin());

-- project_info: public read, admin write
create policy "Public can read project_info"
  on public.project_info for select
  using (true);

create policy "Admins can manage project_info"
  on public.project_info for all
  using (public.is_admin())
  with check (public.is_admin());

-- material_categories: public read active (or admin read all), admin write
create policy "Public can read active material_categories"
  on public.material_categories for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage material_categories"
  on public.material_categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- contributors: public read verified, admin write
create policy "Public can read verified contributors"
  on public.contributors for select
  using (is_verified = true or public.is_admin());

create policy "Admins can manage contributors"
  on public.contributors for all
  using (public.is_admin())
  with check (public.is_admin());

-- viewer_settings: public read published ONLY, admin read/write all
create policy "Public can read published viewer_settings"
  on public.viewer_settings for select
  using (stage = 'published' or public.is_admin());

create policy "Admins can manage viewer_settings"
  on public.viewer_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- viewer_sections: public read published ONLY, admin read/write all
create policy "Public can read published viewer_sections"
  on public.viewer_sections for select
  using (stage = 'published' or public.is_admin());

create policy "Admins can manage viewer_sections"
  on public.viewer_sections for all
  using (public.is_admin())
  with check (public.is_admin());

-- banner_settings: public read published ONLY, admin read/write all
create policy "Public can read published banner_settings"
  on public.banner_settings for select
  using (stage = 'published' or public.is_admin());

create policy "Admins can manage banner_settings"
  on public.banner_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- viewer_translations: public read published ONLY, admin read/write all
create policy "Public can read published viewer_translations"
  on public.viewer_translations for select
  using (stage = 'published' or public.is_admin());

create policy "Admins can manage viewer_translations"
  on public.viewer_translations for all
  using (public.is_admin())
  with check (public.is_admin());

-- security_audit_logs: admin only
create policy "Admins can read audit logs"
  on public.security_audit_logs for select
  using (public.is_admin());

create policy "Admins can insert audit logs"
  on public.security_audit_logs for insert
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Supabase Storage Bucket for Banners
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'banners',
  'banners',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy "Public can view banner images"
  on storage.objects for select
  using (bucket_id = 'banners');

create policy "Admins can upload banner images"
  on storage.objects for insert
  with check (bucket_id = 'banners' and public.is_admin());

create policy "Admins can update banner images"
  on storage.objects for update
  using (bucket_id = 'banners' and public.is_admin());

create policy "Admins can delete banner images"
  on storage.objects for delete
  using (bucket_id = 'banners' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Realtime Publication
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.project_info;
  alter publication supabase_realtime add table public.material_categories;
  alter publication supabase_realtime add table public.contributors;
  alter publication supabase_realtime add table public.viewer_settings;
  alter publication supabase_realtime add table public.viewer_sections;
  alter publication supabase_realtime add table public.banner_settings;
  alter publication supabase_realtime add table public.viewer_translations;
exception
  when duplicate_object then null;
end $$;
