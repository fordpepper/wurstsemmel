// Rubbellose und Booster. Die Werte müssen genauso in supabase-server.sql stehen
// (Tabelle spiel_booster und die Ops rubbel / vorratEin), weil der Server mitrechnet.
//
// Ausrüst-Booster (Sammlung): wirken wie Stammtisch-Verbesserungen (gleiche Wirkungs-Schlüssel).
// selten steuert die Rubbellos-Wahrscheinlichkeit (kleiner = häufiger). Bis zu drei gleichzeitig tragen.
window.BOOSTER = [
  ['frischekick',  'Frischekick',             'b-sparkles',     { prod: 1.05 },               1, '+5 % Wurstsemmeln.'],
  ['fingerspitze', 'Fingerspitzengefühl',     'b-hand',         { klick: 2 },                 1, 'Jeder Klick zählt doppelt.'],
  ['gurkerlglueck','Gurkerlglück',            'b-clover',       { oefter: 0.9 },              2, 'Goldene Gurkerl kommen 10 % öfter.'],
  ['stammgold',    'Stammgold',               'b-tag',          { stammwert: 0.005 },         2, 'Jeder Stammkunde bringt 0,5 % mehr.'],
  ['sortimentsbox','Sortimentsbox',           'b-chef-hat',     { sortiment: 0.01 },          2, '+1 % Wurstsemmeln je Art Personal oder Betrieb.'],
  ['langzeitessig','Langzeit-Essig',          'b-hourglass',    { laenger: 1.2 },             2, 'Gurkerl-Wirkungen halten 20 % länger.'],
  ['goldsemmel',   'Goldene Semmel',          'b-crown',        { prod: 1.12 },               3, '+12 % Wurstsemmeln. Selten.'],
  ['kleeblatt',    'Vierblättriges Kleeblatt','b-star',         { oefter: 0.85, prod: 1.05 }, 3, 'Gurkerl 15 % öfter und +5 % Wurstsemmeln. Selten.'],
].map(([id, name, icon, wirkung, selten, text]) => ({ id, name, icon, wirkung, selten, text }));
window.BOOSTER_SLOTS = 3;

// Vorrats-Booster (Verbrauch): einmal eingesetzt, lösen sie einen zeitlich begrenzten Rausch aus.
window.VORRAT = [
  ['schub',       'Mittagsschub',  'b-flame',         'prod',  2, 120, 'Wurstsemmeln ×2 für 2 Minuten.'],
  ['turbo',       'Turbo-Ofen',    'b-zap',           'prod',  3, 60,  'Wurstsemmeln ×3 für 1 Minute.'],
  ['rekord',      'Rekordansturm', 'b-rocket',        'prod',  5, 30,  'Wurstsemmeln ×5 für 30 Sekunden.'],
  ['klickrausch', 'Klickrausch',   'b-wand-sparkles', 'klick', 5, 90,  'Klick ×5 für 90 Sekunden.'],
].map(([id, name, icon, art, mal, sek, text]) => ({ id, name, icon, art, mal, sek, text }));
