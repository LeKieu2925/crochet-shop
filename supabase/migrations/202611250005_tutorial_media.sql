-- Create dedicated public media buckets used by tutorial content.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('tutorial-images', 'tutorial-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('tutorial-videos', 'tutorial-videos', true, 262144000, array['video/mp4', 'video/webm'])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- A separate video catalog complements the existing lesson video_url field.
create table public.tutorial_media (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons (id) on delete set null,
  title varchar(200) not null check (length(trim(title)) > 0),
  description text,
  topic varchar(100) not null check (length(trim(topic)) > 0),
  level public.skill_level not null,
  source_type text not null check (source_type in ('YOUTUBE', 'SUPABASE')),
  video_url text not null check (length(trim(video_url)) > 0),
  storage_key text,
  thumbnail_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 86400),
  publication_status text not null default 'DRAFT' check (publication_status in ('DRAFT', 'PUBLISHED', 'HIDDEN')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tutorial_media_storage_consistency check (
    (source_type = 'SUPABASE' and storage_key is not null and storage_key like 'tutorial-videos/%')
    or (source_type = 'YOUTUBE' and storage_key is null)
  )
);

create index tutorial_media_publication_created_idx on public.tutorial_media (publication_status, created_at desc, id desc);
create index tutorial_media_lesson_idx on public.tutorial_media (lesson_id, publication_status, created_at desc);
create index tutorial_media_topic_level_idx on public.tutorial_media (topic, level, publication_status);

create trigger tutorial_media_set_updated_at before update on public.tutorial_media
  for each row execute function public.set_updated_at();

alter table public.tutorial_media enable row level security;
revoke all on table public.tutorial_media from anon, authenticated;
grant select on table public.tutorial_media to anon, authenticated;
grant all privileges on table public.tutorial_media to service_role;

create policy tutorial_media_published_read on public.tutorial_media
  for select to anon, authenticated
  using (
    publication_status = 'PUBLISHED'
    and (lesson_id is null or exists (
      select 1 from public.lessons l where l.id = tutorial_media.lesson_id and l.is_published
    ))
  );

comment on table public.tutorial_media is 'Standalone crochet tutorial videos stored in Supabase Storage or embedded from YouTube.';
--đã chạy