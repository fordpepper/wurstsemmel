-- Online-Bestenliste für den Wurstsemmel-Clicker.
-- In Supabase: SQL Editor → New query → alles einfügen → Run.
-- Danach Projekt-URL und anon-Schlüssel in config.js eintragen.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.bestenliste (
  id            uuid primary key,
  geheim_hash   text not null,
  name          text not null check (char_length(name) between 2 and 24),
  semmeln       double precision not null default 0 check (semmeln >= 0),
  pro_sekunde   double precision not null default 0 check (pro_sekunde >= 0),
  erstellt      timestamptz not null default now(),
  aktualisiert  timestamptz not null default now()
);

create index if not exists bestenliste_semmeln on public.bestenliste (semmeln desc);

-- Niemand darf direkt in die Tabelle schreiben oder sie lesen (dort liegt der Hash).
alter table public.bestenliste enable row level security;
revoke all on public.bestenliste from anon, authenticated;

-- Öffentliche Ansicht ohne Hash, nur zum Lesen.
create or replace view public.bestenliste_oeffentlich as
  select id, name, semmeln, pro_sekunde, aktualisiert
  from public.bestenliste;
revoke all on public.bestenliste_oeffentlich from anon, authenticated;
grant select on public.bestenliste_oeffentlich to anon, authenticated;

-- Punkte melden. Nur wer das Geheimnis zur ID kennt, kann den eigenen Eintrag ändern.
create or replace function public.punkte_melden(
  p_id uuid, p_geheim text, p_name text, p_semmeln double precision, p_rate double precision
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.bestenliste%rowtype;
  h text;
  sekunden double precision;
  erlaubt double precision;
begin
  p_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  if p_name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then
    raise exception 'Ungültiger Name';
  end if;
  if p_geheim is null or char_length(p_geheim) < 32 or char_length(p_geheim) > 128 then
    raise exception 'Ungültiges Geheimnis';
  end if;
  if p_semmeln is null or p_semmeln < 0 or p_semmeln > 1e300 or p_semmeln = 'NaN'::float8
     or p_rate is null or p_rate < 0 or p_rate > 1e300 or p_rate = 'NaN'::float8 then
    raise exception 'Ungültige Zahl';
  end if;

  h := encode(digest(p_geheim, 'sha256'), 'hex');
  select * into r from public.bestenliste where id = p_id;

  if not found then
    -- Neuer Eintrag: nicht mit einem absurden Startwert einsteigen
    if p_semmeln > 1e7 and (select count(*) from public.bestenliste where erstellt > now() - interval '1 minute') > 30 then
      raise exception 'Zu viele neue Einträge';
    end if;
    insert into public.bestenliste (id, geheim_hash, name, semmeln, pro_sekunde)
    values (p_id, h, p_name, p_semmeln, p_rate);
    return;
  end if;

  if r.geheim_hash <> h then
    raise exception 'Falsches Geheimnis';
  end if;
  if r.aktualisiert > now() - interval '10 seconds' then
    return; -- zu oft, einfach ignorieren
  end if;

  -- Grobe Plausibilität: Wachstum darf die gemeldete Produktion nicht absurd übersteigen
  sekunden := extract(epoch from now() - r.aktualisiert);
  erlaubt := r.semmeln * 50 + greatest(r.pro_sekunde, p_rate, 1000) * sekunden * 1000 + 1e6;
  if p_semmeln > erlaubt then
    raise exception 'Unplausibler Sprung';
  end if;

  update public.bestenliste
     set name = p_name,
         semmeln = greatest(r.semmeln, p_semmeln),
         pro_sekunde = p_rate,
         aktualisiert = now()
   where id = p_id;
end;
$$;

revoke all on function public.punkte_melden(uuid, text, text, double precision, double precision) from public;
grant execute on function public.punkte_melden(uuid, text, text, double precision, double precision) to anon, authenticated;

-- 2) Admins: dürfen Einträge aus der Bestenliste löschen
create table if not exists public.admins (
  id uuid primary key references public.bestenliste (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
-- Admin eintragen (ID aus der Bestenliste):
-- insert into public.admins (id) values ('<deine-id>') on conflict do nothing;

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
