-- Serialize Admin account changes and preserve at least one active administrator.
create function public.admin_manage_user_profile(
  p_user_id uuid,
  p_actor_id uuid,
  p_full_name text,
  p_phone text,
  p_avatar_url text,
  p_default_address text,
  p_role public.user_role,
  p_is_active boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_role public.user_role;
  v_current_active boolean;
  v_actor_role public.user_role;
  v_actor_active boolean;
  v_other_active_admins bigint;
begin
  if p_actor_id is null then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;

  perform pg_catalog.pg_advisory_xact_lock(612, 7202);

  select profile.role, profile.is_active
    into v_actor_role, v_actor_active
  from public.user_profiles as profile
  where profile.id = p_actor_id
  for update;
  if not found or v_actor_role <> 'ADMIN' or not v_actor_active then
    raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023';
  end if;

  select profile.role, profile.is_active
    into v_current_role, v_current_active
  from public.user_profiles as profile
  where profile.id = p_user_id
  for update;
  if not found then raise exception 'USER_NOT_FOUND' using errcode = 'P0002'; end if;

  if p_user_id = p_actor_id and (p_role <> v_current_role or not p_is_active) then
    raise exception 'SELF_ADMIN_CHANGE_FORBIDDEN' using errcode = '22023';
  end if;

  if v_current_role = 'ADMIN' and v_current_active and (p_role <> 'ADMIN' or not p_is_active) then
    select count(*) into v_other_active_admins
    from public.user_profiles as profile
    where profile.role = 'ADMIN' and profile.is_active and profile.id <> p_user_id;
    if v_other_active_admins = 0 then
      raise exception 'LAST_ACTIVE_ADMIN' using errcode = '22023';
    end if;
  end if;

  if p_full_name is null or pg_catalog.length(pg_catalog.btrim(p_full_name)) = 0 or pg_catalog.length(p_full_name) > 100 then
    raise exception 'INVALID_USER_PROFILE' using errcode = '22023';
  end if;

  update public.user_profiles as profile
  set full_name = pg_catalog.btrim(p_full_name),
      phone = nullif(pg_catalog.btrim(p_phone), ''),
      avatar_url = nullif(pg_catalog.btrim(p_avatar_url), ''),
      default_address = nullif(pg_catalog.btrim(p_default_address), ''),
      role = p_role,
      is_active = p_is_active
  where profile.id = p_user_id;

  return true;
end;
$$;

revoke all on function public.admin_manage_user_profile(uuid, uuid, text, text, text, text, public.user_role, boolean) from public, anon, authenticated;
grant execute on function public.admin_manage_user_profile(uuid, uuid, text, text, text, text, public.user_role, boolean) to service_role;
--đã chạy