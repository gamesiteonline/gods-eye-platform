-- Phase 2: expose tenant-authorized saved locations as GeoJSON through PostGIS.
-- SECURITY INVOKER preserves the caller's Supabase JWT/RLS context; this function does not bypass tenant policies.
create or replace function public.list_organization_locations(
  p_organization_id uuid,
  p_limit integer default 100
)
returns table (
  id uuid,
  organization_id uuid,
  name text,
  description text,
  geojson jsonb,
  source_provider text,
  source_mode text,
  attribution text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    l.id,
    l.organization_id,
    l.name,
    l.description,
    extensions.st_asgeojson(l.geom, 9, 0)::jsonb as geojson,
    l.source_provider,
    l.source_mode,
    l.attribution,
    l.created_at,
    l.updated_at
  from public.locations as l
  where l.organization_id = p_organization_id
    and l.archived_at is null
  order by l.created_at desc, l.id
  limit least(greatest(coalesce(p_limit, 100), 1), 100)
$function$;

revoke all on function public.list_organization_locations(uuid, integer) from public, anon;
grant execute on function public.list_organization_locations(uuid, integer) to authenticated;
