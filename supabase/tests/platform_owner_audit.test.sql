begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

select ok((
  select relrowsecurity
    from pg_class
   where oid = 'public.platform_owner_audit_events'::regclass
), 'Owner audit table has row-level security enabled');

select ok(not has_table_privilege('anon', 'public.platform_owner_audit_events', 'SELECT'),
  'Anonymous clients cannot read owner audit events');
select ok(not has_table_privilege('authenticated', 'public.platform_owner_audit_events', 'SELECT'),
  'Authenticated members cannot read owner audit events');
select ok(not has_table_privilege('authenticated', 'public.platform_owner_audit_events', 'INSERT'),
  'Authenticated members cannot forge owner audit events');
select ok(has_table_privilege('service_role', 'public.platform_owner_audit_events', 'INSERT'),
  'Trusted backend can append owner audit events');
select ok(has_table_privilege('service_role', 'public.platform_owner_audit_events', 'SELECT'),
  'Trusted backend can read owner audit events');
select ok(not has_table_privilege('service_role', 'public.platform_owner_audit_events', 'UPDATE'),
  'Trusted backend has no direct update grant');
select ok(not has_table_privilege('service_role', 'public.platform_owner_audit_events', 'DELETE'),
  'Trusted backend has no direct delete grant');

set local role service_role;
insert into public.platform_owner_audit_events (
  request_id, actor_account_id, action, outcome, reason_code
) values (
  '20000000-0000-4000-8000-000000000001',
  null,
  'owner_access_check',
  'denied',
  'AUTHENTICATION_REQUIRED'
);
reset role;

select is((select count(*)::int from public.platform_owner_audit_events), 1,
  'Backend can append a minimized owner access event');

do $$
begin
  begin
    update public.platform_owner_audit_events
       set reason_code = 'ACCESS_GRANTED';
    raise exception 'expected audit update rejection did not occur';
  exception when others then
    if sqlerrm <> 'platform_owner_audit_events_are_immutable' then
      raise;
    end if;
  end;
end;
$$;

select is((select reason_code from public.platform_owner_audit_events
  where request_id = '20000000-0000-4000-8000-000000000001'),
  'AUTHENTICATION_REQUIRED', 'Audit update trigger preserves original event');

DO $audit_delete$
BEGIN
  BEGIN
    DELETE FROM public.platform_owner_audit_events;
    RAISE EXCEPTION 'expected audit delete rejection did not occur';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'platform_owner_audit_events_are_immutable' THEN
      RAISE;
    END IF;
  END;
END;
$audit_delete$;

SELECT is((SELECT count(*)::int FROM public.platform_owner_audit_events), 1,
  'Audit delete trigger preserves the original event');

ROLLBACK;
