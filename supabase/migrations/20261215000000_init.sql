-- Reading Room: core schema, row-level security and helper triggers.
-- Public content (themes, published passages, their vocab and questions) is
-- readable by everyone. User rows (profiles, progress, saved_words) are
-- readable and writable only by their owner. Content writes happen with the
-- service-role key (seed script), which bypasses RLS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Content tables
-- ---------------------------------------------------------------------------
create table public.themes (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null,
  description text not null default '',
  sort_order  integer not null default 0
);

create table public.passages (
  id               uuid primary key default gen_random_uuid(),
  theme_id         uuid not null references public.themes(id) on delete cascade,
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null,
  author           text not null,
  level_cefr       text not null check (level_cefr in ('A1','A2','B1','B2','C1','C2')),
  word_count       integer not null check (word_count >= 0),
  body_markdown    text not null,
  cover_style_json jsonb not null default '{}'::jsonb,
  source_note      text not null default '',
  licence_note     text not null,
  published        boolean not null default false
);
create index passages_theme_idx on public.passages(theme_id);
create index passages_level_idx on public.passages(level_cefr);

create table public.vocab_items (
  id             uuid primary key default gen_random_uuid(),
  passage_id     uuid not null references public.passages(id) on delete cascade,
  headword       text not null,
  part_of_speech text not null,
  definition_en  text not null,
  example_en     text not null default '',
  unique (passage_id, headword)
);
create index vocab_items_passage_idx on public.vocab_items(passage_id);

create table public.questions (
  id            uuid primary key default gen_random_uuid(),
  passage_id    uuid not null references public.passages(id) on delete cascade,
  prompt        text not null,
  options_json  jsonb not null check (jsonb_typeof(options_json) = 'array' and jsonb_array_length(options_json) between 2 and 6),
  correct_index integer not null check (correct_index >= 0),
  explanation   text not null default '',
  sort_order    integer not null default 0,
  check (correct_index < jsonb_array_length(options_json))
);
create index questions_passage_idx on public.questions(passage_id);

-- ---------------------------------------------------------------------------
-- User tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  target_level text check (target_level in ('A1','A2','B1','B2','C1','C2'))
);

create table public.progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  passage_id uuid not null references public.passages(id) on delete cascade,
  status     text not null default 'unread' check (status in ('unread','reading','done')),
  -- Percentage 0-100 of the best attempt; null until a quiz is submitted.
  quiz_score integer check (quiz_score between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, passage_id)
);

create table public.saved_words (
  user_id        uuid not null references auth.users(id) on delete cascade,
  vocab_item_id  uuid not null references public.vocab_items(id) on delete cascade,
  box            smallint not null default 1 check (box between 1 and 5),
  next_review_at timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  primary key (user_id, vocab_item_id)
);
create index saved_words_due_idx on public.saved_words(user_id, next_review_at);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger progress_touch before update on public.progress
  for each row execute function public.touch_updated_at();

-- Create a profile row whenever a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.themes      enable row level security;
alter table public.passages    enable row level security;
alter table public.vocab_items enable row level security;
alter table public.questions   enable row level security;
alter table public.profiles    enable row level security;
alter table public.progress    enable row level security;
alter table public.saved_words enable row level security;

-- Public content: read-only for anon and signed-in users.
create policy "themes are public" on public.themes
  for select to anon, authenticated using (true);

create policy "published passages are public" on public.passages
  for select to anon, authenticated using (published);

create policy "vocab of published passages is public" on public.vocab_items
  for select to anon, authenticated
  using (exists (select 1 from public.passages p where p.id = passage_id and p.published));

create policy "questions of published passages are public" on public.questions
  for select to anon, authenticated
  using (exists (select 1 from public.passages p where p.id = passage_id and p.published));

-- Own rows only.
create policy "read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "insert own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "read own progress" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own progress" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own progress" on public.progress
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "read own saved words" on public.saved_words
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own saved words" on public.saved_words
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own saved words" on public.saved_words
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own saved words" on public.saved_words
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Content tables are written only by the service role (bypasses RLS), so no
-- insert/update/delete policies exist for anon/authenticated.
