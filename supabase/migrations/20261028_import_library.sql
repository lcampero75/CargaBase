-- Actualización para instalaciones existentes. Ejecutar este archivo completo una vez.
-- No borra registros ni modifica los presupuestos o importaciones anteriores.
begin;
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
commit;
