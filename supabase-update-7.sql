-- Update für den Wurstsemmel-Clicker: Admins können jedes Schild mit einem Tipp entfernen.
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.

/* ---------- Schilder entfernen ---------- */
-- Admin: ein Schild entfernen, egal ob selbst gegeben oder vom Admin (p_von_admin sagt, welches).
-- Ziel ist ein Eintrag der Bestenliste (p_stand) oder der Schreiber einer Chat-Nachricht (p_nachricht).
create or replace function public.admin_marke_weg(p_id uuid, p_geheim text, p_stand uuid, p_nachricht bigint, p_von_admin boolean)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ist_admin(p_id, p_geheim) then raise exception 'Kein Admin'; end if;
  delete from public.marken
   where von_admin = coalesce(p_von_admin, true)
     and spieler in (select x.spieler from public.staende_mitglieder x where x.stand = p_stand
                     union select c.spieler from public.chat c where c.id = p_nachricht);
end;
$$;
revoke all on function public.admin_marke_weg(uuid, text, uuid, bigint, boolean) from public;
grant execute on function public.admin_marke_weg(uuid, text, uuid, bigint, boolean) to anon, authenticated;
