-- Klicken lohnt sich mehr: jeder Klick bringt 5 % der Produktion pro Sekunde, die vier Belag-Verbesserungen
-- (Pfefferoni, Kren, Emmentaler, Zwiebelringe) je 2 % statt 1 %. Für Projekte, in denen supabase-server.sql
-- schon gelaufen ist. In Supabase: SQL Editor → New query → einfügen → Run.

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
