-- =====================================================================
-- CPPEM — Central de Satisfação | SCHEMA
-- Rode este arquivo no Supabase: SQL Editor > New query > cole > Run
-- Ordem: 1) schema.sql  2) views.sql  3) seed.sql (opcional, demonstração)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS -----------------------------------------------------
do $$ begin
  create type brand_type as enum ('concursos', 'colegio');
exception when duplicate_object then null; end $$;

do $$ begin
  create type survey_type as enum ('nps', 'csat', 'stars', 'mista');
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_type as enum
    ('nps_0_10','stars_1_5','csat_1_5','text','multiple_choice','yes_no');
exception when duplicate_object then null; end $$;

-- ---------- 1. PROFILES (administradores) -----------------------------
create table if not exists public.profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users(id) on delete cascade,
  name        text,
  email       text,
  role        text not null default 'admin',
  created_at  timestamptz not null default now()
);

-- ---------- 2. BUSINESS UNITS -----------------------------------------
create table if not exists public.business_units (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  brand_type      brand_type not null,
  logo_url        text,
  primary_color   text,
  secondary_color text,
  created_at      timestamptz not null default now()
);

-- ---------- 3. PRODUCTS -----------------------------------------------
create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  business_unit_id  uuid not null references public.business_units(id) on delete cascade,
  name              text not null,
  slug              text not null,
  description       text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  unique (business_unit_id, slug)
);

-- ---------- 4. SURVEYS -------------------------------------------------
create table if not exists public.surveys (
  id                uuid primary key default gen_random_uuid(),
  business_unit_id  uuid not null references public.business_units(id) on delete cascade,
  product_id        uuid references public.products(id) on delete set null,
  name              text not null,
  slug              text not null unique,
  description       text,
  survey_type       survey_type not null default 'nps',
  audience          text,                       -- aluno, pai, mentorado, etc.
  public_url        text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  starts_at         timestamptz,
  ends_at           timestamptz
);

-- ---------- 5. SURVEY QUESTIONS ---------------------------------------
create table if not exists public.survey_questions (
  id            uuid primary key default gen_random_uuid(),
  survey_id     uuid not null references public.surveys(id) on delete cascade,
  question_text text not null,
  question_type question_type not null,
  scale_min     int,
  scale_max     int,
  options       jsonb,                           -- alternativas p/ multiple_choice
  is_required   boolean not null default true,
  order_index   int not null default 0,
  created_at    timestamptz not null default now()
);

-- ---------- 6. SURVEY RESPONSES ---------------------------------------
create table if not exists public.survey_responses (
  id                uuid primary key default gen_random_uuid(),
  survey_id         uuid not null references public.surveys(id) on delete cascade,
  business_unit_id  uuid references public.business_units(id) on delete set null,
  product_id        uuid references public.products(id) on delete set null,
  respondent_name   text,
  respondent_email  text,
  respondent_phone  text,
  respondent_type   text,
  submitted_at      timestamptz not null default now(),
  user_agent        text,
  source            text
);

-- ---------- 7. SURVEY ANSWERS -----------------------------------------
create table if not exists public.survey_answers (
  id            uuid primary key default gen_random_uuid(),
  response_id   uuid not null references public.survey_responses(id) on delete cascade,
  question_id   uuid not null references public.survey_questions(id) on delete cascade,
  numeric_value numeric,
  text_value    text,
  choice_value  text,
  created_at    timestamptz not null default now()
);

-- ---------- ÍNDICES ----------------------------------------------------
create index if not exists idx_products_bu       on public.products(business_unit_id);
create index if not exists idx_surveys_bu        on public.surveys(business_unit_id);
create index if not exists idx_surveys_product   on public.surveys(product_id);
create index if not exists idx_questions_survey  on public.survey_questions(survey_id);
create index if not exists idx_responses_survey  on public.survey_responses(survey_id);
create index if not exists idx_responses_bu      on public.survey_responses(business_unit_id);
create index if not exists idx_responses_date    on public.survey_responses(submitted_at);
create index if not exists idx_answers_response  on public.survey_answers(response_id);
create index if not exists idx_answers_question  on public.survey_answers(question_id);

-- =====================================================================
-- RLS (Row Level Security)
-- Público: pode LER pesquisas/perguntas ativas e INSERIR respostas.
-- Admin (autenticado): acesso total.
-- =====================================================================
alter table public.profiles         enable row level security;
alter table public.business_units   enable row level security;
alter table public.products         enable row level security;
alter table public.surveys          enable row level security;
alter table public.survey_questions enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_answers   enable row level security;

-- PROFILES: cada admin enxerga o próprio perfil
drop policy if exists "profiles_self" on public.profiles;
create policy "profiles_self" on public.profiles
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- BUSINESS UNITS: leitura pública (logo/cores na página da pesquisa); escrita só admin
drop policy if exists "bu_read_public" on public.business_units;
create policy "bu_read_public" on public.business_units
  for select to anon, authenticated using (true);
drop policy if exists "bu_write_admin" on public.business_units;
create policy "bu_write_admin" on public.business_units
  for all to authenticated using (true) with check (true);

-- PRODUCTS: leitura pública; escrita só admin
drop policy if exists "products_read_public" on public.products;
create policy "products_read_public" on public.products
  for select to anon, authenticated using (true);
drop policy if exists "products_write_admin" on public.products;
create policy "products_write_admin" on public.products
  for all to authenticated using (true) with check (true);

-- SURVEYS: público lê só ATIVAS; admin total
drop policy if exists "surveys_read_public" on public.surveys;
create policy "surveys_read_public" on public.surveys
  for select to anon using (is_active = true);
drop policy if exists "surveys_admin_all" on public.surveys;
create policy "surveys_admin_all" on public.surveys
  for all to authenticated using (true) with check (true);

-- QUESTIONS: público lê perguntas de pesquisas ativas; admin total
drop policy if exists "questions_read_public" on public.survey_questions;
create policy "questions_read_public" on public.survey_questions
  for select to anon using (
    exists (select 1 from public.surveys s
            where s.id = survey_id and s.is_active = true)
  );
drop policy if exists "questions_admin_all" on public.survey_questions;
create policy "questions_admin_all" on public.survey_questions
  for all to authenticated using (true) with check (true);

-- RESPONSES: público pode INSERIR (em pesquisa ativa); só admin LÊ
drop policy if exists "responses_insert_public" on public.survey_responses;
create policy "responses_insert_public" on public.survey_responses
  for insert to anon with check (
    exists (select 1 from public.surveys s
            where s.id = survey_id and s.is_active = true)
  );
drop policy if exists "responses_admin_read" on public.survey_responses;
create policy "responses_admin_read" on public.survey_responses
  for select to authenticated using (true);
drop policy if exists "responses_admin_write" on public.survey_responses;
create policy "responses_admin_write" on public.survey_responses
  for all to authenticated using (true) with check (true);

-- ANSWERS: público pode INSERIR; só admin LÊ
drop policy if exists "answers_insert_public" on public.survey_answers;
create policy "answers_insert_public" on public.survey_answers
  for insert to anon with check (
    exists (select 1 from public.survey_responses r
            where r.id = response_id)
  );
drop policy if exists "answers_admin_read" on public.survey_answers;
create policy "answers_admin_read" on public.survey_answers
  for select to authenticated using (true);
drop policy if exists "answers_admin_write" on public.survey_answers;
create policy "answers_admin_write" on public.survey_answers
  for all to authenticated using (true) with check (true);

-- ---------- TRIGGER: cria profile automático ao registrar admin -------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', new.email), 'admin')
  on conflict (user_id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
