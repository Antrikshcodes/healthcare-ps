begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('health-records','health-records',false,20971520,array['application/pdf'])
on conflict (id) do update set public=false, file_size_limit=20971520,
  allowed_mime_types=array['application/pdf'];

-- Restrictive policies also constrain unrelated broad policies on this bucket.
create policy health_objects_no_guests on storage.objects as restrictive for all to anon
  using (bucket_id <> 'health-records') with check (bucket_id <> 'health-records');
create policy health_objects_boundary on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'health-records' or (
    split_part(name,'/',1) = (select auth.uid())::text and exists (
      select 1 from public.health_records r where r.user_id = (select auth.uid())
        and r.storage_path = objects.name and r.file_state <> 'legacy'
    )
  ))
  with check (bucket_id <> 'health-records' or (
    split_part(name,'/',1) = (select auth.uid())::text and exists (
      select 1 from public.health_records r where r.user_id = (select auth.uid())
        and r.storage_path = objects.name and r.file_state = 'pending'
    )
  ));
create policy health_objects_immutable on storage.objects as restrictive for update to public
  using (bucket_id <> 'health-records') with check (bucket_id <> 'health-records');
create policy health_objects_remove_guard on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'health-records' or exists (
    select 1 from public.health_records r where r.user_id = (select auth.uid())
      and r.storage_path = objects.name and r.file_state = 'deleting'
  ));
create policy health_objects_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'health-records' and split_part(name,'/',1) = (select auth.uid())::text);
create policy health_objects_read on storage.objects for select to authenticated
  using (bucket_id = 'health-records' and split_part(name,'/',1) = (select auth.uid())::text);
create policy health_objects_remove on storage.objects for delete to authenticated
  using (bucket_id = 'health-records' and split_part(name,'/',1) = (select auth.uid())::text);

-- Never delete storage.objects with SQL. Only remove metadata after the Storage API has removed the file.
create function public.finish_record_deletion(patient uuid, record uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.health_records r
  where r.id = record and r.user_id = patient and r.file_state = 'deleting'
    and not exists (select 1 from storage.objects o
      where o.bucket_id = 'health-records' and o.name = r.storage_path);
  return found;
end;
$$;
revoke all on function public.finish_record_deletion(uuid,uuid) from public,anon,authenticated;
grant execute on function public.finish_record_deletion(uuid,uuid) to service_role;
commit;
