begin;

-- Keep pre-existing metadata intact. Only server-validated documents enter the library.
alter table public.health_records
  add column original_file_name text,
  add column file_size bigint,
  add column mime_type text,
  add column file_state text not null default 'legacy',
  add constraint record_file_state check (file_state in ('legacy','pending','ready','deleting')),
  add constraint record_pdf_metadata check (
    file_state = 'legacy' or (
      storage_path is not null and storage_path = user_id::text || '/' || id::text || '/document.pdf'
      and record_type in ('Lab Report','Prescription','Medical History','Imaging','Discharge Summary','Vaccination','Other')
      and mime_type is not null and mime_type = 'application/pdf'
      and original_file_name is not null and length(original_file_name) between 5 and 200
      and original_file_name ~* '[.]pdf$' and original_file_name !~ '[[:cntrl:]/]' and strpos(original_file_name, chr(92)) = 0
      and file_size is not null and file_size between 1 and 20971520
    )
  );
alter table public.health_records alter column file_state drop default;
create unique index records_object_key on public.health_records(storage_path) where file_state <> 'legacy';
create index records_library on public.health_records(user_id, file_state, record_date desc, id);
create index records_recent on public.health_records(user_id, file_state, created_at desc);

-- The previous migration granted column privileges separately from table grants.
revoke insert (title, record_type, description, provider_name, record_date, storage_path),
       update (storage_path), delete on public.health_records from authenticated;
grant select, insert, update, delete on public.health_records to service_role;
drop policy records_owner on public.health_records;
create policy records_read_own on public.health_records for select to authenticated
  using (user_id = (select auth.uid()));
create policy records_edit_own on public.health_records for update to authenticated
  using (user_id = (select auth.uid()) and file_state = 'ready')
  with check (user_id = (select auth.uid()) and file_state = 'ready');

-- PostgREST RPC keeps free-text searches out of URLs. RLS still applies.
create function public.search_health_records(term text, category text, ordering text)
returns setof public.health_records language sql stable security invoker set search_path = '' as $$
  select r.* from public.health_records r
  where r.user_id = (select auth.uid()) and r.file_state = 'ready'
    and (category = 'All' or r.record_type = category)
    and (term = '' or strpos(lower(r.title),lower(term)) > 0
      or strpos(lower(r.provider_name),lower(term)) > 0 or strpos(lower(r.record_type),lower(term)) > 0)
  order by
    case when ordering = 'latest' then r.created_at end desc,
    case when ordering = 'recent' then r.record_date end desc,
    case when ordering = 'oldest' then r.record_date end asc,
    case when ordering = 'alpha' then lower(r.title) end asc,
    r.id;
$$;
revoke all on function public.search_health_records(text,text,text) from public,anon;
grant execute on function public.search_health_records(text,text,text) to authenticated;
commit;
