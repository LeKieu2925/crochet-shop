-- Dedicated public chart asset buckets. Writes are issued with admin-signed upload tokens.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('chart-images', 'chart-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('chart-documents', 'chart-documents', true, 26214400, array['application/pdf'])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

alter table public.charts
  add column source text,
  add column author text,
  add column pdf_url text,
  add column pdf_storage_path text,
  add column view_count bigint not null default 0 check (view_count >= 0),
  add column ai_notes text,
  add column tutorial_media_id uuid references public.tutorial_media (id) on delete set null;

create table public.chart_images (
  id uuid primary key default gen_random_uuid(),
  chart_id uuid not null references public.charts (id) on delete cascade,
  image_url text not null check (length(trim(image_url)) > 0),
  storage_path text,
  alt_text varchar(250),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  unique (chart_id, sort_order),
  constraint chart_images_storage_path_check check (storage_path is null or storage_path like 'charts/%')
);

-- Keep legacy cover images visible in the gallery without moving or rewriting their files.
insert into public.chart_images (chart_id, image_url, alt_text, sort_order)
select id, image_url, title, 0 from public.charts
on conflict (chart_id, sort_order) do nothing;

create index chart_images_chart_order_idx on public.chart_images (chart_id, sort_order, id);
create index charts_public_view_idx on public.charts (is_published, created_at desc, id desc);
alter table public.chart_images enable row level security;
revoke all on table public.chart_images from anon, authenticated;
grant select on table public.chart_images to anon, authenticated;
grant all privileges on table public.chart_images to service_role;

create policy chart_images_published_read on public.chart_images
  for select to anon, authenticated
  using (exists (select 1 from public.charts c where c.id = chart_images.chart_id and c.is_published));

create function public.increment_published_chart_view(p_chart_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v_count bigint;
begin
  update public.charts set view_count = view_count + 1
  where id = p_chart_id and is_published
  returning view_count into v_count;
  return v_count;
end;
$$;

create function public.admin_save_chart(
  p_chart_id uuid,
  p_actor_id uuid,
  p_title text,
  p_slug text,
  p_description text,
  p_image_url text,
  p_video_url text,
  p_theme text,
  p_level public.skill_level,
  p_materials jsonb,
  p_symbols jsonb,
  p_instructions jsonb,
  p_source text,
  p_author text,
  p_pdf_url text,
  p_pdf_storage_path text,
  p_ai_notes text,
  p_tutorial_media_id uuid,
  p_is_published boolean,
  p_lesson_ids uuid[],
  p_images jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_chart_id uuid;
begin
  if not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.role = 'ADMIN' and profile.is_active
  ) then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;

  if p_images is null or jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) < 1 or jsonb_array_length(p_images) > 20 then
    raise exception 'INVALID_CHART_IMAGES' using errcode = '22023';
  end if;

  if p_chart_id is null then
    insert into public.charts (title, slug, description, image_url, video_url, theme, level, materials, symbols, instructions, source, author, pdf_url, pdf_storage_path, ai_notes, tutorial_media_id, is_published)
    values (p_title, p_slug, p_description, p_image_url, p_video_url, p_theme, p_level, p_materials, p_symbols, p_instructions, p_source, p_author, p_pdf_url, p_pdf_storage_path, p_ai_notes, p_tutorial_media_id, p_is_published)
    returning id into v_chart_id;
  else
    update public.charts set title = p_title, slug = p_slug, description = p_description,
      image_url = p_image_url, video_url = p_video_url, theme = p_theme, level = p_level,
      materials = p_materials, symbols = p_symbols, instructions = p_instructions,
      source = p_source, author = p_author, pdf_url = p_pdf_url, pdf_storage_path = p_pdf_storage_path,
      ai_notes = p_ai_notes, tutorial_media_id = p_tutorial_media_id, is_published = p_is_published
    where id = p_chart_id returning id into v_chart_id;
    if v_chart_id is null then raise exception 'CHART_NOT_FOUND' using errcode = 'P0002'; end if;
  end if;

  delete from public.chart_images where chart_id = v_chart_id;
  insert into public.chart_images (chart_id, image_url, storage_path, alt_text, sort_order)
    select v_chart_id, img.image_url, img.storage_path, img.alt_text, img.sort_order
    from pg_catalog.jsonb_to_recordset(p_images) as img(image_url text, storage_path text, alt_text text, sort_order integer);

  delete from public.lesson_chart_links where chart_id = v_chart_id;
  insert into public.lesson_chart_links (lesson_id, chart_id)
    select linked.lesson_id, v_chart_id
    from pg_catalog.unnest(coalesce(p_lesson_ids, array[]::uuid[])) as linked(lesson_id)
    on conflict do nothing;

  return v_chart_id;
end;
$$;

revoke all on function public.increment_published_chart_view(uuid) from public, anon, authenticated;
revoke all on function public.admin_save_chart(uuid, uuid, text, text, text, text, text, text, public.skill_level, jsonb, jsonb, jsonb, text, text, text, text, text, uuid, boolean, uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.increment_published_chart_view(uuid) to service_role;
grant execute on function public.admin_save_chart(uuid, uuid, text, text, text, text, text, text, public.skill_level, jsonb, jsonb, jsonb, text, text, text, text, text, uuid, boolean, uuid[], jsonb) to service_role;
--đã chạy