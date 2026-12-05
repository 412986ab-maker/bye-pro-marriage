-- Minimal append-only audit trail for owner control-plane access checks.
-- No member content, credentials, email, IP address, or provider payload is stored.

create table public.platform_owner_audit_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  actor_account_id uuid,
  action text not null
    check (action = 'owner_access_check'),
  outcome text not null
    check (outcome in ('allowed', 'denied')),
  reason_code text not null
    check (reason_code in (
      'ACCESS_GRANTED',
      'AUTHENTICATION_REQUIRED',
      'AUTHENTICATION_INVALID',
      'AUTH_SERVICE_UNAVAILABLE',
      'CLAIMS_UNAVAILABLE',
      'TOKEN_SUBJECT_MISMATCH',
      'OWNER_NOT_PROVISIONED',
      'SUBJECT_MISMATCH',
      'MFA_REQUIRED',
      'ACCOUNT_NOT_ACTIVE',
      'OWNER_REGISTRY_UNAVAILABLE',
      'ACCOUNT_STATE_UNAVAILABLE',
      'AUDIT_WRITE_FAILED'
    )),
  created_at timestamptz not null default now()
);

comment on table public.platform_owner_audit_events is
  'Append-only, minimized owner control-plane access audit. Contains no member content or credentials.';

create index platform_owner_audit_events_created_at_idx
  on public.platform_owner_audit_events (created_at desc);

alter table public.platform_owner_audit_events enable row level security;

revoke all on public.platform_owner_audit_events from public, anon, authenticated;
grant insert, select on public.platform_owner_audit_events to service_role;

create or replace function public.prevent_platform_owner_audit_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'platform_owner_audit_events_are_immutable';
end;
$$;

revoke all on function public.prevent_platform_owner_audit_mutation()
  from public, anon, authenticated;

create trigger platform_owner_audit_events_no_mutation
  before update or delete on public.platform_owner_audit_events
  for each row execute function public.prevent_platform_owner_audit_mutation();
