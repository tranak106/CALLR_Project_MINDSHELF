-- Visual scene-based lessons synced from the Google Sheet (english_across_subjects_template_v3).
-- Removes requirement for CEFR levels, adds structured scenes, Vietnamese glosses,
-- diagram references, media links, and checkpoint placement metadata.

alter table public.passages
  alter column level_cefr drop not null,
  add column if not exists passage_code text unique,
  add column if not exists scenes_json jsonb not null default '[]'::jsonb,
  add column if not exists media_url text not null default '',
  add column if not exists media_caption text not null default '',
  add column if not exists audio_url text;

alter table public.vocab_items
  add column if not exists concept_id text,
  add column if not exists definition_vi text not null default '',
  add column if not exists diagram_ref text not null default '';

alter table public.questions
  add column if not exists kind text not null default 'checkpoint'
    check (kind in ('checkpoint', 'hook', 'quiz')),
  add column if not exists after_scene integer;
