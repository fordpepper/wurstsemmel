-- Wurstsemmel: alles, was der Server braucht, in einer Datei.
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen,
-- auch über eine bestehende Datenbank: Spielstände, Konten, Chat und Schilder bleiben erhalten.
--
-- Der Browser schickt nur noch, was passiert ist (so oft geklickt, das gekauft, Goldenes Gurkerl erwischt …).
-- Der Server rechnet selbst: Produktion, Wert eines Klicks, Preise, Gurkerl-Wirkung und Stempel.
-- Klicks sind auf 20 pro Sekunde begrenzt, Goldene Gurkerl auf eines alle 25 Sekunden.
-- Gruppen: mehrere Leute mit eigenem Namen spielen an demselben Stand.
-- Die Bestenliste zeigt nur noch Stände, die der Server gerechnet hat.

create extension if not exists pgcrypto with schema extensions;

/* ---------- Grundlage: alte Bestenliste (für Admins und den Umzug alter Spielstände) ---------- */

create table if not exists public.bestenliste (
  id            uuid primary key,
  geheim_hash   text not null,
  name          text not null check (char_length(name) between 2 and 24),
  semmeln       double precision not null default 0 check (semmeln >= 0),
  pro_sekunde   double precision not null default 0 check (pro_sekunde >= 0),
  erstellt      timestamptz not null default now(),
  aktualisiert  timestamptz not null default now()
);
alter table public.bestenliste enable row level security;
revoke all on public.bestenliste from anon, authenticated;

create table if not exists public.admins (id uuid primary key references public.bestenliste (id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
insert into public.admins (id) select id from public.bestenliste where id = 'c81560ff-ba95-4a39-9577-711595c124a1' on conflict do nothing;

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
revoke all on function public.ist_admin(uuid, text) from public;
grant execute on function public.ist_admin(uuid, text) to anon, authenticated;

-- nicht mehr gebraucht: Melden und Sync von früher, ein Schild pro Art
drop function if exists public.punkte_melden(uuid, text, text, double precision, double precision);
drop function if exists public.stand_speichern(text, jsonb, double precision, boolean);
drop function if exists public.stand_laden(text);
drop function if exists public.marke_setzen(uuid, text, text);
drop function if exists public.admin_marke_weg(uuid, text, uuid, bigint, boolean);

/* ---------- Spieldaten (aus game.js) ---------- */

create table if not exists public.spiel_produzenten (i integer primary key, id text not null, kosten double precision not null, rate double precision not null);
create table if not exists public.spiel_aktionen (id text primary key, kosten double precision not null, art text not null, p integer, mal double precision, anteil double precision, oefter double precision, laenger double precision);
create table if not exists public.spiel_stempel (id text primary key, art text not null, wert double precision not null default 0, p integer);
-- Stammtisch (baum.js): eltern müssen alle schon freigeschaltet sein; kosten in Stammkunden
create table if not exists public.spiel_baum (id text primary key, eltern text[] not null, kosten double precision not null, wirkung jsonb not null);
-- Booster zum Ausrüsten (booster.js): wirken wie Stammtisch-Verbesserungen, selten steuert die Rubbellos-Wahrscheinlichkeit (kleiner = häufiger)
create table if not exists public.spiel_booster (id text primary key, wirkung jsonb not null, selten integer not null default 1);
alter table public.spiel_baum enable row level security;
revoke all on public.spiel_baum from anon, authenticated;
alter table public.spiel_produzenten enable row level security;
alter table public.spiel_aktionen enable row level security;
alter table public.spiel_stempel enable row level security;
alter table public.spiel_booster enable row level security;
revoke all on public.spiel_produzenten, public.spiel_aktionen, public.spiel_stempel, public.spiel_booster from anon, authenticated;

truncate public.spiel_produzenten, public.spiel_aktionen, public.spiel_stempel, public.spiel_baum, public.spiel_booster;
insert into public.spiel_produzenten values (0, 'lehrbub', 15.0, 0.1), (1, 'oma', 100.0, 1.0), (2, 'maschine', 1100.0, 8.0), (3, 'greissler', 12000.0, 47.0), (4, 'wuerstelstand', 130000.0, 260.0), (5, 'fleischhauer', 1400000.0, 1400.0), (6, 'fabrik', 20000000.0, 7800.0), (7, 'pipeline', 330000000.0, 44000.0), (8, 'express', 5100000000.0, 260000.0), (9, 'raumstation', 75000000000.0, 1600000.0), (10, 'zeitmaschine', 1000000000000.0, 10000000.0), (11, 'universum', 14000000000000.0, 65000000.0), (12, 'ki', 200000000000000.0, 430000000.0), (13, 'loch', 3000000000000000.0, 2900000000.0), (14, 'urknall', 45000000000000000.0, 21000000000.0), (15, 'dyson', 660000000000000000.0, 150000000000.0), (16, 'galaxie', 10000000000000000000.0, 1100000000000.0), (17, 'nebel', 150000000000000000000.0, 7800000000000.0), (18, 'quasar', 2.3e+21, 56000000000000.0), (19, 'ende', 3.5e+22, 400000000000000.0);
insert into public.spiel_aktionen values
  ('lehrbub-0', 150.0, 'prod', 0, null, null, null, null),
  ('lehrbub-1', 750.0, 'prod', 0, null, null, null, null),
  ('lehrbub-2', 7500.0, 'prod', 0, null, null, null, null),
  ('lehrbub-3', 750000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-4', 75000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-5', 7500000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-6', 750000000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-7', 75000000000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-8', 7500000000000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-9', 750000000000000000.0, 'prod', 0, null, null, null, null),
  ('lehrbub-10', 75000000000000000000.0, 'prod', 0, null, null, null, null),
  ('oma-0', 1000.0, 'prod', 1, null, null, null, null),
  ('oma-1', 5000.0, 'prod', 1, null, null, null, null),
  ('oma-2', 50000.0, 'prod', 1, null, null, null, null),
  ('oma-3', 5000000.0, 'prod', 1, null, null, null, null),
  ('oma-4', 500000000.0, 'prod', 1, null, null, null, null),
  ('oma-5', 50000000000.0, 'prod', 1, null, null, null, null),
  ('oma-6', 5000000000000.0, 'prod', 1, null, null, null, null),
  ('oma-7', 500000000000000.0, 'prod', 1, null, null, null, null),
  ('oma-8', 50000000000000000.0, 'prod', 1, null, null, null, null),
  ('oma-9', 5000000000000000000.0, 'prod', 1, null, null, null, null),
  ('oma-10', 500000000000000000000.0, 'prod', 1, null, null, null, null),
  ('maschine-0', 11000.0, 'prod', 2, null, null, null, null),
  ('maschine-1', 55000.0, 'prod', 2, null, null, null, null),
  ('maschine-2', 550000.0, 'prod', 2, null, null, null, null),
  ('maschine-3', 55000000.0, 'prod', 2, null, null, null, null),
  ('maschine-4', 5500000000.0, 'prod', 2, null, null, null, null),
  ('maschine-5', 550000000000.0, 'prod', 2, null, null, null, null),
  ('maschine-6', 55000000000000.0, 'prod', 2, null, null, null, null),
  ('maschine-7', 5500000000000000.0, 'prod', 2, null, null, null, null),
  ('maschine-8', 550000000000000000.0, 'prod', 2, null, null, null, null),
  ('maschine-9', 55000000000000000000.0, 'prod', 2, null, null, null, null),
  ('maschine-10', 5.5e+21, 'prod', 2, null, null, null, null),
  ('greissler-0', 120000.0, 'prod', 3, null, null, null, null),
  ('greissler-1', 600000.0, 'prod', 3, null, null, null, null),
  ('greissler-2', 6000000.0, 'prod', 3, null, null, null, null),
  ('greissler-3', 600000000.0, 'prod', 3, null, null, null, null),
  ('greissler-4', 60000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-5', 6000000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-6', 600000000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-7', 60000000000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-8', 6000000000000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-9', 600000000000000000000.0, 'prod', 3, null, null, null, null),
  ('greissler-10', 6e+22, 'prod', 3, null, null, null, null),
  ('wuerstelstand-0', 1300000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-1', 6500000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-2', 65000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-3', 6500000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-4', 650000000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-5', 65000000000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-6', 6500000000000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-7', 650000000000000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-8', 65000000000000000000.0, 'prod', 4, null, null, null, null),
  ('wuerstelstand-9', 6.5e+21, 'prod', 4, null, null, null, null),
  ('wuerstelstand-10', 6.5e+23, 'prod', 4, null, null, null, null),
  ('fleischhauer-0', 14000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-1', 70000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-2', 700000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-3', 70000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-4', 7000000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-5', 700000000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-6', 70000000000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-7', 7000000000000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-8', 700000000000000000000.0, 'prod', 5, null, null, null, null),
  ('fleischhauer-9', 7e+22, 'prod', 5, null, null, null, null),
  ('fleischhauer-10', 7e+24, 'prod', 5, null, null, null, null),
  ('fabrik-0', 200000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-1', 1000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-2', 10000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-3', 1000000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-4', 100000000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-5', 10000000000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-6', 1000000000000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-7', 100000000000000000000.0, 'prod', 6, null, null, null, null),
  ('fabrik-8', 1e+22, 'prod', 6, null, null, null, null),
  ('fabrik-9', 1e+24, 'prod', 6, null, null, null, null),
  ('fabrik-10', 1e+26, 'prod', 6, null, null, null, null),
  ('pipeline-0', 3300000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-1', 16500000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-2', 165000000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-3', 16500000000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-4', 1650000000000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-5', 165000000000000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-6', 16500000000000000000.0, 'prod', 7, null, null, null, null),
  ('pipeline-7', 1.65e+21, 'prod', 7, null, null, null, null),
  ('pipeline-8', 1.65e+23, 'prod', 7, null, null, null, null),
  ('pipeline-9', 1.65e+25, 'prod', 7, null, null, null, null),
  ('pipeline-10', 1.65e+27, 'prod', 7, null, null, null, null),
  ('express-0', 51000000000.0, 'prod', 8, null, null, null, null),
  ('express-1', 255000000000.0, 'prod', 8, null, null, null, null),
  ('express-2', 2550000000000.0, 'prod', 8, null, null, null, null),
  ('express-3', 255000000000000.0, 'prod', 8, null, null, null, null),
  ('express-4', 25500000000000000.0, 'prod', 8, null, null, null, null),
  ('express-5', 2550000000000000000.0, 'prod', 8, null, null, null, null),
  ('express-6', 255000000000000000000.0, 'prod', 8, null, null, null, null),
  ('express-7', 2.55e+22, 'prod', 8, null, null, null, null),
  ('express-8', 2.55e+24, 'prod', 8, null, null, null, null),
  ('express-9', 2.55e+26, 'prod', 8, null, null, null, null),
  ('express-10', 2.55e+28, 'prod', 8, null, null, null, null),
  ('raumstation-0', 750000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-1', 3750000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-2', 37500000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-3', 3750000000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-4', 375000000000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-5', 37500000000000000000.0, 'prod', 9, null, null, null, null),
  ('raumstation-6', 3.75e+21, 'prod', 9, null, null, null, null),
  ('raumstation-7', 3.75e+23, 'prod', 9, null, null, null, null),
  ('raumstation-8', 3.75e+25, 'prod', 9, null, null, null, null),
  ('raumstation-9', 3.75e+27, 'prod', 9, null, null, null, null),
  ('raumstation-10', 3.75e+29, 'prod', 9, null, null, null, null),
  ('zeitmaschine-0', 10000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-1', 50000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-2', 500000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-3', 50000000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-4', 5000000000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-5', 500000000000000000000.0, 'prod', 10, null, null, null, null),
  ('zeitmaschine-6', 5e+22, 'prod', 10, null, null, null, null),
  ('zeitmaschine-7', 5e+24, 'prod', 10, null, null, null, null),
  ('zeitmaschine-8', 5e+26, 'prod', 10, null, null, null, null),
  ('zeitmaschine-9', 5e+28, 'prod', 10, null, null, null, null),
  ('zeitmaschine-10', 5e+30, 'prod', 10, null, null, null, null),
  ('universum-0', 140000000000000.0, 'prod', 11, null, null, null, null),
  ('universum-1', 700000000000000.0, 'prod', 11, null, null, null, null),
  ('universum-2', 7000000000000000.0, 'prod', 11, null, null, null, null),
  ('universum-3', 700000000000000000.0, 'prod', 11, null, null, null, null),
  ('universum-4', 70000000000000000000.0, 'prod', 11, null, null, null, null),
  ('universum-5', 7e+21, 'prod', 11, null, null, null, null),
  ('universum-6', 7e+23, 'prod', 11, null, null, null, null),
  ('universum-7', 7e+25, 'prod', 11, null, null, null, null),
  ('universum-8', 7e+27, 'prod', 11, null, null, null, null),
  ('universum-9', 7e+29, 'prod', 11, null, null, null, null),
  ('universum-10', 7e+31, 'prod', 11, null, null, null, null),
  ('ki-0', 2000000000000000.0, 'prod', 12, null, null, null, null),
  ('ki-1', 10000000000000000.0, 'prod', 12, null, null, null, null),
  ('ki-2', 100000000000000000.0, 'prod', 12, null, null, null, null),
  ('ki-3', 10000000000000000000.0, 'prod', 12, null, null, null, null),
  ('ki-4', 1e+21, 'prod', 12, null, null, null, null),
  ('ki-5', 1e+23, 'prod', 12, null, null, null, null),
  ('ki-6', 1e+25, 'prod', 12, null, null, null, null),
  ('ki-7', 1e+27, 'prod', 12, null, null, null, null),
  ('ki-8', 1e+29, 'prod', 12, null, null, null, null),
  ('ki-9', 1e+31, 'prod', 12, null, null, null, null),
  ('ki-10', 1e+33, 'prod', 12, null, null, null, null),
  ('loch-0', 30000000000000000.0, 'prod', 13, null, null, null, null),
  ('loch-1', 150000000000000000.0, 'prod', 13, null, null, null, null),
  ('loch-2', 1500000000000000000.0, 'prod', 13, null, null, null, null),
  ('loch-3', 150000000000000000000.0, 'prod', 13, null, null, null, null),
  ('loch-4', 1.5e+22, 'prod', 13, null, null, null, null),
  ('loch-5', 1.5e+24, 'prod', 13, null, null, null, null),
  ('loch-6', 1.5e+26, 'prod', 13, null, null, null, null),
  ('loch-7', 1.5e+28, 'prod', 13, null, null, null, null),
  ('loch-8', 1.5e+30, 'prod', 13, null, null, null, null),
  ('loch-9', 1.5e+32, 'prod', 13, null, null, null, null),
  ('loch-10', 1.5e+34, 'prod', 13, null, null, null, null),
  ('urknall-0', 450000000000000000.0, 'prod', 14, null, null, null, null),
  ('urknall-1', 2250000000000000000.0, 'prod', 14, null, null, null, null),
  ('urknall-2', 22500000000000000000.0, 'prod', 14, null, null, null, null),
  ('urknall-3', 2.25e+21, 'prod', 14, null, null, null, null),
  ('urknall-4', 2.25e+23, 'prod', 14, null, null, null, null),
  ('urknall-5', 2.25e+25, 'prod', 14, null, null, null, null),
  ('urknall-6', 2.25e+27, 'prod', 14, null, null, null, null),
  ('urknall-7', 2.25e+29, 'prod', 14, null, null, null, null),
  ('urknall-8', 2.25e+31, 'prod', 14, null, null, null, null),
  ('urknall-9', 2.25e+33, 'prod', 14, null, null, null, null),
  ('urknall-10', 2.25e+35, 'prod', 14, null, null, null, null),
  ('dyson-0', 6600000000000000000.0, 'prod', 15, null, null, null, null),
  ('dyson-1', 33000000000000000000.0, 'prod', 15, null, null, null, null),
  ('dyson-2', 330000000000000000000.0, 'prod', 15, null, null, null, null),
  ('dyson-3', 3.3e+22, 'prod', 15, null, null, null, null),
  ('dyson-4', 3.3e+24, 'prod', 15, null, null, null, null),
  ('dyson-5', 3.3e+26, 'prod', 15, null, null, null, null),
  ('dyson-6', 3.3e+28, 'prod', 15, null, null, null, null),
  ('dyson-7', 3.3e+30, 'prod', 15, null, null, null, null),
  ('dyson-8', 3.3e+32, 'prod', 15, null, null, null, null),
  ('dyson-9', 3.3e+34, 'prod', 15, null, null, null, null),
  ('dyson-10', 3.3e+36, 'prod', 15, null, null, null, null),
  ('galaxie-0', 100000000000000000000.0, 'prod', 16, null, null, null, null),
  ('galaxie-1', 500000000000000000000.0, 'prod', 16, null, null, null, null),
  ('galaxie-2', 5e+21, 'prod', 16, null, null, null, null),
  ('galaxie-3', 5e+23, 'prod', 16, null, null, null, null),
  ('galaxie-4', 5e+25, 'prod', 16, null, null, null, null),
  ('galaxie-5', 5e+27, 'prod', 16, null, null, null, null),
  ('galaxie-6', 5e+29, 'prod', 16, null, null, null, null),
  ('galaxie-7', 5e+31, 'prod', 16, null, null, null, null),
  ('galaxie-8', 5e+33, 'prod', 16, null, null, null, null),
  ('galaxie-9', 5e+35, 'prod', 16, null, null, null, null),
  ('galaxie-10', 5e+37, 'prod', 16, null, null, null, null),
  ('nebel-0', 1.5e+21, 'prod', 17, null, null, null, null),
  ('nebel-1', 7.5e+21, 'prod', 17, null, null, null, null),
  ('nebel-2', 7.5e+22, 'prod', 17, null, null, null, null),
  ('nebel-3', 7.5e+24, 'prod', 17, null, null, null, null),
  ('nebel-4', 7.5e+26, 'prod', 17, null, null, null, null),
  ('nebel-5', 7.5e+28, 'prod', 17, null, null, null, null),
  ('nebel-6', 7.5e+30, 'prod', 17, null, null, null, null),
  ('nebel-7', 7.5e+32, 'prod', 17, null, null, null, null),
  ('nebel-8', 7.5e+34, 'prod', 17, null, null, null, null),
  ('nebel-9', 7.5e+36, 'prod', 17, null, null, null, null),
  ('nebel-10', 7.5e+38, 'prod', 17, null, null, null, null),
  ('quasar-0', 2.3e+22, 'prod', 18, null, null, null, null),
  ('quasar-1', 1.15e+23, 'prod', 18, null, null, null, null),
  ('quasar-2', 1.15e+24, 'prod', 18, null, null, null, null),
  ('quasar-3', 1.15e+26, 'prod', 18, null, null, null, null),
  ('quasar-4', 1.15e+28, 'prod', 18, null, null, null, null),
  ('quasar-5', 1.15e+30, 'prod', 18, null, null, null, null),
  ('quasar-6', 1.15e+32, 'prod', 18, null, null, null, null),
  ('quasar-7', 1.15e+34, 'prod', 18, null, null, null, null),
  ('quasar-8', 1.15e+36, 'prod', 18, null, null, null, null),
  ('quasar-9', 1.15e+38, 'prod', 18, null, null, null, null),
  ('quasar-10', 1.15e+40, 'prod', 18, null, null, null, null),
  ('ende-0', 3.5e+23, 'prod', 19, null, null, null, null),
  ('ende-1', 1.75e+24, 'prod', 19, null, null, null, null),
  ('ende-2', 1.7500000000000002e+25, 'prod', 19, null, null, null, null),
  ('ende-3', 1.75e+27, 'prod', 19, null, null, null, null),
  ('ende-4', 1.7500000000000002e+29, 'prod', 19, null, null, null, null),
  ('ende-5', 1.75e+31, 'prod', 19, null, null, null, null),
  ('ende-6', 1.75e+33, 'prod', 19, null, null, null, null),
  ('ende-7', 1.75e+35, 'prod', 19, null, null, null, null),
  ('ende-8', 1.75e+37, 'prod', 19, null, null, null, null),
  ('ende-9', 1.75e+39, 'prod', 19, null, null, null, null),
  ('ende-10', 1.75e+41, 'prod', 19, null, null, null, null),
  ('messer', 100.0, 'klick', null, 2.0, null, null, null),
  ('gurkerl', 600.0, 'klick', null, 2.0, null, null, null),
  ('senf', 9000.0, 'klick', null, 2.0, null, null, null),
  ('extrawurst', 60000.0, 'klick', null, 2.0, null, null, null),
  ('pfefferoni', 150000.0, 'klick', null, null, 0.02, null, null),
  ('kren', 20000000.0, 'klick', null, null, 0.02, null, null),
  ('kaese', 3000000000.0, 'klick', null, null, 0.02, null, null),
  ('zwiebel', 500000000000.0, 'klick', null, null, 0.02, null, null),
  ('kernoel', 80000000000000.0, 'klick', null, null, 0.02, null, null),
  ('steirerkas', 100000000000000000.0, 'klick', null, null, 0.02, null, null),
  ('liptauer', 1e+21, 'klick', null, null, 0.01, null, null),
  ('schnittlauch', 1e+26, 'klick', null, null, 0.01, null, null),
  ('trueffel', 1e+32, 'klick', null, null, 0.01, null, null),
  ('hauptplatz', 5000.0, 'alle', null, 1.1, null, null, null),
  ('sackerl', 50000.0, 'alle', null, 1.1, null, null, null),
  ('stammtisch', 5000000.0, 'alle', null, 1.1, null, null, null),
  ('radio', 500000000.0, 'alle', null, 1.15, null, null, null),
  ('schlossberg', 5000000000.0, 'alle', null, 1.15, null, null, null),
  ('filialen', 50000000000.0, 'alle', null, 1.2, null, null, null),
  ('bayern', 5000000000000.0, 'alle', null, 1.25, null, null, null),
  ('kulturerbe', 500000000000000.0, 'alle', null, 1.3, null, null, null),
  ('mond', 50000000000000000.0, 'alle', null, 1.35, null, null, null),
  ('waehrung', 5000000000000000000.0, 'alle', null, 1.4, null, null, null),
  ('opernball', 500000000000000000000.0, 'alle', null, 1.4, null, null, null),
  ('nobelpreis', 5e+22, 'alle', null, 1.45, null, null, null),
  ('mars', 5e+24, 'alle', null, 1.5, null, null, null),
  ('feiertag', 5e+27, 'alle', null, 1.5, null, null, null),
  ('milchstrasse', 5e+30, 'alle', null, 1.6, null, null, null),
  ('naturgesetz', 5e+34, 'alle', null, 1.6, null, null, null),
  ('zeitlinien', 5e+39, 'alle', null, 1.7, null, null, null),
  ('allesemmel', 5e+45, 'alle', null, 1.8, null, null, null),
  ('glas', 777777.0, 'gold', null, null, null, 0.85, null),
  ('fass', 7770000000.0, 'gold', null, null, null, null, 1.5),
  ('gurkerlfeld', 77700000000000.0, 'gold', null, null, null, 0.85, null),
  ('essig', 777000000000000000.0, 'gold', null, null, null, null, 1.3),
  ('aspik', 7.77e+25, 'gold', null, null, null, null, 1.2);
insert into public.spiel_stempel values
  ('erste', 'alle', 1.0, null),
  ('hundert', 'alle', 100.0, null),
  ('tausend', 'alle', 1000.0, null),
  ('zehntausend', 'alle', 10000.0, null),
  ('hunderttausend', 'alle', 100000.0, null),
  ('million', 'alle', 1000000.0, null),
  ('hundertmio', 'alle', 100000000.0, null),
  ('milliarde', 'alle', 1000000000.0, null),
  ('billion', 'alle', 1000000000000.0, null),
  ('billiarde', 'alle', 1000000000000000.0, null),
  ('trillion', 'alle', 1000000000000000000.0, null),
  ('quadrillion', 'alle', 1e+24, null),
  ('quintillion', 'alle', 1e+30, null),
  ('sextillion', 'alle', 1e+36, null),
  ('septillion', 'alle', 1e+42, null),
  ('oktillion', 'alle', 1e+48, null),
  ('nonillion', 'alle', 1e+54, null),
  ('dezillion', 'alle', 1e+60, null),
  ('finger', 'klicks', 100.0, null),
  ('sehne', 'klicks', 1000.0, null),
  ('weltmeister', 'klicks', 10000.0, null),
  ('klickgott', 'klicks', 100000.0, null),
  ('klickmio', 'klickSemmeln', 1000000.0, null),
  ('zehn', 'basis', 10.0, null),
  ('tausendps', 'basis', 1000.0, null),
  ('millionps', 'basis', 1000000.0, null),
  ('milliardeps', 'basis', 1000000000.0, null),
  ('billionps', 'basis', 1000000000000.0, null),
  ('billiardeps', 'basis', 1000000000000000.0, null),
  ('trillionps', 'basis', 1000000000000000000.0, null),
  ('trilliardeps', 'basis', 1e+21, null),
  ('quadrillionps', 'basis', 1e+24, null),
  ('quintillionps', 'basis', 1e+30, null),
  ('sortiment', 'sortiment', 0.0, null),
  ('gross', 'gesamt', 100.0, null),
  ('konzern', 'gesamt', 500.0, null),
  ('imperium', 'gesamt', 1000.0, null),
  ('multikonzern', 'gesamt', 2500.0, null),
  ('weltmacht', 'gesamt', 5000.0, null),
  ('galaxis', 'gesamt', 7500.0, null),
  ('allmacht', 'gesamt', 10000.0, null),
  ('glueck', 'gold', 1.0, null),
  ('jaeger', 'gold', 25.0, null),
  ('gurkerlkoenig', 'gold', 100.0, null),
  ('gurkerlgott', 'gold', 500.0, null),
  ('gurkerlall', 'gold', 2000.0, null),
  ('fang', 'gefangen', 50.0, null),
  ('regenmacher', 'gefangen', 500.0, null),
  ('zehnakt', 'ups', 10.0, null),
  ('vierzigakt', 'ups', 40.0, null),
  ('achtzigakt', 'ups', 80.0, null),
  ('hundertzwanzigakt', 'ups', 120.0, null),
  ('zweihundertakt', 'ups', 200.0, null),
  ('neu', 'neu', 1.0, null),
  ('neu5', 'neu', 5.0, null),
  ('neu25', 'neu', 25.0, null),
  ('neu50', 'neu', 50.0, null),
  ('neu100', 'neu', 100.0, null),
  ('baum1', 'baum', 1.0, null),
  ('baum10', 'baum', 10.0, null),
  ('baumalle', 'baum', 35.0, null),
  ('nacht', 'flag', 1.0, null),
  ('frueh', 'flag', 2.0, null),
  ('wochenende', 'flag', 3.0, null),
  ('p-lehrbub-1', 'owned', 1.0, 0),
  ('p-lehrbub-50', 'owned', 50.0, 0),
  ('p-lehrbub-100', 'owned', 100.0, 0),
  ('p-lehrbub-200', 'owned', 200.0, 0),
  ('p-lehrbub-300', 'owned', 300.0, 0),
  ('p-lehrbub-400', 'owned', 400.0, 0),
  ('p-oma-1', 'owned', 1.0, 1),
  ('p-oma-50', 'owned', 50.0, 1),
  ('p-oma-100', 'owned', 100.0, 1),
  ('p-oma-200', 'owned', 200.0, 1),
  ('p-oma-300', 'owned', 300.0, 1),
  ('p-oma-400', 'owned', 400.0, 1),
  ('p-maschine-1', 'owned', 1.0, 2),
  ('p-maschine-50', 'owned', 50.0, 2),
  ('p-maschine-100', 'owned', 100.0, 2),
  ('p-maschine-200', 'owned', 200.0, 2),
  ('p-maschine-300', 'owned', 300.0, 2),
  ('p-maschine-400', 'owned', 400.0, 2),
  ('p-greissler-1', 'owned', 1.0, 3),
  ('p-greissler-50', 'owned', 50.0, 3),
  ('p-greissler-100', 'owned', 100.0, 3),
  ('p-greissler-200', 'owned', 200.0, 3),
  ('p-greissler-300', 'owned', 300.0, 3),
  ('p-greissler-400', 'owned', 400.0, 3),
  ('p-wuerstelstand-1', 'owned', 1.0, 4),
  ('p-wuerstelstand-50', 'owned', 50.0, 4),
  ('p-wuerstelstand-100', 'owned', 100.0, 4),
  ('p-wuerstelstand-200', 'owned', 200.0, 4),
  ('p-wuerstelstand-300', 'owned', 300.0, 4),
  ('p-wuerstelstand-400', 'owned', 400.0, 4),
  ('p-fleischhauer-1', 'owned', 1.0, 5),
  ('p-fleischhauer-50', 'owned', 50.0, 5),
  ('p-fleischhauer-100', 'owned', 100.0, 5),
  ('p-fleischhauer-200', 'owned', 200.0, 5),
  ('p-fleischhauer-300', 'owned', 300.0, 5),
  ('p-fleischhauer-400', 'owned', 400.0, 5),
  ('p-fabrik-1', 'owned', 1.0, 6),
  ('p-fabrik-50', 'owned', 50.0, 6),
  ('p-fabrik-100', 'owned', 100.0, 6),
  ('p-fabrik-200', 'owned', 200.0, 6),
  ('p-fabrik-300', 'owned', 300.0, 6),
  ('p-fabrik-400', 'owned', 400.0, 6),
  ('p-pipeline-1', 'owned', 1.0, 7),
  ('p-pipeline-50', 'owned', 50.0, 7),
  ('p-pipeline-100', 'owned', 100.0, 7),
  ('p-pipeline-200', 'owned', 200.0, 7),
  ('p-pipeline-300', 'owned', 300.0, 7),
  ('p-pipeline-400', 'owned', 400.0, 7),
  ('p-express-1', 'owned', 1.0, 8),
  ('p-express-50', 'owned', 50.0, 8),
  ('p-express-100', 'owned', 100.0, 8),
  ('p-express-200', 'owned', 200.0, 8),
  ('p-express-300', 'owned', 300.0, 8),
  ('p-express-400', 'owned', 400.0, 8),
  ('p-raumstation-1', 'owned', 1.0, 9),
  ('p-raumstation-50', 'owned', 50.0, 9),
  ('p-raumstation-100', 'owned', 100.0, 9),
  ('p-raumstation-200', 'owned', 200.0, 9),
  ('p-raumstation-300', 'owned', 300.0, 9),
  ('p-raumstation-400', 'owned', 400.0, 9),
  ('p-zeitmaschine-1', 'owned', 1.0, 10),
  ('p-zeitmaschine-50', 'owned', 50.0, 10),
  ('p-zeitmaschine-100', 'owned', 100.0, 10),
  ('p-zeitmaschine-200', 'owned', 200.0, 10),
  ('p-zeitmaschine-300', 'owned', 300.0, 10),
  ('p-zeitmaschine-400', 'owned', 400.0, 10),
  ('p-universum-1', 'owned', 1.0, 11),
  ('p-universum-50', 'owned', 50.0, 11),
  ('p-universum-100', 'owned', 100.0, 11),
  ('p-universum-200', 'owned', 200.0, 11),
  ('p-universum-300', 'owned', 300.0, 11),
  ('p-universum-400', 'owned', 400.0, 11),
  ('p-ki-1', 'owned', 1.0, 12),
  ('p-ki-50', 'owned', 50.0, 12),
  ('p-ki-100', 'owned', 100.0, 12),
  ('p-ki-200', 'owned', 200.0, 12),
  ('p-ki-300', 'owned', 300.0, 12),
  ('p-ki-400', 'owned', 400.0, 12),
  ('p-loch-1', 'owned', 1.0, 13),
  ('p-loch-50', 'owned', 50.0, 13),
  ('p-loch-100', 'owned', 100.0, 13),
  ('p-loch-200', 'owned', 200.0, 13),
  ('p-loch-300', 'owned', 300.0, 13),
  ('p-loch-400', 'owned', 400.0, 13),
  ('p-urknall-1', 'owned', 1.0, 14),
  ('p-urknall-50', 'owned', 50.0, 14),
  ('p-urknall-100', 'owned', 100.0, 14),
  ('p-urknall-200', 'owned', 200.0, 14),
  ('p-urknall-300', 'owned', 300.0, 14),
  ('p-urknall-400', 'owned', 400.0, 14),
  ('p-dyson-1', 'owned', 1.0, 15),
  ('p-dyson-50', 'owned', 50.0, 15),
  ('p-dyson-100', 'owned', 100.0, 15),
  ('p-dyson-200', 'owned', 200.0, 15),
  ('p-dyson-300', 'owned', 300.0, 15),
  ('p-dyson-400', 'owned', 400.0, 15),
  ('p-galaxie-1', 'owned', 1.0, 16),
  ('p-galaxie-50', 'owned', 50.0, 16),
  ('p-galaxie-100', 'owned', 100.0, 16),
  ('p-galaxie-200', 'owned', 200.0, 16),
  ('p-galaxie-300', 'owned', 300.0, 16),
  ('p-galaxie-400', 'owned', 400.0, 16),
  ('p-nebel-1', 'owned', 1.0, 17),
  ('p-nebel-50', 'owned', 50.0, 17),
  ('p-nebel-100', 'owned', 100.0, 17),
  ('p-nebel-200', 'owned', 200.0, 17),
  ('p-nebel-300', 'owned', 300.0, 17),
  ('p-nebel-400', 'owned', 400.0, 17),
  ('p-quasar-1', 'owned', 1.0, 18),
  ('p-quasar-50', 'owned', 50.0, 18),
  ('p-quasar-100', 'owned', 100.0, 18),
  ('p-quasar-200', 'owned', 200.0, 18),
  ('p-quasar-300', 'owned', 300.0, 18),
  ('p-quasar-400', 'owned', 400.0, 18),
  ('p-ende-1', 'owned', 1.0, 19),
  ('p-ende-50', 'owned', 50.0, 19),
  ('p-ende-100', 'owned', 100.0, 19),
  ('p-ende-200', 'owned', 200.0, 19),
  ('p-ende-300', 'owned', 300.0, 19),
  ('p-ende-400', 'owned', 400.0, 19);
insert into public.spiel_baum values
  ('stammtisch', array[]::text[], 1e+0, '{"prod":1.05}'::jsonb),
  ('mundpropaganda', array['stammtisch']::text[], 3e+0, '{"neustamm":0.1}'::jsonb),
  ('stammkarte', array['mundpropaganda']::text[], 2.5e+1, '{"stammwert":0.005}'::jsonb),
  ('levelfest', array['stammkarte']::text[], 3e+2, '{"level":0.01}'::jsonb),
  ('grossfamilie', array['levelfest']::text[], 5e+3, '{"neustamm":0.4}'::jsonb),
  ('kultstatus', array['grossfamilie']::text[], 2e+5, '{"stammwert":0.005,"level":0.01}'::jsonb),
  ('legende', array['kultstatus']::text[], 2e+8, '{"neustamm":1}'::jsonb),
  ('sauerteig', array['stammtisch']::text[], 3e+0, '{"prod":1.1}'::jsonb),
  ('zehnerpack', array['sauerteig']::text[], 2e+1, '{"zehner":0.01}'::jsonb),
  ('vollsortiment', array['zehnerpack']::text[], 2.5e+2, '{"sortiment":0.02}'::jsonb),
  ('zehnerdeluxe', array['vollsortiment']::text[], 6e+3, '{"zehner":0.02}'::jsonb),
  ('ewigerofen', array['zehnerdeluxe']::text[], 2e+5, '{"prod":2}'::jsonb),
  ('singularitaet', array['ewigerofen']::text[], 5e+8, '{"prod":3}'::jsonb),
  ('handschuhe', array['stammtisch']::text[], 3e+0, '{"klick":2}'::jsonb),
  ('schnapszahl', array['handschuhe']::text[], 3e+1, '{"schnaps":1}'::jsonb),
  ('kassaklingel', array['schnapszahl']::text[], 4e+2, '{"anteil":0.03}'::jsonb),
  ('akkord', array['kassaklingel']::text[], 8e+3, '{"tempo":1.5}'::jsonb),
  ('fluegel', array['akkord']::text[], 3e+5, '{"flappy":3}'::jsonb),
  ('goldfinger', array['fluegel']::text[], 1e+8, '{"klick":7}'::jsonb),
  ('gurkerlnase', array['stammtisch']::text[], 5e+0, '{"oefter":0.9}'::jsonb),
  ('essigbad', array['gurkerlnase']::text[], 5e+1, '{"laenger":1.25}'::jsonb),
  ('grosserrausch', array['essigbad']::text[], 6e+2, '{"rausch":10}'::jsonb),
  ('trinkgeld', array['grosserrausch']::text[], 1e+4, '{"trinkgeld":3}'::jsonb),
  ('wolkenbruch', array['trinkgeld']::text[], 3e+5, '{"regen":3}'::jsonb),
  ('gurkerlmagnet', array['wolkenbruch']::text[], 2e+8, '{"oefter":0.8}'::jsonb),
  ('grosshaendler', array['stammtisch']::text[], 1e+1, '{"rabatt":0.05}'::jsonb),
  ('startkapital', array['grosshaendler']::text[], 1e+2, '{"start":10}'::jsonb),
  ('stempelsammler', array['startkapital']::text[], 1.5e+3, '{"stempel":0.01}'::jsonb),
  ('kosmisch', array['stempelsammler']::text[], 5e+4, '{"spaet":5}'::jsonb),
  ('multiversum', array['kosmisch']::text[], 1e+7, '{"baumzahl":0.03}'::jsonb),
  ('zeitschleife', array['multiversum']::text[], 3e+9, '{"rabatt":0.15,"start":100}'::jsonb),
  ('ewig', array['legende', 'singularitaet', 'goldfinger', 'gurkerlmagnet', 'zeitschleife']::text[], 1e+11, '{"prod":5,"klick":5}'::jsonb),
  ('zweiterstammtisch', array['ewig']::text[], 3e+11, '{"stammwert":0.01}'::jsonb),
  ('jenseits', array['zweiterstammtisch']::text[], 2e+12, '{"prod":10}'::jsonb),
  ('allessemmel', array['jenseits']::text[], 1e+13, '{"neustamm":2.5,"klick":10}'::jsonb);

-- Booster-Katalog (muss genauso in booster.js stehen)
insert into public.spiel_booster values
  ('frischekick',  '{"prod":1.05}'::jsonb, 1),
  ('fingerspitze', '{"klick":2}'::jsonb, 1),
  ('gurkerlglueck','{"oefter":0.9}'::jsonb, 2),
  ('stammgold',    '{"stammwert":0.005}'::jsonb, 2),
  ('sortimentsbox','{"sortiment":0.01}'::jsonb, 2),
  ('langzeitessig','{"laenger":1.2}'::jsonb, 2),
  ('goldsemmel',   '{"prod":1.12}'::jsonb, 3),
  ('kleeblatt',    '{"oefter":0.85,"prod":1.05}'::jsonb, 3);


/* ---------- Stände und Mitglieder ---------- */

create table if not exists public.staende (
  id         uuid primary key default gen_random_uuid(),
  code_hash  text not null unique,
  allein     boolean not null default true,
  name       text not null,
  stand      jsonb not null,
  bank       double precision not null default 0,
  lauf       double precision not null default 0,
  alle       double precision not null default 0,
  version    integer not null default 1,
  zeit       timestamptz not null default now(),
  erstellt   timestamptz not null default now()
);
create index if not exists staende_alle on public.staende (alle desc);

create table if not exists public.staende_mitglieder (
  stand           uuid not null references public.staende (id) on delete cascade,
  spieler         uuid not null,
  geheim_hash     text not null,
  name            text not null,
  beitrag         double precision not null default 0,
  klick_guthaben  double precision not null default 200,
  flappy_guthaben double precision not null default 40,
  flappy_zaehler  double precision not null default 0,
  flappy_gemeldet double precision not null default 0,
  geschenke       integer not null default 0,
  zurueck         integer not null default 0,
  gold_zeit       double precision not null default 0,
  zuletzt         timestamptz not null default now(),
  primary key (stand, spieler)
);

-- für die Flappy-Bestenliste: wie viele Flügelschläge der Server gezählt hat
alter table public.staende_mitglieder add column if not exists flappy_zaehler double precision not null default 0;
alter table public.staende_mitglieder add column if not exists flappy_gemeldet double precision not null default 0;
alter table public.staende_mitglieder add column if not exists geschenke integer not null default 0;
-- wann diese Person zuletzt ein Goldenes Gurkerl erwischt hat (jede für sich, auch in einer Gruppe)
alter table public.staende_mitglieder add column if not exists gold_zeit double precision not null default 0;
alter table public.staende_mitglieder add column if not exists zurueck integer not null default 0;
alter table public.staende enable row level security;
alter table public.staende_mitglieder enable row level security;
revoke all on public.staende, public.staende_mitglieder from anon, authenticated;

-- Gesperrte Spieler (vom Admin gelöscht) und Einstellungen, zum Beispiel ob der Schummel-Schutz an ist
create table if not exists public.gesperrt (spieler uuid primary key, seit timestamptz not null default now());
create table if not exists public.einstellungen (schluessel text primary key, wert jsonb not null);
insert into public.einstellungen values ('pruefung', 'true') on conflict do nothing;
insert into public.einstellungen values ('neuladen', '0') on conflict do nothing;
-- Schilder neben dem Namen: bis zu 5, die man sich selbst gibt, und bis zu 10 vom Admin
create table if not exists public.marken (
  id        bigserial primary key,
  spieler   uuid not null,
  von_admin boolean not null,
  text      text not null check (char_length(text) between 1 and 200),
  farbe     text not null default 'braun'
);
-- früher gab es nur eins pro Art (Schlüssel spieler + von_admin): auf eine eigene Nummer umbauen
alter table public.marken add column if not exists id bigserial;
do $$
begin
  if (select array_length(conkey, 1) from pg_constraint where conrelid = 'public.marken'::regclass and contype = 'p') = 2 then
    alter table public.marken drop constraint marken_pkey;
    alter table public.marken add primary key (id);
  end if;
end $$;
create index if not exists marken_spieler on public.marken (spieler);
alter table public.marken enable row level security;
revoke all on public.marken from anon, authenticated;
alter table public.gesperrt enable row level security;
alter table public.einstellungen enable row level security;
revoke all on public.gesperrt, public.einstellungen from anon, authenticated;

/* ---------- Protokoll (nur für Admins) ---------- */
-- pro Spieler und Stunde zusammengezählt, was am Server ankam; dazu einzelne Ereignisse.
-- Wird nach 30 Tagen gelöscht. Auffälligkeiten berechnet ws_gruende.
create table if not exists public.protokoll_stunden (
  spieler        uuid not null,
  stunde         timestamptz not null,
  name           text not null default '?',
  anfragen       integer not null default 0,
  klicks         double precision not null default 0,
  klicks_gekappt double precision not null default 0,
  flaps          double precision not null default 0,
  flaps_gekappt  double precision not null default 0,
  gold           integer not null default 0,
  gold_abgelehnt integer not null default 0,
  kaeufe         integer not null default 0,
  abgelehnt      integer not null default 0,
  semmeln        double precision not null default 0,
  primary key (spieler, stunde)
);
create table if not exists public.protokoll (
  id       bigserial primary key,
  zeit     timestamptz not null default now(),
  spieler  uuid not null,
  name     text not null default '?',
  art      text not null,
  text     text not null default '',
  verdacht boolean not null default false
);
create index if not exists protokoll_spieler on public.protokoll (spieler, zeit desc);
-- „Geprüft“: was davor war, zählt nicht mehr als auffällig
create table if not exists public.protokoll_geprueft (spieler uuid primary key, bis timestamptz not null default now());
alter table public.protokoll_stunden enable row level security;
alter table public.protokoll enable row level security;
alter table public.protokoll_geprueft enable row level security;
revoke all on public.protokoll_stunden, public.protokoll, public.protokoll_geprueft from anon, authenticated;

create or replace function public.ws_log(p_spieler uuid, p_name text, p_art text, p_text text, p_verdacht boolean)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  insert into public.protokoll (spieler, name, art, text, verdacht)
  values (p_spieler, left(coalesce(nullif(btrim(p_name), ''), '?'), 24), p_art, left(coalesce(p_text, ''), 300), coalesce(p_verdacht, false));
$$;
revoke all on function public.ws_log(uuid, text, text, text, boolean) from public, anon, authenticated;

-- Warum jemand auffällt (seit der letzten Prüfung durch den Admin), als Liste von Sätzen
create or replace function public.ws_gruende(p uuid)
returns jsonb
language sql stable
security definer
set search_path = public, extensions
as $$
  with ab as (select greatest(now() - interval '30 days', coalesce((select g.bis from public.protokoll_geprueft g where g.spieler = p), '-infinity'::timestamptz)) bis),
  s as (select x.* from public.protokoll_stunden x, ab where x.spieler = p and x.stunde >= ab.bis)
  -- Jeder Grund fängt mit „Sicher geschummelt“, „Verdächtig“ oder „Zum Anschauen“ an; der Browser zeigt das so.
  -- Schnelles Klicken allein ist kein Grund: am Handy schafft man mit mehreren Fingern locker über 20 pro Sekunde.
  select coalesce(jsonb_agg(z.g order by z.o), '[]'::jsonb) from (
    select 1 o, 'Sicher geschummelt: ' || sum(gold_abgelehnt) || '× ein Goldenes Gurkerl gemeldet, das noch gar nicht da sein konnte. '
             || 'Das Spiel zeigt frühestens alle 1½ Minuten eins, das geht nur mit einem Schummel-Skript.' g
      from s having sum(gold_abgelehnt) >= 3
    union all select 2, 'Verdächtig: ' || replace(to_char(max(klicks + klicks_gekappt), 'FM999,999,999,999'), ',', '.') || ' Klicks in einer Stunde, das sind '
             || round(max(klicks + klicks_gekappt) / 3600) || ' pro Sekunde, eine ganze Stunde ohne Pause. '
             || 'Mit mehreren Fingern geht kurz auch mehr, aber nicht so lange. Wahrscheinlich ein Autoklicker.'
      from s having max(klicks + klicks_gekappt) > 72000
    union all select 3, 'Verdächtig: in ' || count(*) || ' der letzten 24 Stunden geklickt. So lange spielt niemand ohne Schlaf, '
             || 'eher ein Autoklicker, der durchläuft.'
      from s where stunde > now() - interval '24 hours' and klicks > 300 having count(*) >= 18
    union all select 4, 'Verdächtig: bei Flappy ' || sum(flaps_gekappt)::bigint || ' Flügelschläge mehr geschickt, als in der Zeit gehen '
             || '(höchstens 4 pro Sekunde, eine Minute lang auch mehr).'
      from s having sum(flaps_gekappt) > 300
    union all select 5, 'Zum Anschauen: ' || (sum(abgelehnt) - sum(gold_abgelehnt)) || ' Käufe oder andere Aktionen abgelehnt, bei '
             || sum(kaeufe) || ' erfolgreichen Käufen. Ein paar sind normal, wenn Browser und Server kurz verschieden rechnen. '
             || 'So viele können heißen, dass das Spiel im Browser verändert wurde.'
      from s having sum(abgelehnt) - sum(gold_abgelehnt) > 50 and sum(abgelehnt) - sum(gold_abgelehnt) > sum(kaeufe) / 4
    union all select 0, e.text || case when count(*) > 1 then ' (' || count(*) || '×)' else '' end
      from public.protokoll e, ab where e.spieler = p and e.verdacht and e.zeit >= ab.bis group by e.text
  ) z;
$$;
revoke all on function public.ws_gruende(uuid) from public, anon, authenticated;

create or replace function public.pruefung_an()
returns boolean
language sql stable
security definer
set search_path = public
as $$ select coalesce((select (wert)::text::boolean from public.einstellungen where schluessel = 'pruefung'), true); $$;

/* ---------- Rechnen ---------- */

-- Stufe (Level) aus allen je gemachten Semmeln: Level n ab 100 · 3^(n-1), wie im Spiel
create or replace function public.ws_level(alle double precision)
returns integer
language sql immutable
as $$ select case when alle >= 100 then 1 + floor(ln(alle / 100) / ln(3))::int else 1 end; $$;

-- Werte eines Stands: Produktion pro Sekunde, Wert eines Klicks (ohne Anteil), Gurkerl-Verbesserungen.
-- Jedes Level bringt 1 % mehr.
drop function if exists public.ws_werte(jsonb);
-- Was die freigeschalteten Stammtisch-Verbesserungen zusammen bewirken (siehe baum.js)
create or replace function public.ws_bw(st jsonb)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  r jsonb := '{}'::jsonb;
  b record;
  e record;
  alt double precision;
begin
  for b in
    select x.wirkung from public.spiel_baum x where x.id in (select jsonb_array_elements_text(coalesce(st->'baum', '[]'::jsonb)))
    union all
    -- ausgerüstete Booster wirken wie Stammtisch-Verbesserungen, höchstens drei
    select y.wirkung from public.spiel_booster y
      where y.id in (select jsonb_array_elements_text(coalesce(st->'ausgeruestet', '[]'::jsonb)) limit 3)
  loop
    for e in select * from jsonb_each_text(b.wirkung) loop
      alt := (r->>e.key)::float8;
      r := r || jsonb_build_object(e.key, case
        when e.key in ('prod', 'klick', 'laenger', 'oefter', 'trinkgeld', 'regen', 'flappy', 'spaet') then coalesce(alt, 1) * e.value::float8
        when e.key in ('schnaps', 'rausch', 'start') then greatest(coalesce(alt, 0), e.value::float8)
        else coalesce(alt, 0) + e.value::float8 end);
    end loop;
  end loop;
  return r;
end;
$$;
create or replace function public.ws_bwert(bw jsonb, k text, vorgabe double precision)
returns double precision language sql immutable as $$ select coalesce((bw->>k)::float8, vorgabe) $$;

create or replace function public.ws_werte(st jsonb, p_alle double precision, out basis double precision, out klick double precision, out anteil double precision,
  out laenger double precision, out oefter double precision, out pro double precision[])
language plpgsql stable
set search_path = public
as $$
declare
  a record;
  mul double precision[] := array_fill(1::float8, array[(select count(*)::int from public.spiel_produzenten)]);
  alle_mal double precision := 1;
  km double precision := 1;
  bonus double precision;
  bw jsonb := public.ws_bw(st);
  zehner double precision;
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
  bonus := (1 + (0.01 + public.ws_bwert(bw, 'stempel', 0)) * jsonb_array_length(coalesce(st->'stempel', '[]'::jsonb)))
           * (1 + (0.02 + public.ws_bwert(bw, 'stammwert', 0)) * coalesce((st->>'stamm')::float8, 0))
           * (1 + (0.01 + public.ws_bwert(bw, 'level', 0)) * (public.ws_level(p_alle) - 1));
  alle_mal := alle_mal * bonus * public.ws_bwert(bw, 'prod', 1)
    * (1 + public.ws_bwert(bw, 'sortiment', 0) * (select count(*) from jsonb_array_elements_text(coalesce(st->'owned', '[]'::jsonb)) v where v::float8 > 0))
    * (1 + public.ws_bwert(bw, 'baumzahl', 0) * jsonb_array_length(coalesce(st->'baum', '[]'::jsonb)));
  zehner := public.ws_bwert(bw, 'zehner', 0);
  km := km * public.ws_bwert(bw, 'klick', 1);
  anteil := anteil + public.ws_bwert(bw, 'anteil', 0);
  oefter := oefter * public.ws_bwert(bw, 'oefter', 1);
  laenger := laenger * public.ws_bwert(bw, 'laenger', 1);
  pro := array_fill(0::float8, array[(select count(*)::int from public.spiel_produzenten)]);
  basis := 0;
  for a in select * from public.spiel_produzenten loop
    pro[a.i + 1] := a.rate * mul[a.i + 1] * alle_mal * (1 + zehner * floor(coalesce((st->'owned'->>a.i)::float8, 0) / 10))
                    * case when a.i between 12 and 14 then public.ws_bwert(bw, 'spaet', 1) else 1 end;
    basis := basis + coalesce((st->'owned'->>a.i)::float8, 0) * pro[a.i + 1];
  end loop;
  klick := km * bonus;
end;
$$;

-- Multiplikator der Gurkerl-Wirkungen einer Art zum Zeitpunkt t (ms)
create or replace function public.ws_buff(st jsonb, art text, t double precision)
returns double precision
language sql immutable
as $$
  select coalesce(exp(sum(ln((b->>'mal')::float8))), 1)
  from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) b
  where b->>'art' = art and (b->>'von')::float8 <= t and (b->>'bis')::float8 > t;
$$;

-- Preis für k Stück, wie im Spiel
create or replace function public.ws_preis(kosten double precision, besitz double precision, k double precision)
returns double precision
language sql immutable
as $$ select ceil(kosten * power(1.15, besitz) * (power(1.15, k) - 1) / 0.15); $$;

create or replace function public.ws_leer()
returns jsonb
language sql stable
as $$
  select jsonb_build_object('owned', (select jsonb_agg(0) from public.spiel_produzenten), 'ups', '[]'::jsonb, 'stempel', '[]'::jsonb,
    'stamm', 0, 'neu', 0, 'klicks', 0, 'klickSemmeln', 0, 'gold', 0, 'gefangen', 0,
    'lose', 0, 'loseKosten', 0, 'booster', '{}'::jsonb, 'vorrat', '{}'::jsonb, 'ausgeruestet', '[]'::jsonb,
    'nacht', false, 'frueh', false, 'wochenende', false, 'buffs', '[]'::jsonb, 'rate', 0,
    'beginn', floor(extract(epoch from now()) * 1000), 'laufBeginn', floor(extract(epoch from now()) * 1000));
$$;

-- Stempel, die der Stand verdient hat, selbst vergeben
create or replace function public.ws_stempel(st jsonb, alle double precision, basis double precision)
returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(x.id order by x.id), '[]'::jsonb) from public.spiel_stempel x
  where (st->'stempel') ? x.id or case x.art
    when 'alle' then alle >= x.wert
    when 'klicks' then coalesce((st->>'klicks')::float8, 0) >= x.wert
    when 'klickSemmeln' then coalesce((st->>'klickSemmeln')::float8, 0) >= x.wert
    when 'basis' then basis >= x.wert
    when 'gold' then coalesce((st->>'gold')::float8, 0) >= x.wert
    when 'gefangen' then coalesce((st->>'gefangen')::float8, 0) >= x.wert
    when 'ups' then jsonb_array_length(coalesce(st->'ups', '[]'::jsonb)) >= x.wert
    when 'neu' then coalesce((st->>'neu')::float8, 0) >= x.wert
    when 'owned' then coalesce((st->'owned'->>x.p)::float8, 0) >= x.wert
    when 'sortiment' then (select bool_and(v::float8 > 0) from jsonb_array_elements_text(st->'owned') v)
    when 'gesamt' then (select sum(v::float8) from jsonb_array_elements_text(st->'owned') v) >= x.wert
    when 'flag' then coalesce((st->>(case x.wert when 1 then 'nacht' when 2 then 'frueh' else 'wochenende' end))::boolean, false)
    when 'baum' then jsonb_array_length(coalesce(st->'baum', '[]'::jsonb)) >= x.wert
    else false end;
$$;

/* ---------- Anlegen ---------- */

-- Einen Stand anlegen. Einzelspieler bringen ihren bisherigen Spielstand mit; der wird geprüft:
-- nicht mehr Semmeln als zuletzt in der alten Bestenliste stand, und alles Gekaufte muss bezahlbar gewesen sein.
create or replace function public.stand_anlegen(p_code text, p_spieler uuid, p_geheim text, p_name text, p_import jsonb, p_gruppe text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  st jsonb := public.ws_leer();
  bank double precision := 0; lauf double precision := 0; alle double precision := 0;
  grenze double precision;
  ausgegeben double precision := 0;
  ok boolean := true;
  a record;
  n text;
  g uuid;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{6}$' then raise exception 'Ungültiger Code'; end if;
  if p_geheim is null or char_length(p_geheim) < 32 or char_length(p_geheim) > 128 then raise exception 'Ungültiges Geheimnis'; end if;
  n := btrim(regexp_replace(coalesce(case when p_gruppe is null then p_name else p_gruppe end, ''), '\s+', ' ', 'g'));
  if n !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then raise exception 'Ungültiger Name'; end if;
  if (select count(*) from public.staende where erstellt > now() - interval '1 minute') > 60 then raise exception 'Zu viele neue Stände'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then raise exception 'Gesperrt'; end if;

  if p_gruppe is null and p_import is not null and jsonb_typeof(p_import) = 'object' and pg_column_size(p_import) < 30000 then
    begin
      select b.semmeln * 1.02 + 1e6 into grenze from public.bestenliste b
       where b.id = p_spieler and b.geheim_hash = encode(digest(p_geheim, 'sha256'), 'hex');
      -- höchstens 100 Billionen: so viel hat ehrlich noch niemand (der Höchste hatte 4 Billionen)
      grenze := case when public.pruefung_an() then least(coalesce(grenze, 1e7), 1e14) else 1e300 end;
      alle := least(greatest(0, coalesce((p_import->>'alle')::float8, 0)), grenze);
      lauf := least(greatest(0, coalesce((p_import->>'lauf')::float8, 0)), alle);
      bank := least(greatest(0, coalesce((p_import->>'bank')::float8, 0)), lauf);
      for a in select * from public.spiel_produzenten loop
        ausgegeben := ausgegeben + a.kosten * (power(1.15, least(2000, greatest(0, floor(coalesce((p_import->'owned'->>a.i)::float8, 0))))) - 1) / 0.15;
      end loop;
      ausgegeben := ausgegeben + coalesce((select sum(x.kosten) from public.spiel_aktionen x
        where x.id in (select jsonb_array_elements_text(p_import->'ups'))), 0);
      -- alles Gekaufte muss aus den Semmeln seit dem Aufsperren bezahlt worden sein
      if ausgegeben + bank > lauf * 1.01 + 100 and public.pruefung_an() then ok := false; end if;
      if ok then
        st := st || jsonb_build_object(
          'owned', (select jsonb_agg(least(2000, greatest(0, floor(coalesce((p_import->'owned'->>i)::float8, 0))))) from generate_series(0, (select count(*)::int - 1 from public.spiel_produzenten)) i),
          'ups', coalesce((select jsonb_agg(x.id) from public.spiel_aktionen x where x.id in (select jsonb_array_elements_text(p_import->'ups'))), '[]'::jsonb));
      else
        bank := least(bank, 1000); lauf := bank;
      end if;
      st := st || jsonb_build_object(
        'stamm', least(floor(cbrt(alle / 1e9)), greatest(0, floor(coalesce((p_import->>'stamm')::float8, 0)))),
        'neu', least(1000, greatest(0, floor(coalesce((p_import->>'neu')::float8, 0)))),
        'klicks', least(1e9, greatest(0, coalesce((p_import->>'klicks')::float8, 0))),
        'klickSemmeln', least(alle, greatest(0, coalesce((p_import->>'klickSemmeln')::float8, 0))),
        'gold', least(100000, greatest(0, floor(coalesce((p_import->>'gold')::float8, 0)))),
        'gefangen', least(1000000, greatest(0, floor(coalesce((p_import->>'gefangen')::float8, 0)))),
        'nacht', coalesce((p_import->>'nacht')::boolean, false), 'frueh', coalesce((p_import->>'frueh')::boolean, false),
        'wochenende', coalesce((p_import->>'wochenende')::boolean, false),
        'beginn', coalesce((p_import->>'beginn')::float8, (st->>'beginn')::float8));
    exception when others then
      st := public.ws_leer(); bank := 0; lauf := 0; alle := 0;
    end;
  end if;
  st := jsonb_set(st, '{stempel}', public.ws_stempel(st, alle, (public.ws_werte(st, alle)).basis));
  st := jsonb_set(st, '{rate}', to_jsonb((public.ws_werte(st, alle)).basis));

  insert into public.staende (code_hash, allein, name, stand, bank, lauf, alle)
    values (encode(digest(p_code, 'sha256'), 'hex'), p_gruppe is null, n, st, bank, lauf, alle)
    on conflict (code_hash) do nothing
    returning id into g;
  if g is null then return 'vergeben'; end if;
  insert into public.staende_mitglieder (stand, spieler, geheim_hash, name)
    values (g, p_spieler, encode(digest(p_geheim, 'sha256'), 'hex'), left(coalesce(p_name, '?'), 24));
  if p_gruppe is null then
    perform public.ws_log(p_spieler, n, 'angelegt',
      case when ok then 'Stand angelegt' || case when alle > 0 then ', mitgebracht: ' || trim(to_char(alle, '9.99EEEE')) || ' Semmeln' else '' end
      else 'Mitgebrachter Spielstand war nicht möglich und wurde gekürzt' end, not ok);
  else
    perform public.ws_log(p_spieler, p_name, 'gruppe', 'Gruppe „' || n || '“ gegründet', false);
  end if;
  return case when ok then 'ok' else 'gekuerzt' end;
end;
$$;

/* ---------- Spielen ---------- */

-- Melden und abholen in einem. p_ops ist eine Liste, zum Beispiel
--   {"t":"klick","n":12}  {"t":"flappy","n":3}  {"t":"gold"}  {"t":"fang","n":2}
--   {"t":"kauf","i":3,"k":10}  {"t":"up","id":"messer"}  {"t":"flags","nacht":true}  {"t":"neu"}  {"t":"loeschen"}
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
  wetten jsonb := '[]'::jsonb;
  n double precision; wert double precision; kw double precision; kosten double precision; dauer double precision;
  vi integer; k integer; plus bigint;
  v_los_kosten double precision; v_frei double precision; v_roll double precision; v_bid text;
  kg double precision; fg double precision;
  v_beitrag double precision := 0;
  zz double precision;
  pruefung boolean := public.pruefung_an();
  admin_gold boolean;
  tz double precision;
  v_flaps double precision := 0;
  v_klicks double precision := 0; v_kgekappt double precision := 0; v_fgekappt double precision := 0;
  v_gold integer := 0; v_gold_ab integer := 0; v_kaeufe integer := 0;
  bw jsonb;
  bz record;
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
  bw := public.ws_bw(st);
  -- ältere Stände kennen noch nicht alle Betriebe: Liste auffüllen, damit Käufe an der richtigen Stelle landen
  if jsonb_array_length(coalesce(st->'owned', '[]'::jsonb)) < (select count(*) from public.spiel_produzenten) then
    st := jsonb_set(st, '{owned}', (select jsonb_agg(coalesce((st->'owned'->>i)::float8, 0) order by i) from generate_series(0, (select count(*)::int - 1 from public.spiel_produzenten)) i));
  end if;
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

  -- höchstens 50 Klicks (am Handy mit mehreren Fingern geht viel) und 4 Flügelschläge pro Sekunde,
  -- dazu Vorrat für eine Minute
  sek := greatest(0, extract(epoch from now() - m.zuletzt));
  kg := least(3000, m.klick_guthaben + 50 * sek);
  fg := least(240, m.flappy_guthaben + 4 * sek);
  if not pruefung then kg := 1e9; fg := 1e9; end if;

  for op in select * from jsonb_array_elements(p_ops) loop
    begin
      -- Klicks zählen mit den Gurkerl-Wirkungen, die galten, als geklickt wurde (z: Zeitpunkt am Server, höchstens 2 Minuten zurück).
      -- Sonst gingen Klicks aus den letzten Sekunden eines Mittagsansturms verloren, wenn sie erst danach ankommen.
      tz := case when op ? 'z' then least(t1, greatest(t1 - 120000, coalesce((op->>'z')::float8, t1))) else t1 end;
      kw := (w.klick + w.anteil * w.basis * public.ws_buff(st, 'prod', tz)) * public.ws_buff(st, 'klick', tz);
      case op->>'t'
      when 'klick', 'flappy' then
        n := greatest(0, floor(coalesce((op->>'n')::float8, 0)));
        if op->>'t' = 'klick' then
          v_kgekappt := v_kgekappt + greatest(0, n - floor(least(n, kg)));
          n := floor(least(n, kg)); kg := kg - n; v_klicks := v_klicks + n;
        else
          v_fgekappt := v_fgekappt + greatest(0, n - floor(least(n, fg)));
          n := floor(least(n, fg)); fg := fg - n; v_flaps := v_flaps + n; n := n * 10 * public.ws_bwert(bw, 'flappy', 1);
        end if;
        wert := n * kw;
        -- Schnapszahl: jeder 77. Klick zählt 77-fach
        if op->>'t' = 'klick' and public.ws_bwert(bw, 'schnaps', 0) > 0 then
          zz := coalesce((st->>'klicks')::float8, 0);
          wert := wert + (floor((zz + n) / 77) - floor(zz / 77)) * 76 * kw;
        end if;
        -- Tempo: je schneller hintereinander geklickt wird, desto mehr bringt ein Klick (bis ×2,5 ab 12 Klicks pro Sekunde).
        -- d = Dauer der Klickfolge in Sekunden; schneller als 20 pro Sekunde zählt nicht.
        if op->>'t' = 'klick' and n >= 3 then
          zz := n / greatest(coalesce((op->>'d')::float8, n), n / 20.0, 0.05);
          wert := wert * (1 + (1.5 + public.ws_bwert(bw, 'tempo', 0)) * least(zz, 12) / 12);
        end if;
        r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
        st := st || jsonb_build_object('klicks', coalesce((st->>'klicks')::float8, 0) + n, 'klickSemmeln', coalesce((st->>'klickSemmeln')::float8, 0) + wert);
      when 'gold' then
        admin_gold := false;
        if coalesce((op->>'admin')::boolean, false) then
          -- ein geschenktes Gurkerl: dafür darf man dem Admin auch eins schenken
          update public.staende_mitglieder set geschenke = geschenke - 1, zurueck = least(zurueck + 1, 20) where stand = r.id and spieler = p_spieler and geschenke > 0;
          admin_gold := found or public.ist_admin(p_spieler, p_geheim);
          if found then perform public.ws_log(p_spieler, p_name, 'geschenk', '777×-Gurkerl vom Admin erwischt', false); end if;
        end if;
        -- Das Spiel zeigt frühestens 90 s (mal „öfter“) nach dem letzten ein neues Gurkerl. Gezählt wird pro Person,
        -- mit dem Zeitpunkt des Fangens (z), damit langsame Verbindungen nichts ausmachen.
        if admin_gold or tz - m.gold_zeit >= 80000 * w.oefter - 5000 or not pruefung then
          m.gold_zeit := tz;
          st := st || jsonb_build_object('gold', coalesce((st->>'gold')::float8, 0) + 1);
          v_gold := v_gold + 1;
          zz := case when admin_gold then 0.795 else random() end;
          if zz >= 0.8 and w.basis <= 0 then zz := 0.5; end if;
          if zz < 0.38 then
            wert := (least(r.bank * 0.15, w.basis * 900) + 13) * public.ws_bwert(bw, 'trinkgeld', 1);
            r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
            gold := gold || jsonb_build_object('art', 'trinkgeld', 'n', wert);
          elsif zz < 0.9 then
            if zz < 0.66 then b := jsonb_build_object('art', 'prod', 'mal', greatest(7, public.ws_bwert(bw, 'rausch', 7))); dauer := 77000;
            -- Mittagsansturm ×77, selten (1 %) der große mit ×777; geschenkte Gurkerl vom Admin sind immer der große
            elsif zz < 0.79 then b := jsonb_build_object('art', 'klick', 'mal', 77); dauer := 13000;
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
          v_gold_ab := v_gold_ab + 1;
        end if;
      when 'wette' then
        -- Gurkerl-Automat: Einsatz aus der Kassa, der Server würfelt. Im Schnitt kommen 95 % zurück.
        -- Gewinne gehen nur in die Kassa, nicht in „alle“ (Level, Stammkunden, Bestenliste). Nur am eigenen Stand.
        n := floor(coalesce((op->>'e')::float8, 0));
        if r.allein and n >= 1 and n <= r.bank then
          zz := random();
          b := case when zz < 0.005 then '{"k":"sieben","mal":50}' when zz < 0.025 then '{"k":"wurst","mal":10}'
                    when zz < 0.065 then '{"k":"gurkerl","mal":5}' when zz < 0.215 then '{"k":"zwei","mal":2}'
                    else '{"k":"nix","mal":0}' end::jsonb;
          wert := n * (b->>'mal')::float8;
          r.bank := r.bank - n + wert;
          st := st || jsonb_build_object('gesetzt', coalesce((st->>'gesetzt')::float8, 0) + n, 'gewonnen', coalesce((st->>'gewonnen')::float8, 0) + wert);
          wetten := wetten || (b || jsonb_build_object('e', n, 'n', wert));
          if b->>'k' = 'sieben' then
            perform public.ws_log(p_spieler, p_name, 'automat', 'Jackpot am Automaten: ' || trim(to_char(wert, '9.99EEEE')) || ' Semmeln', false);
          end if;
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
          wetten := wetten || '{"k":"nein"}'::jsonb;
        end if;
      when 'fang' then
        n := least(greatest(0, floor(coalesce((op->>'n')::float8, 0))), coalesce((st->'regen'->>'rest')::float8, 0));
        if t1 > coalesce((st->'regen'->>'bis')::float8, 0) and pruefung then n := 0; end if;
        if not pruefung then n := greatest(0, floor(coalesce((op->>'n')::float8, 0))); end if;
        wert := n * (w.basis * 3 + kw * 3 + 7) * public.ws_bwert(bw, 'regen', 1);
        r.bank := r.bank + wert; r.lauf := r.lauf + wert; r.alle := r.alle + wert; v_beitrag := v_beitrag + wert;
        st := st || jsonb_build_object('gefangen', coalesce((st->>'gefangen')::float8, 0) + n,
          'regen', jsonb_build_object('bis', (st->'regen'->>'bis')::float8, 'rest', coalesce((st->'regen'->>'rest')::float8, 0) - n));
      when 'kauf' then
        vi := (op->>'i')::int; k := (op->>'k')::int;
        select x.kosten into kosten from public.spiel_produzenten x where x.i = vi;
        if kosten is not null and k between 1 and 1000 then
          kosten := public.ws_preis(kosten, coalesce((st->'owned'->>vi)::float8, 0), k) * (1 - least(0.9, public.ws_bwert(bw, 'rabatt', 0)));
          if r.bank >= kosten then
            r.bank := r.bank - kosten;
            st := jsonb_set(st, array['owned', vi::text], to_jsonb(coalesce((st->'owned'->>vi)::int, 0) + k));
            r.version := r.version + 1; v_kaeufe := v_kaeufe + 1;
            select * into w from public.ws_werte(st, r.alle);
          else abgelehnt := abgelehnt || to_jsonb(idx); end if;
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'up' then
        select x.kosten into kosten from public.spiel_aktionen x where x.id = op->>'id';
        if kosten is not null and r.bank >= kosten and not (coalesce(st->'ups', '[]'::jsonb) ? (op->>'id')) then
          r.bank := r.bank - kosten;
          st := jsonb_set(st, '{ups}', coalesce(st->'ups', '[]'::jsonb) || to_jsonb(op->>'id'));
          r.version := r.version + 1; v_kaeufe := v_kaeufe + 1;
          select * into w from public.ws_werte(st, r.alle);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'baum' then
        -- Stammtisch: mit Stammkunden bezahlen (die bleiben trotzdem und bringen weiter ihre 2 %)
        select x.* into bz from public.spiel_baum x where x.id = op->>'id';
        if found and not (coalesce(st->'baum', '[]'::jsonb) ? bz.id)
           and coalesce((select bool_and(coalesce(st->'baum', '[]'::jsonb) ? e) from unnest(bz.eltern) e), true)
           and coalesce((st->>'stamm')::float8, 0) - coalesce((select sum(x.kosten) from public.spiel_baum x where coalesce(st->'baum', '[]'::jsonb) ? x.id), 0) - coalesce((st->>'loseKosten')::float8, 0) >= bz.kosten then
          st := jsonb_set(st, '{baum}', coalesce(st->'baum', '[]'::jsonb) || to_jsonb(bz.id));
          r.version := r.version + 1;
          bw := public.ws_bw(st);
          select * into w from public.ws_werte(st, r.alle);
          perform public.ws_log(p_spieler, p_name, 'baum', 'Stammtisch: ' || bz.id, false);
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'rubbel' then
        -- Rubbellos: kostet Stammkunden (steigt mit der Zahl der Lose). Frei = stamm minus Stammtisch minus bisher verloste.
        v_los_kosten := floor(3 * power(1.12, coalesce((st->>'lose')::float8, 0)));
        v_frei := coalesce((st->>'stamm')::float8, 0)
                  - coalesce((select sum(x.kosten) from public.spiel_baum x where coalesce(st->'baum', '[]'::jsonb) ? x.id), 0)
                  - coalesce((st->>'loseKosten')::float8, 0);
        if v_frei >= v_los_kosten and v_los_kosten >= 1 then
          st := jsonb_set(st, '{loseKosten}', to_jsonb(coalesce((st->>'loseKosten')::float8, 0) + v_los_kosten));
          st := jsonb_set(st, '{lose}', to_jsonb(coalesce((st->>'lose')::float8, 0) + 1));
          v_roll := random();
          if v_roll < 0.50 then
            wert := greatest(w.basis * (20 + random() * 100), r.bank * 0.03 + 50);
            r.bank := r.bank + wert;
            st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'semmeln', 'wert', wert));
          elsif v_roll < 0.68 then
            v_bid := (array['schub','turbo','rekord','klickrausch'])[1 + floor(random() * 4)::int];
            st := jsonb_set(st, '{vorrat}', coalesce(st->'vorrat', '{}'::jsonb) || jsonb_build_object(v_bid, coalesce((st->'vorrat'->>v_bid)::int, 0) + 1));
            st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'vorrat', 'id', v_bid));
          elsif v_roll < 0.80 then
            b := jsonb_build_object('art', 'prod', 'mal', 2, 'von', t1, 'bis', t1 + 90000, 'dauer', 90000);
            st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where x->>'art' <> 'prod'), '[]'::jsonb) || b);
            st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'buff', 'buffart', 'prod', 'mal', 2, 'sek', 90));
          elsif v_roll < 0.88 then
            b := jsonb_build_object('art', 'klick', 'mal', 5, 'von', t1, 'bis', t1 + 60000, 'dauer', 60000);
            st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where x->>'art' <> 'klick'), '[]'::jsonb) || b);
            st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'buff', 'buffart', 'klick', 'mal', 5, 'sek', 60));
          elsif v_roll < 0.97 then
            select id into v_bid from public.spiel_booster order by random() * selten limit 1;
            if coalesce((st->'booster'->>v_bid)::int, 0) = 0 then
              st := jsonb_set(st, '{booster}', coalesce(st->'booster', '{}'::jsonb) || jsonb_build_object(v_bid, 1));
              st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'booster', 'id', v_bid));
            else
              wert := greatest(w.basis * 300, r.bank * 0.1 + 1000);
              r.bank := r.bank + wert;
              st := jsonb_set(st, '{booster}', coalesce(st->'booster', '{}'::jsonb) || jsonb_build_object(v_bid, coalesce((st->'booster'->>v_bid)::int, 0) + 1));
              st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'booster_doppelt', 'id', v_bid, 'wert', wert));
            end if;
          else
            wert := w.basis * 1800 + r.bank * 0.5 + 5000;
            r.bank := r.bank + wert;
            st := jsonb_set(st, '{losLetzte}', jsonb_build_object('art', 'jackpot', 'wert', wert));
          end if;
          r.version := r.version + 1;
          bw := public.ws_bw(st);
          select * into w from public.ws_werte(st, r.alle);
          v_kaeufe := v_kaeufe + 1;
        else abgelehnt := abgelehnt || to_jsonb(idx); end if;
      when 'ausruesten' then
        -- Ausrüstung setzen: nur eigene Booster, höchstens drei, keine Dopplungen
        st := jsonb_set(st, '{ausgeruestet}', coalesce((
          select jsonb_agg(v) from (
            select distinct v from jsonb_array_elements_text(coalesce(op->'ids', '[]'::jsonb)) v
            where exists (select 1 from public.spiel_booster y where y.id = v)
              and coalesce((st->'booster'->>v)::int, 0) >= 1
            limit 3
          ) q), '[]'::jsonb));
        r.version := r.version + 1;
        bw := public.ws_bw(st);
        select * into w from public.ws_werte(st, r.alle);
      when 'vorratEin' then
        -- einen Vorrats-Booster einsetzen: wird aufgebraucht und löst einen Buff aus
        v_bid := op->>'id';
        if v_bid in ('schub','turbo','rekord','klickrausch') and coalesce((st->'vorrat'->>v_bid)::int, 0) >= 1 then
          st := jsonb_set(st, '{vorrat}', (st->'vorrat') || jsonb_build_object(v_bid, coalesce((st->'vorrat'->>v_bid)::int, 0) - 1));
          b := case v_bid
            when 'schub' then jsonb_build_object('art', 'prod', 'mal', 2, 'dauer', 120000)
            when 'turbo' then jsonb_build_object('art', 'prod', 'mal', 3, 'dauer', 60000)
            when 'rekord' then jsonb_build_object('art', 'prod', 'mal', 5, 'dauer', 30000)
            when 'klickrausch' then jsonb_build_object('art', 'klick', 'mal', 5, 'dauer', 90000)
          end;
          b := b || jsonb_build_object('von', t1, 'bis', t1 + (b->>'dauer')::float8);
          st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where x->>'art' <> b->>'art'), '[]'::jsonb) || b);
          r.version := r.version + 1;
          bw := public.ws_bw(st);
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
        plus := floor(cbrt(r.alle / 1e9) * (1 + public.ws_bwert(bw, 'neustamm', 0)))::bigint - coalesce((st->>'stamm')::float8, 0)::bigint;
        if plus >= 1 then
          r.bank := 0; r.lauf := 0;
          st := st || jsonb_build_object('stamm', coalesce((st->>'stamm')::float8, 0)::bigint + plus, 'neu', coalesce((st->>'neu')::int, 0) + 1,
            'owned', (select jsonb_agg(case when x.i < 5 then public.ws_bwert(bw, 'start', 0) else 0 end order by x.i) from public.spiel_produzenten x),
            'ups', '[]'::jsonb, 'buffs', '[]'::jsonb, 'laufBeginn', t1);
          -- ohne die Gurkerl-Verbesserungen kommen Gurkerl seltener; das schon geplante darf trotzdem kommen
          m.gold_zeit := 0;
          r.version := r.version + 1;
          perform public.ws_log(p_spieler, p_name, 'neu', 'Neu aufgesperrt, ' || plus || ' neue Stammkunden', false);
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
            'owned', (select jsonb_agg(least(100000, greatest(0, floor(coalesce((b->'owned'->>x)::float8, 0))))) from generate_series(0, (select count(*)::int - 1 from public.spiel_produzenten)) x),
            'ups', coalesce((select jsonb_agg(a.id) from public.spiel_aktionen a where a.id in (select jsonb_array_elements_text(coalesce(b->'ups', '[]'::jsonb)))), '[]'::jsonb),
            'baum', coalesce((select jsonb_agg(a.id) from public.spiel_baum a where a.id in (select jsonb_array_elements_text(coalesce(b->'baum', '[]'::jsonb)))), '[]'::jsonb),
            'stamm', greatest(0, floor(coalesce((b->>'stamm')::float8, 0))), 'neu', greatest(0, floor(coalesce((b->>'neu')::float8, 0))),
            'klicks', greatest(0, coalesce((b->>'klicks')::float8, 0)), 'klickSemmeln', greatest(0, coalesce((b->>'klickSemmeln')::float8, 0)),
            'gold', greatest(0, coalesce((b->>'gold')::float8, 0)), 'gefangen', greatest(0, coalesce((b->>'gefangen')::float8, 0)),
            'lose', greatest(0, floor(coalesce((b->>'lose')::float8, 0))), 'loseKosten', greatest(0, coalesce((b->>'loseKosten')::float8, 0)),
            'booster', coalesce((select jsonb_object_agg(y.id, greatest(0, floor(coalesce((b->'booster'->>y.id)::float8, 0)))) from public.spiel_booster y where (b->'booster') ? y.id), '{}'::jsonb),
            'vorrat', coalesce((select jsonb_object_agg(c.k, greatest(0, floor(coalesce((b->'vorrat'->>c.k)::float8, 0)))) from (values ('schub'),('turbo'),('rekord'),('klickrausch')) as c(k) where (b->'vorrat') ? c.k), '{}'::jsonb),
            'ausgeruestet', coalesce((select jsonb_agg(v) from (select distinct v from jsonb_array_elements_text(coalesce(b->'ausgeruestet', '[]'::jsonb)) v where exists (select 1 from public.spiel_booster y where y.id = v) limit 3) q), '[]'::jsonb));
          r.version := r.version + 1;
          bw := public.ws_bw(st);
          select * into w from public.ws_werte(st, r.alle);
        else
          abgelehnt := abgelehnt || to_jsonb(idx);
          if pruefung then perform public.ws_log(p_spieler, p_name, 'setzen', 'Sicher geschummelt: wollte den Spielstand direkt überschreiben. Das normale Spiel macht das nie, solange der Schummel-Schutz an ist.', true); end if;
        end if;
      when 'loeschen' then
        if r.allein then
          st := public.ws_leer(); r.bank := 0; r.lauf := 0; r.alle := 0;
          r.version := r.version + 1;
          bw := public.ws_bw(st);
          perform public.ws_log(p_spieler, p_name, 'loeschen', 'Spielstand gelöscht', false);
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

  -- abgelaufene Wirkungen weg (noch 2 Minuten aufheben, für Klicks, die spät ankommen), Stempel vergeben
  st := jsonb_set(st, '{buffs}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x where (x->>'bis')::float8 > t1 - 120000), '[]'::jsonb));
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
         klick_guthaben = kg, flappy_guthaben = fg, flappy_zaehler = staende_mitglieder.flappy_zaehler + v_flaps,
         gold_zeit = m.gold_zeit, zuletzt = now()
   where stand = r.id and spieler = p_spieler;

  insert into public.protokoll_stunden as x (spieler, stunde, name, anfragen, klicks, klicks_gekappt, flaps, flaps_gekappt, gold, gold_abgelehnt, kaeufe, abgelehnt, semmeln)
    values (p_spieler, date_trunc('hour', now()), left(coalesce(nullif(btrim(p_name), ''), '?'), 24), 1, v_klicks, v_kgekappt, v_flaps, v_fgekappt,
            v_gold, v_gold_ab, v_kaeufe, jsonb_array_length(abgelehnt), v_beitrag)
    on conflict (spieler, stunde) do update set name = excluded.name, anfragen = x.anfragen + 1, klicks = x.klicks + excluded.klicks,
      klicks_gekappt = x.klicks_gekappt + excluded.klicks_gekappt, flaps = x.flaps + excluded.flaps, flaps_gekappt = x.flaps_gekappt + excluded.flaps_gekappt,
      gold = x.gold + excluded.gold, gold_abgelehnt = x.gold_abgelehnt + excluded.gold_abgelehnt, kaeufe = x.kaeufe + excluded.kaeufe,
      abgelehnt = x.abgelehnt + excluded.abgelehnt, semmeln = x.semmeln + excluded.semmeln;

  return jsonb_build_object(
    'id', r.id, 'allein', r.allein, 'pruefung', pruefung, 'jetzt', t1,
    'neuladen', (select (e.wert)::text::float8 from public.einstellungen e where e.schluessel = 'neuladen'), 'name', r.name, 'bank', r.bank, 'lauf', r.lauf, 'alle', r.alle, 'version', r.version, 'rate', w.basis,
    'zahlen', jsonb_build_object('klicks', st->'klicks', 'klickSemmeln', st->'klickSemmeln', 'gold', st->'gold', 'gefangen', st->'gefangen', 'spielzeit', coalesce(st->'spielzeit', '0'::jsonb),
      'gesetzt', coalesce(st->'gesetzt', '0'::jsonb), 'gewonnen', coalesce(st->'gewonnen', '0'::jsonb)),
    'buffs', st->'buffs', 'regen', st->'regen', 'gold', gold, 'wetten', wetten, 'goldZeit', m.gold_zeit,
    'lose', coalesce(st->'lose', '0'::jsonb), 'losLetzte', st->'losLetzte', 'booster', coalesce(st->'booster', '{}'::jsonb),
    'vorrat', coalesce(st->'vorrat', '{}'::jsonb), 'ausgeruestet', coalesce(st->'ausgeruestet', '[]'::jsonb), 'loseKosten', coalesce(st->'loseKosten', '0'::jsonb),
    -- was ein Klick gerade wert ist, damit der Browser genauso rechnet
    'klick', (w.klick + w.anteil * w.basis * public.ws_buff(st, 'prod', t1)) * public.ws_buff(st, 'klick', t1),
    'stand', case when r.version <> coalesce(p_version, -1) or jsonb_array_length(abgelehnt) > 0 then st else null end,
    'abgelehnt', abgelehnt,
    'geschenk', (select x.geschenke from public.staende_mitglieder x where x.stand = r.id and x.spieler = p_spieler),
    'zurueck', (select x.zurueck from public.staende_mitglieder x where x.stand = r.id and x.spieler = p_spieler),
    'mitglieder', (select coalesce(jsonb_agg(jsonb_build_array(x.name, x.beitrag, x.zuletzt > now() - interval '20 seconds', x.spieler = p_spieler) order by x.beitrag desc), '[]'::jsonb)
                   from public.staende_mitglieder x where x.stand = r.id)
  );
end;
$$;

create or replace function public.stand_verlassen(p_code text, p_spieler uuid, p_geheim text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.staende_mitglieder x
   using public.staende g
   where g.id = x.stand and not g.allein and g.code_hash = encode(digest(coalesce(p_code, ''), 'sha256'), 'hex')
     and x.spieler = p_spieler and x.geheim_hash = encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
$$;

revoke all on function public.ws_werte(jsonb, double precision), public.ws_level(double precision), public.ws_buff(jsonb, text, double precision), public.ws_preis(double precision, double precision, double precision),
  public.ws_leer(), public.ws_stempel(jsonb, double precision, double precision) from public, anon, authenticated;
revoke all on function public.stand_anlegen(text, uuid, text, text, jsonb, text) from public;
revoke all on function public.stand_tun(text, uuid, text, text, jsonb, integer) from public;
revoke all on function public.stand_verlassen(text, uuid, text) from public;
grant execute on function public.stand_anlegen(text, uuid, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.stand_tun(text, uuid, text, text, jsonb, integer) to anon, authenticated;
grant execute on function public.stand_verlassen(text, uuid, text) to anon, authenticated;

/* ---------- Bestenliste: nur noch vom Server gerechnete Stände ---------- */

create or replace view public.bestenliste_oeffentlich as
  select s.id, s.name, s.alle as semmeln, coalesce((s.stand->>'rate')::float8, 0) as pro_sekunde, s.zeit as aktualisiert,
         case when s.allein then null else (select count(*)::integer from public.staende_mitglieder x where x.stand = s.id) end as mitglieder,
         s.allein and exists (select 1 from public.staende_mitglieder x join public.admins a on a.id = x.spieler where x.stand = s.id) as admin,
         case when s.allein then (select jsonb_agg(jsonb_build_object('i', k.id, 't', k.text, 'f', k.farbe, 'a', k.von_admin) order by k.von_admin desc, k.id)
           from (select distinct on (k.von_admin, k.text) k.* from public.marken k join public.staende_mitglieder x on x.spieler = k.spieler where x.stand = s.id
                 order by k.von_admin, k.text, k.id) k) end as marken,
         coalesce((s.stand->>'neu')::integer, 0) as neu
  from public.staende s
  where s.alle >= 100
    and not exists (select 1 from public.staende_mitglieder x join public.gesperrt g on g.spieler = x.spieler where x.stand = s.id);
revoke all on public.bestenliste_oeffentlich from anon, authenticated;
grant select on public.bestenliste_oeffentlich to anon, authenticated;

-- Löschen sperrt: der Stand bleibt erhalten (aus der Bestenliste gefiltert), damit der Admin
-- ihn unter "Gesperrte" noch bearbeiten und die Person entsperren kann. Gesperrte können keinen
-- neuen Stand anlegen (siehe stand_anlegen), also legt der Browser nichts neu an.
create or replace function public.admin_loeschen(p_id uuid, p_geheim text, p_ziel uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  insert into public.gesperrt (spieler)
    select x.spieler from public.staende_mitglieder x where x.stand = p_ziel and x.spieler <> p_id
    union select p_ziel where p_ziel <> p_id and exists (select 1 from public.bestenliste where id = p_ziel)
    on conflict do nothing;
  delete from public.bestenliste where id = p_ziel and id <> p_id;
end;
$$;

-- Schummel-Schutz ein- oder ausschalten (nur Admins)
create or replace function public.admin_pruefung(p_id uuid, p_geheim text, p_an boolean)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  if p_an is not null then
    insert into public.einstellungen values ('pruefung', to_jsonb(p_an)) on conflict (schluessel) do update set wert = excluded.wert;
  end if;
  return public.pruefung_an();
end;
$$;

revoke all on function public.admin_pruefung(uuid, text, boolean) from public;
grant execute on function public.admin_pruefung(uuid, text, boolean) to anon, authenticated;
revoke all on function public.pruefung_an() from public, anon, authenticated;

/* ---------- Chat ---------- */
-- Ein Kanal für alle und einer pro Gruppe. Höchstens eine Nachricht alle 2 Sekunden, 500 Zeichen.
-- Level und Admin-Schild kommen vom Server, nicht vom Browser.

create table if not exists public.chat (
  id      bigserial primary key,
  kanal   text not null,
  spieler uuid not null,
  name    text not null,
  level   integer not null default 1,
  admin   boolean not null default false,
  text    text not null,
  zeit    timestamptz not null default now()
);
create index if not exists chat_kanal on public.chat (kanal, id desc);
create table if not exists public.chat_spieler (spieler uuid primary key, geheim_hash text not null, zuletzt timestamptz not null default now());
alter table public.chat enable row level security;
alter table public.chat_spieler enable row level security;
revoke all on public.chat, public.chat_spieler from anon, authenticated;

-- Kanal zum Gruppen-Code (nur für Mitglieder); ohne Code: 'alle'
create or replace function public.chat_kanal(p_code text, p_spieler uuid)
returns text
language sql stable
security definer
set search_path = public, extensions
as $$
  select case when p_code is null or p_code = '' then 'alle' else (
    select g.id::text from public.staende g join public.staende_mitglieder x on x.stand = g.id
    where not g.allein and g.code_hash = encode(digest(p_code, 'sha256'), 'hex') and x.spieler = p_spieler) end;
$$;

create or replace function public.chat_senden(p_spieler uuid, p_geheim text, p_name text, p_text text, p_gruppe text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  c public.chat_spieler%rowtype;
  k text;
  t text;
  n text;
begin
  if p_geheim is null or char_length(p_geheim) < 32 then raise exception 'Ungültiges Geheimnis'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return 'gesperrt'; end if;
  n := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  if n !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then raise exception 'Ungültiger Name'; end if;
  t := btrim(regexp_replace(regexp_replace(coalesce(p_text, ''), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g'));
  if char_length(t) < 1 then return 'leer'; end if;
  t := left(t, 500);
  k := public.chat_kanal(p_gruppe, p_spieler);
  if k is null then return 'kein_kanal'; end if;
  select * into c from public.chat_spieler where spieler = p_spieler for update;
  if found then
    if c.geheim_hash <> h then raise exception 'Falsches Geheimnis'; end if;
    if c.zuletzt > now() - interval '2 seconds' then return 'zu_schnell'; end if;
    update public.chat_spieler set zuletzt = now() where spieler = p_spieler;
  else
    insert into public.chat_spieler (spieler, geheim_hash) values (p_spieler, h);
  end if;
  insert into public.chat (kanal, spieler, name, level, admin, text)
  values (k, p_spieler, n,
    coalesce((select max(public.ws_level(g.alle)) from public.staende g join public.staende_mitglieder x on x.stand = g.id where g.allein and x.spieler = p_spieler), 1),
    exists (select 1 from public.admins where id = p_spieler), t);
  -- alte Nachrichten wegräumen: pro Kanal bleiben die letzten 500
  delete from public.chat where kanal = k and id < (select id from public.chat where kanal = k order by id desc offset 500 limit 1);
  return 'ok';
end;
$$;

create or replace function public.chat_laden(p_spieler uuid, p_gruppe text, p_nach bigint)
returns jsonb
language sql stable
security definer
set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'level', m.level, 'admin', m.admin, 'text', m.text,
           'zeit', floor(extract(epoch from m.zeit) * 1000), 'mein', m.spieler = p_spieler,
           'marken', (select jsonb_agg(jsonb_build_object('i', k.id, 't', k.text, 'f', k.farbe, 'a', k.von_admin) order by k.von_admin desc, k.id) from public.marken k where k.spieler = m.spieler)
         ) order by m.id), '[]'::jsonb)
  from (select * from public.chat
        where kanal = public.chat_kanal(p_gruppe, p_spieler) and id > coalesce(p_nach, 0)
          and spieler not in (select spieler from public.gesperrt)
        order by id desc limit 60) m;
$$;

-- Admin: Nachricht löschen, auf Wunsch den Schreiber sperren
create or replace function public.admin_chat_loeschen(p_id uuid, p_geheim text, p_nachricht bigint, p_sperren boolean)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  wer uuid;
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  select spieler into wer from public.chat where id = p_nachricht;
  delete from public.chat where id = p_nachricht;
  if p_sperren and wer is not null and wer <> p_id then
    insert into public.gesperrt (spieler) values (wer) on conflict do nothing;
    delete from public.chat where spieler = wer;
  end if;
end;
$$;

revoke all on function public.chat_kanal(text, uuid) from public, anon, authenticated;
revoke all on function public.chat_senden(uuid, text, text, text, text), public.chat_laden(uuid, text, bigint), public.admin_chat_loeschen(uuid, text, bigint, boolean) from public;
grant execute on function public.chat_senden(uuid, text, text, text, text), public.chat_laden(uuid, text, bigint), public.admin_chat_loeschen(uuid, text, bigint, boolean) to anon, authenticated;

/* ---------- Schilder und Neuladen ---------- */

-- Eigene Schilder (je bis 200 Zeichen, nicht „Admin“, höchstens 5): p_neu dazugeben, p_weg (Nummer) entfernen.
-- Gibt die eigenen Schilder zurück: {"was": "ok" | "voll" | "ungueltig" | ..., "marken": [{i, t}]}
create or replace function public.marken_eigene(p_spieler uuid, p_geheim text, p_neu text, p_weg bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  t text := btrim(regexp_replace(coalesce(p_neu, ''), '\s+', ' ', 'g'));
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  was text := 'ok';
begin
  if not exists (select 1 from public.staende_mitglieder where spieler = p_spieler and geheim_hash = h)
     and not exists (select 1 from public.chat_spieler where spieler = p_spieler and geheim_hash = h) then
    return jsonb_build_object('was', 'unbekannt', 'marken', '[]'::jsonb);
  end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return jsonb_build_object('was', 'gesperrt', 'marken', '[]'::jsonb); end if;
  if p_weg is not null then
    -- auch Schilder, die man sich auf einem anderen Gerät desselben Stands gegeben hat
    delete from public.marken k where k.id = p_weg and not k.von_admin and (k.spieler = p_spieler or k.spieler in (
      select x2.spieler from public.staende_mitglieder x1 join public.staende g on g.id = x1.stand and g.allein
        join public.staende_mitglieder x2 on x2.stand = x1.stand where x1.spieler = p_spieler));
  end if;
  if t <> '' then
    if t !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._!?&+,:;()''"/#*~-]{1,200}$' or t ~* '(admin|moderat|offiziell)' then was := 'ungueltig';
    elsif exists (select 1 from public.marken where spieler = p_spieler and not von_admin and lower(text) = lower(t)) then was := 'doppelt';
    elsif (select count(*) from public.marken where spieler = p_spieler and not von_admin) >= 5 then was := 'voll';
    else insert into public.marken (spieler, von_admin, text, farbe) values (p_spieler, false, t, 'braun');
    end if;
  end if;
  return jsonb_build_object('was', was, 'marken', coalesce((select jsonb_agg(jsonb_build_object('i', k.id, 't', k.text) order by k.id)
    from public.marken k where k.spieler = p_spieler and not k.von_admin), '[]'::jsonb));
end;
$$;

-- Admin: ein Schild mit Farbe dazugeben (gleicher Text: nur neue Farbe), für einen Eintrag der Bestenliste (Stand)
-- oder den Schreiber einer Chat-Nachricht. Höchstens 10 pro Spieler.
create or replace function public.admin_marke(p_id uuid, p_geheim text, p_stand uuid, p_nachricht bigint, p_text text, p_farbe text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  if p_farbe is null or p_farbe not in ('braun', 'rot', 'gruen', 'blau', 'lila', 'gold', 'schwarz') then p_farbe := 'gold'; end if;
  if char_length(t) > 200 then t := left(t, 200); end if;
  if t = '' then return; end if;
  update public.marken k set farbe = p_farbe where k.von_admin and lower(k.text) = lower(t) and k.spieler in (
    select x.spieler from public.staende_mitglieder x where x.stand = p_stand union select c.spieler from public.chat c where c.id = p_nachricht);
  insert into public.marken (spieler, von_admin, text, farbe)
    select z.spieler, true, t, p_farbe from (
      select x.spieler from public.staende_mitglieder x where x.stand = p_stand union select c.spieler from public.chat c where c.id = p_nachricht) z
    where not exists (select 1 from public.marken k where k.spieler = z.spieler and k.von_admin and lower(k.text) = lower(t))
      and (select count(*) from public.marken k where k.spieler = z.spieler and k.von_admin) < 10;
end;
$$;

-- Admin: alle offenen Spiele laden neu (zum Beispiel nach einem Update)
create or replace function public.admin_neuladen(p_id uuid, p_geheim text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  insert into public.einstellungen values ('neuladen', to_jsonb(floor(extract(epoch from now()) * 1000)))
    on conflict (schluessel) do update set wert = excluded.wert;
end;
$$;

-- Admin: einer Person einen 777×-Boost auf Produktion und Klick für p_sekunden Sekunden geben.
-- Schreibt zwei Buffs (prod und klick) in den Stand; der Server rechnet sie wie jeden anderen Buff.
create or replace function public.admin_boost(p_id uuid, p_geheim text, p_ziel uuid, p_sekunden double precision)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  st    jsonb;
  t1    double precision := floor(extract(epoch from now()) * 1000);
  dauer double precision;
  bis   double precision;
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  -- NaN ist in Postgres größer als alles, darum ausdrücklich prüfen
  if p_sekunden is null or p_sekunden = 'NaN'::float8 or p_sekunden <= 0 then
    return jsonb_build_object('fehler', 'ungueltig');
  end if;
  dauer := least(86400, p_sekunden) * 1000;  -- höchstens 24 Stunden
  bis := t1 + dauer;
  select stand into st from public.staende where id = p_ziel for update;
  if not found then return jsonb_build_object('fehler', 'weg'); end if;
  -- bestehende prod/klick-Buffs ersetzen, dann die beiden 777er anhängen
  st := jsonb_set(st, '{buffs}',
    coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(st->'buffs', '[]'::jsonb)) x
              where x->>'art' not in ('prod', 'klick')), '[]'::jsonb)
    || jsonb_build_array(
         jsonb_build_object('art', 'prod',  'mal', 777, 'von', t1, 'bis', bis, 'dauer', dauer),
         jsonb_build_object('art', 'klick', 'mal', 777, 'von', t1, 'bis', bis, 'dauer', dauer)));
  update public.staende set stand = st, version = version + 1, zeit = now() where id = p_ziel;
  insert into public.protokoll (spieler, name, art, text)
    select x.spieler, x.name, 'geschenk', 'Admin-Boost 777× für ' || round(dauer / 1000)::text || ' Sekunden'
    from public.staende_mitglieder x where x.stand = p_ziel;
  return jsonb_build_object('bis', bis, 'sek', round(dauer / 1000));
end;
$$;

revoke all on function public.marken_eigene(uuid, text, text, bigint), public.admin_marke(uuid, text, uuid, bigint, text, text), public.admin_neuladen(uuid, text), public.admin_boost(uuid, text, uuid, double precision) from public;
grant execute on function public.marken_eigene(uuid, text, text, bigint), public.admin_marke(uuid, text, uuid, bigint, text, text), public.admin_neuladen(uuid, text), public.admin_boost(uuid, text, uuid, double precision) to anon, authenticated;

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

/* ---------- Sperren verwalten ---------- */
-- Liste der Gesperrten (mit dem zuletzt bekannten Namen) und Entsperren, nur für Admins.
-- p_entsperren: eine Spieler-ID; p_alle: alle entsperren.
create or replace function public.admin_gesperrte(p_id uuid, p_geheim text, p_entsperren uuid, p_alle boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  if p_alle then delete from public.gesperrt;
  elsif p_entsperren is not null then delete from public.gesperrt where spieler = p_entsperren;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('spieler', g.spieler, 'seit', floor(extract(epoch from g.seit) * 1000),
            'name', coalesce((select x.name from public.staende_mitglieder x where x.spieler = g.spieler order by x.zuletzt desc limit 1),
                             (select c.name from public.chat c where c.spieler = g.spieler order by c.id desc limit 1),
                             (select b.name from public.bestenliste b where b.id = g.spieler), '?')) order by g.seit desc), '[]'::jsonb)
          from public.gesperrt g);
end;
$$;
revoke all on function public.admin_gesperrte(uuid, text, uuid, boolean) from public;
grant execute on function public.admin_gesperrte(uuid, text, uuid, boolean) to anon, authenticated;

-- Admin: den (Einzel-)Stand einer Person bearbeiten. Stammkunden, Wurstsemmeln (zählt fürs Level)
-- und die Verbesserungen setzen. Alle Bearbeitungs-Parameter null = nur lesen (zum Vorbelegen).
-- p_ups / p_baum: 'alle' schaltet alles frei, 'keine' entfernt alles, null lässt es, wie es ist.
create or replace function public.admin_bearbeiten(p_id uuid, p_geheim text, p_ziel uuid,
  p_stamm double precision, p_alle double precision, p_ups text, p_baum text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  sid uuid;
  st jsonb;
  v_alle double precision;
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  select s.id, s.stand, s.alle into sid, st, v_alle
    from public.staende s join public.staende_mitglieder x on x.stand = s.id
    where s.allein and x.spieler = p_ziel
    order by s.alle desc limit 1
    for update;
  if sid is null then return jsonb_build_object('fehler', 'weg'); end if;

  if p_stamm is not null and p_stamm <> 'NaN'::float8 and p_stamm <> 'Infinity'::float8 and p_stamm <> '-Infinity'::float8 then
    st := jsonb_set(st, '{stamm}', to_jsonb(greatest(0, least(1e18, p_stamm))));
  end if;
  if p_ups = 'alle' then
    st := jsonb_set(st, '{ups}', coalesce((select jsonb_agg(a.id) from public.spiel_aktionen a), '[]'::jsonb));
  elsif p_ups = 'keine' then
    st := jsonb_set(st, '{ups}', '[]'::jsonb);
  end if;
  if p_baum = 'alle' then
    st := jsonb_set(st, '{baum}', coalesce((select jsonb_agg(b.id) from public.spiel_baum b), '[]'::jsonb));
  elsif p_baum = 'keine' then
    st := jsonb_set(st, '{baum}', '[]'::jsonb);
  end if;

  if p_alle is not null and p_alle <> 'NaN'::float8 and p_alle <> 'Infinity'::float8 and p_alle <> '-Infinity'::float8 then
    v_alle := greatest(0, least(1e60, p_alle));
    update public.staende set stand = st, bank = v_alle, lauf = v_alle, alle = v_alle, version = version + 1, zeit = now() where id = sid;
  else
    update public.staende set stand = st, version = version + 1, zeit = now() where id = sid;
  end if;

  select stand, alle into st, v_alle from public.staende where id = sid;
  return jsonb_build_object(
    'stamm', coalesce((st->>'stamm')::float8, 0),
    'alle', v_alle,
    'level', public.ws_level(v_alle),
    'ups', jsonb_array_length(coalesce(st->'ups', '[]'::jsonb)),
    'baum', jsonb_array_length(coalesce(st->'baum', '[]'::jsonb)),
    'ups_max', (select count(*) from public.spiel_aktionen),
    'baum_max', (select count(*) from public.spiel_baum));
end;
$$;
revoke all on function public.admin_bearbeiten(uuid, text, uuid, double precision, double precision, text, text) from public;
grant execute on function public.admin_bearbeiten(uuid, text, uuid, double precision, double precision, text, text) to anon, authenticated;

-- Admin: wer gerade spielt. Mitglieder, die in den letzten 40 Sekunden gemeldet haben, gelten als online.
create or replace function public.admin_online(p_id uuid, p_geheim text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  return (
    select jsonb_build_object(
      'anzahl', count(*),
      'staende', count(distinct x.stand),
      'spieler', coalesce(jsonb_agg(jsonb_build_object(
          'name', x.name, 'stand', g.name, 'allein', g.allein,
          'vor', floor(extract(epoch from (now() - x.zuletzt)))
        ) order by x.zuletzt desc), '[]'::jsonb)
    )
    from public.staende_mitglieder x
    join public.staende g on g.id = x.stand
    where x.zuletzt > now() - interval '40 seconds'
  );
end;
$$;
revoke all on function public.admin_online(uuid, text) from public;
grant execute on function public.admin_online(uuid, text) to anon, authenticated;

/* ---------- Schilder entfernen ---------- */
-- Admin: ein Schild entfernen (über seine Nummer), egal ob selbst gegeben oder vom Admin
create or replace function public.admin_schild_weg(p_id uuid, p_geheim text, p_marke bigint)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  delete from public.marken where id = p_marke;
end;
$$;
revoke all on function public.admin_schild_weg(uuid, text, bigint) from public;
grant execute on function public.admin_schild_weg(uuid, text, bigint) to anon, authenticated;

/* ---------- Flappy Wurstsemmel: Bestenliste ---------- */
-- Ein Rekord zählt nur, wenn der Server seit der letzten Meldung mindestens so viele Flügelschläge gezählt hat,
-- wie Würstel geschafft wurden (jedes Würstel braucht mindestens einen).
create table if not exists public.flappy_rekorde (
  spieler uuid primary key,
  name    text not null,
  punkte  integer not null check (punkte > 0),
  zeit    timestamptz not null default now()
);
alter table public.flappy_rekorde enable row level security;
revoke all on public.flappy_rekorde from anon, authenticated;

create or replace view public.flappy_oeffentlich as
  select f.name, f.punkte, f.zeit from public.flappy_rekorde f
  where f.spieler not in (select spieler from public.gesperrt);
revoke all on public.flappy_oeffentlich from anon, authenticated;
grant select on public.flappy_oeffentlich to anon, authenticated;

-- Gibt den eigenen Rekord und den Platz zurück: {"was": "ok" | "zu_wenig" | ..., "rekord": n, "platz": n}
create or replace function public.flappy_melden(p_spieler uuid, p_geheim text, p_name text, p_punkte integer)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  frei double precision;
  n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  was text := 'ok';
  r integer;
begin
  if not exists (select 1 from public.staende_mitglieder where spieler = p_spieler and geheim_hash = h) then
    return jsonb_build_object('was', 'unbekannt');
  end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return jsonb_build_object('was', 'gesperrt'); end if;
  if n !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$' then n := '?'; end if;
  select sum(flappy_zaehler - flappy_gemeldet) into frei from public.staende_mitglieder where spieler = p_spieler;
  if p_punkte is null or p_punkte < 1 or p_punkte > 100000 then was := 'ungueltig';
  elsif p_punkte > coalesce(frei, 0) and public.pruefung_an() then
    was := 'zu_wenig';
    perform public.ws_log(p_spieler, n, 'flappy', case when p_punkte > coalesce(frei, 0) + 5 then 'Sicher geschummelt: Flappy-Rekord von ' || p_punkte || ' gemeldet, aber seit dem letzten nur ' || floor(coalesce(frei, 0))::bigint || ' Flügelschläge gemacht' else 'Flappy-Rekord knapp ohne genug Flügelschläge (Verbindung?)' end, p_punkte > coalesce(frei, 0) + 5);
  else
    if p_punkte > coalesce((select punkte from public.flappy_rekorde where spieler = p_spieler), 0) then
      perform public.ws_log(p_spieler, n, 'flappy', 'Neuer Flappy-Rekord: ' || p_punkte, false);
    end if;
    update public.staende_mitglieder set flappy_gemeldet = flappy_zaehler where spieler = p_spieler;
    insert into public.flappy_rekorde (spieler, name, punkte) values (p_spieler, n, p_punkte)
      on conflict (spieler) do update set name = excluded.name,
        punkte = greatest(flappy_rekorde.punkte, excluded.punkte),
        zeit = case when excluded.punkte > flappy_rekorde.punkte then now() else flappy_rekorde.zeit end;
  end if;
  select punkte into r from public.flappy_rekorde where spieler = p_spieler;
  return jsonb_build_object('was', was, 'rekord', r,
    'platz', case when r is null then null else 1 + (select count(*) from public.flappy_oeffentlich o where o.punkte > r) end);
end;
$$;
revoke all on function public.flappy_melden(uuid, text, text, integer) from public;
grant execute on function public.flappy_melden(uuid, text, text, integer) to anon, authenticated;

/* ---------- Admin: jemandem ein besonderes Gurkerl schicken ---------- */
-- p_ziel: der Stand aus der Bestenliste; bei einer Gruppe bekommen es alle außer dem Admin selbst
create or replace function public.admin_geschenk(p_id uuid, p_geheim text, p_ziel uuid)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  n integer;
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  update public.staende_mitglieder set geschenke = least(geschenke + 1, 20) where stand = p_ziel and spieler <> p_id;
  get diagnostics n = row_count;
  insert into public.protokoll (spieler, name, art, text)
    select x.spieler, x.name, 'geschenk', '777×-Gurkerl vom Admin geschickt' from public.staende_mitglieder x where x.stand = p_ziel and x.spieler <> p_id;
  return n;
end;
$$;
revoke all on function public.admin_geschenk(uuid, text, uuid) from public;
grant execute on function public.admin_geschenk(uuid, text, uuid) to anon, authenticated;

/* ---------- Admin: Wurstsemmeln schenken (oder abziehen) ---------- */
-- Legt p_menge auf Kassa, Lauf und Alle des Zielstands drauf, damit es wie verdiente Semmeln zählt
-- (also auch fürs Level und die Bestenliste). Negativ zieht ab, nichts fällt unter 0.
create or replace function public.admin_schenken(p_id uuid, p_geheim text, p_ziel uuid, p_menge double precision)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_alle double precision;
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  -- Achtung: in Postgres ist NaN = NaN wahr und NaN gilt als größter Wert, darum ausdrücklich prüfen
  if p_menge is null or p_menge = 'NaN'::float8 or p_menge = 'Infinity'::float8 or p_menge = '-Infinity'::float8 then
    return jsonb_build_object('fehler', 'ungueltig');
  end if;
  p_menge := greatest(-1e60, least(1e60, p_menge));  -- damit nichts überläuft
  update public.staende set
    bank = greatest(0, bank + p_menge),
    lauf = greatest(0, lauf + p_menge),
    alle = greatest(0, alle + p_menge),
    version = version + 1,
    zeit = now()
  where id = p_ziel
  returning alle into v_alle;
  if not found then return jsonb_build_object('fehler', 'weg'); end if;
  insert into public.protokoll (spieler, name, art, text)
    select x.spieler, x.name, 'geschenk',
      case when p_menge >= 0 then 'Wurstsemmeln vom Admin geschenkt: ' else 'Wurstsemmeln vom Admin abgezogen: ' end
        || trim(to_char(abs(p_menge), '9.99EEEE'))
    from public.staende_mitglieder x where x.stand = p_ziel;
  return jsonb_build_object('alle', v_alle);
end;
$$;
revoke all on function public.admin_schenken(uuid, text, uuid, double precision) from public;
grant execute on function public.admin_schenken(uuid, text, uuid, double precision) to anon, authenticated;

/* ---------- Admin: Protokoll ansehen ---------- */
-- ohne p_spieler: alle, die in den letzten 30 Tagen da waren, Auffällige zuerst.
-- mit p_spieler: Stunden und Ereignisse dieser Person.
-- p_geprueft: alles bisher als in Ordnung abhaken. p_sperren: eigenen Stand löschen und sperren.
create or replace function public.admin_protokoll(p_id uuid, p_geheim text, p_spieler uuid, p_geprueft uuid, p_sperren uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  delete from public.protokoll_stunden where stunde < now() - interval '30 days';
  delete from public.protokoll where zeit < now() - interval '30 days';
  if p_geprueft is not null then
    insert into public.protokoll_geprueft (spieler, bis) values (p_geprueft, now()) on conflict (spieler) do update set bis = now();
    perform public.ws_log(p_geprueft, (select name from public.protokoll_stunden where spieler = p_geprueft order by stunde desc limit 1), 'geprueft', 'Vom Admin geprüft', false);
  end if;
  if p_sperren is not null and p_sperren <> p_id then
    -- Stand bleibt erhalten (nur aus der Bestenliste gefiltert), zum Bearbeiten unter "Gesperrte"
    insert into public.gesperrt (spieler) values (p_sperren) on conflict do nothing;
    perform public.ws_log(p_sperren, (select name from public.protokoll_stunden where spieler = p_sperren order by stunde desc limit 1), 'gesperrt', 'Vom Admin gesperrt', false);
  end if;
  if p_spieler is not null then
    return jsonb_build_object(
      'gruende', public.ws_gruende(p_spieler),
      'gesperrt', exists (select 1 from public.gesperrt where spieler = p_spieler),
      'stunden', coalesce((select jsonb_agg(to_jsonb(x) - 'spieler' - 'name' order by x.stunde desc) from (
        select * from public.protokoll_stunden where spieler = p_spieler order by stunde desc limit 72) x), '[]'::jsonb),
      'ereignisse', coalesce((select jsonb_agg(jsonb_build_object('zeit', e.zeit, 'text', e.text, 'verdacht', e.verdacht) order by e.zeit desc) from (
        select * from public.protokoll where spieler = p_spieler order by zeit desc limit 150) e), '[]'::jsonb));
  end if;
  return coalesce((select jsonb_agg(z order by jsonb_array_length(z->'gruende') > 0 desc, z->>'letzte' desc) from (
    select jsonb_build_object(
      'spieler', a.spieler,
      'name', (select x.name from public.protokoll_stunden x where x.spieler = a.spieler order by x.stunde desc limit 1),
      'letzte', a.letzte,
      'klicks', (select coalesce(sum(x.klicks), 0) from public.protokoll_stunden x where x.spieler = a.spieler and x.stunde > now() - interval '24 hours'),
      'semmeln', (select coalesce(sum(x.semmeln), 0) from public.protokoll_stunden x where x.spieler = a.spieler and x.stunde > now() - interval '24 hours'),
      'admin', exists (select 1 from public.admins d where d.id = a.spieler),
      'gesperrt', exists (select 1 from public.gesperrt g where g.spieler = a.spieler),
      'gruende', public.ws_gruende(a.spieler)) z
    from (select spieler, max(stunde) letzte from public.protokoll_stunden group by spieler order by max(stunde) desc limit 300) a
  ) y), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_protokoll(uuid, text, uuid, uuid, uuid) from public;
grant execute on function public.admin_protokoll(uuid, text, uuid, uuid, uuid) to anon, authenticated;

/* ---------- Ein geschenktes Gurkerl dem Admin zurückschenken ---------- */
-- geht nur, wenn man selbst eins vom Admin erwischt hat (zurueck > 0); die Admins bekommen dann eins
create or replace function public.geschenk_zurueck(p_spieler uuid, p_geheim text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  n text;
begin
  update public.staende_mitglieder set zurueck = zurueck - 1
   where ctid = (select ctid from public.staende_mitglieder where spieler = p_spieler and geheim_hash = h and zurueck > 0 limit 1)
   returning name into n;
  if not found then return 'keins'; end if;
  update public.staende_mitglieder x set geschenke = least(x.geschenke + 1, 20)
   where x.spieler in (select id from public.admins) and x.spieler <> p_spieler
     and x.stand = (select y.stand from public.staende_mitglieder y where y.spieler = x.spieler order by y.zuletzt desc limit 1);
  perform public.ws_log(p_spieler, n, 'geschenk', '777×-Gurkerl dem Admin zurückgeschenkt', false);
  return 'ok';
end;
$$;
revoke all on function public.geschenk_zurueck(uuid, text) from public;
grant execute on function public.geschenk_zurueck(uuid, text) to anon, authenticated;


/* ---------- Eigene Beläge: Bilder von Spielern für Wurst, Gurkerl und Semmel ---------- */
-- Der Browser verkleinert jedes Bild auf 256×256 (JPEG), dazu ein kleines Vorschaubild für die Liste.
-- Gleich für alle sichtbar; löschen können die Person selbst und der Admin. Gesperrte verschwinden mit.
create table if not exists public.eigene_belaege (
  id       uuid primary key default gen_random_uuid(),
  spieler  uuid not null,
  name     text not null,
  von      text not null,
  wurst    text,
  gurkerl  text,
  semmel   text,
  vorschau text not null,
  zeit     timestamptz not null default now()
);
create index if not exists eigene_belaege_zeit on public.eigene_belaege (zeit desc);
alter table public.eigene_belaege enable row level security;
revoke all on public.eigene_belaege from anon, authenticated;

-- gibt die neue id zurück, oder: 'unbekannt', 'gesperrt', 'zu_frueh' (Level zu klein), 'zu_viele', 'ungueltig'
create or replace function public.belag_hochladen(p_spieler uuid, p_geheim text, p_name text, p_wurst text, p_gurkerl text, p_semmel text, p_vorschau text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  von text;
  neu uuid;
  bild text;
begin
  select m.name into von from public.staende_mitglieder m where m.spieler = p_spieler and m.geheim_hash = h order by m.zuletzt desc limit 1;
  if not found then return 'unbekannt'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return 'gesperrt'; end if;
  -- erst ab einer Million Wurstsemmeln, damit niemand schnell ein Wegwerf-Konto dafür anlegt
  if coalesce((select max(s.alle) from public.staende s join public.staende_mitglieder m on m.stand = s.id where m.spieler = p_spieler), 0) < 1e6
     and not public.ist_admin(p_spieler, p_geheim) then return 'zu_frueh'; end if;
  if (select count(*) from public.eigene_belaege where spieler = p_spieler) >= 5
     or exists (select 1 from public.eigene_belaege where spieler = p_spieler and zeit > now() - interval '1 minute') then return 'zu_viele'; end if;
  if n !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._!?''-]{2,30}$' then return 'ungueltig'; end if;
  if coalesce(p_wurst, p_gurkerl, p_semmel) is null then return 'ungueltig'; end if;
  foreach bild in array array[p_wurst, p_gurkerl, p_semmel] loop
    if bild is not null and (char_length(bild) > 90000 or bild !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then return 'ungueltig'; end if;
  end loop;
  if p_vorschau is null or char_length(p_vorschau) > 12000 or p_vorschau !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' then return 'ungueltig'; end if;
  insert into public.eigene_belaege (spieler, name, von, wurst, gurkerl, semmel, vorschau)
    values (p_spieler, n, von, p_wurst, p_gurkerl, p_semmel, p_vorschau) returning id into neu;
  perform public.ws_log(p_spieler, von, 'belag', 'Eigenen Belag hochgeladen: ' || n, false);
  return neu::text;
end;
$$;
revoke all on function public.belag_hochladen(uuid, text, text, text, text, text, text) from public;
grant execute on function public.belag_hochladen(uuid, text, text, text, text, text, text) to anon, authenticated;

-- Liste für den Belag-Dialog (nur Vorschaubilder, die großen Bilder holt belag_bilder)
create or replace function public.belaege_liste(p_spieler uuid)
returns jsonb
language sql stable
security definer
set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'von', e.von, 'vorschau', e.vorschau, 'eigen', e.spieler = p_spieler) order by e.zeit desc), '[]'::jsonb)
    from (select * from public.eigene_belaege x where not exists (select 1 from public.gesperrt g where g.spieler = x.spieler) order by x.zeit desc limit 100) e;
$$;
revoke all on function public.belaege_liste(uuid) from public;
grant execute on function public.belaege_liste(uuid) to anon, authenticated;

create or replace function public.belag_bilder(p_id uuid)
returns jsonb
language sql stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object('id', e.id, 'name', e.name, 'wurst', e.wurst, 'gurkerl', e.gurkerl, 'semmel', e.semmel)
    from public.eigene_belaege e where e.id = p_id and not exists (select 1 from public.gesperrt g where g.spieler = e.spieler);
$$;
revoke all on function public.belag_bilder(uuid) from public;
grant execute on function public.belag_bilder(uuid) to anon, authenticated;

-- löschen: die Person, die ihn hochgeladen hat, oder ein Admin
create or replace function public.belag_loeschen(p_spieler uuid, p_geheim text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
  n text;
begin
  if public.ist_admin(p_spieler, p_geheim) then
    delete from public.eigene_belaege where id = p_id returning name into n;
    if found then perform public.ws_log(p_spieler, 'Admin', 'belag', 'Belag gelöscht: ' || n, false); end if;
  elsif exists (select 1 from public.staende_mitglieder m where m.spieler = p_spieler and m.geheim_hash = h) then
    delete from public.eigene_belaege where id = p_id and spieler = p_spieler;
  else
    return false;
  end if;
  return found;
end;
$$;
revoke all on function public.belag_loeschen(uuid, text, uuid) from public;
grant execute on function public.belag_loeschen(uuid, text, uuid) to anon, authenticated;
