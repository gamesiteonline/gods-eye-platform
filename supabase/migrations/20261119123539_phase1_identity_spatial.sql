-- GOD'S EYE Phase 1: authenticated, organization-scoped PostGIS foundation.
-- Additive migration; the inspected target public schema and migration history were empty.
-- Application requests use the signed-in user's Supabase JWT, never a service-role key.

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

grant usage on schema extensions to authenticated;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.user_profiles(user_id) on delete cascade,
  role text not null check (role in ('admin', 'operator')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invited_email text not null check (char_length(btrim(invited_email)) between 3 and 320),
  role text not null default 'operator' check (role = 'operator'),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  created_by uuid not null references public.user_profiles(user_id) on delete restrict,
  accepted_at timestamptz,
  accepted_by uuid references public.user_profiles(user_id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  geom extensions.geometry(Geometry, 4326) not null,
  source_provider text,
  source_mode text not null default 'user-created'
    check (source_mode in ('user-created', 'geocoder', 'historical', 'demo', 'unknown')),
  attribution text,
  created_by uuid not null default auth.uid() references public.user_profiles(user_id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint locations_geom_valid check (
    extensions.st_srid(geom) = 4326
    and extensions.st_isvalid(geom)
    and not extensions.st_isempty(geom)
    and extensions.st_geometrytype(geom) in ('ST_Point', 'ST_Polygon', 'ST_MultiPolygon')
  )
);

create index organizations_created_by_idx on public.organizations (created_by);
create index organization_memberships_user_status_idx on public.organization_memberships (user_id, status);
create index organization_invitations_org_expiry_idx on public.organization_invitations (organization_id, expires_at);
create index locations_org_created_idx on public.locations (organization_id, created_at desc) where archived_at is null;
create index locations_geom_gist_idx on public.locations using gist (geom);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid,
  actor_user_id uuid,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index audit_logs_org_time_idx on public.audit_logs (organization_id, occurred_at desc);

create or replace function public.current_user_is_organization_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    where m.organization_id = p_organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function public.current_user_is_organization_admin(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    where m.organization_id = p_organization_id
      and m.user_id = (select auth.uid())
      and m.role = 'admin'
      and m.status = 'active'
  );
$$;

create or replace function public.current_user_can_view_profile(p_target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_target_user_id = (select auth.uid())
    or exists (
      select 1
      from public.organization_memberships target_membership
      join public.organization_memberships viewer_membership
        on viewer_membership.organization_id = target_membership.organization_id
      where target_membership.user_id = p_target_user_id
        and target_membership.status = 'active'
        and viewer_membership.user_id = (select auth.uid())
        and viewer_membership.role = 'admin'
        and viewer_membership.status = 'active'
    );
$$;

revoke all on function public.current_user_is_organization_member(uuid) from public, anon;
revoke all on function public.current_user_is_organization_admin(uuid) from public, anon;
revoke all on function public.current_user_can_view_profile(uuid) from public, anon;
grant execute on function public.current_user_is_organization_member(uuid) to authenticated;
grant execute on function public.current_user_is_organization_admin(uuid) to authenticated;
grant execute on function public.current_user_can_view_profile(uuid) to authenticated;

create or replace function public.sync_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    ''
  );

  insert into public.user_profiles (user_id, email, display_name)
  values (new.id, coalesce(new.email, ''), v_display_name)
  on conflict (user_id) do update
    set email = excluded.email,
        display_name = case
          when excluded.display_name <> '' then excluded.display_name
          else public.user_profiles.display_name
        end,
        updated_at = now();

  return new;
end;
$$;

create trigger on_auth_user_profile_sync
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.sync_auth_user_profile();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();
create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();
create trigger organization_memberships_set_updated_at
  before update on public.organization_memberships
  for each row execute function public.set_updated_at();
create trigger locations_set_updated_at
  before update on public.locations
  for each row execute function public.set_updated_at();

create or replace function public.prevent_last_organization_admin_removal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_removes_active_admin boolean := false;
  v_other_admins bigint;
begin
  if old.role = 'admin' and old.status = 'active' then
    if tg_op = 'DELETE' then
      v_removes_active_admin := true;
    else
      v_removes_active_admin := new.role <> 'admin' or new.status <> 'active';
    end if;
  end if;

  if v_removes_active_admin then
    select count(*) into v_other_admins
    from public.organization_memberships m
    where m.organization_id = old.organization_id
      and m.id <> old.id
      and m.role = 'admin'
      and m.status = 'active';

    if v_other_admins = 0 then
      raise exception 'Cannot remove the last active organization administrator'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger organization_memberships_preserve_admin
  before update or delete on public.organization_memberships
  for each row execute function public.prevent_last_organization_admin_removal();

create or replace function public.prevent_membership_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id <> old.organization_id or new.user_id <> old.user_id then
    raise exception 'Membership identity is immutable; use an invitation to add another user'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger organization_memberships_identity_immutable
  before update on public.organization_memberships
  for each row execute function public.prevent_membership_identity_change();

create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := '{}'::jsonb;
  v_new jsonb := '{}'::jsonb;
  v_organization_id uuid;
  v_resource_id uuid;
  v_details jsonb;
begin
  if tg_op <> 'INSERT' then
    v_old := to_jsonb(old);
  end if;
  if tg_op <> 'DELETE' then
    v_new := to_jsonb(new);
  end if;

  if tg_table_name = 'organizations' then
    v_organization_id := coalesce((v_new ->> 'id')::uuid, (v_old ->> 'id')::uuid);
  else
    v_organization_id := coalesce((v_new ->> 'organization_id')::uuid, (v_old ->> 'organization_id')::uuid);
  end if;
  v_resource_id := coalesce((v_new ->> 'id')::uuid, (v_old ->> 'id')::uuid);

  v_details := jsonb_strip_nulls(jsonb_build_object(
    'name', coalesce(v_new ->> 'name', v_old ->> 'name'),
    'role', coalesce(v_new ->> 'role', v_old ->> 'role'),
    'status', coalesce(v_new ->> 'status', v_old ->> 'status')
  ));

  insert into public.audit_logs (
    organization_id, actor_user_id, action, resource_type, resource_id, details
  ) values (
    v_organization_id,
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    v_resource_id,
    v_details
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger organizations_audit
  after insert or update or delete on public.organizations
  for each row execute function public.write_audit_log();
create trigger memberships_audit
  after insert or update or delete on public.organization_memberships
  for each row execute function public.write_audit_log();
create trigger invitations_audit
  after insert or update or delete on public.organization_invitations
  for each row execute function public.write_audit_log();
create trigger locations_audit
  after insert or update or delete on public.locations
  for each row execute function public.write_audit_log();

create or replace function public.create_organization(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_organization_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 120 then
    raise exception 'Organization name must contain 2 to 120 characters' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.organization_memberships m
    where m.user_id = v_user_id and m.status = 'active'
  ) then
    raise exception 'A user with an existing organization membership cannot bootstrap another organization'
      using errcode = '42501';
  end if;

  insert into public.organizations (name, created_by)
  values (btrim(p_name), v_user_id)
  returning id into v_organization_id;

  insert into public.organization_memberships (organization_id, user_id, role, status)
  values (v_organization_id, v_user_id, 'admin', 'active');

  return v_organization_id;
end;
$$;

create or replace function public.redeem_organization_invitation(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_invitation public.organization_invitations%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation' using errcode = '22023';
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_user_id and u.email_confirmed_at is not null;
  if v_email is null then
    raise exception 'A verified email address is required to redeem an invitation' using errcode = '42501';
  end if;

  select * into v_invitation
  from public.organization_invitations i
  where i.token_hash = p_token_hash
    and i.accepted_at is null
    and i.revoked_at is null
    and i.expires_at > now()
    and lower(i.invited_email) = v_email
  for update;

  if not found then
    raise exception 'Invitation is invalid, expired, revoked or assigned to another email'
      using errcode = '22023';
  end if;

  insert into public.organization_memberships (organization_id, user_id, role, status)
  values (v_invitation.organization_id, v_user_id, v_invitation.role, 'active')
  on conflict (organization_id, user_id) do nothing;

  update public.organization_invitations
  set accepted_at = now(), accepted_by = v_user_id
  where id = v_invitation.id;

  return v_invitation.organization_id;
end;
$$;

create or replace function public.create_location(
  p_organization_id uuid,
  p_name text,
  p_description text,
  p_geojson jsonb,
  p_source_provider text default null,
  p_source_mode text default 'user-created',
  p_attribution text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_location_id uuid;
begin
  if p_geojson is null then
    raise exception 'A GeoJSON geometry is required' using errcode = '22023';
  end if;

  insert into public.locations (
    organization_id, name, description, geom, source_provider, source_mode, attribution
  ) values (
    p_organization_id,
    btrim(p_name),
    coalesce(p_description, ''),
    extensions.st_setsrid(extensions.st_geomfromgeojson(p_geojson::text), 4326),
    p_source_provider,
    coalesce(p_source_mode, 'user-created'),
    p_attribution
  )
  returning id into v_location_id;

  return v_location_id;
end;
$$;

create or replace function public.gods_eye_health_check()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.create_organization(text) from public, anon;
revoke all on function public.redeem_organization_invitation(text) from public, anon;
revoke all on function public.create_location(uuid, text, text, jsonb, text, text, text) from public, anon;
grant execute on function public.create_organization(text) to authenticated;
grant execute on function public.redeem_organization_invitation(text) to authenticated;
grant execute on function public.create_location(uuid, text, text, jsonb, text, text, text) to authenticated;
grant execute on function public.gods_eye_health_check() to anon, authenticated;

alter table public.organizations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.locations enable row level security;
alter table public.audit_logs enable row level security;

create policy organizations_read_member on public.organizations
  for select to authenticated
  using (public.current_user_is_organization_member(id));
create policy organizations_update_admin on public.organizations
  for update to authenticated
  using (public.current_user_is_organization_admin(id))
  with check (public.current_user_is_organization_admin(id));

create policy profiles_read_self_or_org_admin on public.user_profiles
  for select to authenticated
  using (public.current_user_can_view_profile(user_id));
create policy profiles_update_self on public.user_profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy memberships_read_self_or_admin on public.organization_memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or public.current_user_is_organization_admin(organization_id));
create policy memberships_update_admin on public.organization_memberships
  for update to authenticated
  using (public.current_user_is_organization_admin(organization_id))
  with check (public.current_user_is_organization_member(organization_id));
create policy memberships_delete_admin on public.organization_memberships
  for delete to authenticated
  using (public.current_user_is_organization_admin(organization_id));

create policy invitations_read_admin on public.organization_invitations
  for select to authenticated
  using (public.current_user_is_organization_admin(organization_id));
create policy invitations_create_admin on public.organization_invitations
  for insert to authenticated
  with check (
    public.current_user_is_organization_admin(organization_id)
    and created_by = (select auth.uid())
    and expires_at > now()
    and expires_at <= now() + interval '7 days'
  );
create policy invitations_update_admin on public.organization_invitations
  for update to authenticated
  using (public.current_user_is_organization_admin(organization_id))
  with check (public.current_user_is_organization_admin(organization_id));
create policy invitations_delete_admin on public.organization_invitations
  for delete to authenticated
  using (public.current_user_is_organization_admin(organization_id));

create policy locations_read_member on public.locations
  for select to authenticated
  using (public.current_user_is_organization_member(organization_id));
create policy locations_create_member on public.locations
  for insert to authenticated
  with check (
    public.current_user_is_organization_member(organization_id)
    and created_by = (select auth.uid())
  );
create policy locations_update_member on public.locations
  for update to authenticated
  using (public.current_user_is_organization_member(organization_id))
  with check (public.current_user_is_organization_member(organization_id));
create policy locations_delete_admin on public.locations
  for delete to authenticated
  using (public.current_user_is_organization_admin(organization_id));

create policy audit_read_admin on public.audit_logs
  for select to authenticated
  using (
    organization_id is not null
    and public.current_user_is_organization_admin(organization_id)
  );

revoke all on public.organizations, public.user_profiles,
  public.organization_memberships, public.organization_invitations,
  public.locations, public.audit_logs from anon;

grant select on public.organizations to authenticated;
grant update (name, archived_at) on public.organizations to authenticated;
grant select on public.user_profiles to authenticated;
grant update (display_name) on public.user_profiles to authenticated;
grant select, delete on public.organization_memberships to authenticated;
grant update (role, status) on public.organization_memberships to authenticated;
grant select, insert on public.organization_invitations to authenticated;
grant update (revoked_at) on public.organization_invitations to authenticated;
grant select, insert, delete on public.locations to authenticated;
grant update (name, description, geom, source_provider, source_mode, attribution, archived_at)
  on public.locations to authenticated;
grant select on public.audit_logs to authenticated;
