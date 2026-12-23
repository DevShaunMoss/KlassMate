-- Logical application schema signature, independent of local object OIDs.
with objects as (
  select 'column' kind,n.nspname||'.'||c.relname||'.'||a.attname identity,
    jsonb_build_object('type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,
      'default',pg_get_expr(d.adbin,d.adrelid),'identity',a.attidentity,'generated',a.attgenerated) definition
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
  left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
  where n.nspname in ('public','private') and a.attnum>0 and not a.attisdropped and c.relkind in ('r','v','p')
  union all
  select 'constraint',n.nspname||'.'||c.relname||'.'||k.conname,to_jsonb(pg_get_constraintdef(k.oid,true))
  from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','private')
  union all
  select 'function',n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',to_jsonb(pg_get_functiondef(p.oid))
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private')
  union all
  select 'policy',schemaname||'.'||tablename||'.'||policyname,
    jsonb_build_object('permissive',permissive,'roles',(select jsonb_agg(r order by r collate "C") from unnest(roles::text[]) r),'cmd',cmd,'using',qual,'check',with_check)
  from pg_policies where schemaname in ('public','private')
  union all
  select 'relation',n.nspname||'.'||c.relname,
    jsonb_build_object('kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'owner',pg_get_userbyid(c.relowner),
      'view',case when c.relkind='v' then pg_get_viewdef(c.oid,true) end)
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r','v','p')
  union all
  select 'index',schemaname||'.'||indexname,to_jsonb(indexdef) from pg_indexes where schemaname in ('public','private')
  union all
  select 'trigger',n.nspname||'.'||c.relname||'.'||t.tgname,to_jsonb(pg_get_triggerdef(t.oid,true))
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','private') and not t.tgisinternal
  union all
  select 'table_grant',n.nspname||'.'||c.relname||'.'||case when e.grantee=0 then 'PUBLIC' else pg_get_userbyid(e.grantee) end||'.'||e.privilege_type,
    jsonb_build_object('grantor',pg_get_userbyid(e.grantor),'grantable',e.is_grantable)
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) e
  where n.nspname in ('public','private') and c.relkind in ('r','v','p')
  union all
  select 'column_grant',n.nspname||'.'||c.relname||'.'||a.attname||'.'||case when e.grantee=0 then 'PUBLIC' else pg_get_userbyid(e.grantee) end||'.'||e.privilege_type,
    jsonb_build_object('grantor',pg_get_userbyid(e.grantor),'grantable',e.is_grantable)
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
  cross join lateral aclexplode(a.attacl) e
  where n.nspname in ('public','private') and a.attnum>0 and not a.attisdropped
  union all
  select 'function_grant',n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||').'||case when e.grantee=0 then 'PUBLIC' else pg_get_userbyid(e.grantee) end||'.'||e.privilege_type,
    jsonb_build_object('grantor',pg_get_userbyid(e.grantor),'grantable',e.is_grantable)
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) e
  where n.nspname in ('public','private')
  union all
  select 'schema_grant',n.nspname||'.'||case when e.grantee=0 then 'PUBLIC' else pg_get_userbyid(e.grantee) end||'.'||e.privilege_type,
    jsonb_build_object('owner',pg_get_userbyid(n.nspowner),'grantor',pg_get_userbyid(e.grantor),'grantable',e.is_grantable)
  from pg_namespace n cross join lateral aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) e
  where n.nspname in ('public','private')
  union all
  select 'default_grant',pg_get_userbyid(d.defaclrole)||'.'||n.nspname||'.'||d.defaclobjtype::text||'.'||case when e.grantee=0 then 'PUBLIC' else pg_get_userbyid(e.grantee) end||'.'||e.privilege_type,
    jsonb_build_object('grantor',pg_get_userbyid(e.grantor),'grantable',e.is_grantable)
  from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace
  cross join lateral aclexplode(d.defaclacl) e where n.nspname in ('public','private')
), canonical as (
  select jsonb_agg(jsonb_build_object('kind',kind,'identity',identity,'definition',definition)
    order by kind collate "C",identity collate "C",definition::text collate "C") body from objects
)
select encode(sha256(convert_to(body::text,'UTF8')),'hex') as schema_sha256,body as schema_objects from canonical;
