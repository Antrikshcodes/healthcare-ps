begin;

grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, date_of_birth, phone, gender)
  on public.profiles to authenticated;

create policy profile_read_self on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy profile_edit_self on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Patient ID defaults to auth.uid(). Clients cannot assign IDs, owners or timestamps.
grant select, delete on public.health_records, public.appointments, public.medications to authenticated;
grant insert (title, record_type, description, provider_name, record_date, storage_path),
      update (title, record_type, description, provider_name, record_date, storage_path)
  on public.health_records to authenticated;
grant insert (title, provider_name, appointment_type, appointment_at, location, notes, status),
      update (title, provider_name, appointment_type, appointment_at, location, notes, status)
  on public.appointments to authenticated;
grant insert (name, dosage, frequency, schedule_details, start_date, end_date, notes, status),
      update (name, dosage, frequency, schedule_details, start_date, end_date, notes, status)
  on public.medications to authenticated;

create policy records_owner on public.health_records for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy appointments_owner on public.appointments for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy medications_owner on public.medications for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
