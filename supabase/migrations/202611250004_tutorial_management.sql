-- Extend the existing lessons model without breaking favorites/comments or public URLs.
alter table public.lessons
  add column publication_status text not null default 'DRAFT'
    check (publication_status in ('DRAFT', 'PUBLISHED', 'HIDDEN')),
  add column view_count bigint not null default 0 check (view_count >= 0);

update public.lessons
set publication_status = case when is_published then 'PUBLISHED' else 'DRAFT' end;

create function public.sync_lesson_publication_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_published then new.publication_status := 'PUBLISHED';
    else new.is_published := new.publication_status = 'PUBLISHED'; end if;
  elsif new.publication_status is distinct from old.publication_status then
    new.is_published := new.publication_status = 'PUBLISHED';
  elsif new.is_published is distinct from old.is_published then
    new.publication_status := case when new.is_published then 'PUBLISHED' else 'DRAFT' end;
  end if;
  return new;
end;
$$;

create trigger lessons_sync_publication_status
  before insert or update of is_published, publication_status on public.lessons
  for each row execute function public.sync_lesson_publication_status();

-- Page views do not change updated_at, so list ordering continues to reflect edits/publication.
drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
  before update of title, slug, description, content, thumbnail_url, video_url, level, topic, materials, steps, is_published, publication_status
  on public.lessons for each row execute function public.set_updated_at();

create table public.lesson_chart_links (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  chart_id uuid not null references public.charts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lesson_id, chart_id)
);

create index lesson_chart_links_chart_idx on public.lesson_chart_links (chart_id, lesson_id);
alter table public.lesson_chart_links enable row level security;
revoke all on table public.lesson_chart_links from anon, authenticated;
grant select on table public.lesson_chart_links to anon, authenticated;
grant all privileges on table public.lesson_chart_links to service_role;

create policy lesson_chart_links_public_read on public.lesson_chart_links
  for select to anon, authenticated
  using (
    exists (select 1 from public.lessons l where l.id = lesson_chart_links.lesson_id and l.is_published)
    and exists (select 1 from public.charts c where c.id = lesson_chart_links.chart_id and c.is_published)
  );

create function public.increment_published_lesson_view(p_lesson_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count bigint;
begin
  update public.lessons
  set view_count = view_count + 1
  where id = p_lesson_id and is_published and publication_status = 'PUBLISHED'
  returning view_count into v_count;
  return v_count;
end;
$$;

create function public.admin_save_tutorial(
  p_lesson_id uuid,
  p_actor_id uuid,
  p_title text,
  p_slug text,
  p_description text,
  p_content text,
  p_thumbnail_url text,
  p_video_url text,
  p_level public.skill_level,
  p_topic text,
  p_materials jsonb,
  p_steps jsonb,
  p_status text,
  p_chart_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lesson_id uuid;
begin
  if not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.role = 'ADMIN' and profile.is_active
  ) then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;

  if p_status not in ('DRAFT', 'PUBLISHED', 'HIDDEN') then
    raise exception 'INVALID_TUTORIAL_STATUS' using errcode = '22023';
  end if;

  if p_lesson_id is null then
    insert into public.lessons (title, slug, description, content, thumbnail_url, video_url, level, topic, materials, steps, publication_status, is_published)
    values (p_title, p_slug, p_description, p_content, p_thumbnail_url, p_video_url, p_level, p_topic, p_materials, p_steps, p_status, p_status = 'PUBLISHED')
    returning id into v_lesson_id;
  else
    update public.lessons
    set title = p_title, slug = p_slug, description = p_description, content = p_content,
        thumbnail_url = p_thumbnail_url, video_url = p_video_url, level = p_level,
        topic = p_topic, materials = p_materials, steps = p_steps,
        publication_status = p_status, is_published = p_status = 'PUBLISHED'
    where id = p_lesson_id
    returning id into v_lesson_id;
    if v_lesson_id is null then raise exception 'TUTORIAL_NOT_FOUND' using errcode = 'P0002'; end if;
  end if;

  delete from public.lesson_chart_links where lesson_id = v_lesson_id;
  insert into public.lesson_chart_links (lesson_id, chart_id)
    select v_lesson_id, linked.chart_id
    from pg_catalog.unnest(coalesce(p_chart_ids, array[]::uuid[])) as linked(chart_id);

  return v_lesson_id;
end;
$$;

revoke all on function public.sync_lesson_publication_status() from public, anon, authenticated;
revoke all on function public.increment_published_lesson_view(uuid) from public, anon, authenticated;
revoke all on function public.admin_save_tutorial(uuid, uuid, text, text, text, text, text, text, public.skill_level, text, jsonb, jsonb, text, uuid[]) from public, anon, authenticated;
grant execute on function public.increment_published_lesson_view(uuid) to service_role;
grant execute on function public.admin_save_tutorial(uuid, uuid, text, text, text, text, text, text, public.skill_level, text, jsonb, jsonb, text, uuid[]) to service_role;
--đã chạy