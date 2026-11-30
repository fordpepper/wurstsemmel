-- Update für den Wurstsemmel-Clicker: Spielzeit wird am Server gezählt (pro Stand, also übers Konto auf allen
-- Geräten), schnelles Klicken bringt mehr (Tempo bis ×2,5), Feedback aus dem Spiel, in Gruppen kann man
-- eigene Semmeln einzahlen (nur wenn man will), und ein Stand mit Konto lässt keine fremden Geräte herein.
-- Für Projekte, in denen supabase-server.sql und supabase-update-2.sql schon gelaufen sind.
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.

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
    -- ein eigener Stand mit Konto lässt keine fremden Geräte mehr herein: nur übers Konto anmelden
    if r.allein and exists (select 1 from public.konten k join public.staende_mitglieder x on x.spieler = k.spieler where x.stand = r.id) then
      raise exception 'Geschuetzt';
    end if;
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
        -- Tempo: je schneller hintereinander geklickt wird, desto mehr bringt ein Klick (bis ×2,5 ab 12 Klicks pro Sekunde).
        -- d = Dauer der Klickfolge in Sekunden; schneller als 20 pro Sekunde zählt nicht.
        if op->>'t' = 'klick' and n >= 3 then
          zz := n / greatest(coalesce((op->>'d')::float8, n), n / 20.0, 0.05);
          wert := wert * (1 + 1.5 * least(zz, 12) / 12);
        end if;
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
      when 'zeit' then
        -- Spielzeit: höchstens so viel, wie seit der letzten Meldung dieses Geräts vergangen ist
        n := least(greatest(0, coalesce((op->>'n')::float8, 0)), sek + 5);
        st := jsonb_set(st, '{spielzeit}', to_jsonb(coalesce((st->>'spielzeit')::float8, 0) + n));
      when 'zeitAlt' then
        -- einmalig: was ein Gerät vor dem Update gezählt hat, höchstens so lange, wie es den Stand gibt
        if not coalesce((st->>'zeitAlt')::boolean, false) then
          n := least(greatest(0, coalesce((op->>'n')::float8, 0)), greatest(0, (t1 - coalesce((st->>'beginn')::float8, t1)) / 1000));
          st := st || jsonb_build_object('spielzeit', coalesce((st->>'spielzeit')::float8, 0) + n, 'zeitAlt', true);
        end if;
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
    'zahlen', jsonb_build_object('klicks', st->'klicks', 'klickSemmeln', st->'klickSemmeln', 'gold', st->'gold', 'gefangen', st->'gefangen', 'spielzeit', coalesce(st->'spielzeit', '0'::jsonb)),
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


/* ---------- Feedback ---------- */
-- Rückmeldungen aus dem Spiel; lesen und erledigen kann sie nur ein Admin. Höchstens eine pro Minute und Gerät.

create table if not exists public.feedback (
  id      bigserial primary key,
  spieler uuid not null,
  name    text not null,
  text    text not null,
  info    text not null default '',
  zeit    timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create or replace function public.feedback_senden(p_spieler uuid, p_name text, p_text text, p_info text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  t text := btrim(coalesce(p_text, ''));
begin
  if char_length(t) < 3 then return 'leer'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return 'gesperrt'; end if;
  if exists (select 1 from public.feedback where spieler = p_spieler and zeit > now() - interval '1 minute') then return 'zu_schnell'; end if;
  if (select count(*) from public.feedback where zeit > now() - interval '1 hour') > 200 then return 'zu_schnell'; end if;
  insert into public.feedback (spieler, name, text, info)
    values (p_spieler, left(coalesce(nullif(btrim(p_name), ''), '?'), 24), left(t, 2000), left(coalesce(p_info, ''), 300));
  return 'ok';
end;
$$;

create or replace function public.admin_feedback(p_id uuid, p_geheim text, p_erledigt bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  if p_erledigt is not null then delete from public.feedback where id = p_erledigt; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'text', f.text, 'info', f.info,
            'zeit', floor(extract(epoch from f.zeit) * 1000)) order by f.id desc), '[]'::jsonb)
          from (select * from public.feedback order by id desc limit 200) f);
end;
$$;

revoke all on function public.feedback_senden(uuid, text, text, text), public.admin_feedback(uuid, text, bigint) from public;
grant execute on function public.feedback_senden(uuid, text, text, text), public.admin_feedback(uuid, text, bigint) to anon, authenticated;

/* ---------- Gruppen: eigene Semmeln mitbringen ---------- */
-- Verschiebt einen Teil der Semmeln vom eigenen Stand in die Gruppe, nur wenn man es selbst will (beide müssen dem Spieler gehören). Gezählt wird das
-- nicht als neu gemacht (die Bestenliste ändert sich nicht), aber alle in der Gruppe können es ausgeben.
drop function if exists public.gruppe_einzahlen(text, text, uuid, text, text);
create or replace function public.gruppe_einzahlen(p_von text, p_nach text, p_spieler uuid, p_geheim text, p_name text, p_anteil double precision)
returns double precision
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  von public.staende%rowtype;
  nach public.staende%rowtype;
  betrag double precision;
begin
  -- eigenen Stand erst auf heute rechnen (Produktion seit der letzten Meldung)
  if public.stand_tun(p_von, p_spieler, p_geheim, p_name, '[]'::jsonb, -1) is null then return 0; end if;
  select * into von from public.staende where code_hash = encode(digest(coalesce(p_von, ''), 'sha256'), 'hex') for update;
  select * into nach from public.staende where code_hash = encode(digest(coalesce(p_nach, ''), 'sha256'), 'hex') for update;
  if von.id is null or nach.id is null or not von.allein or nach.allein then return 0; end if;
  if not exists (select 1 from public.staende_mitglieder where stand = von.id and spieler = p_spieler and geheim_hash = h)
     or not exists (select 1 from public.staende_mitglieder where stand = nach.id and spieler = p_spieler and geheim_hash = h) then
    raise exception 'Kein Mitglied';
  end if;
  -- nur so viel, wie man selbst einzahlen will (Anteil zwischen 0 und 1)
  betrag := greatest(0, von.bank) * least(1, greatest(0, coalesce(p_anteil, 0)));
  update public.staende set bank = bank - betrag where id = von.id;
  update public.staende set bank = bank + betrag, lauf = lauf + betrag where id = nach.id;
  update public.staende_mitglieder set beitrag = beitrag + betrag where stand = nach.id and spieler = p_spieler;
  return betrag;
end;
$$;
revoke all on function public.gruppe_einzahlen(text, text, uuid, text, text, double precision) from public;
grant execute on function public.gruppe_einzahlen(text, text, uuid, text, text, double precision) to anon, authenticated;
