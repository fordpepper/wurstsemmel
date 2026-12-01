# Wurstsemmel-Clicker

Ein Klickspiel aus Wien: Klick auf die Wurstsemmel, stell Personal ein, sperr Betriebe auf und bau dir ein Semmelimperium, vom Lehrbuben bis zum Paralleluniversum.

**Spielen:** https://fordpepper.github.io/wurstsemmel/

## Was es gibt

- 12 Arten von Personal und Betrieben mit je 8 Verbesserungen, dazu Beläge, Werkzeug und Verbesserungen für den ganzen Betrieb
- Eine 3D-Wurstsemmel mit Extrawurst und Gurkerl, die sich dreht (eigene kleine WebGL-Darstellung, ohne Bibliothek)
- Musik, die laufend neu komponiert wird und sich auch nach Stunden nicht wiederholt, dazu Geräusche; alles live erzeugt, keine Tondateien
- Fotos für Personal und Betriebe, Icons für die Verbesserungen (Bildnachweise im Spiel unter Optionen)
- Goldene Gurkerl mit fünf verschiedenen Wirkungen, darunter ein Semmelregen
- Stadtnachrichten und Sprüche aus der Schlange, die sich nach Spielstand, Tageszeit und Wochentag richten
- Stempelkarte mit 69 Stempeln, jeder bringt 1 % mehr
- Neu aufsperren mit Stammkunden als dauerhaftem Bonus
- „Pro Sekunde“ zählt auch das Klicken mit
- Die Zeit, in der das Spiel zu war, wird voll nachgerechnet
- Kassabuch mit den letzten Ein- und Ausgaben
- Läuft immer nur in einem Tab, damit sich zwei Tabs nicht gegenseitig den Spielstand überschreiben
- Online-Bestenliste mit eigenem oder zufälligem Namen; Admins können Einträge löschen
- Auf mehreren Geräten spielen: den 6-stelligen Code unter Optionen am anderen Gerät eingeben
- Gruppen: mehrere Leute mit eigenem Namen klicken an derselben Semmel und kaufen gemeinsam ein; Gruppen stehen auch in der Bestenliste
- Spielstände liegen am Server, der selbst nachrechnet (Produktion, Preise, Klicks, Goldene Gurkerl): Punkte lassen sich nicht im Browser verändern. Admins können den Schutz aus- und einschalten und Spieler löschen und sperren
- Konten mit Benutzername und Passwort: auf jedem Gerät anmelden und weiterspielen
- Tempo: schnell hintereinander klicken bringt bis zu 2,5-mal so viel pro Klick
- Feedback aus dem Spiel, Admins lesen es unter Verwalten
- Spielzeit am Server (übers Konto auf allen Geräten), ein Biss-Geräusch aus sechs vorberechneten Varianten
- Chat für alle und pro Gruppe (Admins können Nachrichten löschen und Schreiber sperren)
- Schilder neben dem Namen: ein eigenes, dazu farbige vom Admin; Admins können alle offenen Spiele neu laden lassen
- Level (jedes bringt 1 % mehr) mit Titeln vom Lehrbub bis zum Herrscher des Multiversums; Schilder mit Level, Admin und Gruppe in der Bestenliste
- Elf Beläge und Semmeln zum Freispielen, von Extrawurst und Leberkäse bis Regenbogenwurst, Mozartsemmel, Weltraum-, Höllen-, Disco- und Goldsemmel
- Kaufen in Mengen von 1, 10, 100 oder so viele, wie sich ausgehen; alle leistbaren Verbesserungen auf einmal
- Leertaste klickt die Semmel (beim Loslassen)
- Alles liegt auf einem Schneidbrett aus Buche, das das Spiel selbst mitbringt

## Bestenliste einrichten (Supabase)

1. Auf https://supabase.com ein kostenloses Projekt anlegen.
2. Im Projekt: **SQL Editor → New query**, den Inhalt von `supabase.sql` einfügen und **Run** drücken. Danach `supabase-update.sql` (Admin) und `supabase-server.sql` (Spielstände am Server, Gruppen, Chat, Konten, neue Bestenliste). Wer `supabase-server.sql` schon früher ausgeführt hat, braucht danach noch `supabase-update-2.sql`, `supabase-update-3.sql` und `supabase-update-4.sql`.
3. Unter **Project Settings → API** die *Project URL* und den *anon public* Schlüssel kopieren und in `config.js` eintragen.

Der anon-Schlüssel ist dafür gedacht, öffentlich im Browser zu stehen. Der Browser meldet nur, was passiert ist (Klicks, Käufe, Goldene Gurkerl); `stand_tun` rechnet daraus selbst, begrenzt Klicks auf 20 pro Sekunde und Gurkerl auf eines alle 25 Sekunden. Ein Autoklicker im Rahmen dieser Grenzen bleibt möglich.

## Technik

HTML, CSS und JavaScript ohne Framework und ohne Build-Schritt. `semmel3d.js` zeichnet Semmel und Goldenes Gurkerl mit WebGL (nur solange sichtbar, höchstens 30 Bilder pro Sekunde); ohne WebGL zeigt das Spiel ein Bild. `ton.js` erzeugt Musik und Geräusche mit der Web Audio API. Schriften: Archivo und Source Serif 4 (SIL Open Font License), auf die gebrauchten Zeichen verkleinert, in `fonts/`. Fotos von Wikimedia Commons, Details in `credits.js`. Icons von Lucide (ISC, siehe `LICENSE-lucide.txt`).
