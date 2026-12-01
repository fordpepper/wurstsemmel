-- Update für den Wurstsemmel-Clicker: alle Sperren aufheben und Sperren künftig unter Verwalten anzeigen
-- und einzeln aufheben. In Supabase: SQL Editor → New query → alles einfügen → Run.

-- alle entsperren
delete from public.gesperrt;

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
