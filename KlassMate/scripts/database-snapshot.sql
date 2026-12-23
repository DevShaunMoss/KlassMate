-- Read-only inventory. Row values and credentials are never returned.
with inventory as (
  select schemaname, tablename,
    query_to_xml(format(
      'select count(*) as n, encode(sha256(convert_to(coalesce(string_agg(to_jsonb(t)::text,chr(10) order by to_jsonb(t)::text collate "C"),''''),''UTF8'')),''hex'') as fingerprint from %I.%I t',
      schemaname,tablename),false,false,'') as document
  from pg_tables
  where schemaname in ('auth','public','private','supabase_migrations','vault','storage','realtime')
)
select jsonb_agg(jsonb_build_object(
  'table',schemaname||'.'||tablename,
  'rows',((xpath('/table/row/n/text()',document))[1]::text)::bigint,
  'sha256',(xpath('/table/row/fingerprint/text()',document))[1]::text
) order by schemaname collate "C",tablename collate "C") as snapshot
from inventory;
