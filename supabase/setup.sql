-- CargaBase · instalación inicial en un proyecto Supabase nuevo.
-- ANTES: creá tu única cuenta inicial desde Authentication > Add user.
-- Sustituí únicamente el correo de abajo. Ejecutá TODO este archivo una vez.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 role text not null default 'usuario' check(role in ('admin','usuario')),
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name,role) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),200),'usuario');
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id,full_name) select id,left(coalesce(raw_user_meta_data->>'full_name',''),200) from auth.users on conflict do nothing;
do $$
declare admin_email text := 'REEMPLAZAR_POR_TU_CORREO';
begin
 update public.profiles set role='admin' where id=(select id from auth.users where lower(email)=lower(admin_email));
 if not found then raise exception 'No existe la cuenta inicial. Creala en Authentication y reemplazá admin_email antes de ejecutar este archivo.'; end if;
end $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin');
$$;
create function public.guard_profile() returns trigger language plpgsql set search_path='' as $$
begin
 if new.id<>old.id then raise exception 'El ID de perfil es inmutable'; end if;
 if new.role is distinct from old.role and not public.is_admin() then raise exception 'Solo un administrador cambia roles'; end if;
 -- Conserva tu acceso administrativo; otro administrador puede gestionar tu rol.
 if new.role is distinct from old.role and old.id=auth.uid() then raise exception 'No podés cambiar tu propio rol'; end if;
 return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();
create policy profiles_read on public.profiles for select to authenticated using(id=(select auth.uid()) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated using(id=(select auth.uid()) or public.is_admin()) with check(id=(select auth.uid()) or public.is_admin());
revoke all on public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(full_name,role) on public.profiles to authenticated;

-- Valida estructuras JSON de APU y snapshots, incluidos importes y referencias de reglas.
create function public.valid_composition(lines jsonb,rules jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare x jsonb; b text; seen text[]:='{}'; k text;
begin
 if jsonb_typeof(lines)<>'array' or jsonb_typeof(rules)<>'array' or lines is null or rules is null then return false; end if;
 if jsonb_array_length(lines)>1000 or jsonb_array_length(rules)>100 then return false; end if;
 for x in select value from jsonb_array_elements(lines) loop
  if not (x ?& array['description','unit','category','quantity','price','currency']) then return false; end if;
  if jsonb_typeof(x->'description') is distinct from 'string' or jsonb_typeof(x->'unit') is distinct from 'string' or jsonb_typeof(x->'category') is distinct from 'string' or jsonb_typeof(x->'currency') is distinct from 'string' then return false; end if;
  if x->>'category' not in ('material','mano_obra','equipo') or x->>'currency' !~ '^[A-Z]{3}$' or (x->>'quantity')::numeric<0 or (x->>'price')::numeric<0 then return false; end if;
  if jsonb_typeof(x->'price')<>'number' or jsonb_typeof(x->'quantity')<>'number' then return false; end if;
 end loop;
 for x in select value from jsonb_array_elements(rules) loop
  if not(x ?& array['id','name','percentage','base','kind']) then return false; end if;
  if jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'name') is distinct from 'string' or jsonb_typeof(x->'base') is distinct from 'string' or jsonb_typeof(x->'kind') is distinct from 'string' then return false; end if;
  if (x->>'id')=any(seen) or x->>'kind' not in ('costo','utilidad','impuesto') or jsonb_typeof(x->'percentage')<>'number' or (x->>'percentage')::numeric<0 then return false; end if;
  b=x->>'base';
  if b not in ('material','mano_obra','equipo','directo','acumulado','seleccion') then return false; end if;
  if b='seleccion' then
   if jsonb_typeof(x->'basis'->'categories') is distinct from 'array' or jsonb_typeof(x->'basis'->'rule_ids') is distinct from 'array' then return false; end if;
   for k in select jsonb_array_elements_text(x->'basis'->'categories') loop if k not in ('material','mano_obra','equipo') then return false; end if; end loop;
   for k in select jsonb_array_elements_text(x->'basis'->'rule_ids') loop if not(k=any(seen)) then return false; end if; end loop;
  end if;
  seen=array_append(seen,x->>'id');
 end loop;
 return true;
exception when others then return false;
end $$;
create function public.valid_items(items jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare x jsonb; seen text[]:='{}';
begin
 if items is null or jsonb_typeof(items)<>'array' then return false; end if;
 if jsonb_array_length(items)>2000 then return false; end if;
 for x in select value from jsonb_array_elements(items) loop
  if not(x ?& array['id','description','unit','quantity','lines','rules']) or x->>'id'=any(seen) then return false; end if;
  if jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'description') is distinct from 'string' or jsonb_typeof(x->'unit') is distinct from 'string' then return false; end if;
  if jsonb_typeof(x->'quantity')<>'number' or (x->>'quantity')::numeric<=0 or not public.valid_composition(x->'lines',x->'rules') then return false; end if;
  seen=array_append(seen,x->>'id');
 end loop;
 return true;
exception when others then return false;
end $$;
create table public.resources(
 id uuid primary key default gen_random_uuid(),owner_id uuid references public.profiles(id) on delete cascade,
 code text not null check(length(code)>0),description text not null check(length(description)>0),unit text not null,
 category text not null check(category in ('material','mano_obra','equipo')),
 price numeric not null check(price>=0),currency text not null check(currency ~ '^[A-Z]{3}$'),created_at timestamptz not null default now(),
 unique nulls not distinct(owner_id,code)
);
create table public.activities(
 id uuid primary key default gen_random_uuid(),owner_id uuid references public.profiles(id) on delete cascade,
 code text not null check(length(code)>0),description text not null check(length(description)>0),unit text not null,
 lines jsonb not null default '[]',rules jsonb not null default '[]',import_reference jsonb,
 created_at timestamptz not null default now(),unique nulls not distinct(owner_id,code),check(public.valid_composition(lines,rules))
);
create table public.projects(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(length(name)>0),client text not null default '',location text not null default '',currency text not null check(currency ~ '^[A-Z]{3}$'),
 duration_days integer not null check(duration_days>0),created_at timestamptz not null default now()
);
create table public.budgets(
 id uuid primary key default gen_random_uuid(),project_id uuid not null references public.projects(id) on delete cascade,
 name text not null check(length(name)>0),created_at timestamptz not null default now()
);
create table public.budget_versions(
 id uuid primary key default gen_random_uuid(),budget_id uuid not null references public.budgets(id) on delete cascade,
 number integer not null check(number>0),status text not null default 'borrador' check(status in ('borrador','aprobado','cerrado')),
 currency text not null check(currency ~ '^[A-Z]{3}$'),duration_days integer not null check(duration_days>0),
 markup numeric not null default 0 check(markup>=0),round_step numeric not null default 0 check(round_step>=0),
 rules jsonb not null default '[]',items jsonb not null default '[]',created_at timestamptz not null default now(),
 unique(budget_id,number),check(public.valid_composition('[]',rules)),check(public.valid_items(items))
);
create index on public.resources(owner_id);
create index on public.activities(owner_id);
create index on public.projects(owner_id);
create index on public.budgets(project_id);
create index on public.budget_versions(budget_id);
alter table public.resources enable row level security;
alter table public.activities enable row level security;
alter table public.projects enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_versions enable row level security;
create policy resources_read on public.resources for select to authenticated using(owner_id is null or owner_id=(select auth.uid()));
create policy resources_write on public.resources for all to authenticated using(owner_id=(select auth.uid()) or (owner_id is null and public.is_admin())) with check(owner_id=(select auth.uid()) or (owner_id is null and public.is_admin()));
create policy activities_read on public.activities for select to authenticated using(owner_id is null or owner_id=(select auth.uid()));
create policy activities_write on public.activities for all to authenticated using(owner_id=(select auth.uid()) or (owner_id is null and public.is_admin())) with check(owner_id=(select auth.uid()) or (owner_id is null and public.is_admin()));
create policy projects_owner on public.projects for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy budgets_owner on public.budgets for all to authenticated using(exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid()))) with check(exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy versions_owner on public.budget_versions for all to authenticated using(exists(select 1 from public.budgets b join public.projects p on p.id=b.project_id where b.id=budget_id and p.owner_id=(select auth.uid()))) with check(exists(select 1 from public.budgets b join public.projects p on p.id=b.project_id where b.id=budget_id and p.owner_id=(select auth.uid())));
-- Las versiones protegidas tampoco pueden modificarse desde la API directamente.
create function public.guard_version() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.status<>'borrador' then raise exception 'Toda versión comienza como borrador'; end if;
 elsif tg_op='DELETE' then
  if old.status<>'borrador' then raise exception 'No se elimina una versión aprobada o cerrada'; end if;
  return old;
 else
  if new.id<>old.id or new.budget_id<>old.budget_id or new.number<>old.number then raise exception 'Identidad de versión inmutable'; end if;
  if old.status='cerrado' or (old.status='aprobado' and (new.status<>'cerrado' or (to_jsonb(new)-'status')<>(to_jsonb(old)-'status'))) then raise exception 'Versión protegida: creá un nuevo borrador'; end if;
  if new.status in ('aprobado','cerrado') then
   if jsonb_array_length(new.items)=0 then raise exception 'No se aprueba un presupuesto vacío'; end if;
   if exists(select 1 from jsonb_array_elements(new.items) i cross join lateral jsonb_array_elements(i->'lines') l where l->>'currency'<>new.currency) then raise exception 'Existen monedas incompatibles'; end if;
  end if;
 end if;
 return new;
end $$;
create trigger guard_version before insert or update or delete on public.budget_versions for each row execute function public.guard_version();
-- RPC Postgres invoker: transacciones atómicas, bajo las mismas políticas RLS.
-- No son Edge Functions ni usan claves privilegiadas.
create function public.create_budget(p_project uuid,p_name text) returns uuid language plpgsql security invoker set search_path='' as $$
declare b uuid;v uuid;p public.projects;
begin
 select * into strict p from public.projects where id=p_project;
 insert into public.budgets(project_id,name) values(p.id,p_name) returning id into b;
 insert into public.budget_versions(budget_id,number,currency,duration_days) values(b,1,p.currency,p.duration_days) returning id into v;
 return v;
end $$;
create function public.copy_budget_version(p_version uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare source public.budget_versions;n integer;v uuid;
begin
 select * into strict source from public.budget_versions where id=p_version;
 perform id from public.budgets where id=source.budget_id for update;
 select coalesce(max(number),0)+1 into n from public.budget_versions where budget_id=source.budget_id;
 insert into public.budget_versions(budget_id,number,currency,duration_days,markup,round_step,rules,items)
 values(source.budget_id,n,source.currency,source.duration_days,source.markup,source.round_step,source.rules,source.items) returning id into v;
 return v;
end $$;
create function public.import_san_matias(p_payload jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare x jsonb;p uuid;b uuid;v uuid;u uuid:=auth.uid();
begin
 if u is null then raise exception 'Se requiere sesión'; end if;
 if jsonb_array_length(p_payload->'activities')<>18 or jsonb_array_length(p_payload->'items')<>18 then raise exception 'La importación debe contener 18 actividades y partidas'; end if;
 for x in select value from jsonb_array_elements(p_payload->'resources') loop
  insert into public.resources(id,owner_id,code,description,unit,category,price,currency) values((x->>'id')::uuid,u,x->>'code',x->>'description',x->>'unit',x->>'category',(x->>'price')::numeric,x->>'currency');
 end loop;
 for x in select value from jsonb_array_elements(p_payload->'activities') loop
  insert into public.activities(id,owner_id,code,description,unit,lines,rules,import_reference) values((x->>'id')::uuid,u,x->>'code',x->>'description',x->>'unit',x->'lines',x->'rules',x->'import_reference');
 end loop;
 insert into public.projects(owner_id,name,location,currency,duration_days) values(u,'Ampliación San Matías','San Matías',p_payload->>'currency',45) returning id into p;
 insert into public.budgets(project_id,name) values(p,'Importación San Matías') returning id into b;
 insert into public.budget_versions(budget_id,number,currency,duration_days,items) values(b,1,p_payload->>'currency',45,p_payload->'items') returning id into v;
 return v;
end $$;
revoke all on public.resources,public.activities,public.projects,public.budgets,public.budget_versions from anon,authenticated;
grant select,insert,update,delete on public.resources,public.activities,public.projects,public.budgets,public.budget_versions to authenticated;
revoke execute on function public.handle_new_user(),public.guard_profile(),public.guard_version() from public,anon,authenticated;
revoke execute on function public.is_admin(),public.valid_composition(jsonb,jsonb),public.valid_items(jsonb),public.create_budget(uuid,text),public.copy_budget_version(uuid),public.import_san_matias(jsonb) from public,anon;
grant execute on function public.is_admin(),public.valid_composition(jsonb,jsonb),public.valid_items(jsonb),public.create_budget(uuid,text),public.copy_budget_version(uuid),public.import_san_matias(jsonb) to authenticated;

-- Importación de bibliotecas de actividades
create table if not exists public.library_imports (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 source_file text not null,
 source_hash text not null check(source_hash ~ '^[a-f0-9]{64}$'),
 activity_count integer not null check(activity_count>0),
 created_at timestamptz not null default now()
);
alter table public.library_imports enable row level security;
create policy library_imports_owner on public.library_imports for all to authenticated
 using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
revoke all on public.library_imports from anon,authenticated;
grant select,insert on public.library_imports to authenticated;
create index if not exists library_imports_owner_idx on public.library_imports(owner_id);

create or replace function public.import_library(p_payload jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare
 u uuid:=auth.uid(); x jsonb; a jsonb; l jsonb; mapped_id uuid;
 id_map jsonb:='{}'::jsonb; mapped_lines jsonb; batch uuid; n integer;
begin
 if u is null then raise exception 'Se requiere sesión'; end if;
 if jsonb_typeof(p_payload->'activities') is distinct from 'array'
 or jsonb_typeof(p_payload->'resources') is distinct from 'array' then
 raise exception 'La importación debe contener actividades y recursos'; end if;
 n=jsonb_array_length(p_payload->'activities');
 if n<1 or n>2000 then raise exception 'Seleccioná entre 1 y 2000 actividades'; end if;
 if jsonb_array_length(p_payload->'resources')>10000 then raise exception 'Demasiados recursos en una sola importación'; end if;
 if exists(select 1 from jsonb_array_elements(p_payload->'activities') v
 join public.activities t on t.owner_id=u and t.code=(v->>'code')) then
 raise exception 'Algunas actividades del archivo ya están en tu biblioteca. Desmarcalas antes de importar. No se sobrescribieron tus datos.';
 end if;
 for x in select value from jsonb_array_elements(p_payload->'resources') loop
  mapped_id=null;
  insert into public.resources(id,owner_id,code,description,unit,category,price,currency)
  values((x->>'id')::uuid,u,x->>'code',x->>'description',x->>'unit',x->>'category',(x->>'price')::numeric,x->>'currency')
  on conflict(owner_id,code) do nothing returning id into mapped_id;
  if mapped_id is null then select id into strict mapped_id from public.resources where owner_id=u and code=(x->>'code'); end if;
  id_map=jsonb_set(id_map,array[x->>'id'],to_jsonb(mapped_id::text));
 end loop;
 for a in select value from jsonb_array_elements(p_payload->'activities') loop
  mapped_lines='[]'::jsonb;
  for l in select value from jsonb_array_elements(a->'lines') loop
   if not (id_map ? (l->>'resource_id')) then raise exception 'Falta un recurso de la actividad seleccionada'; end if;
   mapped_lines=mapped_lines || jsonb_build_array(jsonb_set(l,'{resource_id}',id_map->(l->>'resource_id')));
  end loop;
  insert into public.activities(id,owner_id,code,description,unit,lines,rules,import_reference)
  values((a->>'id')::uuid,u,a->>'code',a->>'description',a->>'unit',mapped_lines,a->'rules',a->'import_reference');
 end loop;
 insert into public.library_imports(owner_id,source_file,source_hash,activity_count)
 values(u,p_payload->>'source_file',p_payload->>'source_hash',n) returning id into batch;
 return batch;
end $$;
revoke execute on function public.import_library(jsonb) from public,anon;
grant execute on function public.import_library(jsonb) to authenticated;


-- Monedas, referencias automáticas y conversión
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
