-- Gruppen für den Wurstsemmel-Clicker: mehrere Leute mit eigenem Namen spielen an derselben Semmel.
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.
--
-- Der Server rechnet mit: Er zählt die Produktion zwischen zwei Meldungen dazu und führt Klicks und Käufe
-- aller Mitglieder der Reihe nach aus. Ein Kauf zählt nur, wenn genug Semmeln da sind und niemand anderer
-- inzwischen dasselbe gekauft hat.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.gruppen (
  id         uuid primary key default gen_random_uuid(),
  code_hash  text not null unique,
  name       text not null check (char_length(name) between 2 and 24),
  stand      jsonb not null,
  bank       double precision not null default 0,
  lauf       double precision not null default 0,
  alle       double precision not null default 0,
  rate       double precision not null default 0,
  version    integer not null default 1,
  zeit       timestamptz not null default now(),
  erstellt   timestamptz not null default now()
);
create index if not exists gruppen_alle on public.gruppen (alle desc);

create table if not exists public.gruppen_mitglieder (
  gruppe      uuid not null references public.gruppen (id) on delete cascade,
  spieler     uuid not null,
  geheim_hash text not null,
  name        text not null,
  beitrag     double precision not null default 0,
  zuletzt     timestamptz not null default now(),
  primary key (gruppe, spieler)
);

alter table public.gruppen enable row level security;
alter table public.gruppen_mitglieder enable row level security;
revoke all on public.gruppen from anon, authenticated;
revoke all on public.gruppen_mitglieder from anon, authenticated;

-- Gruppe gründen. Der Code (6 Zeichen) wird nur als Hash gespeichert.
create or replace function public.gruppe_gruenden(p_code text, p_name text, p_spieler uuid, p_geheim text, p_spieler_name text, p_stand jsonb)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  g uuid;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{6}$' then raise exception 'Ungültiger Code'; end if;
  p_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  if p_name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then raise exception 'Ungültiger Name'; end if;
  if p_geheim is null or char_length(p_geheim) < 32 or char_length(p_geheim) > 128 then raise exception 'Ungültiges Geheimnis'; end if;
  if p_stand is null or jsonb_typeof(p_stand) <> 'object' or pg_column_size(p_stand) > 20000 then raise exception 'Ungültiger Stand'; end if;
  if (select count(*) from public.gruppen where erstellt > now() - interval '1 minute') > 20 then raise exception 'Zu viele neue Gruppen'; end if;
  insert into public.gruppen (code_hash, name, stand)
    values (encode(digest(p_code, 'sha256'), 'hex'), p_name, p_stand)
    on conflict (code_hash) do nothing
    returning id into g;
  if g is null then return 'vergeben'; end if;
  insert into public.gruppen_mitglieder (gruppe, spieler, geheim_hash, name)
    values (g, p_spieler, encode(digest(p_geheim, 'sha256'), 'hex'), left(coalesce(p_spieler_name, '?'), 24));
  return 'ok';
end;
$$;

-- Melden und abholen in einem: Klicks und Käufe ausführen, Stand zurückgeben.
-- p_ops ist eine Liste, zum Beispiel
--   {"t":"plus","n":123,"k":5,"ks":100,"gold":0,"gef":0}   Semmeln dazu (Klicks, Gurkerl, Flappy …)
--   {"t":"kauf","i":3,"k":10,"vorher":20,"kosten":5000}    Personal oder Betrieb kaufen
--   {"t":"up","id":"messer","kosten":100}                   Verbesserung kaufen
--   {"t":"stempel","ids":["erste"]}  {"t":"flags","nacht":true}  {"t":"neu"}
create or replace function public.gruppe_tun(p_code text, p_spieler uuid, p_geheim text, p_name text, p_ops jsonb, p_rate double precision, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.gruppen%rowtype;
  m public.gruppen_mitglieder%rowtype;
  h text;
  op jsonb;
  st jsonb;
  idx integer := 0;
  abgelehnt jsonb := '[]'::jsonb;
  n double precision;
  i integer;
  k integer;
  kosten double precision;
  sekunden double precision;
  plus integer;
  v_beitrag double precision := 0;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{6}$' then return null; end if;
  if p_geheim is null or char_length(p_geheim) < 32 or char_length(p_geheim) > 128 then raise exception 'Ungültiges Geheimnis'; end if;
  if p_ops is null or jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) > 200 then raise exception 'Ungültige Liste'; end if;
  -- p_rate < 0: Rate nicht ändern (zum Beispiel beim Beitreten)
  if p_rate is null or p_rate = 'NaN'::float8 or p_rate > 1e300 then raise exception 'Ungültige Zahl'; end if;

  select * into r from public.gruppen where code_hash = encode(digest(p_code, 'sha256'), 'hex') for update;
  if not found then return null; end if;

  h := encode(digest(p_geheim, 'sha256'), 'hex');
  select * into m from public.gruppen_mitglieder where gruppe = r.id and spieler = p_spieler;
  if found then
    if m.geheim_hash <> h then raise exception 'Falsches Geheimnis'; end if;
  else
    if (select count(*) from public.gruppen_mitglieder where gruppe = r.id) >= 30 then raise exception 'Gruppe ist voll'; end if;
    insert into public.gruppen_mitglieder (gruppe, spieler, geheim_hash, name) values (r.id, p_spieler, h, '?');
  end if;

  -- Produktion seit der letzten Meldung
  sekunden := greatest(0, extract(epoch from now() - r.zeit));
  r.bank := r.bank + r.rate * sekunden;
  r.lauf := r.lauf + r.rate * sekunden;
  r.alle := r.alle + r.rate * sekunden;
  st := r.stand;

  for op in select * from jsonb_array_elements(p_ops) loop
    begin
      case op->>'t'
      when 'plus' then
        n := greatest(0, coalesce((op->>'n')::float8, 0));
        if n > greatest(1e7, r.alle * 2 + r.rate * 3600) then n := 0; end if;
        r.bank := r.bank + n; r.lauf := r.lauf + n; r.alle := r.alle + n;
        v_beitrag := v_beitrag + n;
        st := jsonb_set(st, '{klicks}', to_jsonb(coalesce((st->>'klicks')::float8, 0) + greatest(0, least(100000, coalesce((op->>'k')::float8, 0)))));
        st := jsonb_set(st, '{klickSemmeln}', to_jsonb(coalesce((st->>'klickSemmeln')::float8, 0) + least(n, greatest(0, coalesce((op->>'ks')::float8, 0)))));
        st := jsonb_set(st, '{gold}', to_jsonb(coalesce((st->>'gold')::float8, 0) + greatest(0, least(100, coalesce((op->>'gold')::float8, 0)))));
        st := jsonb_set(st, '{gefangen}', to_jsonb(coalesce((st->>'gefangen')::float8, 0) + greatest(0, least(1000, coalesce((op->>'gef')::float8, 0)))));
      when 'kauf' then
        i := (op->>'i')::int; k := (op->>'k')::int; kosten := (op->>'kosten')::float8;
        if i between 0 and 11 and k in (1, 10, 100) and kosten > 0 and r.bank >= kosten
           and coalesce((st->'owned'->>i)::int, 0) = (op->>'vorher')::int then
          r.bank := r.bank - kosten;
          st := jsonb_set(st, array['owned', i::text], to_jsonb(coalesce((st->'owned'->>i)::int, 0) + k));
          r.version := r.version + 1;
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
        end if;
      when 'up' then
        kosten := (op->>'kosten')::float8;
        if char_length(op->>'id') between 1 and 40 and kosten > 0 and r.bank >= kosten and not (st->'ups' ? (op->>'id')) then
          r.bank := r.bank - kosten;
          st := jsonb_set(st, '{ups}', coalesce(st->'ups', '[]'::jsonb) || to_jsonb(op->>'id'));
          r.version := r.version + 1;
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
        end if;
      when 'stempel' then
        st := jsonb_set(st, '{stempel}', coalesce((
          select jsonb_agg(distinct x) from (
            select jsonb_array_elements_text(coalesce(st->'stempel', '[]'::jsonb)) as x
            union select jsonb_array_elements_text(op->'ids') where jsonb_typeof(op->'ids') = 'array'
          ) u where char_length(x) <= 40), '[]'::jsonb));
        r.version := r.version + 1;
      when 'flags' then
        if (op->>'nacht')::boolean then st := jsonb_set(st, '{nacht}', 'true'); end if;
        if (op->>'frueh')::boolean then st := jsonb_set(st, '{frueh}', 'true'); end if;
        if (op->>'wochenende')::boolean then st := jsonb_set(st, '{wochenende}', 'true'); end if;
        r.version := r.version + 1;
      when 'neu' then
        -- Neu aufsperren: Stammkunden aus allen je gemachten Semmeln, wie im Spiel
        plus := floor(cbrt(r.alle / 1e9))::int - coalesce((st->>'stamm')::int, 0);
        if plus >= 1 then
          r.bank := 0; r.lauf := 0;
          st := st || jsonb_build_object('stamm', coalesce((st->>'stamm')::int, 0) + plus, 'neu', coalesce((st->>'neu')::int, 0) + 1,
            'owned', '[0,0,0,0,0,0,0,0,0,0,0,0]'::jsonb, 'ups', '[]'::jsonb, 'laufBeginn', floor(extract(epoch from now()) * 1000));
          r.version := r.version + 1;
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
        end if;
      else
        null;
      end case;
    exception when others then
      abgelehnt := abgelehnt || to_jsonb(idx);
    end;
    idx := idx + 1;
  end loop;

  if pg_column_size(st) > 20000 then raise exception 'Stand zu groß'; end if;
  update public.gruppen
     set stand = st, bank = r.bank, lauf = r.lauf, alle = r.alle, rate = case when p_rate < 0 then r.rate else p_rate end, version = r.version, zeit = now()
   where id = r.id;
  update public.gruppen_mitglieder
     set name = left(coalesce(nullif(btrim(p_name), ''), '?'), 24), beitrag = beitrag + v_beitrag, zuletzt = now()
   where gruppe = r.id and spieler = p_spieler;

  return jsonb_build_object(
    'name', r.name, 'bank', r.bank, 'lauf', r.lauf, 'alle', r.alle, 'version', r.version,
    'zahlen', jsonb_build_object('klicks', st->'klicks', 'klickSemmeln', st->'klickSemmeln', 'gold', st->'gold', 'gefangen', st->'gefangen'),
    'stand', case when r.version <> coalesce(p_version, -1) or jsonb_array_length(abgelehnt) > 0 then st else null end,
    'abgelehnt', abgelehnt,
    'mitglieder', (select coalesce(jsonb_agg(jsonb_build_array(x.name, x.beitrag, x.zuletzt > now() - interval '20 seconds', x.spieler = p_spieler) order by x.beitrag desc), '[]'::jsonb)
                   from public.gruppen_mitglieder x where x.gruppe = r.id)
  );
end;
$$;

create or replace function public.gruppe_verlassen(p_code text, p_spieler uuid, p_geheim text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.gruppen_mitglieder x
   using public.gruppen g
   where g.id = x.gruppe and g.code_hash = encode(digest(coalesce(p_code, ''), 'sha256'), 'hex')
     and x.spieler = p_spieler and x.geheim_hash = encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
$$;

revoke all on function public.gruppe_gruenden(text, text, uuid, text, text, jsonb) from public;
revoke all on function public.gruppe_tun(text, uuid, text, text, jsonb, double precision, integer) from public;
revoke all on function public.gruppe_verlassen(text, uuid, text) from public;
grant execute on function public.gruppe_gruenden(text, text, uuid, text, text, jsonb) to anon, authenticated;
grant execute on function public.gruppe_tun(text, uuid, text, text, jsonb, double precision, integer) to anon, authenticated;
grant execute on function public.gruppe_verlassen(text, uuid, text) to anon, authenticated;

-- Bestenliste: Gruppen stehen mit drin (mitglieder ist bei einzelnen Spielern leer)
create or replace view public.bestenliste_oeffentlich as
  select id, name, semmeln, pro_sekunde, aktualisiert, null::integer as mitglieder
  from public.bestenliste
  union all
  select g.id, g.name, g.alle, g.rate, g.zeit, (select count(*)::integer from public.gruppen_mitglieder x where x.gruppe = g.id)
  from public.gruppen g
  where g.alle >= 100;
revoke all on public.bestenliste_oeffentlich from anon, authenticated;
grant select on public.bestenliste_oeffentlich to anon, authenticated;

-- Admins dürfen auch Gruppen aus der Bestenliste löschen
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
  delete from public.gruppen where id = p_ziel;
end;
$$;
