-- Update für den Wurstsemmel-Clicker: Bestenliste aufräumen, Admin, Sync zwischen Geräten.
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.

create extension if not exists pgcrypto with schema extensions;

-- 1) Bestenliste aufräumen: nur „max“ bleibt
delete from public.bestenliste where id <> 'c81560ff-ba95-4a39-9577-711595c124a1';

-- 2) Admins: dürfen Einträge aus der Bestenliste löschen
create table if not exists public.admins (
  id uuid primary key references public.bestenliste (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
insert into public.admins (id) values ('c81560ff-ba95-4a39-9577-711595c124a1') on conflict do nothing;

create or replace function public.ist_admin(p_id uuid, p_geheim text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.admins a
    join public.bestenliste b on b.id = a.id
    where a.id = p_id and b.geheim_hash = encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex')
  );
$$;

create or replace function public.admin_loeschen(p_id uuid, p_geheim text, p_ziel uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then
    raise exception 'Kein Admin';
  end if;
  if p_ziel = p_id then
    raise exception 'Den eigenen Eintrag kann man nicht löschen';
  end if;
  delete from public.bestenliste where id = p_ziel;
end;
$$;

revoke all on function public.ist_admin(uuid, text) from public;
revoke all on function public.admin_loeschen(uuid, text, uuid) from public;
grant execute on function public.ist_admin(uuid, text) to anon, authenticated;
grant execute on function public.admin_loeschen(uuid, text, uuid) to anon, authenticated;

-- 3) Spielstände für die Synchronisation zwischen Geräten.
--    Gespeichert wird nur unter dem Hash des Sync-Codes; ohne Code kommt niemand an einen Spielstand.
create table if not exists public.spielstaende (
  code_hash    text primary key,
  daten        jsonb not null,
  alle         double precision not null default 0,
  aktualisiert timestamptz not null default now()
);
alter table public.spielstaende enable row level security;
revoke all on public.spielstaende from anon, authenticated;

create or replace function public.stand_speichern(p_code text, p_daten jsonb, p_alle double precision, p_erzwingen boolean default false)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text;
  r public.spielstaende%rowtype;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{12}$' then raise exception 'Ungültiger Code'; end if;
  if p_daten is null or pg_column_size(p_daten) > 100000 then raise exception 'Spielstand zu groß'; end if;
  if p_alle is null or p_alle < 0 or p_alle = 'NaN'::float8 then raise exception 'Ungültige Zahl'; end if;
  h := encode(digest(p_code, 'sha256'), 'hex');
  select * into r from public.spielstaende where code_hash = h;
  if found then
    -- Ein Gerät mit weniger Fortschritt überschreibt nichts, außer es wird ausdrücklich verlangt
    if r.alle > p_alle + 1 and not p_erzwingen then return 'aelter'; end if;
    update public.spielstaende set daten = p_daten, alle = p_alle, aktualisiert = now() where code_hash = h;
  else
    insert into public.spielstaende (code_hash, daten, alle) values (h, p_daten, p_alle);
  end if;
  return 'ok';
end;
$$;

create or replace function public.stand_laden(p_code text)
returns jsonb
language sql
security definer
set search_path = public, extensions
as $$
  select daten from public.spielstaende
  where p_code ~ '^[A-Z0-9]{12}$' and code_hash = encode(digest(p_code, 'sha256'), 'hex');
$$;

revoke all on function public.stand_speichern(text, jsonb, double precision, boolean) from public;
revoke all on function public.stand_laden(text) from public;
grant execute on function public.stand_speichern(text, jsonb, double precision, boolean) to anon, authenticated;
grant execute on function public.stand_laden(text) to anon, authenticated;
