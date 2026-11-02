-- Aplicar una vez después de 20261028_import_library.sql. Conserva datos existentes.
begin;
alter table public.profiles add column if not exists preferred_currency text check(preferred_currency ~ '^[A-Z]{3}$');
grant update(preferred_currency) on public.profiles to authenticated;
alter table public.budget_versions add column if not exists fx_history jsonb not null default '[]' check(jsonb_typeof(fx_history)='array');
create sequence if not exists public.activity_code_seq;
create sequence if not exists public.resource_code_seq;
select setval('public.activity_code_seq',coalesce((select max(substring(code from 5)::bigint) from public.activities where code ~ '^APU-[0-9]{1,12}$'),0)+1,false);
select setval('public.resource_code_seq',coalesce((select max(substring(code from 5)::bigint) from public.resources where code ~ '^INS-[0-9]{1,12}$'),0)+1,false);
grant usage on sequence public.activity_code_seq,public.resource_code_seq to authenticated;
alter table public.activities alter column code set default ('APU-'||lpad(nextval('public.activity_code_seq')::text,8,'0'));
alter table public.resources alter column code set default ('INS-'||lpad(nextval('public.resource_code_seq')::text,8,'0'));
create or replace function public.assign_reference() returns trigger language plpgsql set search_path='' as $$
begin
 if new.code is null or length(trim(new.code))=0 then
  if tg_table_name='activities' then new.code='APU-'||lpad(nextval('public.activity_code_seq')::text,8,'0');
  else new.code='INS-'||lpad(nextval('public.resource_code_seq')::text,8,'0'); end if;
 end if;
 return new;
end $$;
create trigger auto_activity_reference before insert on public.activities for each row execute function public.assign_reference();
create trigger auto_resource_reference before insert on public.resources for each row execute function public.assign_reference();
revoke execute on function public.assign_reference() from public,anon,authenticated;
create table public.exchange_events (
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id) on delete cascade,
 target_currency text not null,source text not null,rate_date timestamptz not null,rates jsonb not null,created_at timestamptz not null default now()
);
alter table public.exchange_events enable row level security;
create policy exchange_events_owner on public.exchange_events for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
revoke all on public.exchange_events from public,anon,authenticated;
grant select,insert on public.exchange_events to authenticated;
create index on public.exchange_events(owner_id);
create or replace function public.currency_factor(p_rates jsonb,p_from text,p_to text) returns numeric language plpgsql immutable set search_path='' as $$
declare a numeric;b numeric;
begin
 if p_from=p_to then return 1;end if;
 if jsonb_typeof(p_rates->p_from) is distinct from 'number' or jsonb_typeof(p_rates->p_to) is distinct from 'number' then raise exception 'No hay cotización para % o %',p_from,p_to; end if;
 a=(p_rates->>p_from)::numeric;b=(p_rates->>p_to)::numeric;
 if a<=0 or b<=0 or a>1000000000 or b>1000000000 then raise exception 'Cotización fuera de rango';end if;
 return b/a;
end $$;
create or replace function public.convert_personal_library(p_currency text,p_rates jsonb,p_source text,p_date timestamptz) returns void language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid();a record;l jsonb;converted jsonb;
begin
 if u is null then raise exception 'Se requiere sesión';end if;
 if p_currency !~ '^[A-Z]{3}$' or p_currency is null or jsonb_typeof(p_rates) is distinct from 'object' or jsonb_typeof(p_rates->p_currency) is distinct from 'number' then raise exception 'Moneda o cotizaciones inválidas';end if;
 if p_date is null or p_date<now()-interval '36 hours' or p_date>now()+interval '5 minutes' then raise exception 'Se requiere una cotización diaria vigente';end if;
 if p_source is null or length(p_source)<1 or length(p_source)>200 then raise exception 'Falta el proveedor de la cotización';end if;
 perform id from public.profiles where id=u for update;
 update public.resources set price=price*public.currency_factor(p_rates,currency,p_currency),currency=p_currency where owner_id=u;
 for a in select id,lines from public.activities where owner_id=u for update loop
  converted='[]'::jsonb;
  for l in select value from jsonb_array_elements(a.lines) loop
   converted=converted||jsonb_build_array(l||jsonb_build_object('price',(l->>'price')::numeric*public.currency_factor(p_rates,l->>'currency',p_currency),'currency',p_currency));
  end loop;
  update public.activities set lines=converted where id=a.id;
 end loop;
 update public.profiles set preferred_currency=p_currency where id=u;
 insert into public.exchange_events(owner_id,target_currency,source,rate_date,rates) values(u,p_currency,p_source,p_date,p_rates);
end $$;
create or replace function public.copy_budget_version(p_version uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare source public.budget_versions;n integer;v uuid;
begin
 select * into strict source from public.budget_versions where id=p_version;
 perform id from public.budgets where id=source.budget_id for update;
 select coalesce(max(number),0)+1 into n from public.budget_versions where budget_id=source.budget_id;
 insert into public.budget_versions(budget_id,number,currency,duration_days,markup,round_step,rules,items,fx_history)
 values(source.budget_id,n,source.currency,source.duration_days,source.markup,source.round_step,source.rules,source.items,source.fx_history) returning id into v;
 return v;
end $$;
create or replace function public.library_currencies() returns text[] language sql stable security invoker set search_path='' as $$
 select coalesce(array_agg(distinct currency),'{}'::text[]) from (
 select currency from public.resources where owner_id=auth.uid()
 union select line->>'currency' from public.activities a cross join lateral jsonb_array_elements(a.lines) line where a.owner_id=auth.uid()
 ) currencies;
$$;
revoke execute on function public.library_currencies() from public,anon;
grant execute on function public.library_currencies() to authenticated;
revoke execute on function public.currency_factor(jsonb,text,text),public.convert_personal_library(text,jsonb,text,timestamptz) from public,anon;
grant execute on function public.currency_factor(jsonb,text,text),public.convert_personal_library(text,jsonb,text,timestamptz) to authenticated;
commit;
