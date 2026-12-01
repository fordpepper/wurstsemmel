-- Update für den Wurstsemmel-Clicker: Schilder dürfen bis 200 Zeichen lang sein (statt 16).
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Kann gefahrlos mehrmals laufen.

alter table public.marken drop constraint if exists marken_text_check;
alter table public.marken add constraint marken_text_check check (char_length(text) between 1 and 200);

-- Eigenes Schild (bis 200 Zeichen, nicht „Admin“); leer löscht es
create or replace function public.marke_setzen(p_spieler uuid, p_geheim text, p_text text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
  h text := encode(digest(coalesce(p_geheim, ''), 'sha256'), 'hex');
begin
  if not exists (select 1 from public.staende_mitglieder where spieler = p_spieler and geheim_hash = h)
     and not exists (select 1 from public.chat_spieler where spieler = p_spieler and geheim_hash = h) then return 'unbekannt'; end if;
  if exists (select 1 from public.gesperrt where spieler = p_spieler) then return 'gesperrt'; end if;
  if t = '' then delete from public.marken where spieler = p_spieler and not von_admin; return 'ok'; end if;
  if t !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._!?&+,:;()''"/#*~-]{1,200}$' or t ~* '(admin|moderat|offiziell)' then return 'ungueltig'; end if;
  insert into public.marken (spieler, von_admin, text, farbe) values (p_spieler, false, t, 'braun')
    on conflict (spieler, von_admin) do update set text = excluded.text;
  return 'ok';
end;
$$;

-- Admin: Schild mit Farbe vergeben, für einen Eintrag der Bestenliste (Stand) oder den Schreiber einer Chat-Nachricht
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
  if t = '' then
    delete from public.marken where von_admin and spieler in (
      select x.spieler from public.staende_mitglieder x where x.stand = p_stand union select c.spieler from public.chat c where c.id = p_nachricht);
  else
    insert into public.marken (spieler, von_admin, text, farbe)
      select z.spieler, true, t, p_farbe from (
        select x.spieler from public.staende_mitglieder x where x.stand = p_stand union select c.spieler from public.chat c where c.id = p_nachricht) z
      on conflict (spieler, von_admin) do update set text = excluded.text, farbe = excluded.farbe;
  end if;
end;
$$;

