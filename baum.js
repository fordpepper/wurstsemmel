// Stammtisch: Verbesserungen, die man mit Stammkunden freischaltet. Sie bleiben beim Neu-Aufsperren.
// Jeder Stammkunde bringt weiter 2 % mehr Wurstsemmeln; ausgegeben wird er trotzdem nur einmal.
// Diese Liste steht genauso in supabase-server.sql (Tabelle spiel_baum), weil der Server mitrechnet.
//
// Wirkungen (mehrere gleiche werden zusammengezählt oder multipliziert):
//   prod, klick, spaet: ×      Wurstsemmeln / Klick / die drei letzten Betriebe
//   oefter, laenger: ×        Goldene Gurkerl öfter (kleiner = öfter) / Wirkungen länger
//   trinkgeld, regen, flappy: × Trinkgeld / gefangene Semmeln / Flügelschläge
//   neustamm: +               mehr Stammkunden beim Neu-Aufsperren (Anteil)
//   stammwert, level, stempel: + was ein Stammkunde / ein Level / ein Stempel zusätzlich bringt
//   zehner: +                 je 10 Stück eines Personals oder Betriebs: dieser um so viel mehr
//   sortiment: +              je Art Personal oder Betrieb, die man hat: alles um so viel mehr
//   baumzahl: +               je Stammtisch-Verbesserung: alles um so viel mehr
//   anteil: +                 Klick bringt so viel deiner Semmeln pro Sekunde zusätzlich
//   tempo: +                  schnelles Klicken bringt bis 2,5 + so viel
//   rabatt: +                 Personal und Betriebe so viel billiger
//   rausch, start, schnaps: höchster Wert  Gurkerl-Rausch-Faktor / Startbestand / jeder 77. Klick 77-fach
window.BAUM_AESTE = [
  { name: 'Kundschaft', farbe: '#3e7bd9' },
  { name: 'Backstube', farbe: '#c0601f' },
  { name: 'Theke', farbe: '#2f8a4c' },
  { name: 'Gurkerl', farbe: '#b8901c' },
  { name: 'Verrücktes', farbe: '#8e4ec6' },
];
window.BAUM = [
  ['stammtisch', 'Stammtisch', -1, [], 1, { prod: 1.05 }, 'stammtisch', 'Der erste Tisch für deine Stammkunden. +5 % Wurstsemmeln. Danach gehen fünf Äste auf.'],

  ['mundpropaganda', 'Mundpropaganda', 0, ['stammtisch'], 3, { neustamm: 0.1 }, 'b-megaphone', '10 % mehr Stammkunden beim Neu-Aufsperren.'],
  ['stammkarte', 'Stammkundenkarte', 0, ['mundpropaganda'], 25, { stammwert: 0.005 }, 'b-tag', 'Jeder Stammkunde bringt 2,5 % statt 2 %.'],
  ['levelfest', 'Levelfest', 0, ['stammkarte'], 300, { level: 0.01 }, 'b-party-popper', 'Jedes Level bringt 2 % statt 1 %.'],
  ['grossfamilie', 'Großfamilie', 0, ['levelfest'], 5000, { neustamm: 0.4 }, 'b-heart-handshake', 'Noch einmal 40 % mehr Stammkunden beim Neu-Aufsperren.'],
  ['kultstatus', 'Kultstatus', 0, ['grossfamilie'], 2e5, { stammwert: 0.005, level: 0.01 }, 'b-crown', 'Jeder Stammkunde bringt 3 %, jedes Level 3 %.'],
  ['legende', 'Grazer Legende', 0, ['kultstatus'], 2e8, { neustamm: 1 }, 'b-trophy', 'Doppelt so viele Stammkunden beim Neu-Aufsperren.'],

  ['sauerteig', 'Alter Sauerteig', 1, ['stammtisch'], 3, { prod: 1.1 }, 'b-wheat', '+10 % Wurstsemmeln.'],
  ['zehnerpack', 'Zehnerpack', 1, ['sauerteig'], 20, { zehner: 0.01 }, 'b-layers', 'Je 10 Stück eines Personals oder Betriebs macht dieser 1 % mehr. 10 Omas: +1 %, 100 Omas: +10 %.'],
  ['vollsortiment', 'Volles Sortiment', 1, ['zehnerpack'], 250, { sortiment: 0.02 }, 'b-chef-hat', '+2 % Wurstsemmeln für jede Art Personal und Betrieb, die du hast.'],
  ['zehnerdeluxe', 'Zehnerpack Deluxe', 1, ['vollsortiment'], 6000, { zehner: 0.02 }, 'b-layers', 'Je 10 Stück noch einmal 2 % mehr.'],
  ['ewigerofen', 'Ewiger Ofen', 1, ['zehnerdeluxe'], 2e5, { prod: 2 }, 'b-flame', 'Wurstsemmeln ×2.'],
  ['singularitaet', 'Semmel-Singularität', 1, ['ewigerofen'], 5e8, { prod: 3 }, 'b-atom', 'Wurstsemmeln ×3.'],

  ['handschuhe', 'Fingerlose Handschuhe', 2, ['stammtisch'], 3, { klick: 2 }, 'b-hand', 'Klick ×2.'],
  ['schnapszahl', 'Schnapszahl', 2, ['handschuhe'], 30, { schnaps: 1 }, 'b-dice-5', 'Jeder 77. Klick zählt 77-fach.'],
  ['kassaklingel', 'Kassa-Klingel', 2, ['schnapszahl'], 400, { anteil: 0.03 }, 'b-coins', 'Klick: +3 % deiner Semmeln pro Sekunde.'],
  ['akkord', 'Akkordarbeit', 2, ['kassaklingel'], 8000, { tempo: 1.5 }, 'b-zap', 'Schnelles Klicken bringt bis ×4 statt ×2,5.'],
  ['fluegel', 'Flügelsemmel', 2, ['akkord'], 3e5, { flappy: 3 }, 'b-bird', 'Bei Flappy Wurstsemmel zählt jeder Flügelschlag dreifach.'],
  ['goldfinger', 'Goldfinger', 2, ['fluegel'], 1e8, { klick: 7 }, 'b-sparkles', 'Klick ×7.'],

  ['gurkerlnase', 'Gurkerlnase', 3, ['stammtisch'], 5, { oefter: 0.9 }, 'b-clover', 'Goldene Gurkerl kommen 10 % öfter.'],
  ['essigbad', 'Langes Essigbad', 3, ['gurkerlnase'], 50, { laenger: 1.25 }, 'b-hourglass', 'Gurkerl-Wirkungen halten 25 % länger.'],
  ['grosserrausch', 'Großer Rausch', 3, ['essigbad'], 600, { rausch: 10 }, 'b-star', 'Der Gurkerl-Rausch macht ×10 statt ×7.'],
  ['trinkgeld', 'Fettes Trinkgeld', 3, ['grosserrausch'], 1e4, { trinkgeld: 3 }, 'b-coins', 'Trinkgeld vom Goldenen Gurkerl ist dreimal so viel.'],
  ['wolkenbruch', 'Wolkenbruch', 3, ['trinkgeld'], 3e5, { regen: 3 }, 'b-cloud-rain', 'Gefangene Semmeln aus dem Semmelregen bringen dreimal so viel.'],
  ['gurkerlmagnet', 'Gurkerl-Magnet', 3, ['wolkenbruch'], 2e8, { oefter: 0.8 }, 'b-wand-sparkles', 'Goldene Gurkerl kommen noch einmal 20 % öfter.'],

  ['grosshaendler', 'Großhändler', 4, ['stammtisch'], 10, { rabatt: 0.05 }, 'b-percent', 'Personal und Betriebe 5 % billiger.'],
  ['startkapital', 'Startkapital', 4, ['grosshaendler'], 100, { start: 10 }, 'b-rocket', 'Nach dem Neu-Aufsperren hast du gleich je 10 von den ersten fünf.'],
  ['stempelsammler', 'Stempelsammler', 4, ['startkapital'], 1500, { stempel: 0.01 }, 'b-stamp', 'Jeder Stempel bringt 2 % statt 1 %.'],
  ['kosmisch', 'Kosmische Wurst', 4, ['stempelsammler'], 5e4, { spaet: 5 }, 'b-orbit', 'Semmel-KI, Schwarzes Semmelloch und Urknall-Bäckerei ×5.'],
  ['multiversum', 'Multiversum', 4, ['kosmisch'], 1e7, { baumzahl: 0.03 }, 'b-infinity', '+3 % Wurstsemmeln für jede Stammtisch-Verbesserung, die du hast.'],
  ['zeitschleife', 'Zeitschleife', 4, ['multiversum'], 3e9, { rabatt: 0.15, start: 100 }, 'b-sun', 'Noch 15 % billiger, und nach dem Neu-Aufsperren je 100 von den ersten fünf.'],

  ['ewig', 'Die Ewige Wurstsemmel', -2, ['legende', 'singularitaet', 'goldfinger', 'gurkerlmagnet', 'zeitschleife'], 1e11, { prod: 5, klick: 5 }, 'urknall', 'Braucht das Ende aller fünf Äste. Alles ×5.'],

  // nach der Krone: eine Kette für ganz späte Stammkunden
  ['zweiterstammtisch', 'Zweiter Stammtisch', -3, ['ewig'], 3e11, { stammwert: 0.01 }, 'b-users', 'Jeder Stammkunde bringt 1 % mehr als bisher.'],
  ['jenseits', 'Jenseits der Semmel', -3, ['zweiterstammtisch'], 2e12, { prod: 10 }, 'b-sparkle', 'Wurstsemmeln ×10.'],
  ['allessemmel', 'Alles ist Semmel', -3, ['jenseits'], 1e13, { neustamm: 2.5, klick: 10 }, 'b-sandwich', 'Doppelt so viele Stammkunden beim Neu-Aufsperren, und Klick ×10.'],
].map(([id, name, ast, eltern, kosten, wirkung, icon, text]) => ({ id, name, ast, eltern, kosten, wirkung, icon, text }));
