begin;
-- Only Auth can provision an identity or change the email. Metadata is display-only.
create function public.medibridge_sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if nullif(btrim(new.email), '') is not null then
    insert into public.profiles (user_id, email, full_name)
    values (
      new.id, new.email,
      coalesce(nullif(btrim(left(regexp_replace(new.raw_user_meta_data ->> 'full_name',
        '[[:space:][:cntrl:]]+', ' ', 'g'), 100)), ''), 'Member')
    )
    on conflict (user_id) do update set email = excluded.email;
  end if;
  return new;
end;
$$;
revoke all on function public.medibridge_sync_profile() from public, anon, authenticated;

create trigger medibridge_profile_created after insert on auth.users
  for each row execute function public.medibridge_sync_profile();
create trigger medibridge_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.medibridge_sync_profile();

-- Existing email accounts get a profile without overwriting any edits.
insert into public.profiles (user_id, email, full_name)
select id, email, coalesce(nullif(btrim(left(regexp_replace(raw_user_meta_data ->> 'full_name',
  '[[:space:][:cntrl:]]+', ' ', 'g'), 100)), ''), 'Member')
from auth.users where nullif(btrim(email), '') is not null
on conflict (user_id) do nothing;
commit;
