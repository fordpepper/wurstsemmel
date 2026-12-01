-- Update für den Wurstsemmel-Clicker: die Bestenliste zeigt, wie oft jemand neu aufgesperrt hat
-- (dann ist „pro Sekunde“ wieder klein, obwohl schon viel gemacht wurde).
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.

create or replace view public.bestenliste_oeffentlich as
  select s.id, s.name, s.alle as semmeln, coalesce((s.stand->>'rate')::float8, 0) as pro_sekunde, s.zeit as aktualisiert,
         case when s.allein then null else (select count(*)::integer from public.staende_mitglieder x where x.stand = s.id) end as mitglieder,
         s.allein and exists (select 1 from public.staende_mitglieder x join public.admins a on a.id = x.spieler where x.stand = s.id) as admin,
         case when s.allein then (select jsonb_agg(jsonb_build_object('t', k.text, 'f', k.farbe, 'a', k.von_admin) order by k.von_admin desc)
           from (select distinct on (k.von_admin) k.* from public.marken k join public.staende_mitglieder x on x.spieler = k.spieler where x.stand = s.id) k) end as marken,
         coalesce((s.stand->>'neu')::integer, 0) as neu
  from public.staende s
  where s.alle >= 100;
revoke all on public.bestenliste_oeffentlich from anon, authenticated;
grant select on public.bestenliste_oeffentlich to anon, authenticated;
