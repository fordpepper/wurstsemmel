# Wurstsemmel-Clicker

Ein Klickspiel aus Wien: Klick auf die Wurstsemmel, stell Personal ein, sperr Betriebe auf und bau dir ein Semmelimperium, vom Lehrbuben bis zum Paralleluniversum.

**Spielen:** https://fordpepper.github.io/wurstsemmel-clicker/

## Was es gibt

- 12 Arten von Personal und Betrieben mit je 8 Verbesserungen, dazu Beläge, Werkzeug und Verbesserungen für den ganzen Betrieb
- Echte Fotos statt Zeichnungen (Bildnachweise im Spiel unter Optionen)
- Goldene Gurkerl mit fünf verschiedenen Wirkungen, darunter ein Semmelregen
- Stadtnachrichten und Sprüche aus der Schlange, die sich nach Spielstand, Tageszeit und Wochentag richten
- Stempelkarte mit 69 Stempeln, jeder bringt 1 % mehr
- Neu aufsperren mit Stammkunden als dauerhaftem Bonus
- „Pro Sekunde“ zählt auch das Klicken mit
- Die Zeit, in der das Spiel zu war, wird voll nachgerechnet
- Kassabuch mit den letzten Ein- und Ausgaben
- Läuft immer nur in einem Tab, damit sich zwei Tabs nicht gegenseitig den Spielstand überschreiben
- Online-Bestenliste mit eigenem oder zufälligem Namen

## Bestenliste einrichten (Supabase)

1. Auf https://supabase.com ein kostenloses Projekt anlegen.
2. Im Projekt: **SQL Editor → New query**, den Inhalt von `supabase.sql` einfügen und **Run** drücken.
3. Unter **Project Settings → API** die *Project URL* und den *anon public* Schlüssel kopieren und in `config.js` eintragen.

Der anon-Schlüssel ist dafür gedacht, öffentlich im Browser zu stehen. Schreiben geht nur über die Funktion `punkte_melden`, die Namen prüft, zu häufige Meldungen ignoriert und unplausible Sprünge ablehnt. Ganz betrugssicher ist eine Bestenliste für ein Spiel, das im Browser läuft, nie.

## Technik

Reines HTML, CSS und JavaScript, kein Build. Schriften: Archivo und Source Serif 4 (SIL Open Font License), lokal in `fonts/`. Fotos von Wikimedia Commons, Details in `credits.js`.
