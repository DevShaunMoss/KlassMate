-- Role attributes and memberships only. No password hashes or login secrets.
select jsonb_build_object(
  'roles',(select jsonb_agg(to_jsonb(r) order by rolname collate "C") from (
    select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,
      rolreplication,rolbypassrls,rolconnlimit,rolvaliduntil,rolconfig
    from pg_roles where rolname !~ '^pg_'
  ) r),
  'memberships',(select jsonb_agg(to_jsonb(m) order by role_name collate "C",member_name collate "C",grantor collate "C") from (
    select pg_get_userbyid(roleid) role_name,pg_get_userbyid(member) member_name,
      pg_get_userbyid(grantor) grantor,admin_option,inherit_option,set_option
    from pg_auth_members
  ) m)
) as role_snapshot;
