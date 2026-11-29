-- DRAFT / NOT APPLIED. Independent of the old mask job schema. See PROCESS_WEAPON.md.
-- Capability issuance is service-only; NEVER expose minting to anonymous pending-row IDs.
begin;
create table public.weapon_process_grants (
 id uuid primary key default gen_random_uuid(),
 weapon_id text not null references public.weapons(id),
 token_digest text not null unique check(token_digest ~ '^[a-f0-9]{64}$'),
 source_path text not null check(source_path ~ '^original-weapon-[A-Za-z0-9-]{1,150}[.](png|jpg)$'),
 expires_at timestamptz not null default now()+interval '15 minutes',
 created_at timestamptz not null default now()
);
create table public.weapon_process_jobs (
 id uuid primary key default gen_random_uuid(),weapon_id text not null references public.weapons(id),
 request_id uuid not null,attempt integer not null check(attempt between 1 and 3),source_path text not null,
 source_sha256 text check(source_sha256 ~ '^[a-f0-9]{64}$'),
 state text not null default 'generating' check(state in ('generating','ready','failed','uncertain')),
 stage text not null default 'reserved' check(stage in ('reserved','source_validated','image_requested','artifacts_saved')),
 provider_request_id text check(provider_request_id ~ '^[A-Za-z0-9_-]{1,128}$'),error_code text,recovery_note text,
 selected_channel text not null default 'auto' check(selected_channel in ('auto','cloud-images','local-workshop','custom-1','custom-2')),
 used_channel text check(used_channel is null or used_channel in ('cloud-images','local-workshop','custom-1','custom-2')),
 tried jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(weapon_id,request_id),unique(weapon_id,attempt)
);
alter table public.weapon_process_grants enable row level security;
alter table public.weapon_process_jobs enable row level security;
revoke all on public.weapon_process_grants,public.weapon_process_jobs from public,anon,authenticated;
grant all on public.weapon_process_grants,public.weapon_process_jobs to service_role;
create index weapon_process_jobs_day on public.weapon_process_jobs(created_at);

create function public.guard_weapon_process() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if row(new.id,new.weapon_id,new.request_id,new.attempt,new.source_path,new.created_at) is distinct from
 row(old.id,old.weapon_id,old.request_id,old.attempt,old.source_path,old.created_at) then raise exception 'IMMUTABLE_JOB'; end if;
 if old.source_sha256 is not null and new.source_sha256 is distinct from old.source_sha256 then raise exception 'IMMUTABLE_SOURCE'; end if;
 if new.state is distinct from old.state and not (
  (old.state='generating' and new.state in ('ready','failed','uncertain')) or
  (old.state='uncertain' and new.state='failed' and length(coalesce(new.recovery_note,''))>=20)
 ) then raise exception 'STATE_CONFLICT'; end if;
 return new;
end; $$;
create trigger guard_weapon_process before update on public.weapon_process_jobs for each row execute function public.guard_weapon_process();

create function public.issue_weapon_process_grant(p_weapon text,p_digest text,p_source text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare w public.weapons; g public.weapon_process_grants;
begin
 -- Caller MUST first verify the upload receipt/ownership using a trusted server integration.
 -- This RPC checks consistency, not who owns an anonymous upload. No anon execute permission.
 perform pg_catalog.pg_advisory_xact_lock(64910321);
 select * into w from public.weapons where id=p_weapon for update;
 if not found or w.status<>'pending' then raise exception 'NOT_PENDING'; end if;
 if w.analysis->>'original_file_path' is distinct from p_source or not exists(
  select 1 from storage.objects where bucket_id='mumu-weapon-originals' and name=p_source
 ) then raise exception 'SOURCE_CHANGED'; end if;
 if (select count(*) from public.weapon_process_grants where created_at>=
  (date_trunc('day',now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai'))>=10 then raise exception 'DAILY_LIMIT'; end if;
 insert into public.weapon_process_grants(weapon_id,token_digest,source_path) values(p_weapon,p_digest,p_source) returning * into g;
 return jsonb_build_object('grantId',g.id,'expiresAt',g.expires_at);
end; $$;
create function public.access_weapon_process(p_weapon text,p_digest text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare g public.weapon_process_grants;w public.weapons;
begin
 select * into g from public.weapon_process_grants where weapon_id=p_weapon and token_digest=p_digest and expires_at>now();
 if not found then raise exception 'UNAUTHORIZED'; end if;
 select * into w from public.weapons where id=p_weapon;
 if not found or w.status<>'pending' then raise exception 'NOT_PENDING'; end if;
 if w.analysis->>'original_file_path' is distinct from g.source_path then raise exception 'SOURCE_CHANGED'; end if;
 return to_jsonb(w);
end; $$;
create function public.claim_weapon_process(p_weapon text,p_digest text,p_request uuid,p_previous uuid,p_daily_limit integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare w public.weapons;j public.weapon_process_jobs;n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(64910322);
 -- Lock weapon before reading grants/source to serialize with review/finish.
 select * into w from public.weapons where id=p_weapon for update;
 perform public.access_weapon_process(p_weapon,p_digest);
 select * into j from public.weapon_process_jobs where weapon_id=p_weapon and request_id=p_request;
 if found then
  if j.source_path is distinct from w.analysis->>'original_file_path' then raise exception 'SOURCE_CHANGED'; end if;
  return to_jsonb(j)||'{"claimed":false}'::jsonb;
 end if;
 select * into j from public.weapon_process_jobs where weapon_id=p_weapon order by attempt desc limit 1;
 if found then
  if j.source_path is distinct from w.analysis->>'original_file_path' then raise exception 'SOURCE_CHANGED'; end if;
  if p_previous is null then return to_jsonb(j)||'{"claimed":false}'::jsonb; end if;
  if j.id is distinct from p_previous then raise exception 'STALE_RETRY'; end if;
  if j.state not in ('failed','ready') then raise exception 'RETRY_BLOCKED'; end if;
  if j.source_path is distinct from w.analysis->>'original_file_path' then raise exception 'SOURCE_CHANGED'; end if;
  n:=j.attempt+1;
 else
  if p_previous is not null then raise exception 'STALE_RETRY'; end if;
  n:=1;
 end if;
 if n>3 then raise exception 'ATTEMPT_LIMIT'; end if;
 if p_daily_limit is null or p_daily_limit not between 1 and 10 then raise exception 'BAD_LIMIT'; end if;
 if (select count(*) from public.weapon_process_jobs where created_at>=
  (date_trunc('day',now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai'))>=p_daily_limit then raise exception 'DAILY_LIMIT'; end if;
 insert into public.weapon_process_jobs(weapon_id,request_id,attempt,source_path) values(p_weapon,p_request,n,w.analysis->>'original_file_path') returning * into j;
 return to_jsonb(j)||'{"claimed":true}'::jsonb;
end; $$;
create function public.finish_weapon_process(p_job uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare j public.weapon_process_jobs;w public.weapons;
begin
 select * into j from public.weapon_process_jobs where id=p_job;
 select * into w from public.weapons where id=j.weapon_id for update;
 select * into j from public.weapon_process_jobs where id=p_job for update;
 if w.status is distinct from 'pending' then raise exception 'NOT_PENDING'; end if;
 if w.analysis->>'original_file_path' is distinct from j.source_path then raise exception 'SOURCE_CHANGED'; end if;
 if j.state<>'generating' or j.source_sha256 is null or not exists(select 1 from storage.objects where bucket_id='mumu-process-candidates' and name=j.id::text||'/showcase.png') then raise exception 'NOT_READY'; end if;
 update public.weapon_process_jobs set state='ready',stage='artifacts_saved',error_code=null,updated_at=now() where id=p_job returning * into j;
 -- Deliberately NO weapon asset/publication update. Human acceptance remains separate.
 return to_jsonb(j);
end; $$;
create function public.reconcile_weapon_process(p_job uuid,p_note text,p_execution_ended boolean)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if p_execution_ended is distinct from true or length(coalesce(p_note,'')) not between 20 and 1000 then raise exception 'RECOVERY_CONFIRMATION_REQUIRED'; end if;
 update public.weapon_process_jobs set state='failed',recovery_note=p_note,updated_at=now() where id=p_job and state in ('generating','uncertain');
 if not found then raise exception 'STATE_CONFLICT'; end if;
end; $$;
revoke all on function public.guard_weapon_process(),public.issue_weapon_process_grant(text,text,text),public.access_weapon_process(text,text),public.claim_weapon_process(text,text,uuid,uuid,integer),public.finish_weapon_process(uuid),public.reconcile_weapon_process(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.issue_weapon_process_grant(text,text,text),public.access_weapon_process(text,text),public.claim_weapon_process(text,text,uuid,uuid,integer),public.finish_weapon_process(uuid),public.reconcile_weapon_process(uuid,text,boolean) to service_role;

-- New candidate bucket has no public reads/writes, even if an old broad permissive policy exists.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('mumu-process-candidates','mumu-process-candidates',false,8388608,array['image/png']) on conflict(id) do nothing;
do $$ begin if exists(select 1 from storage.buckets where id in ('mumu-process-candidates','mumu-weapon-originals') and public) then raise exception 'BUCKET_MUST_BE_PRIVATE'; end if; end; $$;
create policy process_private_select on storage.objects as restrictive for select to anon,authenticated using(bucket_id not in ('mumu-process-candidates','mumu-weapon-originals'));
create policy process_private_insert on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id<>'mumu-process-candidates');
create policy process_private_update on storage.objects as restrictive for update to anon,authenticated using(bucket_id not in ('mumu-process-candidates','mumu-weapon-originals')) with check(bucket_id not in ('mumu-process-candidates','mumu-weapon-originals'));
create policy process_private_delete on storage.objects as restrictive for delete to anon,authenticated using(bucket_id not in ('mumu-process-candidates','mumu-weapon-originals'));
commit;
