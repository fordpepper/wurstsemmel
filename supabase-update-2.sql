-- Update für den Wurstsemmel-Clicker: Klicken lohnt sich mehr, der Browser bekommt den Klickwert vom Server,
-- und Konten mit Benutzername und Passwort. Für Projekte, in denen supabase-server.sql schon gelaufen ist.
-- Enthält auch supabase-update-klick.sql. In Supabase: SQL Editor → New query → alles einfügen → Run.
-- Kann gefahrlos mehrmals laufen.

create extension if not exists pgcrypto with schema extensions;

-- Klick: 5 % der Produktion pro Sekunde, die vier Belag-Verbesserungen je 2 %
update public.spiel_aktionen set anteil = 0.02 where art = 'klick' and anteil is not null;

create or replace function public.ws_werte(st jsonb, p_alle double precision, out basis double precision, out klick double precision, out anteil double precision,
  out laenger double precision, out oefter double precision, out pro double precision[])
language plpgsql stable
set search_path = public
as $$
declare
  a record;
  mul double precision[] := array_fill(1::float8, array[12]);
  alle_mal double precision := 1;
  km double precision := 1;
  bonus double precision;
begin
  anteil := 0.05; laenger := 1; oefter := 1;  -- jeder Klick: 5 % der Produktion pro Sekunde, wie im Spiel
  for a in select x.* from public.spiel_aktionen x
           where x.id in (select jsonb_array_elements_text(coalesce(st->'ups', '[]'::jsonb))) loop
    if a.art = 'prod' then mul[a.p + 1] := mul[a.p + 1] * 2;
    elsif a.art = 'klick' then km := km * coalesce(a.mal, 1); anteil := anteil + coalesce(a.anteil, 0);
    elsif a.art = 'alle' then alle_mal := alle_mal * a.mal;
    elsif a.art = 'gold' then oefter := oefter * coalesce(a.oefter, 1); laenger := laenger * coalesce(a.laenger, 1);
    end if;
  end loop;
  bonus := (1 + 0.01 * jsonb_array_length(coalesce(st->'stempel', '[]'::jsonb))) * (1 + 0.02 * coalesce((st->>'stamm')::float8, 0))
           * (1 + 0.01 * (public.ws_level(p_alle) - 1));
  alle_mal := alle_mal * bonus;
  pro := array_fill(0::float8, array[12]);
  basis := 0;
  for a in select * from public.spiel_produzenten loop
    pro[a.i + 1] := a.rate * mul[a.i + 1] * alle_mal;
    basis := basis + coalesce((st->'owned'->>a.i)::float8, 0) * pro[a.i + 1];
  end loop;
  klick := km * bonus;
end;
$$;

create or replace function public.stand_tun(p_code text, p_spieler uuid, p_geheim text, p_name text, p_ops jsonb, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.staende%rowtype;
  m public.staende_mitglieder%rowtype;
  w record;
  h text;
  op jsonb;
  b jsonb;
  st jsonb;
  t0 double precision;
  t1 double precision := floor(extract(epoch from now()) * 1000);
  sek double precision;
  idx integer := 0;
  abgelehnt jsonb := '[]'::jsonb;
  gold jsonb := '[]'::jsonb;
  n double precision; wert double precision; kw double precision; kosten double precision; dauer double precision;
  vi integer; k integer; plus integer;
  kg double precision; fg double precision;
  v_beitrag double precision := 0;
  zz double precision;
  pruefung boolean := public.pruefung_an();
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{6}$' then return null; end if;
  if p_geheim is null or char_length(p_geheim) < 32 or char_length(p_geheim) > 128 then raise exception 'Ungültiges Geheimnis'; end if;
  if p_ops is null or jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) > 300 then raise exception 'Ungültige Liste'; end if;

  if exists (select 1 from public.gesperrt where spieler = p_spieler) then raise exception 'Gesperrt'; end if;
  select * into r from public.staende where code_hash = encode(digest(p_code, 'sha256'), 'hex') for update;
  if not found then return null; end if;

  h := encode(digest(p_geheim, 'sha256'), 'hex');
  select * into m from public.staende_mitglieder where stand = r.id and spieler = p_spieler;
  if found then
    if m.geheim_hash <> h then raise exception 'Falsches Geheimnis'; end if;
  else
    if (select count(*) from public.staende_mitglieder where stand = r.id) >= 30 then raise exception 'Stand ist voll'; end if;
    insert into public.staende_mitglieder (stand, spieler, geheim_hash, name, zuletzt) values (r.id, p_spieler, h, '?', now())
      returning * into m;
  end if;

  st := r.stand;
  select * into w from public.ws_werte(st, r.alle);

  -- Produktion seit der letzten Meldung, mit den Gurkerl-Wirkungen, die in der Zeit galten
  t0 := floor(extract(epoch from r.zeit) * 1000);
  sek := greatest(0, t1 - t0) / 1000;
  n := w.basis * sek;
  for b in select * from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) loop
    zz := greatest(0, least(t1, (b->>'bis')::float8) - greatest(t0, (b->>'von')::float8)) / 1000;
    if b->>'art' = 'prod' then n := n + w.basis * ((b->>'mal')::float8 - 1) * zz;
    elsif b->>'art' ~ '^p[0-9]+$' then
      vi := substr(b->>'art', 2)::int;
      n := n + coalesce((st->'owned'->>vi)::float8, 0) * w.pro[vi + 1] * ((b->>'mal')::float8 - 1) * zz;
    end if;
  end loop;
  r.bank := r.bank + n; r.lauf := r.lauf + n; r.alle := r.alle + n;

  -- höchstens 20 Klicks und 4 Flügelschläge pro Sekunde, ein bisschen Vorrat für kurze Pausen
  sek := greatest(0, extract(epoch from now() - m.zuletzt));
  kg := least(1200, m.klick_guthaben + 20 * sek);
  fg := least(240, m.flappy_guthaben + 4 * sek);
  if not pruefung then kg := 1e9; fg := 1e9; end if;

  for op in select * from jsonb_array_elements(p_ops) loop
    begin
      kw := (w.klick + w.anteil * w.basis * public.ws_buff(st, 'prod', t1)) * public.ws_buff(st, 'klick', t1);
      case op->>'t'
      when 'klick', 'flappy' then
        n := greatest(0, floor(coalesce((op->>'n')::float8, 0)));
        if op->>'t' = 'klick' then n := floor(least(n, kg)); kg := kg - n; else n := floor(least(n, fg)); fg := fg - n; n := n * 10; end if;
        wert := n * kw;
        r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
        st := st || jsonb_build_object('klicks', coalesce((st->>'klicks')::float8, 0) + n, 'klickSemmeln', coalesce((st->>'klickSemmeln')::float8, 0) + wert);
      when 'gold' then
        if t1 - coalesce((st->>'goldZeit')::float8, 0) >= 25000 * w.oefter or not pruefung then
          st := st || jsonb_build_object('goldZeit', t1, 'gold', coalesce((st->>'gold')::float8, 0) + 1);
          zz := random();
          if zz >= 0.8 and w.basis <= 0 then zz := 0.5; end if;
          if zz < 0.38 then
            wert := least(r.bank * 0.15, w.basis * 900) + 13;
            r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
            gold := gold || jsonb_build_object('art', 'trinkgeld', 'n', wert);
          elsif zz < 0.9 then
            if zz < 0.66 then b := jsonb_build_object('art', 'prod', 'mal', 7); dauer := 77000;
            elsif zz < 0.8 then b := jsonb_build_object('art', 'klick', 'mal', 777); dauer := 13000;
            else
              select x.i into vi from public.spiel_produzenten x where coalesce((st->'owned'->>x.i)::float8, 0) > 0 order by random() limit 1;
              b := jsonb_build_object('art', 'p' || vi, 'mal', 10 + floor(coalesce((st->'owned'->>vi)::float8, 0) / 10)); dauer := 30000;
            end if;
            dauer := dauer * w.laenger;
            b := b || jsonb_build_object('von', t1, 'bis', t1 + dauer, 'dauer', dauer);
            st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where x->>'art' <> b->>'art'), '[]'::jsonb) || b);
            gold := gold || b;
          else
            st := st || jsonb_build_object('regen', jsonb_build_object('bis', t1 + 25000, 'rest', 24));
            gold := gold || jsonb_build_object('art', 'regen');
          end if;
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
        end if;
      when 'fang' then
        n := least(greatest(0, floor(coalesce((op->>'n')::float8, 0))), coalesce((st->'regen'->>'rest')::float8, 0));
        if t1 > coalesce((st->'regen'->>'bis')::float8, 0) and pruefung then n := 0; end if;
        if not pruefung then n := greatest(0, floor(coalesce((op->>'n')::float8, 0))); end if;
        wert := n * (w.basis * 3 + kw * 3 + 7);
        r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
        st := st || jsonb_build_object('gefangen', coalesce((st->>'gefangen')::float8, 0) + n,
          'regen', jsonb_build_object('bis', (st->'regen'->>'bis')::float8, 'rest', coalesce((st->'regen'->>'rest')::float8, 0) - n));
      when 'kauf' then
        vi := (op->>'i')::int; k := (op->>'k')::int;
        select x.kosten into kosten from public.spiel_produzenten x where x.i = vi;
        if kosten is not null and k between 1 and 1000 then
          kosten := public.ws_preis(kosten, coalesce((st->'owned'->>vi)::float8, 0), k);
          if r.bank >= kosten then
            r.bank := r.bank - kosten;
            st := jsonb_set(st, array['owned', vi::text], to_jsonb(coalesce((st->'owned'->>vi)::int, 0) + k));
            r.version := r.version + 1;
            select * into w from public.ws_werte(st, r.alle);
          else abgelehnt := abgelehnt || to_jsonb(idx); end if;
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'up' then
        select x.kosten into kosten from public.spiel_aktionen x where x.id = op->>'id';
        if kosten is not null and r.bank >= kosten and not (coalesce(st->'ups', '[]'::jsonb) ? (op->>'id')) then
          r.bank := r.bank - kosten;
          st := jsonb_set(st, '{ups}', coalesce(st->'ups', '[]'::jsonb) || to_jsonb(op->>'id'));
          r.version := r.version + 1;
          select * into w from public.ws_werte(st, r.alle);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'flags' then
        if (op->>'nacht')::boolean then st := jsonb_set(st, '{nacht}', 'true'); end if;
        if (op->>'frueh')::boolean then st := jsonb_set(st, '{frueh}', 'true'); end if;
        if (op->>'wochenende')::boolean then st := jsonb_set(st, '{wochenende}', 'true'); end if;
      when 'neu' then
        plus := floor(cbrt(r.alle / 1e9))::int - coalesce((st->>'stamm')::int, 0);
        if plus >= 1 then
          r.bank := 0; r.lauf := 0;
          st := st || jsonb_build_object('stamm', coalesce((st->>'stamm')::int, 0) + plus, 'neu', coalesce((st->>'neu')::int, 0) + 1,
            'owned', '[0,0,0,0,0,0,0,0,0,0,0,0]'::jsonb, 'ups', '[]'::jsonb, 'buffs', '[]'::jsonb, 'laufBeginn', t1);
          r.version := r.version + 1;
          select * into w from public.ws_werte(st, r.alle);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'setzen' then
        -- nur bei ausgeschaltetem Schummel-Schutz: der Browser gibt den Stand vor, wie früher
        if not pruefung and r.allein and jsonb_typeof(op->'s') = 'object' then
          b := op->'s';
          r.alle := greatest(0, coalesce((b->>'alle')::float8, r.alle));
          r.lauf := least(r.alle, greatest(0, coalesce((b->>'lauf')::float8, r.lauf)));
          r.bank := least(r.lauf, greatest(0, coalesce((b->>'bank')::float8, r.bank)));
          st := st || jsonb_build_object(
            'owned', (select jsonb_agg(least(100000, greatest(0, floor(coalesce((b->'owned'->>x)::float8, 0))))) from generate_series(0, 11) x),
            'ups', coalesce((select jsonb_agg(a.id) from public.spiel_aktionen a where a.id in (select jsonb_array_elements_text(coalesce(b->'ups', '[]'::jsonb)))), '[]'::jsonb),
            'stamm', greatest(0, floor(coalesce((b->>'stamm')::float8, 0))), 'neu', greatest(0, floor(coalesce((b->>'neu')::float8, 0))),
            'klicks', greatest(0, coalesce((b->>'klicks')::float8, 0)), 'klickSemmeln', greatest(0, coalesce((b->>'klickSemmeln')::float8, 0)),
            'gold', greatest(0, coalesce((b->>'gold')::float8, 0)), 'gefangen', greatest(0, coalesce((b->>'gefangen')::float8, 0)));
          r.version := r.version + 1;
          select * into w from public.ws_werte(st, r.alle);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'loeschen' then
        if r.allein then
          st := public.ws_leer(); r.bank := 0; r.lauf := 0; r.alle := 0;
          r.version := r.version + 1;
          select * into w from public.ws_werte(st, r.alle);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      else
        null;
      end case;
    exception when others then
      abgelehnt := abgelehnt || to_jsonb(idx);
    end;
    idx := idx + 1;
  end loop;

  -- abgelaufene Wirkungen weg, Stempel vergeben
  st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where (x->>'bis')::float8 > t1), '[]'::jsonb));
  b := public.ws_stempel(st, r.alle, w.basis);
  if b <> coalesce(st->'stempel', '[]'::jsonb) then
    st := jsonb_set(st, '{stempel}', b);
    r.version := r.version + 1;
    select * into w from public.ws_werte(st, r.alle);
  end if;
  st := jsonb_set(st, '{rate}', to_jsonb(w.basis));

  update public.staende
     set stand = st, bank = r.bank, lauf = r.lauf, alle = r.alle, version = r.version, zeit = now(),
         name = case when r.allein and p_name ~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then btrim(p_name) else r.name end
   where id = r.id;
  update public.staende_mitglieder
     set name = left(coalesce(nullif(btrim(p_name), ''), '?'), 24), beitrag = staende_mitglieder.beitrag + v_beitrag,
         klick_guthaben = kg, flappy_guthaben = fg, zuletzt = now()
   where stand = r.id and spieler = p_spieler;

  return jsonb_build_object(
    'id', r.id, 'allein', r.allein, 'pruefung', pruefung, 'jetzt', t1,
    'neuladen', (select (e.wert)::text::float8 from public.einstellungen e where e.schluessel = 'neuladen'), 'name', r.name, 'bank', r.bank, 'lauf', r.lauf, 'alle', r.alle, 'version', r.version, 'rate', w.basis,
    'zahlen', jsonb_build_object('klicks', st->'klicks', 'klickSemmeln', st->'klickSemmeln', 'gold', st->'gold', 'gefangen', st->'gefangen'),
    'buffs', st->'buffs', 'regen', st->'regen', 'gold', gold,
    -- was ein Klick gerade wert ist, damit der Browser genauso rechnet
    'klick', (w.klick + w.anteil * w.basis * public.ws_buff(st, 'prod', t1)) * public.ws_buff(st, 'klick', t1),
    'stand', case when r.version <> coalesce(p_version, -1) or jsonb_array_length(abgelehnt) > 0 then st else null end,
    'abgelehnt', abgelehnt,
    'mitglieder', (select coalesce(jsonb_agg(jsonb_build_array(x.name, x.beitrag, x.zuletzt > now() - interval '20 seconds', x.spieler = p_spieler) order by x.beitrag desc), '[]'::jsonb)
                   from public.staende_mitglieder x where x.stand = r.id)
  );
end;
$$;


/* ---------- Konten: mit Benutzername und Passwort auf jedem Gerät weiterspielen ---------- */
-- Das Passwort wird nur als bcrypt-Hash gespeichert. Nach 8 falschen Versuchen in 10 Minuten ist das Konto kurz zu.

create table if not exists public.konten (
  name_klein text primary key,
  name       text not null,
  pw_hash    text not null,
  spieler    uuid not null unique,
  geheim     text not null,
  code       text not null,
  erstellt   timestamptz not null default now()
);
create table if not exists public.konto_versuche (name_klein text not null, zeit timestamptz not null default now());
create index if not exists konto_versuche_name on public.konto_versuche (name_klein, zeit);
alter table public.konten enable row level security;
alter table public.konto_versuche enable row level security;
revoke all on public.konten, public.konto_versuche from anon, authenticated;

-- Konto für den eigenen Stand anlegen (man muss Mitglied des Stands sein)
create or replace function public.konto_anlegen(p_name text, p_passwort text, p_spieler uuid, p_geheim text, p_code text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  n text := btrim(coalesce(p_name, ''));
begin
  if n !~ '^[A-Za-z0-9._-]{3,24}$' then return 'name_ungueltig'; end if;
  if p_passwort is null or char_length(p_passwort) < 6 or char_length(p_passwort) > 72 then return 'passwort_kurz'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return 'gesperrt'; end if;
  if not exists (select 1 from public.staende g join public.staende_mitglieder x on x.stand = g.id
                 where g.allein and g.code_hash = encode(digest(coalesce(p_code, ''), 'sha256'), 'hex')
                   and x.spieler = p_spieler and x.geheim_hash = encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex')) then
    return 'kein_stand';
  end if;
  if exists (select 1 from public.konten where spieler = p_spieler) then return 'hat_schon'; end if;
  insert into public.konten (name_klein, name, pw_hash, spieler, geheim, code)
    values (lower(n), n, crypt(p_passwort, gen_salt('bf', 8)), p_spieler, p_geheim, p_code)
    on conflict (name_klein) do nothing;
  if not found then return 'vergeben'; end if;
  return 'ok';
end;
$$;

-- Anmelden: gibt Spieler-ID, Geheimnis und Code des Stands zurück
create or replace function public.konto_login(p_name text, p_passwort text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  k public.konten%rowtype;
  nk text := lower(btrim(coalesce(p_name, '')));
begin
  if (select count(*) from public.konto_versuche where name_klein = nk and zeit > now() - interval '10 minutes') >= 8 then
    return jsonb_build_object('fehler', 'zu_oft');
  end if;
  select * into k from public.konten where name_klein = nk;
  if not found or k.pw_hash <> crypt(coalesce(p_passwort, ''), k.pw_hash) then
    insert into public.konto_versuche (name_klein) values (nk);
    delete from public.konto_versuche where zeit < now() - interval '1 day';
    return jsonb_build_object('fehler', 'falsch');
  end if;
  if exists (select 1 from public.gesperrt where spieler = k.spieler) then return jsonb_build_object('fehler', 'gesperrt'); end if;
  return jsonb_build_object('name', k.name, 'spieler', k.spieler, 'geheim', k.geheim, 'code', k.code);
end;
$$;

-- Wenn ein angemeldetes Gerät mit einem anderen Code verbindet, merkt sich das Konto den neuen Stand
create or replace function public.konto_code(p_spieler uuid, p_geheim text, p_code text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  update public.konten k set code = p_code
   where k.spieler = p_spieler and k.geheim = p_geheim and p_code ~ '^[A-Z0-9]{6}$'
     and exists (select 1 from public.staende g where g.allein and g.code_hash = encode(digest(p_code, 'sha256'), 'hex'));
$$;

-- Passwort ändern
create or replace function public.konto_passwort(p_spieler uuid, p_geheim text, p_alt text, p_neu text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  k public.konten%rowtype;
begin
  select * into k from public.konten where spieler = p_spieler and geheim = p_geheim;
  if not found then return 'kein_konto'; end if;
  if k.pw_hash <> crypt(coalesce(p_alt, ''), k.pw_hash) then return 'falsch'; end if;
  if p_neu is null or char_length(p_neu) < 6 or char_length(p_neu) > 72 then return 'passwort_kurz'; end if;
  update public.konten set pw_hash = crypt(p_neu, gen_salt('bf', 8)) where spieler = p_spieler;
  return 'ok';
end;
$$;

revoke all on function public.konto_anlegen(text, text, uuid, text, text), public.konto_login(text, text), public.konto_code(uuid, text, text), public.konto_passwort(uuid, text, text, text) from public;
grant execute on function public.konto_anlegen(text, text, uuid, text, text), public.konto_login(text, text), public.konto_code(uuid, text, text), public.konto_passwort(uuid, text, text, text) to anon, authenticated;
