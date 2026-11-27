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
