-- DRAFT / NOT APPLIED. Owner approval and staging verification required.
-- Run only after reviewing docs/AI_REFINEMENT.md. No changes to existing review RPCs.
begin;
create table if not exists public.weapon_ai_jobs (
  id uuid primary key default gen_random_uuid(),
  weapon_id text not null references public.weapons(id),
  attempt integer not null check (attempt between 1 and 3),
  source_url text not null,
  state text not null default 'generating' check (state in ('generating','failed','ready','rejected','attached')),
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(weapon_id, attempt)
);
-- New checkpoints are nullable/backwards-compatible for an empty or previously staged draft.
alter table public.weapon_ai_jobs add column if not exists source_sha256 text check (source_sha256 ~ '^[a-f0-9]{64}$');
alter table public.weapon_ai_jobs add column if not exists stage text not null default 'reserved'
  check (stage in ('reserved','source_validated','mask_requested','cutout_saved','background_requested','artifacts_saved'));
alter table public.weapon_ai_jobs add column if not exists mask_request_id text check (mask_request_id ~ '^[A-Za-z0-9_-]{1,128}$');
alter table public.weapon_ai_jobs add column if not exists background_request_id text check (background_request_id ~ '^[A-Za-z0-9_-]{1,128}$');
alter table public.weapon_ai_jobs add column if not exists recovery_note text;
create or replace function public.guard_weapon_ai_job_transition()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if row(new.id,new.weapon_id,new.attempt,new.source_url,new.created_at) is distinct from
     row(old.id,old.weapon_id,old.attempt,old.source_url,old.created_at) then raise exception 'IMMUTABLE_JOB'; end if;
  if old.source_sha256 is not null and new.source_sha256 is distinct from old.source_sha256 then raise exception 'IMMUTABLE_SOURCE'; end if;
  if new.state is distinct from old.state and not (
    (old.state='generating' and new.state in ('ready','failed')) or
    (old.state='ready' and new.state in ('rejected','attached')) or
    (old.state='failed' and new.state='ready' and length(coalesce(new.recovery_note,''))>=20)
  ) then raise exception 'STATE_CONFLICT'; end if;
  return new;
end; $$;
revoke all on function public.guard_weapon_ai_job_transition() from public,anon,authenticated;
drop trigger if exists guard_weapon_ai_job_transition on public.weapon_ai_jobs;
create trigger guard_weapon_ai_job_transition before update on public.weapon_ai_jobs
for each row execute function public.guard_weapon_ai_job_transition();
create index if not exists weapon_ai_jobs_created on public.weapon_ai_jobs(created_at);
alter table public.weapon_ai_jobs enable row level security;
revoke all on public.weapon_ai_jobs from public, anon, authenticated;
grant all on public.weapon_ai_jobs to service_role;

-- SECURITY INVOKER: only service_role can call; not a public privileged definer.
create or replace function public.claim_weapon_ai_job(p_weapon text, p_source text, p_retry boolean, p_daily_limit integer)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare j public.weapon_ai_jobs; w public.weapons; next_attempt integer;
begin
  -- Serializes claims globally, including separate Edge isolates; failed attempts consume budget too.
  perform pg_advisory_xact_lock(64910317);
  select * into w from public.weapons where id = p_weapon for update;
  if not found or w.status <> 'pending' then raise exception 'NOT_PENDING'; end if;
  if coalesce(w.analysis->>'ai_input_url', w.analysis->>'original_image_url', w.image_url) is distinct from p_source then
    raise exception 'SOURCE_CHANGED';
  end if;
  select * into j from public.weapon_ai_jobs where weapon_id=p_weapon order by attempt desc limit 1;
  if found then
    if p_retry is distinct from true or j.state not in ('failed','ready') then return to_jsonb(j)||'{"claimed":false}'::jsonb; end if;
    next_attempt := j.attempt+1;
  else
    if p_retry then raise exception 'NO_FAILED_JOB'; end if;
    next_attempt := 1;
  end if;
  if next_attempt>3 then raise exception 'ATTEMPT_LIMIT'; end if;
  if p_daily_limit is null or p_daily_limit<1 or p_daily_limit>10 then raise exception 'BAD_LIMIT'; end if;
  if (select count(*) from public.weapon_ai_jobs where created_at >=
      (date_trunc('day',now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai')) >= p_daily_limit then
    raise exception 'DAILY_LIMIT';
  end if;
  if j.state='ready' then update public.weapon_ai_jobs set state='rejected',updated_at=now() where id=j.id; end if;
  insert into public.weapon_ai_jobs(weapon_id,attempt,source_url) values(p_weapon,next_attempt,p_source) returning * into j;
  return to_jsonb(j)||'{"claimed":true}'::jsonb;
end; $$;
revoke all on function public.claim_weapon_ai_job(text,text,boolean,integer) from public,anon,authenticated;
grant execute on function public.claim_weapon_ai_job(text,text,boolean,integer) to service_role;

-- Called only after explicit image acceptance. Reuses existing admin asset contract under a row lock.
-- URLs are constructed by the Edge adapter, not accepted from the browser.
create or replace function public.attach_weapon_ai_job(p_job uuid, p_key text, p_cutout text, p_background text, p_showcase text)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare j public.weapon_ai_jobs; w public.weapons;
begin
  select * into j from public.weapon_ai_jobs where id=p_job;
  if not found then raise exception 'NO_JOB'; end if;
  -- Same lock order as claim: weapon before job.
  select * into w from public.weapons where id=j.weapon_id for update;
  select * into j from public.weapon_ai_jobs where id=p_job for update;
  if w.status<>'pending' then raise exception 'NOT_PENDING'; end if;
  if coalesce(w.analysis->>'ai_input_url',w.analysis->>'original_image_url',w.image_url) is distinct from j.source_url then
    raise exception 'SOURCE_CHANGED';
  end if;
  if j.state='attached' then return to_jsonb(j); end if;
  if j.state<>'ready' then raise exception 'NOT_READY'; end if;
  perform public.admin_update_weapon_ai_assets(p_key,j.weapon_id,p_cutout,p_background,p_showcase,
    jsonb_build_object('workflow','original-pixels-mask-v1','job_id',j.id,'image_reviewed',true,'handheld',false));
  -- This is a product showcase, NOT a generated handheld image (legacy parameter name above).
  update public.weapons set analysis=analysis||jsonb_build_object('admin_refinement_required',false,
    'showcase_kind','deterministic-original-composite') where id=j.weapon_id;
  update public.weapon_ai_jobs set state='attached',updated_at=now() where id=j.id returning * into j;
  return to_jsonb(j);
end; $$;
revoke all on function public.attach_weapon_ai_job(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.attach_weapon_ai_job(uuid,text,text,text,text) to service_role;

-- Operator-only reconciliation. Never called by browser or timers; does not call a provider.
-- Confirm the old execution has ended and inspect bill/objects before using this function.
create or replace function public.reconcile_weapon_ai_job(p_job uuid,p_resolution text,p_note text,p_confirm_execution_ended boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare j public.weapon_ai_jobs; w public.weapons;
begin
  if p_confirm_execution_ended is distinct from true or length(coalesce(p_note,'')) not between 20 and 1000 then
    raise exception 'RECOVERY_CONFIRMATION_REQUIRED';
  end if;
  select * into j from public.weapon_ai_jobs where id=p_job;
  if not found then raise exception 'NO_JOB'; end if;
  select * into w from public.weapons where id=j.weapon_id for update;
  select * into j from public.weapon_ai_jobs where id=p_job for update;
  if w.status<>'pending' or coalesce(w.analysis->>'ai_input_url',w.analysis->>'original_image_url',w.image_url) is distinct from j.source_url then
    raise exception 'SOURCE_CHANGED';
  end if;
  if j.state not in ('generating','failed') or p_resolution not in ('ready','failed') then raise exception 'STATE_CONFLICT'; end if;
  if p_resolution='ready' then
    if j.source_sha256 is null or (select count(*) from storage.objects where bucket_id='mumu-ai-candidates'
      and name in (j.id::text||'/cutout.png',j.id::text||'/background.png',j.id::text||'/showcase.png'))<>3 then
      raise exception 'ARTIFACTS_NOT_COMPLETE';
    end if;
  end if;
  update public.weapon_ai_jobs set state=p_resolution,recovery_note=p_note,updated_at=now(),
    stage=case when p_resolution='ready' then 'artifacts_saved' else stage end,
    error_code=case when p_resolution='failed' then 'OPERATOR_RECONCILED' else null end
  where id=p_job returning * into j;
  return to_jsonb(j);
end; $$;
revoke all on function public.reconcile_weapon_ai_job(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.reconcile_weapon_ai_job(uuid,text,text,boolean) to service_role;

-- Hard daily bound for anonymous raw originals, in a non-exposed private schema.
-- There is no identity here: attackers can exhaust availability, but cannot exceed ten successful new objects/day.
create schema if not exists mumu_private;
revoke all on schema mumu_private from public;
grant usage on schema mumu_private to anon;
create table if not exists mumu_private.original_photo_slots (
  object_name text primary key, reserved_day date not null
);
create index if not exists original_photo_slots_day on mumu_private.original_photo_slots(reserved_day);
alter table mumu_private.original_photo_slots enable row level security;
revoke all on mumu_private.original_photo_slots from public,anon,authenticated;
create or replace function mumu_private.reserve_original_photo(p_name text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare today date := (now() at time zone 'Asia/Shanghai')::date;
begin
  if p_name !~ '^original-weapon-[A-Za-z0-9-]+[.](png|jpg|webp)$' then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(64910318);
  if exists(select 1 from mumu_private.original_photo_slots where object_name=p_name and reserved_day=today) then return true; end if;
  if (select count(*) from mumu_private.original_photo_slots where reserved_day=today)>=10 then return false; end if;
  insert into mumu_private.original_photo_slots(object_name,reserved_day) values(p_name,today)
    on conflict(object_name) do update set reserved_day=excluded.reserved_day;
  return true;
end; $$;
revoke all on function mumu_private.reserve_original_photo(text) from public,authenticated;
grant execute on function mumu_private.reserve_original_photo(text) to anon;

-- Dedicated buckets: candidates private; accepted assets public read-only. NO anon write policies.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('mumu-weapon-originals','mumu-weapon-originals',false,8388608,array['image/png','image/jpeg','image/webp']),
       ('mumu-ai-candidates','mumu-ai-candidates',false,8388608,array['image/png']),
       ('mumu-ai-approved','mumu-ai-approved',true,8388608,array['image/png'])
on conflict(id) do nothing;
-- Fail closed if pre-existing buckets have incompatible visibility/limits.
do $$ begin
  if exists(select 1 from storage.buckets where id in ('mumu-ai-candidates','mumu-weapon-originals') and public) or
     exists(select 1 from storage.buckets where id='mumu-ai-approved' and not public) then
    raise exception 'AI_BUCKET_VISIBILITY_MISMATCH';
  end if;
  if exists(select 1 from storage.buckets where id in ('mumu-weapon-originals','mumu-ai-candidates','mumu-ai-approved')
       and (file_size_limit is distinct from 8388608 or allowed_mime_types is null)) or
     exists(select 1 from storage.buckets where id in ('mumu-ai-candidates','mumu-ai-approved')
       and allowed_mime_types is distinct from array['image/png']) or
     exists(select 1 from storage.buckets where id='mumu-weapon-originals'
       and not (allowed_mime_types @> array['image/png','image/jpeg','image/webp']
       and allowed_mime_types <@ array['image/png','image/jpeg','image/webp'])) then
    raise exception 'AI_BUCKET_LIMIT_OR_MIME_MISMATCH';
  end if;
end $$;
-- Defense against any pre-existing broad permissive storage policy (including policies outside this repository).
drop policy if exists "AI assets service writes and private candidates" on storage.objects;
create policy "AI assets service writes and private candidates" on storage.objects
as restrictive for all to anon,authenticated
using (bucket_id not in ('mumu-ai-candidates','mumu-ai-approved'))
with check (bucket_id not in ('mumu-ai-candidates','mumu-ai-approved'));
-- Originals accept anonymous INSERT only, matching the existing player upload model.
-- No anon SELECT/list/update/delete, even if an unrelated broad policy exists.
drop policy if exists "Original photo insert only" on storage.objects;
create policy "Original photo insert only" on storage.objects for insert to anon
with check (bucket_id='mumu-weapon-originals' and name ~ '^original-weapon-[A-Za-z0-9-]+[.](png|jpg|webp)$');
drop policy if exists "Original photo restrictive access" on storage.objects;
create policy "Original photo restrictive access" on storage.objects as restrictive for all to anon,authenticated
using (bucket_id<>'mumu-weapon-originals')
with check (case when bucket_id<>'mumu-weapon-originals' then true
  when auth.role()='anon' and name ~ '^original-weapon-[A-Za-z0-9-]+[.](png|jpg|webp)$' then mumu_private.reserve_original_photo(name)
  else false end);
notify pgrst, 'reload schema';
commit;
