# Wurstsemmel-Clicker

Ein Klickspiel aus Graz: Klick auf die Wurstsemmel, stell Personal ein, sperr Betriebe auf und bau dir ein Semmelimperium, vom Lehrbuben bis zur Jause am Ende der Zeit.

**Spielen:** https://fordpepper.github.io/wurstsemmel/

## Was es gibt

- 20 Arten von Personal und Betrieben mit je 11 Verbesserungen, dazu Beläge, Werkzeug und Verbesserungen für den ganzen Betrieb
- Eine 3D-Wurstsemmel mit Extrawurst und Gurkerl, die sich dreht (eigene kleine WebGL-Darstellung, ohne Bibliothek)
- Musik, die laufend neu komponiert wird und sich auch nach Stunden nicht wiederholt, dazu Geräusche; alles live erzeugt, keine Tondateien
- Fotos für Personal und Betriebe, Icons für die Verbesserungen (Bildnachweise im Spiel unter Optionen)
- Goldene Gurkerl mit sechs verschiedenen Wirkungen, darunter ein Semmelregen und der Mittagsansturm (Klick ×77, selten der große mit ×777)
- Stadtnachrichten und Sprüche aus der Schlange, die sich nach Spielstand, Tageszeit und Wochentag richten
- Stempelkarte mit 184 Stempeln, jeder bringt 1 % mehr
- Neu aufsperren mit Stammkunden als dauerhaftem Bonus
- Stammtisch: 35 Verbesserungen in fünf Ästen und einer Kette nach der Krone, mit Stammkunden freigeschaltet, bleiben beim Neu-Aufsperren (`baum.js`, gleich in `supabase-server.sql`)
- „Pro Sekunde“ zählt auch das Klicken mit
- Die Zeit, in der das Spiel zu war, wird voll nachgerechnet
- Läuft immer nur in einem Tab, damit sich zwei Tabs nicht gegenseitig den Spielstand überschreiben
- Online-Bestenliste mit eigenem oder zufälligem Namen; Admins können Einträge löschen
- Auf mehreren Geräten spielen: den 6-stelligen Code unter Optionen am anderen Gerät eingeben
- Gruppen: mehrere Leute mit eigenem Namen klicken an derselben Semmel und kaufen gemeinsam ein; Gruppen stehen auch in der Bestenliste
- Spielstände liegen am Server, der selbst nachrechnet (Produktion, Preise, Klicks, Goldene Gurkerl): Punkte lassen sich nicht im Browser verändern. Admins können den Schutz aus- und einschalten, Spieler löschen und sperren und über die Bestenliste Wurstsemmeln schenken (oder mit einem Minus abziehen)
- Konten mit Benutzername und Passwort: auf jedem Gerät anmelden und weiterspielen
- Tempo: schnell hintereinander klicken bringt bis zu 2,5-mal so viel pro Klick
- Feedback aus dem Spiel, Admins lesen es unter Verwalten
- Spielzeit am Server (übers Konto auf allen Geräten), ein Biss-Geräusch aus sechs vorberechneten Varianten
- Chat für alle und pro Gruppe mit @-Erwähnungen (Admins können Nachrichten löschen und Schreiber sperren)
- Schilder neben dem Namen: bis zu fünf eigene, dazu farbige vom Admin, jedes mit × entfernbar; Admins können alle offenen Spiele neu laden lassen
- Level (jedes bringt 1 % mehr) mit Titeln vom Lehrbub bis zum Herrscher des Multiversums; Schilder mit Level, Admin und Gruppe in der Bestenliste
- 24 Beläge und Semmeln zum Freispielen (bis Level 100), von Extrawurst, Leberkäse und Ofenkäse bis zur Semmel der Unendlichkeit
- Eigene Beläge: Spieler laden Bilder für Wurst, Gurkerl und Semmel hoch (im Browser auf 256 Pixel verkleinert), alle können sie verwenden; Admin und Ersteller können sie löschen
- Gurkerl-Automat: Semmeln aus der Kassa setzen, der Server würfelt (im Schnitt 95 % zurück); Gewinne zählen nicht für Level und Bestenliste
- Kaufen in Mengen von 1, 10, 100 oder so viele, wie sich ausgehen; alle leistbaren Verbesserungen auf einmal
- Leertaste klickt die Semmel (beim Loslassen)
- Alles liegt auf einem Schneidbrett aus Buche, das das Spiel selbst mitbringt

## Bestenliste einrichten (Supabase)

1. Auf https://supabase.com ein kostenloses Projekt anlegen.
2. Im Projekt: **SQL Editor → New query**, den Inhalt von `supabase-server.sql` einfügen und **Run** drücken. Die Datei enthält alles (Spielstände, Bestenliste, Gruppen, Chat, Konten, Schilder, Feedback) und kann nach jedem Update gefahrlos noch einmal laufen.
3. Unter **Project Settings → API** die *Project URL* und den *anon public* Schlüssel kopieren und in `config.js` eintragen.

Der anon-Schlüssel ist dafür gedacht, öffentlich im Browser zu stehen. Der Browser meldet nur, was passiert ist (Klicks, Käufe, Goldene Gurkerl); `stand_tun` rechnet daraus selbst, begrenzt Klicks auf 50 pro Sekunde (am Handy mit mehreren Fingern geht viel) und Gurkerl auf eines alle gut 80 Sekunden pro Person. Ein Autoklicker im Rahmen dieser Grenzen bleibt möglich.

## Technik

HTML, CSS und JavaScript ohne Framework und ohne Build-Schritt. `semmel3d.js` zeichnet Semmel und Goldenes Gurkerl mit WebGL (nur solange sichtbar, in Ruhe 20 Bilder pro Sekunde); ohne WebGL zeigt das Spiel ein Bild. `ton.js` erzeugt Musik und Geräusche mit der Web Audio API. Schriften: Archivo und Source Serif 4 (SIL Open Font License), auf die gebrauchten Zeichen verkleinert, in `fonts/`. Fotos von Wikimedia Commons, Details in `credits.js`. Icons von Lucide (ISC, siehe `LICENSE-lucide.txt`).
