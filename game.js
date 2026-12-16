(() => {
'use strict';

const SPEICHER = 'wurstsemmel-clicker';
const VERSION = 2;
const $ = (s) => document.querySelector(s);
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const mitMaus = matchMedia('(hover: hover) and (min-width: 1180px)');
const T = window.TEXTE;
const zufall = (a) => a[Math.floor(Math.random() * a.length)];

/* ================= Daten ================= */

const PRODUZENTEN = [
  ['lehrbub', 'Lehrling', 15, 0.1, ['Gscheites Messer', 'Lehrabschlussprüfung', 'Zweites Paar Hände', 'Handyverbot in der Arbeit', 'Meisterbrief']],
  ['oma', 'Oma Hermi', 100, 1, ['Neue Lesebrille', 'Kaffee und Kuchen', 'Rheumasalbe', 'Kaffeekränzchen', 'Oma-Netzwerk']],
  ['maschine', 'Aufschnittmaschine', 1100, 8, ['Frisch geschliffen', 'Zweite Stufe', 'Stärkerer Motor', 'Diamantklinge', 'Dauerbetrieb']],
  ['greissler', 'Greißler ums Eck', 12000, 47, ['Neue Kühlvitrine', 'Anschreiben lassen', 'Auch am Samstag offen', 'Zweite Kassa', 'Greißler-Kette']],
  ['wuerstelstand', 'Würstelstand', 130000, 260, ['Neue Markise', 'Bier vom Fass', 'Rund um die Uhr offen', 'Zweiter Standplatz', 'Kultstatus']],
  ['fleischhauer', 'Fleischhauerei', 1.4e6, 1400, ['Hausgemachte Extrawurst', 'Eigene Selcherei', 'Größerer Kühlraum', 'Lehrlingsoffensive', 'Seit 1890 im Familienbesitz']],
  ['fabrik', 'Semmelfabrik Puntigam', 2e7, 7800, ['Längeres Förderband', 'Nachtschicht', 'Roboterarm', 'Vierte Schicht', 'Vollautomatik']],
  ['pipeline', 'Extrawurst-Pipeline', 3.3e8, 44000, ['Dickere Rohre', 'Bessere Kühlung', 'Zweiter Strang', 'Druckpumpe', 'Abzweigung nach Kärnten']],
  ['express', 'Semmel-Express', 5.1e9, 260000, ['Doppelstockwaggons', 'Mehr Lokführer', 'Kein Halt in Bruck an der Mur', 'Nachtzug', 'Taktfahrplan']],
  ['raumstation', 'Raumstation Leberkas I', 7.5e10, 1.6e6, ['Andockstation', 'Zweites Modul', 'Gurkerl mit Schwerkraft', 'Mondbasis', 'Bäckerei im Orbit']],
  ['zeitmaschine', 'Zeitmaschine', 1e12, 1e7, ['Zeitreise-Lizenz', 'Vorgestern nachbestellen', 'Paradoxversicherung', 'Zeitschleife', 'Ewige Jause']],
  ['universum', 'Paralleluniversum', 1.4e13, 6.5e7, ['Portalwartung', 'Spiegelsemmeln', 'Zweites Portal', 'Zustellung ins Multiversum', 'Alles ist Semmel']],
  ['ki', 'Semmel-KI', 2e14, 4.3e8, ['Mehr Grafikkarten', 'Trainiert mit Semmelfotos', 'Eigenes Bewusstsein', 'KI baut KI', 'Denkt nur mehr an Semmeln']],
  ['loch', 'Schwarzes Semmelloch', 3e15, 2.9e9, ['Ereignishorizont mit Senf', 'Wurstscheibe als Akkretionsscheibe', 'Hawking-Semmeln', 'Wurmloch nach Graz', 'Spaghettisierte Extrawurst']],
  ['urknall', 'Urknall-Bäckerei', 4.5e16, 2.1e10, ['Ursuppe mit Wurst', 'Inflation der Semmeln', 'Kosmische Hintergrundsemmel', 'Ein Universum pro Tag', 'Die allererste Semmel']],
  ['dyson', 'Dyson-Semmel', 6.6e17, 1.5e11, ['Erster Semmelring', 'Sonnensegel aus Butterpapier', 'Zweite Schale', 'Sonnenbrandversicherung', 'Kein Schatten mehr']],
  ['galaxie', 'Gurkerl-Galaxie', 1e19, 1.1e12, ['Spiralarm mit Essig', 'Gurkerl-Sternhaufen', 'Zweiter Spiralarm', 'Galaktisches Gurkerlglas', 'Milchstraße mit Gurkerl']],
  ['nebel', 'Extrawurst-Nebel', 1.5e20, 7.8e12, ['Rosa Wolken', 'Wurststerne entstehen', 'Dichterer Nebel', 'Nebelschwaden mit Pfeffer', 'Säulen der Schöpfung']],
  ['quasar', 'Quasar-Griller', 2.3e21, 5.6e13, ['Grillrost aus Neutronium', 'Heller als tausend Galaxien', 'Zweiter Jet', 'Grillzange mit Ereignishorizont', 'Holzkohle aus Sternen']],
  ['ende', 'Jause am Ende der Zeit', 3.5e22, 4e14, ['Letzter Tisch frei', 'Aussicht aufs Ende', 'Reservierung für immer', 'Die Rechnung kommt nie', 'Noch eine Runde']],
].map(([id, name, kosten, rate, ups], i) => ({ id, name, kosten, rate, ups: ups.concat(T.mehrUps[id]), i }));
const PROD = Object.fromEntries(PRODUZENTEN.map((p) => [p.id, p]));

const STUFEN = [[1, 10], [5, 50], [25, 500], [50, 5e4], [100, 5e6], [150, 5e8], [200, 5e10], [250, 5e12], [300, 5e14], [350, 5e16], [400, 5e18]];
// Stammtisch (baum.js): mit Stammkunden freischalten, bleibt beim Neu-Aufsperren
const BAUM = window.BAUM, BAUM_AESTE = window.BAUM_AESTE;
const BAUM_ID = Object.fromEntries(BAUM.map((b) => [b.id, b]));
const BAUM_MAL = ['prod', 'klick', 'laenger', 'oefter', 'trinkgeld', 'regen', 'flappy', 'spaet'], BAUM_MAX = ['schnaps', 'rausch', 'start'];
const BOOSTER = window.BOOSTER || [], VORRAT = window.VORRAT || [];
const BOOSTER_ID = Object.fromEntries(BOOSTER.map((b) => [b.id, b]));
const VORRAT_ID = Object.fromEntries(VORRAT.map((b) => [b.id, b]));
const BOOSTER_SLOTS = window.BOOSTER_SLOTS || 3;
// Wirkungen zusammenfassen: mal-Schlüssel multiplizieren, max-Schlüssel das Höchste, sonst addieren
function wirkungAgg(wirkungen, r = {}) {
  for (const w of wirkungen) for (const [k, v] of Object.entries(w)) {
    if (BAUM_MAL.includes(k)) r[k] = (r[k] ?? 1) * v;
    else if (BAUM_MAX.includes(k)) r[k] = Math.max(r[k] ?? 0, v);
    else r[k] = (r[k] ?? 0) + v;
  }
  return r;
}
function baumWirkung(liste) {
  return wirkungAgg(liste.map((id) => BAUM_ID[id]).filter(Boolean).map((b) => b.wirkung));
}
// Stammtisch + ausgerüstete Booster, genau wie der Server in ws_bw rechnet
function gesamtWirkung() {
  const r = baumWirkung(S.baum);
  const boost = (S.ausgeruestet || []).slice(0, BOOSTER_SLOTS).map((id) => BOOSTER_ID[id]).filter(Boolean).map((b) => b.wirkung);
  return wirkungAgg(boost, r);
}
const bwert = (k, vorgabe) => (D.bw && k in D.bw ? D.bw[k] : vorgabe);
const baumAusgegeben = (s = S) => s.baum.reduce((a, id) => a + (BAUM_ID[id] ? BAUM_ID[id].kosten : 0), 0);
const baumFrei = () => Math.max(0, S.stamm - baumAusgegeben() - (S.loseKosten || 0));
const ROEMISCH = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const AKTIONEN = [];
PRODUZENTEN.forEach((p) => p.ups.forEach((name, t) => AKTIONEN.push({
  id: p.id + '-' + t, name, kosten: p.kosten * STUFEN[t][1], art: 'prod', p: p.i, stufe: t,
  icon: p.id,
  wirkung: `${p.name} ×2`,
  frei: (s) => s.owned[p.i] >= STUFEN[t][0],
})));

const K = (o) => AKTIONEN.push(o);
K({ id: 'messer', name: 'Schärferes Messer', kosten: 100, art: 'klick', mal: 2, icon: 'messer',
  wirkung: 'Klick ×2', frei: (s) => s.klicks >= 15 });
K({ id: 'gurkerl', name: 'Gurkerl dazu', kosten: 600, art: 'klick', mal: 2, icon: 'gurkerl',
  wirkung: 'Klick ×2', frei: (s) => s.klicks >= 60 || s.lauf >= 400 });
K({ id: 'senf', name: 'Süßer Senf', kosten: 9000, art: 'klick', mal: 2, icon: 'senf',
  wirkung: 'Klick ×2', frei: (s) => s.lauf >= 4000 });
K({ id: 'extrawurst', name: 'Doppelte Extrawurst', kosten: 60000, art: 'klick', mal: 2, icon: 'extrawurst',
  wirkung: 'Klick ×2', frei: (s) => s.lauf >= 25000 });
K({ id: 'pfefferoni', name: 'Pfefferoni', kosten: 150000, art: 'klick', anteil: 0.02, icon: 'pfefferoni',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 60000 });
K({ id: 'kren', name: 'Frischer Kren', kosten: 2e7, art: 'klick', anteil: 0.02, icon: 'kren',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 8e6 });
K({ id: 'kaese', name: 'Emmentaler', kosten: 3e9, art: 'klick', anteil: 0.02, icon: 'kaese',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 1e9 });
K({ id: 'zwiebel', name: 'Zwiebelringe', kosten: 5e11, art: 'klick', anteil: 0.02, icon: 'zwiebel',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 2e11 });
K({ id: 'kernoel', name: 'Kürbiskernöl', kosten: 8e13, art: 'klick', anteil: 0.02, icon: 'kernoel',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 3e13 });
K({ id: 'steirerkas', name: 'Steirerkas', kosten: 1e17, art: 'klick', anteil: 0.02, icon: 'steirerkas',
  wirkung: 'Klick +2 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 4e16 });
K({ id: 'liptauer', name: 'Liptauer', kosten: 1e21, art: 'klick', anteil: 0.01, icon: 'liptauer',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 4e20 });
K({ id: 'schnittlauch', name: 'Schnittlauch vom Bauernmarkt', kosten: 1e26, art: 'klick', anteil: 0.01, icon: 'schnittlauch',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 4e25 });
K({ id: 'trueffel', name: 'Trüffel aus der Südsteiermark', kosten: 1e32, art: 'klick', anteil: 0.01, icon: 'trueffel',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 4e31 });

K({ id: 'hauptplatz', name: 'Stand am Hauptplatz', kosten: 5000, art: 'alle', mal: 1.1, icon: 'hauptplatz',
  wirkung: 'Alles +10 %', frei: (s) => s.lauf >= 2000 });
K({ id: 'sackerl', name: 'Papiersackerl', kosten: 50000, art: 'alle', mal: 1.1, icon: 'sackerl',
  wirkung: 'Alles +10 %', frei: (s) => s.lauf >= 20000 });
K({ id: 'stammtisch', name: 'Stammtisch am Freitag', kosten: 5e6, art: 'alle', mal: 1.1, icon: 'stammtisch',
  wirkung: 'Alles +10 %', frei: (s) => s.lauf >= 2e6 });
K({ id: 'radio', name: 'Werbung im Radio', kosten: 5e8, art: 'alle', mal: 1.15, icon: 'radio',
  wirkung: 'Alles +15 %', frei: (s) => s.lauf >= 2e8 });
K({ id: 'schlossberg', name: 'Leuchtschrift am Schloßberg', kosten: 5e9, art: 'alle', mal: 1.15, icon: 'schlossberg',
  wirkung: 'Alles +15 %', frei: (s) => s.lauf >= 2e9 });
K({ id: 'filialen', name: 'Filialen in ganz Österreich', kosten: 5e10, art: 'alle', mal: 1.2, icon: 'filialen',
  wirkung: 'Alles +20 %', frei: (s) => s.lauf >= 2e10 });
K({ id: 'bayern', name: 'Export nach Bayern', kosten: 5e12, art: 'alle', mal: 1.25, icon: 'bayern',
  wirkung: 'Alles +25 %', frei: (s) => s.lauf >= 2e12 });
K({ id: 'kulturerbe', name: 'Immaterielles Kulturerbe', kosten: 5e14, art: 'alle', mal: 1.3, icon: 'kulturerbe',
  wirkung: 'Alles +30 %', frei: (s) => s.lauf >= 2e14 });
K({ id: 'mond', name: 'Werbung auf dem Mond', kosten: 5e16, art: 'alle', mal: 1.35, icon: 'mond',
  wirkung: 'Alles +35 %', frei: (s) => s.lauf >= 2e16 });
K({ id: 'waehrung', name: 'Die Semmel als Weltwährung', kosten: 5e18, art: 'alle', mal: 1.4, icon: 'waehrung',
  wirkung: 'Alles +40 %', frei: (s) => s.lauf >= 2e18 });
[['opernball', 'Wurstsemmeln am Opernball', 5e20, 1.4], ['nobelpreis', 'Nobelpreis für Jausenphysik', 5e22, 1.45],
  ['mars', 'Filiale am Mars', 5e24, 1.5], ['feiertag', 'Wurstsemmeltag als Feiertag', 5e27, 1.5],
  ['milchstrasse', 'Lieferzone Milchstraße', 5e30, 1.6], ['naturgesetz', 'Die Wurstsemmel als Naturgesetz', 5e34, 1.6],
  ['zeitlinien', 'Gleicher Preis in allen Zeitlinien', 5e39, 1.7], ['allesemmel', 'Jede Semmel im Multiversum', 5e45, 1.8],
].forEach(([id, name, kosten, mal]) => K({ id, name, kosten, art: 'alle', mal, icon: id,
  wirkung: `Alles +${Math.round((mal - 1) * 100)} %`, frei: (s) => s.lauf >= kosten * 0.4 }));

K({ id: 'glas', name: 'Gurkerlglas', kosten: 777777, art: 'gold', oefter: 0.85, icon: 'glas',
  wirkung: 'Goldene Gurkerl kommen öfter', frei: (s) => s.gold >= 3 });
K({ id: 'fass', name: 'Gurkerlfass', kosten: 7.77e9, art: 'gold', laenger: 1.5, icon: 'fass',
  wirkung: 'Gurkerl-Effekte halten länger', frei: (s) => s.gold >= 12 });
K({ id: 'gurkerlfeld', name: 'Gurkerlfeld in der Südsteiermark', kosten: 7.77e13, art: 'gold', oefter: 0.85, icon: 'gurkerlfeld',
  wirkung: 'Goldene Gurkerl kommen noch öfter', frei: (s) => s.gold >= 40 });
K({ id: 'essig', name: 'Hausgemachter Gurkerlessig', kosten: 7.77e17, art: 'gold', laenger: 1.3, icon: 'essig',
  wirkung: 'Gurkerl-Effekte halten noch länger', frei: (s) => s.gold >= 80 });
K({ id: 'aspik', name: 'Gurkerl in Aspik', kosten: 7.77e25, art: 'gold', laenger: 1.2, icon: 'aspik',
  wirkung: 'Gurkerl-Effekte halten noch länger', frei: (s) => s.gold >= 150 });

const TIER_FARBEN = ['#a8692e', '#8d969e', '#c9971a', '#2f7d63', '#2f5c9e', '#9e2337', '#6d3d99', '#2b2b30', '#c25b1d', '#17807f', '#8a6d1f'];
const ART_FARBEN = { klick: '#5d7c2a', alle: '#b3122e', gold: '#c9961c' };
const iconSvg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(window.ICONS || {})[name] || ''}</svg>`;
const farbe = (a) => (a.art === 'prod' ? TIER_FARBEN[a.stufe] : ART_FARBEN[a.art]);
const AKTION = Object.fromEntries(AKTIONEN.map((a) => [a.id, a]));
// einmal nach Preis sortiert; die freien Verbesserungen werden alle 0,3 s gebraucht, aber höchstens einmal pro Takt berechnet
const NACH_PREIS = [...AKTIONEN].sort((a, b) => a.kosten - b.kosten);
let freiCache = null, freiSchluessel = '';
function freieUps() {
  const schluessel = takte + '|' + S.ups.length + '|' + anzahlGesamt(S) + '|' + S.stamm;
  if (schluessel !== freiSchluessel || !freiCache) {
    const hat = new Set(S.ups);
    freiCache = NACH_PREIS.filter((a) => !hat.has(a.id) && a.frei(S));
    freiSchluessel = schluessel;
  }
  return freiCache;
}

const anzahlGesamt = (s) => s.owned.reduce((a, b) => a + b, 0);
const STEMPEL = [
  ['erste', 'Erste', 'Die erste Wurstsemmel.', (s) => s.alle >= 1],
  ['hundert', '100', '100 Wurstsemmeln gemacht.', (s) => s.alle >= 100],
  ['tausend', '1.000', '1.000 Wurstsemmeln gemacht.', (s) => s.alle >= 1e3],
  ['zehntausend', '10.000', '10.000 Wurstsemmeln gemacht.', (s) => s.alle >= 1e4],
  ['hunderttausend', '100.000', '100.000 Wurstsemmeln gemacht.', (s) => s.alle >= 1e5],
  ['million', 'Million', 'Eine Million Wurstsemmeln gemacht.', (s) => s.alle >= 1e6],
  ['hundertmio', '100 Mio.', '100 Millionen Wurstsemmeln gemacht.', (s) => s.alle >= 1e8],
  ['milliarde', 'Milliarde', 'Eine Milliarde Wurstsemmeln gemacht.', (s) => s.alle >= 1e9],
  ['billion', 'Billion', 'Eine Billion Wurstsemmeln gemacht.', (s) => s.alle >= 1e12],
  ['billiarde', 'Billiarde', 'Eine Billiarde Wurstsemmeln gemacht.', (s) => s.alle >= 1e15],
  ['trillion', 'Trillion', 'Eine Trillion Wurstsemmeln gemacht.', (s) => s.alle >= 1e18],
  ['quadrillion', 'Quadrillion', 'Eine Quadrillion (eine 1 mit 24 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e24],
  ['quintillion', 'Quintillion', 'Eine Quintillion (30 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e30],
  ['sextillion', 'Sextillion', 'Eine Sextillion (36 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e36],
  ['septillion', 'Septillion', 'Eine Septillion (42 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e42],
  ['oktillion', 'Oktillion', 'Eine Oktillion (48 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e48],
  ['nonillion', 'Nonillion', 'Eine Nonillion (54 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e54],
  ['dezillion', 'Dezillion', 'Eine Dezillion (60 Nullen) Wurstsemmeln gemacht.', (s) => s.alle >= 1e60],
  ['finger', 'Finger', '100 Mal auf die Semmel geklickt.', (s) => s.klicks >= 100],
  ['sehne', 'Sehnen­scheide', '1.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 1000],
  ['weltmeister', 'Klick-WM', '10.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 10000],
  ['klickgott', 'Klick­gott', '100.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 1e5],
  ['klickmio', 'Klick­millionär', 'Eine Million Wurstsemmeln nur durch Klicken.', (s) => s.klickSemmeln >= 1e6],
  ['zehn', '10/s', '10 Wurstsemmeln pro Sekunde.', () => D.basis >= 10],
  ['tausendps', '1.000/s', '1.000 Wurstsemmeln pro Sekunde.', () => D.basis >= 1000],
  ['millionps', '1 Mio./s', 'Eine Million Wurstsemmeln pro Sekunde.', () => D.basis >= 1e6],
  ['milliardeps', '1 Mrd./s', 'Eine Milliarde Wurstsemmeln pro Sekunde.', () => D.basis >= 1e9],
  ['billionps', '1 Bio./s', 'Eine Billion Wurstsemmeln pro Sekunde.', () => D.basis >= 1e12],
  ['billiardeps', '1 Brd./s', 'Eine Billiarde Wurstsemmeln pro Sekunde.', () => D.basis >= 1e15],
  ['trillionps', '1 Trio./s', 'Eine Trillion Wurstsemmeln pro Sekunde.', () => D.basis >= 1e18],
  ['trilliardeps', '1 Trd./s', 'Eine Trilliarde Wurstsemmeln pro Sekunde.', () => D.basis >= 1e21],
  ['quadrillionps', '1 Quadr./s', 'Eine Quadrillion Wurstsemmeln pro Sekunde.', () => D.basis >= 1e24],
  ['quintillionps', '1 Quint./s', 'Eine Quintillion Wurstsemmeln pro Sekunde.', () => D.basis >= 1e30],
  ['sortiment', 'Alles da', 'Von jedem Personal und Betrieb mindestens einen.', (s) => s.owned.every((n) => n > 0)],
  ['gross', 'Groß­betrieb', '100 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 100],
  ['konzern', 'Konzern', '500 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 500],
  ['imperium', 'Imperium', '1.000 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 1000],
  ['multikonzern', 'Multi­konzern', '2.500 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 2500],
  ['weltmacht', 'Welt­macht', '5.000 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 5000],
  ['galaxis', 'Galaxis', '7.500 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 7500],
  ['allmacht', 'All­macht', '10.000 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 10000],
  ['glueck', 'Glück', 'Das erste Goldene Gurkerl erwischt.', (s) => s.gold >= 1],
  ['jaeger', 'Gurkerl­jäger', '25 Goldene Gurkerl erwischt.', (s) => s.gold >= 25],
  ['gurkerlkoenig', 'Gurkerl­könig', '100 Goldene Gurkerl erwischt.', (s) => s.gold >= 100],
  ['gurkerlgott', 'Gurkerl­gott', '500 Goldene Gurkerl erwischt.', (s) => s.gold >= 500],
  ['gurkerlall', 'Gurkerl­all', '2.000 Goldene Gurkerl erwischt.', (s) => s.gold >= 2000],
  ['fang', 'Fänger', '50 Semmeln aus einem Semmelregen gefangen.', (s) => s.gefangen >= 50],
  ['regenmacher', 'Regen­macher', '500 Semmeln aus dem Semmelregen gefangen.', (s) => s.gefangen >= 500],
  ['zehnakt', '10 Verb.', '10 Verbesserungen gekauft.', (s) => s.ups.length >= 10],
  ['vierzigakt', '40 Verb.', '40 Verbesserungen gekauft.', (s) => s.ups.length >= 40],
  ['achtzigakt', '80 Verb.', '80 Verbesserungen gekauft.', (s) => s.ups.length >= 80],
  ['hundertzwanzigakt', '120 Verb.', '120 Verbesserungen gekauft.', (s) => s.ups.length >= 120],
  ['zweihundertakt', '200 Verb.', '200 Verbesserungen gekauft.', (s) => s.ups.length >= 200],
  ['neu', 'Neu offen', 'Das Geschäft einmal neu aufgesperrt.', (s) => s.neu >= 1],
  ['neu5', '5× neu', 'Fünf Mal neu aufgesperrt.', (s) => s.neu >= 5],
  ['neu25', '25× neu', '25 Mal neu aufgesperrt.', (s) => s.neu >= 25],
  ['neu50', '50× neu', '50 Mal neu aufgesperrt.', (s) => s.neu >= 50],
  ['neu100', '100× neu', '100 Mal neu aufgesperrt.', (s) => s.neu >= 100],
  ['baum1', 'Stamm­tisch', 'Die erste Verbesserung am Stammtisch.', (s) => s.baum.length >= 1],
  ['baum10', '10 am Tisch', '10 Verbesserungen am Stammtisch.', (s) => s.baum.length >= 10],
  ['baumalle', 'Ewig', 'Den ganzen Stammtisch freigeschaltet.', (s) => s.baum.length >= BAUM.length],
  ['nacht', 'Nacht­schicht', 'Zwischen Mitternacht und vier Uhr früh Semmeln gemacht.', (s) => s.nacht],
  ['frueh', 'Früh­aufsteher', 'Zwischen fünf und sieben Uhr früh Semmeln gemacht.', (s) => s.frueh],
  ['wochenende', 'Wochen­ende', 'Am Wochenende Semmeln gemacht.', (s) => s.wochenende],
].map(([id, kurz, text, pruef]) => ({ id, kurz, text, pruef }));
const STEMPEL_KURZ = { lehrbub: 'Lehrling', oma: 'Oma', maschine: 'Maschine', greissler: 'Greißler', wuerstelstand: 'Würstel', fleischhauer: 'Fleischer', fabrik: 'Fabrik', pipeline: 'Pipeline', express: 'Express', raumstation: 'Station', zeitmaschine: 'Zeit\u00ADmaschine', universum: 'Universum', ki: 'KI', loch: 'Loch', urknall: 'Urknall', dyson: 'Dyson', galaxie: 'Galaxie', nebel: 'Nebel', quasar: 'Quasar', ende: 'Ende' };
PRODUZENTEN.forEach((p) => [1, 50, 100, 200, 300, 400].forEach((n) => STEMPEL.push({
  id: `p-${p.id}-${n}`,
  kurz: n === 1 ? STEMPEL_KURZ[p.id] : `${n}× ${STEMPEL_KURZ[p.id]}`,
  text: n === 1 ? `${p.name} zum ersten Mal gekauft.` : `${n} Mal ${p.name}.`,
  pruef: (s) => s.owned[p.i] >= n,
})));
const STEMPEL_IDS = new Set(STEMPEL.map((s) => s.id));

// Level: aus allen je gemachten Wurstsemmeln. Level n ab 100 · 3^(n−1). Jedes Level bringt 1 % mehr.
const level = (alle) => (alle >= 100 ? 1 + Math.floor(Math.log(alle / 100) / Math.log(3) + 1e-9) : 1);
const levelAb = (n) => (n <= 1 ? 0 : 100 * Math.pow(3, n - 1));
const TITEL = [[1, 'Lehrbub'], [3, 'Semmelschneider'], [5, 'Wurstfachkraft'], [7, 'Gurkerlmeister'], [9, 'Jausenprofi'],
  [11, 'Würstelstandler'], [13, 'Fleischhauermeister'], [15, 'Semmelbaron'], [17, 'Wurstgraf'], [19, 'Jausenfürst'],
  [21, 'Semmelkönig'], [23, 'Wurstkaiser'], [26, 'Semmelgott'], [30, 'Herrscher des Multiversums'],
  [33, 'Wurstgalaxienkaiser'], [36, 'Urknall-Fleischhauer'], [39, 'Hüter der Ewigen Extrawurst'], [42, 'Semmel-Singularität'],
  [45, 'Gurkerl-Gottheit'], [48, 'Herr der Zeitsemmeln'], [51, 'Architekt der Wurstdimensionen'], [54, 'Großmeister des Semmelkosmos'],
  [57, 'Schwarzes-Loch-Bäcker'], [60, 'Allwissende Wurstsemmel'], [63, 'Kernöl-Orakel'], [66, 'Erleuchtete Extrawurst'],
  [69, 'Leberkäs-Leviathan'], [72, 'Brösel des Anbeginns'], [75, 'Legende vom Hauptplatz'], [78, 'Unsterbliche Wurstsemmel'],
  [81, 'Schöpfer neuer Semmeln'], [85, 'Jenseits der Semmel'], [90, 'Kaiser aller Zeitlinien'], [95, 'Das Letzte Gurkerl'],
  [100, 'Die Wurstsemmel selbst'], [120, 'Mehr Semmel als Universum'], [150, 'Fehler im Semmelraum'], [200, '∞']];
const titel = (n) => TITEL.filter(([ab]) => n >= ab).pop()[1];

// Beläge und Semmeln: nur fürs Auge, sie kommen mit dem Level dazu
const BELAEGE = [
  ['extrawurst', 'Extrawurst mit Gurkerl', 1, 'Der Klassiker.'],
  ['leberkas', 'Leberkäse', 4, 'Eine dicke Scheibe, frisch aus dem Rohr.'],
  ['salami', 'Salami', 7, 'Viele kleine Scheiben, ein bisschen scharf.'],
  ['regenbogen', 'Regenbogenwurst', 9, 'Niemand weiß, wie der Fleischhauer das macht.'],
  ['kaese', 'Emmentaler', 11, 'Zwei Scheiben, mit Löchern.'],
  ['mozart', 'Mozartsemmel', 13, 'Schokosemmel mit Marzipan und Nougat. Salzburg sagt Nein.'],
  ['schnitzel', 'Schnitzel', 15, 'Größer als die Semmel, wie es sich gehört.'],
  ['weltraum', 'Weltraumsemmel', 17, 'Gebacken auf der Raumstation Leberkas I.'],
  ['hoelle', 'Höllensemmel', 19, 'Verkohlt, mit glühender Lavawurst. Vorsicht, heiß.'],
  ['ofenkaese', 'Ofenkäsesemmel', 20, 'Frisch aus dem Rohr. Rinnt über den Rand, also schnell essen.'],
  ['disco', 'Discosemmel', 21, 'Spiegelkugel mit Neonwurst. Mitternachtsjause.'],
  ['gurkerlsemmel', 'Gurkerlsemmel', 22, 'Mehr Gurkerl. Noch mehr Gurkerl. Keine Wurst.'],
  ['gold', 'Goldene Semmel', 24, 'Aus purem Gold. Schmeckt nach Erfolg.'],
  ['kernoel', 'Kernölsemmel', 27, 'Steirisches Gold, nur grüner. Fleckt.'],
  ['pixel', 'Pixelsemmel', 30, 'Aus einem Spiel von 1987. Ruckelt ein bisschen.'],
  ['zebra', 'Zebrawurst', 33, 'Gestreift, damit sie im Kühlschrank niemand findet.'],
  ['eis', 'Eissemmel', 36, 'Frisch vom Gletscher. Nicht abschlecken.'],
  ['matrix', 'Matrixsemmel', 40, 'Es gibt keine Semmel. Aber Wurst gibt es.'],
  ['marmor', 'Marmorsemmel', 45, 'Für das Museum gemacht, dann doch gegessen.'],
  ['plasma', 'Plasmasemmel', 50, 'Viertausend Grad. Der Senf verdampft.'],
  ['ereignis', 'Ereignishorizont', 60, 'Wer zu lange hinschaut, kommt nicht mehr zurück.'],
  ['opal', 'Opalsemmel', 70, 'Jede Seite eine andere Farbe.'],
  ['urknall', 'Urknall-Semmel', 80, 'Am Anfang war die Wurstsemmel.'],
  ['unendlich', 'Semmel der Unendlichkeit', 100, 'Hört nie auf. Wie der Hunger.'],
  // geheim: erscheint erst, wenn man den Namen sagt
  ['kristall', 'Blaue Kristallsemmel', Infinity, '99,1 % rein. Frag nicht, woher.'],
].map(([id, name, ab, text]) => ({ id, name, ab, text, geheim: ab === Infinity }));
const BELAG = Object.fromEntries(BELAEGE.map((b) => [b.id, b]));
// eigene Beläge von Spielern: „e:“ und die id am Server
const EIGEN_ID = /^e:[0-9a-f-]{36}$/;

/* ================= Zustand ================= */

function neueId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const neuesGeheimnis = () => [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
const SYNC_ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const neuerSyncCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => SYNC_ZEICHEN[b % 32]).join('');
const syncAnzeige = (c) => (c.length === 6 ? c.slice(0, 3) + '-' + c.slice(3) : c.match(/.{4}/g).join('-'));
const zufallsName = () => `${zufall(T.namen.adj)} ${zufall(T.namen.nomen)} ${10 + Math.floor(Math.random() * 90)}`;

const neuerStand = () => ({
  v: VERSION,
  bank: 0, lauf: 0, alle: 0,
  klicks: 0, klickSemmeln: 0,
  owned: PRODUZENTEN.map(() => 0),
  ups: [], stempel: [], baum: [],
  stamm: 0, gold: 0, neu: 0, gefangen: 0, gesetzt: 0, gewonnen: 0,
  nacht: false, frueh: false, wochenende: false,
  beginn: Date.now(), laufBeginn: Date.now(),
  gespeichert: Date.now(),
  geraeusche: true, musik: true, menge: 1, flappy: 0, skin: 'extrawurst', belaege: ['extrawurst'],
  spielzeit: 0, zeitAlt: 0, konto: '', kontoGefragt: false,
  buffs: [],
  lose: 0, loseKosten: 0, booster: {}, vorrat: {}, ausgeruestet: [], losLetzte: null,
  spieler: { id: neueId(), geheim: neuesGeheimnis(), name: zufallsName() },
  syncCode: neuerSyncCode(),
});

let S = neuerStand();
let D = {};

function pruefen(o) {
  const n = neuerStand();
  if (!o || typeof o !== 'object') throw new Error('kein Spielstand');
  for (const k of Object.keys(n)) if (k in o) n[k] = o[k];
  const zahl = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0);
  ['bank', 'lauf', 'alle', 'klicks', 'klickSemmeln', 'stamm', 'gold', 'neu', 'gefangen', 'flappy', 'gesetzt', 'gewonnen'].forEach((k) => { n[k] = zahl(n[k]); });
  ['beginn', 'laufBeginn', 'gespeichert'].forEach((k) => { n[k] = zahl(n[k]) || Date.now(); });
  n.owned = PRODUZENTEN.map((_, i) => Math.floor(zahl(Array.isArray(o.owned) ? o.owned[i] : 0)));
  n.ups = Array.isArray(n.ups) ? [...new Set(n.ups.filter((id) => AKTION[id]))] : [];
  n.stempel = Array.isArray(n.stempel) ? [...new Set(n.stempel.filter((id) => STEMPEL_IDS.has(id)))] : [];
  n.baum = Array.isArray(n.baum) ? [...new Set(n.baum.filter((id) => BAUM_ID[id]))] : [];
  n.buffs = Array.isArray(n.buffs) ? n.buffs.filter((b) => b && b.bis > Date.now()) : [];
  n.lose = zahl(o.lose); n.loseKosten = zahl(o.loseKosten);
  const mapZahl = (m, gueltig) => (m && typeof m === 'object' && !Array.isArray(m))
    ? Object.fromEntries(Object.entries(m).filter(([k]) => gueltig[k]).map(([k, v]) => [k, Math.max(0, Math.floor(zahl(v)))])) : {};
  n.booster = mapZahl(o.booster, BOOSTER_ID);
  n.vorrat = mapZahl(o.vorrat, VORRAT_ID);
  n.ausgeruestet = Array.isArray(o.ausgeruestet) ? [...new Set(o.ausgeruestet.filter((id) => BOOSTER_ID[id] && n.booster[id] >= 1))].slice(0, BOOSTER_SLOTS) : [];
  n.losLetzte = (o.losLetzte && typeof o.losLetzte === 'object') ? o.losLetzte : null;
  n.menge = [1, 10, 100, 0].includes(n.menge) ? n.menge : 1;
  n.belaege = Array.isArray(n.belaege) ? n.belaege.filter((b) => BELAG[b]) : [];
  if (!n.belaege.includes('extrawurst')) n.belaege.unshift('extrawurst');
  if (!n.belaege.includes(n.skin) && !EIGEN_ID.test(n.skin)) n.skin = 'extrawurst';
  n.spielzeit = typeof o.spielzeit === 'number' && isFinite(o.spielzeit) && o.spielzeit > 0 ? o.spielzeit : 0;
  // Spielzeit von früher (nur auf dem Gerät gezählt): einmal an den Server geben
  n.zeitAlt = 'zeitAlt' in o ? (Number(o.zeitAlt) > 0 ? Number(o.zeitAlt) : 0) : n.spielzeit;
  n.konto = typeof o.konto === 'string' ? o.konto.slice(0, 24) : '';
  n.kontoGefragt = o.kontoGefragt === true;
  // ältere Spielstände hatten nur einen Schalter für alles
  if (!('geraeusche' in o) && o.ton === false) { n.geraeusche = false; n.musik = false; }
  n.geraeusche = n.geraeusche !== false;
  n.musik = n.musik !== false;
  ['nacht', 'frueh', 'wochenende'].forEach((k) => { n[k] = n[k] === true; });
  const sp = o.spieler;
  if (!sp || typeof sp.id !== 'string' || typeof sp.geheim !== 'string') n.spieler = neuerStand().spieler;
  else n.spieler = { id: sp.id, geheim: sp.geheim, name: nameOk(sp.name) ? sp.name.trim() : zufallsName() };
  if (typeof n.syncCode !== 'string' || !/^[A-Z0-9]{6}$/.test(n.syncCode)) n.syncCode = neuerSyncCode();
  n.v = VERSION;
  return n;
}

function laden() {
  try {
    const roh = localStorage.getItem(SPEICHER);
    S = roh ? pruefen(JSON.parse(roh)) : neuerStand();
  } catch (e) { S = neuerStand(); }
}
// Der eigene Stand liegt unter SPEICHER, eine Gruppe unter einem eigenen Schlüssel
const GRUPPE_SPEICHER = 'wurstsemmel-gruppe';
// G: die Verbindung zum Stand am Server (allein = eigener Stand, sonst Gruppe)
let G = null;
const neueSitzung = (code, allein, name = '') => ({ code, allein, name, version: -1, ops: [], mitglieder: [], beitraege: {}, id: null, pruefung: true });
function gruppeLaden() {
  try {
    const o = JSON.parse(localStorage.getItem(GRUPPE_SPEICHER) || 'null');
    if (!o || !o.g || !/^[A-Z0-9]{6}$/.test(o.g.code)) return;
    const eigen = persoenlich(S);
    S = pruefen(o.s);
    Object.assign(S, eigen);
    G = Object.assign(neueSitzung(o.g.code, false, String(o.g.name || 'Gruppe')), { ops: Array.isArray(o.g.ops) ? o.g.ops : [] });
  } catch (e) { G = null; }
}
// Was immer zum Gerät gehört, auch in der Gruppe
const persoenlich = (x) => ({ spieler: x.spieler, geraeusche: x.geraeusche, musik: x.musik, menge: x.menge, flappy: x.flappy, syncCode: x.syncCode, skin: x.skin, belaege: x.belaege, zeitAlt: x.zeitAlt, konto: x.konto, kontoGefragt: x.kontoGefragt });

let aktiv = true;
function speichern() {
  if (!aktiv) return;
  S.gespeichert = Date.now();
  try {
    if (G && !G.allein) localStorage.setItem(GRUPPE_SPEICHER, JSON.stringify({ g: { code: G.code, name: G.name, ops: G.ops }, s: S }));
    else localStorage.setItem(SPEICHER, JSON.stringify(S));
  } catch (e) { /* voll oder gesperrt */ }
}
// Merken, was passiert ist, damit der Server es nachrechnen kann. est: was der Browser dafür schon anzeigt.
// Klicks merken sich, wann sie passiert sind und welche Gurkerl-Wirkung galt: der Server rechnet sie zu diesem Zeitpunkt
const MIT_ZEIT = ['klick', 'flappy', 'fang'];
function gOp(op) {
  if (!G || lokal) return;
  if (MIT_ZEIT.includes(op.t)) { op.w0 = op.w1 = Date.now(); op.b = buffMal('klick') + '|' + buffMal('prod'); }
  if (!G.ops.length) G.ersteOp = Date.now();
  const l = G.ops[G.ops.length - 1];
  if (l && l.t === op.t && !op.neu && MIT_ZEIT.includes(op.t) && l.b === op.b) {
    l.n += op.n; l.est += op.est; l.w1 = op.w1;
    if (op.t1) l.t1 = op.t1;
    return;
  }
  G.ops.push(op);
}


function berechnen() {
  const prod = PRODUZENTEN.map(() => 1);
  // Jeder Klick bringt von Anfang an 5 % der Produktion pro Sekunde, damit Klicken auch später zählt
  let klickMal = 1, anteil = 0.05, alle = 1, oefter = 1, laenger = 1;
  for (const id of S.ups) {
    const a = AKTION[id];
    if (a.art === 'prod') prod[a.p] *= 2;
    else if (a.art === 'klick') { if (a.mal) klickMal *= a.mal; if (a.anteil) anteil += a.anteil; }
    else if (a.art === 'alle') alle *= a.mal;
    else if (a.art === 'gold') { if (a.oefter) oefter *= a.oefter; if (a.laenger) laenger *= a.laenger; }
  }
  const bw = gesamtWirkung(), b = (k, v) => (k in bw ? bw[k] : v);
  const bonus = (1 + (0.01 + b('stempel', 0)) * S.stempel.length) * (1 + (0.02 + b('stammwert', 0)) * S.stamm)
    * (1 + (0.01 + b('level', 0)) * (level(S.alle) - 1));
  alle *= bonus * b('prod', 1) * (1 + b('sortiment', 0) * S.owned.filter((n) => n > 0).length) * (1 + b('baumzahl', 0) * S.baum.length);
  klickMal *= b('klick', 1);
  anteil += b('anteil', 0);
  oefter *= b('oefter', 1);
  laenger *= b('laenger', 1);
  const zehner = b('zehner', 0), spaet = b('spaet', 1);
  D = {
    prod, klickMal, anteil, alle, bonus, oefter, laenger, bw,
    proStueck: PRODUZENTEN.map((p) => p.rate * prod[p.i] * alle * (1 + zehner * Math.floor(S.owned[p.i] / 10)) * (p.i >= 12 && p.i <= 14 ? spaet : 1)),
  };
  D.basis = PRODUZENTEN.reduce((a, p) => a + S.owned[p.i] * D.proStueck[p.i], 0);
}

function buffMal(art) {
  const jetzt = Date.now();
  let m = 1;
  for (const b of S.buffs) if (b.art === art && b.bis > jetzt) m *= b.mal;
  return m;
}
const proBetrieb = (i) => S.owned[i] * D.proStueck[i] * buffMal('p' + i);
function proSekunde() {
  let x = 0;
  for (let i = 0; i < PRODUZENTEN.length; i++) if (S.owned[i]) x += proBetrieb(i);
  return x * buffMal('prod');
}
const klickLokal = () => (D.klickMal * D.bonus + D.anteil * proSekunde()) * buffMal('klick');
// Mit Server: so viel, wie der Server für einen Klick gutschreibt (sonst springt die Anzeige nach dem Abgleich zurück)
let klickFaktor = 1;
const klickWert = () => klickLokal() * (serverRechnet() ? klickFaktor : 1);

// Klicks der letzten Sekunden, damit "pro Sekunde" auch das Klicken zeigt
const klickVerlauf = [];
const FENSTER = 3000;
function klickRate() {
  const grenze = performance.now() - FENSTER;
  while (klickVerlauf.length && klickVerlauf[0][0] < grenze) klickVerlauf.shift();
  let s = 0;
  for (const [, w] of klickVerlauf) s += w;
  return s / (FENSTER / 1000);
}

function verdienen(n) {
  S.bank += n; S.lauf += n; S.alle += n;
}

// Wie viele Stück auf einmal: 1, 10, 100 oder so viele, wie sich ausgehen (Max, gespeichert als 0)
function anzahlFuer(p) {
  if (S.menge) return S.menge;
  const einzel = p.kosten * Math.pow(1.15, S.owned[p.i]) * (1 - Math.min(0.9, bwert('rabatt', 0)));
  return Math.max(1, Math.min(1000, Math.floor(Math.log(S.bank * 0.15 / einzel + 1) / Math.log(1.15))));
}
const preis = (p, k) => {
  const r = 1.15;
  return Math.ceil(p.kosten * Math.pow(r, S.owned[p.i]) * (Math.pow(r, k) - 1) / (r - 1)) * (1 - Math.min(0.9, bwert('rabatt', 0)));
};

/* ================= Zahlen ================= */

const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const LANG = ['Millionen', 'Milliarden', 'Billionen', 'Billiarden', 'Trillionen', 'Trilliarden',
  'Quadrillionen', 'Quadrilliarden', 'Quintillionen', 'Quintilliarden', 'Sextillionen', 'Sextilliarden',
  'Septillionen', 'Septilliarden', 'Oktillionen', 'Oktilliarden', 'Nonillionen', 'Nonilliarden', 'Dezillionen'];
const KURZ = ['Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadr.', 'Qd.', 'Quint.', 'Qid.', 'Sext.', 'Sxd.',
  'Sept.', 'Spd.', 'Okt.', 'Okd.', 'Non.', 'Nod.', 'Dez.'];

function stufe(n) {
  let e = Math.floor(Math.log10(n) / 3) - 2;
  let v = n / Math.pow(10, (e + 2) * 3);
  if (v >= 999.9995) { e++; v /= 1000; }
  return [e, v];
}
function zahl(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1e6) return nf0.format(Math.floor(n));
  const [e, v] = stufe(n);
  if (e >= LANG.length) return n.toExponential(3).replace('.', ',');
  return nf3.format(Math.floor(v * 1000) / 1000) + ' ' + LANG[e];
}
function kurz(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1e6) return nf0.format(Math.ceil(n));
  const [e, v] = stufe(n);
  if (e >= KURZ.length) return n.toExponential(2).replace('.', ',');
  return nf2.format(Math.floor(v * 100) / 100) + ' ' + KURZ[e];
}
const kurzAb = (n) => (n < 1e6 ? nf0.format(Math.floor(n)) : kurz(n));
function rate(n) {
  if (n < 1000) return nf1.format(Math.floor(n * 10) / 10);
  if (n < 1e6) return nf0.format(Math.floor(n));
  return kurz(n);
}
const semmelWort = (n) => (Math.floor(n) === 1 && n < 2 ? 'Wurstsemmel' : 'Wurstsemmeln');
const mitWort = (n) => `${zahl(n)} ${semmelWort(n)}`;

function dauer(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'weniger als einer Minute';
  if (m < 60) return m === 1 ? 'einer Minute' : `${m} Minuten`;
  const h = Math.floor(m / 60);
  if (h < 48) return h === 1 ? 'einer Stunde' : `${h} Stunden`;
  return `${Math.floor(h / 24)} Tagen`;
}
function dauerNom(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'weniger als eine Minute';
  if (m < 60) return m === 1 ? 'eine Minute' : `${m} Minuten`;
  const h = Math.floor(m / 60);
  if (h < 48) return h === 1 ? 'eine Stunde' : `${h} Stunden`;
  return `${Math.floor(h / 24)} Tage`;
}

/* ================= Ton ================= */

// Geräusche und Musik kommen aus ton.js
const Ton = window.Ton;
const tonEinstellen = () => Ton.einstellen({ geraeusche: S.geraeusche, musik: S.musik });

/* ================= Oberfläche ================= */

const el = {
  app: $('#app'),
  anzahl: $('#anzahl'), einheit: $('#einheit'), rate: $('#rate'), rateZeile: $('#rate-zeile'), buffs: $('#buffs'),
  semmel: $('#semmel'), fx: $('#fx'), toasts: $('#toasts'), ticker: $('#ticker'),
  produzenten: $('#produzenten'), ups: $('#ups'), upsBereich: $('#ups-bereich'),
  reihen: $('#reihen'), reihenLeer: $('#reihen-leer'),
  neu: $('#btn-neu'), ton: $('#btn-ton'), name: $('#spielername'), tipp: $('#tipp'),
};
// Nur ändern, was sich wirklich ändert: spart Neuberechnungen im Browser
function setText(n, t) { if (n._t !== t) { n.textContent = t; n._t = t; } }
function setAttr(n, k, v) { const m = '_' + k; if (n[m] !== v) { n.setAttribute(k, v); n[m] = v; } }
function setBreite(n, v) { if (n._w !== v) { n.style.width = v; n._w = v; } }

const beschreibung = (p) => T.beschreibung[p.id];

/* --- Laden: Personal und Betriebe --- */

const zeilen = [];
function produzentenBauen() {
  el.produzenten.textContent = '';
  PRODUZENTEN.forEach((p) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<img src="assets/icon/${p.id}.webp" alt="" width="60" height="60" loading="lazy"><span><span class="name"></span><span class="preis"></span></span><span class="stueck"></span><span class="info"></span>`;
    b.addEventListener('click', () => kaufen(p));
    tippAn(b, () => tippProduzent(p));
    li.append(b);
    el.produzenten.append(li);
    zeilen.push({ li, b, name: b.querySelector('.name'), preis: b.querySelector('.preis'), stueck: b.querySelector('.stueck'), info: b.querySelector('.info'), zustand: '' });
  });
}

const sichtbar = (p) => p.i === 0 || S.owned[p.i] > 0 || S.owned[p.i - 1] > 0 || S.lauf >= p.kosten * 0.6;

function produzentenZeichnen() {
  let geheimGezeigt = false;
  PRODUZENTEN.forEach((p) => {
    const z = zeilen[p.i];
    const offen = sichtbar(p);
    const zustand = offen ? 'offen' : (!geheimGezeigt ? 'geheim' : 'weg');
    if (!offen && !geheimGezeigt) geheimGezeigt = true;
    if (zustand !== z.zustand) {
      z.zustand = zustand;
      z.li.hidden = zustand === 'weg';
      z.b.classList.toggle('geheim', zustand === 'geheim');
      setText(z.name, zustand === 'offen' ? p.name : '???');
    }
    if (zustand === 'weg') return;
    const k = anzahlFuer(p);
    const kosten = preis(p, k);
    const leistbar = zustand === 'offen' && S.bank >= kosten;
    setAttr(z.b, 'aria-disabled', leistbar ? 'false' : 'true');
    setText(z.stueck, S.owned[p.i] ? nf0.format(S.owned[p.i]) : '');
    setText(z.preis, k > 1 ? `${kurz(kosten)} für ${nf0.format(k)}` : kurz(kosten));
    // bei mehreren auf einmal: was alle zusammen dazubringen
    setText(z.info, zustand === 'offen' ? `+${rate(D.proStueck[p.i] * k)}/s · ${beschreibung(p)}` : 'Mach mehr Wurstsemmeln.');
    setAttr(z.b, 'aria-label', zustand === 'offen'
      ? `${p.name}, ${S.owned[p.i]} gekauft. ${k} Stück kosten ${kurz(kosten)} Wurstsemmeln.`
      : 'Noch nicht freigeschaltet');
  });
}

/* --- Laden: Verbesserungen --- */

let upsSchluessel = '';
function upsZeichnen() {
  const frei = freieUps();
  const schluessel = frei.map((a) => a.id).join(',');
  if (schluessel !== upsSchluessel) {
    upsSchluessel = schluessel;
    el.ups.textContent = '';
    for (const a of frei) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'up art-' + a.art;
      b.dataset.id = a.id;
      b.style.setProperty('--farbe', farbe(a));
      b.innerHTML = iconSvg(a.icon) + (a.art === 'prod' ? `<span class="stufe">${ROEMISCH[a.stufe]}</span>` : '');
      b.setAttribute('aria-label', `${a.name}, ${kurz(a.kosten)} Wurstsemmeln. ${a.wirkung}`);
      b.title = mitMaus.matches ? '' : `${a.name}: ${a.wirkung} (${kurz(a.kosten)})`;
      b.addEventListener('click', () => upAngetippt(a, b));
      tippAn(b, () => tippAktion(a));
      // neu aufgebaut, während die Info offen ist: Auswahl behalten
      if (info.id === a.id && !info.el.hidden) b.classList.add('gewaehlt');
      el.ups.append(b);
    }
    el.upsBereich.hidden = frei.length === 0;
    upsKlappen();
  }
  for (const b of el.ups.children) setAttr(b, 'aria-disabled', S.bank >= AKTION[b.dataset.id].kosten ? 'false' : 'true');
  const n = leistbareUps().length;
  setAttr(upsAlle, 'aria-disabled', n ? 'false' : 'true');
  setText(upsAlle, n > 1 ? `${n} kaufen` : 'Kaufen');
  setAttr(upsAlle, 'title', n ? `Die ${n === 1 ? 'billigste Verbesserung' : n + ' billigsten Verbesserungen'} kaufen` : 'Noch keine Verbesserung leistbar');
}

// Viele Verbesserungen: nur zwei Reihen zeigen, damit der Laden nicht zu scrollen beginnt
const upsMehr = $('#btn-ups-mehr'), upsAlle = $('#btn-ups-alle');
upsAlle.addEventListener('click', alleUpsKaufen);
let upsOffen = false;
function upsKlappen() {
  const erste = el.ups.firstElementChild;
  if (!erste || !erste.offsetHeight) { upsMehr.hidden = true; return; }
  // auf niedrigen Bildschirmen nur eine Reihe, damit Platz für den Laden bleibt
  const zeigen = innerHeight < 700 ? 1 : 2;
  el.ups.style.setProperty('--kachel', erste.offsetHeight + 'px');
  el.ups.style.setProperty('--reihen', zeigen);
  el.ups.classList.add('offen');
  const reihen = Math.round((el.ups.scrollHeight + 5) / (erste.offsetHeight + 5));
  el.ups.classList.toggle('offen', upsOffen);
  upsMehr.hidden = reihen <= zeigen;
  upsMehr.textContent = upsOffen ? 'Weniger zeigen' : `Alle ${el.ups.children.length} zeigen`;
  upsMehr.setAttribute('aria-expanded', String(upsOffen));
}
upsMehr.addEventListener('click', () => { upsOffen = !upsOffen; upsKlappen(); });
addEventListener('resize', () => upsKlappen());

/* --- Tooltip --- */

let tippQuelle = null, tippInhalt = null;
function tippAn(knopf, inhalt) {
  knopf.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !mitMaus.matches) return;
    tippQuelle = knopf; tippInhalt = inhalt; tippZeichnen();
  });
  knopf.addEventListener('pointerleave', () => { if (tippQuelle === knopf) tippAus(); });
  knopf.addEventListener('focus', () => { if (!mitMaus.matches) return; tippQuelle = knopf; tippInhalt = inhalt; tippZeichnen(); });
  knopf.addEventListener('blur', () => { if (tippQuelle === knopf) tippAus(); });
}
function tippAus() { tippQuelle = null; el.tipp.hidden = true; }

// Ohne Maus gibt es kein Darüberfahren: erstes Antippen zeigt Name, Wirkung und Preis, zweites kauft
const info = { el: $('#info'), id: null, t: 0 };
function upAngetippt(a, knopf) {
  if (mitMaus.matches) { aktionKaufen(a); return; }
  if (info.id === a.id && !info.el.hidden) { infoZu(); aktionKaufen(a); return; }
  info.id = a.id;
  info.el.innerHTML = tippAktion(a) + `<p class="info-hinweis">${S.bank >= a.kosten ? 'Nochmal tippen zum Kaufen.' : `Noch ${kurz(a.kosten - S.bank)} Wurstsemmeln.`}</p>`;
  info.el.hidden = false;
  document.querySelectorAll('.up.gewaehlt').forEach((x) => x.classList.remove('gewaehlt'));
  knopf.classList.add('gewaehlt');
  clearTimeout(info.t);
  info.t = setTimeout(infoZu, 6000);
}
function infoZu() {
  info.el.hidden = true;
  info.id = null;
  document.querySelectorAll('.up.gewaehlt').forEach((x) => x.classList.remove('gewaehlt'));
}
// kurze Erklärung für Dinge, die sonst nur beim Darüberfahren stehen
function infoText(html) {
  info.id = null;
  info.el.innerHTML = `<p class="info-nur">${html}</p>`;
  info.el.hidden = false;
  clearTimeout(info.t);
  info.t = setTimeout(infoZu, 5000);
}
document.addEventListener('pointerdown', (e) => { if (!info.el.hidden && !e.target.closest('.up, #info, .zaehler, .stempel li')) infoZu(); }, true);
function tippZeichnen() {
  if (!tippQuelle || !tippQuelle.isConnected) { tippAus(); return; }
  const html = tippInhalt();
  if (el.tipp._h !== html) { el.tipp.innerHTML = html; el.tipp._h = html; }
  el.tipp.hidden = false;
  const r = tippQuelle.getBoundingClientRect();
  const laden = document.querySelector('.laden').getBoundingClientRect();
  const h = el.tipp.offsetHeight;
  el.tipp.style.left = Math.max(8, laden.left - 342) + 'px';
  el.tipp.style.top = Math.min(innerHeight - h - 8, Math.max(8, r.top + r.height / 2 - h / 2)) + 'px';
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function tippProduzent(p) {
  if (!sichtbar(p)) return `<div class="tipp-kopf"><img src="assets/icon/${p.id}.webp" alt="" style="filter:brightness(0);opacity:.4"><div><h4>???</h4><div class="tipp-art">Noch nicht freigeschaltet</div></div></div><p>Mach mehr Wurstsemmeln.</p>`;
  const k = anzahlFuer(p), kosten = preis(p, k);
  const je = D.proStueck[p.i], ges = proBetrieb(p.i), gesamt = proSekunde() || 1;
  const werte = (k > 1 ? `<b>+${rate(je * k)}</b>/s für ${nf0.format(k)} Stück (je +${rate(je)}/s)` : `<b>+${rate(je)}</b>/s pro Stück`) + (S.owned[p.i] ? `<br>Zusammen <b>${rate(ges)}</b>/s (${nf1.format(100 * ges / gesamt)} %)` : '');
  return `<div class="tipp-kopf"><img src="assets/icon/${p.id}.webp" alt=""><div><h4>${esc(p.name)}${k > 1 ? ` <span class="tipp-art">×${k}</span>` : ''}</h4><div class="preis${S.bank < kosten ? ' zu-teuer' : ''}">${kurz(kosten)}</div><div class="tipp-art">${nf0.format(S.owned[p.i])} gekauft</div></div></div><p>${esc(beschreibung(p))}</p><p class="tipp-werte">${werte}</p>`;
}
function tippAktion(a) {
  return `<div class="tipp-kopf"><span class="tipp-icon" style="--farbe:${farbe(a)}">${iconSvg(a.icon)}</span><div><h4>${esc(a.name)}</h4><div class="preis${S.bank < a.kosten ? ' zu-teuer' : ''}">${kurz(a.kosten)}</div></div></div><p class="tipp-wirkung">${esc(a.wirkung)}</p>`;
}

/* --- Betrieb: Reihen --- */

const reihen = [];
function reihenBauen() {
  PRODUZENTEN.forEach((p) => {
    const d = document.createElement('article');
    d.className = 'reihe-betrieb';
    d.hidden = true;
    d.innerHTML = `<div><span class="stk"></span><div><h3></h3><p></p></div></div><span class="anteil"></span>`;
    d.querySelector('h3').textContent = p.name;
    el.reihen.append(d);
    reihen.push({ d, stk: d.querySelector('.stk'), p: d.querySelector('p'), anteil: d.querySelector('.anteil'), war: 0 });
  });
}
function reihenZeichnen() {
  const gesamt = proSekunde() || 1;
  let irgendwer = false;
  PRODUZENTEN.forEach((p) => {
    const r = reihen[p.i];
    const n = S.owned[p.i];
    if (r.d.hidden !== (n === 0)) r.d.hidden = n === 0;
    if (!n) { r.war = 0; return; }
    irgendwer = true;
    if (r.war === 0) {
      if (!r.d.style.backgroundImage) r.d.style.backgroundImage = `url(assets/banner/${p.id}.webp)`;
      r.d.classList.remove('neu'); void r.d.offsetWidth; r.d.classList.add('neu');
    }
    r.war = n;
    setText(r.stk, nf0.format(n));
    const ges = proBetrieb(p.i) * buffMal('prod');
    const pz = 100 * ges / gesamt;
    setText(r.p, `${rate(ges)} pro Sekunde (${pz < 0.1 ? 'unter 0,1' : nf1.format(pz)} %)`);
    setBreite(r.anteil, (100 * ges / gesamt).toFixed(1) + '%');
  });
  if (el.reihenLeer.hidden !== irgendwer) el.reihenLeer.hidden = irgendwer;
  setText(el.reihenLeer, inGruppe() ? 'Noch arbeitet hier niemand außer euch. Stellt im Laden den ersten Lehrling ein.' : 'Noch arbeitet hier niemand außer dir. Stell im Laden deinen ersten Lehrling ein.');
}

/* --- Zähler --- */

let angezeigteRate = 0;
function zaehlerZeichnen() {
  const t = zahl(S.bank);
  setAttr(el.anzahl, 'title', `So viele hast du gerade. Je gemacht (zählt für die Bestenliste): ${zahl(S.alle)}`);
  if (el.anzahl._len !== t.length) { el.anzahl._len = t.length; el.anzahl.style.setProperty('--len', Math.max(t.length, 4)); }
  setText(el.anzahl, t);
  setText(el.einheit, semmelWort(S.bank));
}
function rateZeichnen() {
  const ziel = proSekunde() + klickRate();
  angezeigteRate += (ziel - angezeigteRate) * 0.35;
  if (Math.abs(ziel - angezeigteRate) < 0.05) angezeigteRate = ziel;
  setText(el.rate, rate(angezeigteRate));
  const mal = tempoMal();
  setText($('#klick-wert'), rate(klickWert() * mal));
  const tempo = $('#tempo');
  tempo.hidden = mal < 1.05;
  if (mal >= 1.05) setText(tempo, ` · Tempo ×${nf1.format(mal)}`);
  setAttr(el.rateZeile, 'title', `Davon ${rate(proSekunde())} vom Betrieb und ${rate(klickRate())} durch Klicken`);
}

function buffsZeichnen() {
  const jetzt = Date.now();
  const vorher = S.buffs.length;
  S.buffs = S.buffs.filter((b) => b.bis > jetzt);
  const schluessel = S.buffs.map((b) => b.name).join('|');
  if (el.buffs._k !== schluessel) {
    el.buffs._k = schluessel;
    el.buffs.textContent = '';
    for (let i = 0; i < S.buffs.length; i++) {
      const d = document.createElement('div');
      d.className = 'buff';
      d.innerHTML = '<span></span><i></i>';
      el.buffs.append(d);
    }
  }
  [...el.buffs.children].forEach((d, i) => {
    const b = S.buffs[i];
    const rest = Math.max(0, b.bis - jetzt);
    setText(d.firstChild, `${b.name} ×${nf0.format(b.mal)}, noch ${Math.ceil(rest / 1000)} s`);
    setBreite(d.lastChild, (100 * rest / b.dauer).toFixed(1) + '%');
  });
  if (S.buffs.length !== vorher) allesZeichnen();
}

// Level unter dem Namen, mit Balken bis zum nächsten
let levelZuletzt = 0;
function levelZeichnen() {
  const n = level(S.alle), von = levelAb(n), bis = levelAb(n + 1);
  setText($('#level-text'), `Level ${n} · ${titel(n)}`);
  setBreite($('#level-balken'), (100 * Math.max(0, Math.min(1, (S.alle - von) / (bis - von)))).toFixed(1) + '%');
  setAttr($('#level'), 'title', `Noch ${kurz(Math.max(0, bis - S.alle))} Wurstsemmeln bis Level ${n + 1}. Jedes Level bringt ${nf0.format(1 + bwert('level', 0) * 100)} % mehr.`);
  if (levelZuletzt && n > levelZuletzt) {
    const neuerTitel = titel(n) !== titel(levelZuletzt);
    meldung(`<b>Level ${n}!</b> ${neuerTitel ? `Du bist jetzt ${esc(titel(n))}. ` : ''}Ab jetzt ${nf0.format((n - 1) * (1 + bwert('level', 0) * 100))} % mehr Wurstsemmeln.`, 'gold-toast');
    Ton.tuer();
    berechnen();
  }
  levelZuletzt = n;
}

function neuZeichnen() {
  const plus = neueStammkunden();
  if (el.neu.hidden !== plus < 1) el.neu.hidden = plus < 1;
  stammtischKnopf(plus);
  automatKnopf();
  if (plus >= 1) setText(el.neu, `Neu aufsperren: ${nf0.format(plus)} ${plus === 1 ? 'neuer Stammkunde' : 'neue Stammkunden'}`);
}

function allesZeichnen() {
  berechnen();
  produzentenZeichnen();
  upsZeichnen();
  reihenZeichnen();
  zaehlerZeichnen();
}

/* ================= Aktionen des Spielers ================= */

function zeitStempel() {
  const d = new Date(), h = d.getHours(), w = d.getDay();
  const neu = {};
  if (h < 4 && !S.nacht) S.nacht = neu.nacht = true;
  if (h >= 5 && h < 7 && !S.frueh) S.frueh = neu.frueh = true;
  if ((w === 0 || w === 6) && !S.wochenende) S.wochenende = neu.wochenende = true;
  if (Object.keys(neu).length) gOp({ t: 'flags', ...neu });
}

// Tempo: Klicks kurz hintereinander (weniger als eine halbe Sekunde Pause) bilden eine Folge.
// Je schneller die Folge, desto mehr bringt jeder Klick: ab dem dritten Klick bis ×2,5 bei 12 Klicks pro Sekunde.
// Der Server rechnet genauso (Dauer der Folge wird mitgeschickt).
let folge = null;
function tempoMal() {
  if (!folge || folge.n < 3 || performance.now() - folge.t1 > 500) return 1;
  const proSek = (folge.n - 1) / Math.max(0.05, (folge.t1 - folge.t0) / 1000);
  return 1 + (1.5 + bwert('tempo', 0)) * Math.min(proSek, 12) / 12;
}
function klick(x, y) {
  const jetzt = performance.now();
  const neu = !folge || jetzt - folge.t1 > 500;
  if (neu) folge = { t0: jetzt, t1: jetzt, n: 0 };
  folge.n++;
  folge.t1 = jetzt;
  const mal = tempoMal();
  let w = klickWert() * mal;
  // Schnapszahl (Stammtisch): jeder 77. Klick zählt 77-fach
  const schnaps = bwert('schnaps', 0) && (S.klicks + 1) % 77 === 0;
  if (schnaps) w += 76 * klickWert();
  verdienen(w);
  S.klicks++;
  S.klickSemmeln += w;
  gOp({ t: 'klick', n: 1, est: w, neu, t0: jetzt, t1: jetzt });
  klickVerlauf.push([performance.now(), w]);
  Ton.knusper();
  if (window.Semmel3D) window.Semmel3D.druck();
  // Drücken als CSS nur fürs Ersatzbild; die 3D-Semmel federt selbst
  if (!el.semmel.classList.contains('drei-d')) {
    el.semmel.classList.add('druck');
    clearTimeout(klick._t);
    klick._t = setTimeout(() => el.semmel.classList.remove('druck'), 70);
  }
  plusZeigen(x, y, (schnaps ? 'Schnapszahl! +' : '+') + rate(w), schnaps || buffMal('klick') > 1 || mal > 2 ? 'gross' : '');
  if (!ruhig.matches) broesel(x, y);
  zaehlerZeichnen();
}

// Flappy Wurstsemmel: ein Flügelschlag zählt wie n Klicks
function mehrfachKlick(n) {
  const f = bwert('flappy', 1);
  const w = klickWert() * n * f;
  verdienen(w);
  S.klicks += n * f;
  S.klickSemmeln += w;
  gOp({ t: 'flappy', n: n / 10, est: w });
  klickVerlauf.push([performance.now(), w]);
  zeitStempel();
  zaehlerZeichnen();
  return w;
}
// Flappy-Bestenliste: erst die Flügelschläge zum Server, dann den Lauf melden (nur wenn er den Rekord dort schlagen kann)
let flappyServerRekord = 0;
async function flappyMelden(punkte) {
  if (lokal || gesperrt || punkte <= flappyServerRekord) return null;
  try {
    while (abgleichLaeuft) await new Promise((r) => setTimeout(r, 100));
    await abgleich();
    const r = await rpc('flappy_melden', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_name: S.spieler.name, p_punkte: punkte }).then(antwort);
    if (r && r.rekord) flappyServerRekord = r.rekord;
    return r;
  } catch (e) { return null; }
}
// Wer ein Gurkerl vom Admin erwischt hat, kann ihm auch eins schenken
let zurueckToast = null;
function zurueckAnbieten() {
  if (zurueckToast && zurueckToast.isConnected) return;
  zurueckToast = meldung('<b>Ein Geschenk vom Admin.</b> Magst du ihm auch ein 777×-Gurkerl schenken?<button type="button" class="toast-knopf">Zurückschenken</button>', 'gold-toast mit-knopf', 12000);
  const k = zurueckToast.querySelector('.toast-knopf');
  k.addEventListener('click', async () => {
    k.disabled = true;
    try {
      const r = await rpc('geschenk_zurueck', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim }).then(antwort);
      k.textContent = r === 'ok' ? 'Geschenkt, danke!' : 'Geht gerade nicht';
      if (r === 'ok') { Ton.stempel(); setTimeout(() => toastWeg(zurueckToast), 1800); }
    } catch (e) { k.textContent = 'Geht gerade nicht'; }
  });
}
async function geschenkSchicken(z, knopf) {
  knopf.disabled = true;
  try {
    const n = await rpc('admin_geschenk', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: z.id }).then(antwort);
    knopf.textContent = n ? '✓' : '–';
    meldung(n ? `<b>Unterwegs zu ${esc(z.name)}.</b> Erscheint beim nächsten Abgleich, spätestens in anderthalb Minuten.` : '<b>Da ist niemand, der es bekommen kann.</b>');
  } catch (e) { knopf.textContent = '!'; }
  setTimeout(() => { knopf.textContent = '777'; knopf.disabled = false; }, 2500);
}

// Admin: Wurstsemmeln schenken. Eingabe versteht "1 Mrd", "2,5 Bio.", "1e30" und mit Minus auch Abziehen.
const MENGE_SUFFIX = {};
KURZ.forEach((k, i) => { MENGE_SUFFIX[k.toLowerCase().replace('.', '')] = Math.pow(10, 6 + i * 3); });
LANG.forEach((k, i) => { MENGE_SUFFIX[k.toLowerCase()] = Math.pow(10, 6 + i * 3); });
function mengeLesen(text) {
  let t = (text || '').trim().toLowerCase();
  if (!t) return NaN;
  let faktor = 1;
  const sx = t.match(/[a-zäöü]+\.?$/);
  if (sx) {
    const w = sx[0].replace(/\.$/, '');
    if (!(w in MENGE_SUFFIX)) return NaN;
    faktor = MENGE_SUFFIX[w];
    t = t.slice(0, sx.index).trim();
  }
  let neg = false;
  if (t.startsWith('-')) { neg = true; t = t.slice(1).trim(); }
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');  // deutsches Komma: Punkt ist Tausender
  if (!/^\d*\.?\d+(e[+-]?\d+)?$/.test(t)) return NaN;
  const z = parseFloat(t) * faktor;
  if (!isFinite(z)) return NaN;
  return neg ? -z : z;
}
let schenkenZiel = null;
function schenkenDialog(z) {
  schenkenZiel = z;
  $('#schenken-wer').textContent = z.name;
  $('#schenken-jetzt').textContent = `Hat gerade ${zahl(z.semmeln)}.`;
  $('#feld-schenken').value = '';
  $('#schenken-meldung').textContent = '';
  schenkenVorschau();
  $('#dlg-schenken').showModal();
  $('#feld-schenken').focus();
}
function schenkenVorschau() {
  const m = mengeLesen($('#feld-schenken').value);
  const el = $('#schenken-vorschau');
  if (!$('#feld-schenken').value.trim()) { el.textContent = 'Minus (z. B. −1 Mrd) zieht ab.'; return; }
  if (!isFinite(m)) { el.textContent = 'Das verstehe ich nicht. Zum Beispiel: 1 Mrd, 2,5 Bio. oder 1e30.'; return; }
  const neu = Math.max(0, (schenkenZiel ? schenkenZiel.semmeln : 0) + m);
  el.textContent = `${m >= 0 ? '+' : '−'}${zahl(Math.abs(m))} → neu ${zahl(neu)}`;
}
async function schenkenSenden() {
  const m = mengeLesen($('#feld-schenken').value);
  if (!isFinite(m) || m === 0) { $('#schenken-meldung').textContent = 'Gib eine Menge ein, zum Beispiel 1 Mrd.'; return; }
  try {
    const r = await rpc('admin_schenken', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: schenkenZiel.id, p_menge: m }).then(antwort);
    if (r && r.fehler) { $('#schenken-meldung').textContent = r.fehler === 'weg' ? 'Diesen Stand gibt es nicht mehr.' : 'Diese Menge geht nicht.'; return; }
    $('#dlg-schenken').close();
    meldung(`<b>${m >= 0 ? 'Geschenkt' : 'Abgezogen'}:</b> ${zahl(Math.abs(m))} Wurstsemmeln bei ${esc(schenkenZiel.name)}. Erscheint beim nächsten Abgleich.`);
    Ton.stempel();
    if ($('#dlg-beste').open) besteLaden();
  } catch (e) { $('#schenken-meldung').textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
}
$('#feld-schenken').addEventListener('input', schenkenVorschau);
$('#form-schenken').addEventListener('submit', (e) => { e.preventDefault(); schenkenSenden(); });
document.querySelectorAll('#schenken-schnell button').forEach((b) => b.addEventListener('click', () => {
  $('#feld-schenken').value = b.dataset.verdoppeln != null ? String(schenkenZiel ? schenkenZiel.semmeln : 0) : b.dataset.menge;
  schenkenVorschau();
  $('#feld-schenken').focus();
}));

// Admin: einer Person einen 777×-Boost auf Produktion und Klick für eine Weile geben
let boostZiel = null;
function boostDialog(z) {
  boostZiel = z;
  $('#boost-wer').textContent = z.name;
  $('#feld-boost').value = '';
  $('#boost-meldung').textContent = '';
  $('#dlg-boost').showModal();
  $('#feld-boost').focus();
}
async function boostSenden() {
  const sek = Math.floor(Number(($('#feld-boost').value || '').replace(',', '.')));
  if (!isFinite(sek) || sek <= 0) { $('#boost-meldung').textContent = 'Gib eine Dauer in Sekunden ein, zum Beispiel 60.'; return; }
  try {
    const r = await rpc('admin_boost', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: boostZiel.id, p_sekunden: sek }).then(antwort);
    if (r && r.fehler) { $('#boost-meldung').textContent = r.fehler === 'weg' ? 'Diesen Stand gibt es nicht mehr.' : 'Diese Dauer geht nicht.'; return; }
    $('#dlg-boost').close();
    meldung(`<b>777×-Boost für ${esc(boostZiel.name)}:</b> ${nf0.format(r.sek)} Sekunden. Erscheint beim nächsten Abgleich.`);
    Ton.stempel();
  } catch (e) { $('#boost-meldung').textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
}
$('#form-boost').addEventListener('submit', (e) => { e.preventDefault(); boostSenden(); });
document.querySelectorAll('#boost-schnell button').forEach((b) => b.addEventListener('click', () => {
  $('#feld-boost').value = b.dataset.sek;
  $('#feld-boost').focus();
}));

let flappyLaedt = false;
function flappyOeffnen() {
  if (!aktiv || flappyLaedt) return;
  const api = {
    belohnen: mehrfachKlick, kurz: kurzAb,
    ton: (n) => Ton[n](),
    rekord: () => S.flappy,
    rekordSetzen: (n) => { S.flappy = n; speichern(); },
    melden: flappyMelden,
  };
  if (window.Flappy) { window.Flappy.oeffnen(api); return; }
  flappyLaedt = true;
  const sc = document.createElement('script');
  sc.src = 'flappy.js';
  sc.onload = () => { flappyLaedt = false; window.Flappy.oeffnen(api); };
  sc.onerror = () => { flappyLaedt = false; };
  document.head.append(sc);
}

// Fliegende Zahlen und Brösel auf einer einzigen Zeichenfläche: keine Seitenelemente pro Klick,
// und gezeichnet wird nur, solange etwas fliegt
const fx = { g: el.fx.getContext('2d'), teile: [], laeuft: false, dpr: 1 };
function fxGroesse() {
  fx.dpr = Math.min(1.5, window.devicePixelRatio || 1);
  el.fx.width = Math.round(innerWidth * fx.dpr);
  el.fx.height = Math.round(innerHeight * fx.dpr);
}
fxGroesse();
addEventListener('resize', fxGroesse);
const PLUS_ART = {
  '': [25, '#fff8ec'], gross: [34, '#ffd86b'], minus: [21, '#ffb3a3'], andere: [17, '#e8f5c8'],
};
const glatt = (t) => 1 - Math.pow(1 - t, 3);
function fxStart() {
  if (fx.laeuft) return;
  fx.laeuft = true;
  requestAnimationFrame(fxBild);
}
function fxBild(jetzt) {
  const g = fx.g, d = fx.dpr;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, el.fx.width, el.fx.height);
  g.setTransform(d, 0, 0, d, 0, 0);
  fx.teile = fx.teile.filter((p) => jetzt - p.t0 < p.dauer);
  for (const p of fx.teile) {
    const t = Math.max(0, (jetzt - p.t0) / p.dauer);
    if (p.text) {
      const [groesse, farbe] = PLUS_ART[p.art] || PLUS_ART[''];
      g.globalAlpha = 1 - t;
      g.font = `800 ${groesse}px Archivo, sans-serif`;
      if ('fontStretch' in g) g.fontStretch = 'semi-condensed';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(50, 25, 6, .85)';
      const y = p.y - (ruhig.matches ? 0 : 90 * glatt(t));
      g.strokeText(p.text, p.x, y);
      g.fillStyle = farbe;
      g.fillText(p.text, p.x, y);
    } else {
      // Brösel: hoch, dann fallen, dabei drehen
      const a = Math.min(1, t / 0.35), f = Math.max(0, (t - 0.35) / 0.65);
      const x = p.x + (t < 0.35 ? p.vx * 0.5 * glatt(a) : p.vx * 0.5 + p.vx * 0.5 * f);
      const y = p.y + (t < 0.35 ? -p.hoch * glatt(a) : -p.hoch + (p.fall + p.hoch) * f * f);
      g.globalAlpha = t < 0.35 ? 1 : 1 - f;
      g.save();
      g.translate(x, y);
      g.rotate(p.vx * 2 * t * Math.PI / 180);
      g.fillStyle = p.farbe;
      g.beginPath();
      g.ellipse(0, 0, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  g.globalAlpha = 1;
  if (fx.teile.length) requestAnimationFrame(fxBild);
  else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.fx.width, el.fx.height); fx.laeuft = false; }
}

function plusZeigen(x, y, text, klasse) {
  if (fx.teile.length > 160) return;
  fx.teile.push({ text, art: klasse || '', x: x + (Math.random() - 0.5) * 30, y, t0: performance.now(), dauer: 950 });
  fxStart();
}
function ausgabeZeigen(betrag) {
  const r = el.anzahl.getBoundingClientRect();
  plusZeigen(r.left + r.width / 2, r.bottom + 34, '−' + kurzAb(betrag), 'minus');
}

const BROESEL = ['#c98a45', '#e7b06a', '#a8652c', '#f1dcb2'];
function broesel(x, y) {
  if (fx.teile.length > 160) return;
  // weniger Brösel, wenn schon viel herumfliegt
  const n = fx.teile.length > 80 ? 2 : 4 + Math.floor(Math.random() * 3);
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const w = 3 + Math.random() * 5;
    fx.teile.push({ x, y, w, h: w * (0.7 + Math.random() * 0.5), farbe: BROESEL[i % BROESEL.length], t0,
      vx: (Math.random() - 0.5) * 220, hoch: 40 + Math.random() * 70, fall: 120 + Math.random() * 120, dauer: 700 + Math.random() * 300 });
  }
  fxStart();
}

function kaufen(p) {
  if (!sichtbar(p)) return;
  const k = anzahlFuer(p);
  const kosten = preis(p, k);
  if (S.bank < kosten) { Ton.nein(); return; }
  gOp({ t: 'kauf', i: p.i, k, est: kosten });
  S.bank -= kosten;
  S.owned[p.i] += k;
  Ton.kauf();
  ausgabeZeigen(kosten);
  const z = zeilen[p.i];
  z.b.classList.remove('gekauft'); void z.b.offsetWidth; z.b.classList.add('gekauft');
  allesZeichnen();
  stempelPruefen();
  if (tippQuelle) tippZeichnen();
}

// Alle Verbesserungen, die sich ausgehen, die billigsten zuerst
function leistbareUps() {
  const frei = freieUps();
  const raus = [];
  let bank = S.bank;
  for (const a of frei) { if (bank < a.kosten) break; bank -= a.kosten; raus.push(a); }
  return raus;
}
function alleUpsKaufen() {
  const liste = leistbareUps();
  if (!liste.length) { Ton.nein(); return; }
  let summe = 0;
  for (const a of liste) {
    gOp({ t: 'up', id: a.id, est: a.kosten });
    S.bank -= a.kosten;
    S.ups.push(a.id);
    summe += a.kosten;
  }
  Ton.verbesserung();
  ausgabeZeigen(summe);
  tippAus();
  allesZeichnen();
  stempelPruefen();
}

function aktionKaufen(a) {
  if (S.ups.includes(a.id)) return;
  if (S.bank < a.kosten) { Ton.nein(); return; }
  gOp({ t: 'up', id: a.id, est: a.kosten });
  S.bank -= a.kosten;
  S.ups.push(a.id);
  Ton.verbesserung();
  ausgabeZeigen(a.kosten);
  tippAus();
  allesZeichnen();
  stempelPruefen();
}

/* ================= Goldenes Gurkerl ================= */

let goldEl = null;
let naechstesGold = Date.now() + (40 + Math.random() * 70) * 1000;
// Bis zum nächsten Gurkerl zählt nur die Zeit, in der die Seite offen ist. Sonst ist es nach dem Zurückkommen
// (iPhone: App gewechselt, Seite eingefroren) sofort fällig. Danach immer mindestens 20 Sekunden Ruhe.
let goldRest = null, goldGesehen = Date.now();
function goldPause() {
  if (goldRest === null) goldRest = Math.max(0, naechstesGold - Date.now());
}
function goldWeiter() {
  if (goldRest !== null) naechstesGold = Date.now() + Math.max(goldRest, 20000);
  else if (Date.now() - goldGesehen > 5000) naechstesGold = Math.max(naechstesGold, Date.now() + 20000);
  goldRest = null;
}

// Wann zuletzt ein Gurkerl gefangen wurde, auf diesem Gerät oder (laut Server) auf einem anderen. Der Server zählt
// ein neues erst nach gut 80 Sekunden (mal „öfter“); ohne diese Sperre kam nach dem Neuladen oder am zweiten Gerät
// manchmal eins zu früh, und das Fangen brachte dann nichts.
let goldGefangen = 0;
try { goldGefangen = Number(localStorage.getItem('wurstsemmel-gold')) || 0; } catch (e) { /* egal */ }
function goldPruefen() {
  // eingefroren gewesen, ohne dass es jemand gemeldet hat (lange Lücke seit dem letzten Takt)
  if (Date.now() - goldGesehen > 5000) goldWeiter();
  goldGesehen = Date.now();
  if (goldEl || document.hidden || Date.now() < naechstesGold || Date.now() < goldGefangen + 90000 * (D.oefter || 1)) return;
  goldErzeugen(false);
}
function goldErzeugen(admin) {
  const b = document.createElement('button');
  b._admin = admin;
  b.type = 'button';
  b.className = 'gold';
  b.setAttribute('aria-label', 'Goldenes Gurkerl, schnell anklicken');
  b.innerHTML = '<img src="assets/gurkerl-gold.webp" alt="" draggable="false">';
  const w = innerWidth < 760 ? 100 : 130;
  b.style.left = 40 + Math.random() * (innerWidth - 80 - w) + 'px';
  b.style.top = 60 + Math.random() * (innerHeight - 160 - w * 0.6) + 'px';
  b.addEventListener('click', (e) => goldGeklickt(e, b), { once: true });
  document.body.append(b);
  if (window.Gurkerl3D) b._aus = window.Gurkerl3D.erzeuge(b);
  goldEl = b;
  Ton.goldDa();
  b._weg = setTimeout(() => goldWeg(b), 13000 * D.laenger);
}

function goldWeg(b) {
  clearTimeout(b._weg);
  if (goldEl === b) goldEl = null;
  b.classList.add('geht');
  b.disabled = true;
  setTimeout(() => { b.remove(); if (b._aus) b._aus(); }, 1000);
  naechstesGold = Date.now() + (90 + Math.random() * 150) * 1000 * D.oefter;
}

let goldOrt = null;
function goldGeklickt(e, b) {
  S.gold++;
  Ton.gold();
  const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
  if (serverRechnet()) {
    // Was das Gurkerl bringt, würfelt der Server; die Antwort kommt gleich
    goldOrt = [x, y];
    // w0/w1: wann gefangen; der Server prüft damit, ob schon ein neues Gurkerl da sein konnte
    const jetzt = Date.now();
    if (!b._admin) { goldGefangen = jetzt; try { localStorage.setItem('wurstsemmel-gold', String(jetzt)); } catch (e) { /* egal */ } }
    gOp(b._admin ? { t: 'gold', admin: true, w0: jetzt, w1: jetzt } : { t: 'gold', w0: jetzt, w1: jetzt });
    abgleich();
  } else goldEffekt(b._admin ? 0.795 : Math.random(), x, y);
  goldWeg(b);
  allesZeichnen();
  stempelPruefen();
}

function goldEffekt(r, x, y) {
  const besessen = PRODUZENTEN.filter((p) => S.owned[p.i] > 0);
  if (r >= 0.8 && !besessen.length) r = 0.5;
  if (r < 0.38) {
    const menge = (Math.min(S.bank * 0.15, proSekunde() * 900) + 13) * bwert('trinkgeld', 1);
    verdienen(menge);
    plusZeigen(x, y, '+' + kurz(menge), 'gross');
    meldung(`<b>Trinkgeld!</b> ${zufall(T.gold.trinkgeld).replace('{n}', kurz(menge))}`, 'gold-toast');
  } else if (r < 0.66) {
    buffDazu('prod', Math.max(7, bwert('rausch', 7)), 77000, 'Gurkerl-Rausch');
    meldung(`<b>${zufall(T.gold.rausch)}</b>`, 'gold-toast');
  } else if (r < 0.79) {
    buffDazu('klick', 77, 13000, 'Mittagsansturm');
    meldung(`<b>${zufall(T.gold.ansturm)}</b>`, 'gold-toast');
  } else if (r < 0.8) {
    // selten: der große, mit 777
    buffDazu('klick', 777, 13000, 'Großer Mittagsansturm');
    meldung(`<b>${zufall(T.gold.grosserAnsturm)}</b>`, 'gold-toast');
  } else if (r < 0.9) {
    const p = zufall(besessen);
    const mal = 10 + Math.floor(S.owned[p.i] / 10);
    buffDazu('p' + p.i, mal, 30000, p.name.split(' ')[0] + ' im Schwung');
    meldung(`<b>${zufall(T.gold.flow).replace('{name}', p.name).replace('{x}', nf0.format(mal))}</b>`, 'gold-toast');
  } else {
    semmelregen();
    meldung(`<b>${zufall(T.gold.regen)}</b>`, 'gold-toast');
  }
}

function buffDazu(art, mal, ms, name) {
  const dauerMs = ms * D.laenger;
  S.buffs = S.buffs.filter((b) => b.art !== art);
  S.buffs.push({ art, mal, bis: Date.now() + dauerMs, dauer: dauerMs, name });
  buffsZeichnen();
}

function semmelregen() {
  const anzahl = 24;
  for (let i = 0; i < anzahl; i++) {
    setTimeout(() => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fallsemmel';
      b.setAttribute('aria-label', 'Semmel fangen');
      b.innerHTML = '<img src="assets/semmel-klein.webp" alt="" draggable="false">';
      const w = innerWidth < 760 ? 58 : 70;
      b.style.width = w + 'px';
      b.style.left = Math.random() * (innerWidth - w) + 'px';
      document.body.append(b);
      const dauerMs = 2600 + Math.random() * 1800;
      const dreh = (Math.random() - 0.5) * 540;
      const ani = b.animate([
        { transform: 'translateY(0) rotate(0)' },
        { transform: `translateY(${innerHeight + 160}px) rotate(${dreh}deg)` },
      ], { duration: dauerMs, easing: 'cubic-bezier(.4,.1,.8,.6)' });
      ani.onfinish = () => b.remove();
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const g = (proSekunde() * 3 + klickWert() * 3 + 7) * bwert('regen', 1);
        verdienen(g);
        S.gefangen++;
        gOp({ t: 'fang', n: 1, est: g });
        Ton.fang();
        plusZeigen(e.clientX, e.clientY, '+' + kurz(g), 'gross');
        b.remove();
      }, { once: true });
    }, i * 320 + Math.random() * 200);
  }
}

/* ================= Beläge ================= */

function belaegePruefen() {
  const neu = BELAEGE.filter((b) => !S.belaege.includes(b.id) && level(S.alle) >= b.ab);
  if (!neu.length) return;
  for (const b of neu) S.belaege.push(b.id);
  meldung(`<b>Neuer Belag: ${neu.map((b) => b.name).join(', ')}.</b> Unter „Belag“ kannst du ihn in die Semmel legen.`);
  Ton.stempel();
}
function belagSetzen(id) {
  if (EIGEN_ID.test(id)) { eigenWaehlen(id.slice(2)); return; }
  if (!S.belaege.includes(id)) return;
  belagAnzeigen(id);
}
function belagAnzeigen(id) {
  S.skin = id;
  window.SemmelBelag = id;
  if (window.Semmel3D && window.Semmel3D.belag) window.Semmel3D.belag(id);
  speichern();
  belaegeZeichnen();
}
function belaegeZeichnen() {
  const ul = $('#belaege');
  ul.textContent = '';
  for (const b of BELAEGE) {
    const frei = S.belaege.includes(b.id), gewaehlt = S.skin === b.id;
    if (b.geheim && !frei) continue;
    const li = document.createElement('li');
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'belag belag-' + b.id;
    k.setAttribute('aria-pressed', String(gewaehlt));
    if (!frei) k.setAttribute('aria-disabled', 'true');
    k.innerHTML = '<span class="muster" aria-hidden="true"></span><span class="belag-text"><b></b><span></span></span>';
    k.querySelector('b').textContent = frei ? b.name : '???';
    k.querySelector('.belag-text span').textContent = gewaehlt ? 'In der Semmel' : frei ? b.text : `Ab Level ${b.ab}`;
    k.addEventListener('click', () => { if (frei) { belagSetzen(b.id); Ton.verbesserung(); } else Ton.nein(); });
    li.append(k);
    ul.append(li);
  }
  spielerBelaegeZeichnen();
}

/* ---------- Eigene Beläge von Spielern ---------- */
// Die Liste (mit kleinen Vorschaubildern) kommt erst, wenn man den Dialog öffnet; die großen Bilder nur für den
// Belag, den man wählt. Der gewählte bleibt im Browser gespeichert, damit er beim nächsten Mal nichts kostet.
const EIGEN_SPEICHER = 'wurstsemmel-eigen';
let eigeneListe = null, eigeneGeladen = 0;
const bildAus = (src) => (src ? new Promise((ok, f) => { const i = new Image(); i.onload = () => ok(i); i.onerror = f; i.src = src; }) : null);
async function eigenBilder(id) {
  try { const c = JSON.parse(localStorage.getItem(EIGEN_SPEICHER) || 'null'); if (c && c.id === id) return c; } catch (e) { /* egal */ }
  const d = await rpc('belag_bilder', { p_id: id }).then(antwort);
  if (!d) return null;
  try { localStorage.setItem(EIGEN_SPEICHER, JSON.stringify(d)); } catch (e) { /* zu voll: dann eben jedes Mal laden */ }
  return d;
}
async function eigenWaehlen(id, still) {
  let d;
  try { d = await eigenBilder(id); } catch (e) {
    if (!still) { meldung('<b>Geht gerade nicht.</b> Versuch es gleich noch einmal.'); Ton.nein(); }
    return;
  }
  if (!d) {
    if (S.skin === 'e:' + id) belagAnzeigen('extrawurst');
    if (!still) meldung('<b>Diesen Belag gibt es nicht mehr.</b>');
    return;
  }
  const [wurst, gurkerl, semmel] = await Promise.all([d.wurst, d.gurkerl, d.semmel].map(bildAus)).catch(() => [null, null, null]);
  if (!wurst && !gurkerl && !semmel) { if (S.skin === 'e:' + id) belagAnzeigen('extrawurst'); return; }
  const bilder = { wurst, gurkerl, semmel };
  window.SemmelEigen = { id: 'e:' + id, bilder };
  if (window.Semmel3D && window.Semmel3D.eigen) window.Semmel3D.eigen('e:' + id, bilder);
  belagAnzeigen('e:' + id);
  if (!still) Ton.verbesserung();
}
async function spielerBelaegeLaden() {
  if (lokal || !$('#dlg-belag').open) return;
  if (eigeneListe && Date.now() - eigeneGeladen < 120000) return;
  setText($('#eigen-status'), eigeneListe ? '' : 'Wird geladen …');
  // Admins sehen bei jedem Belag ein × zum Löschen
  if (!adminBekannt) await adminPruefen();
  try {
    eigeneListe = await rpc('belaege_liste', { p_spieler: S.spieler.id }).then(antwort) || [];
    eigeneGeladen = Date.now();
  } catch (e) { setText($('#eigen-status'), 'Geht gerade nicht.'); return; }
  // vom Admin gelöscht: nicht mehr verwenden
  if (EIGEN_ID.test(S.skin) && !eigeneListe.some((b) => 'e:' + b.id === S.skin)) {
    try { localStorage.removeItem(EIGEN_SPEICHER); } catch (e) { /* egal */ }
    belagAnzeigen('extrawurst');
    return;
  }
  spielerBelaegeZeichnen();
}
function spielerBelaegeZeichnen() {
  $('#eigen-bereich').hidden = lokal;
  const ul = $('#eigen-belaege');
  ul.textContent = '';
  if (lokal) { setText($('#eigen-status'), ''); return; }
  if (!eigeneListe) { spielerBelaegeLaden(); return; }
  setText($('#eigen-status'), eigeneListe.length ? '' : 'Noch keine. Mach den ersten!');
  for (const b of eigeneListe) {
    const id = 'e:' + b.id, gewaehlt = S.skin === id;
    const li = document.createElement('li');
    li.className = 'eigen-zeile';
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'belag';
    k.setAttribute('aria-pressed', String(gewaehlt));
    k.innerHTML = '<span class="muster" aria-hidden="true"></span><span class="belag-text"><b></b><span></span></span>';
    k.querySelector('.muster').style.backgroundImage = `url("${b.vorschau}")`;
    k.querySelector('b').textContent = b.name;
    k.querySelector('.belag-text span').textContent = gewaehlt ? 'In der Semmel' : 'von ' + b.von;
    k.addEventListener('click', () => eigenWaehlen(b.id));
    li.append(k);
    if (b.eigen || istAdmin) {
      const weg = document.createElement('button');
      weg.type = 'button';
      weg.className = 'eigen-weg';
      weg.textContent = '×';
      weg.setAttribute('aria-label', `${b.name} löschen`);
      weg.addEventListener('click', async () => {
        if (!weg.classList.contains('scharf')) {
          weg.classList.add('scharf'); weg.textContent = 'Löschen?';
          setTimeout(() => { weg.classList.remove('scharf'); weg.textContent = '×'; }, 4000);
          return;
        }
        weg.disabled = true;
        try { await rpc('belag_loeschen', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_id: b.id }).then(antwort); } catch (e) { meldung('<b>Löschen hat nicht geklappt.</b>'); }
        if (S.skin === id) belagAnzeigen('extrawurst');
        eigeneListe = null;
        spielerBelaegeLaden();
      });
      li.append(weg);
    }
    ul.append(li);
  }
}

// Hochladen: jedes Bild quadratisch auf 256 Pixel, als JPEG; dazu ein Vorschaubild für die Liste
const eigenDateien = { wurst: null, gurkerl: null, semmel: null };
async function bildVerkleinern(datei, N, q) {
  const url = typeof datei === 'string' ? datei : URL.createObjectURL(datei);
  try {
    const img = await bildAus(url);
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, N, N);
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N);
    let d = c.toDataURL('image/jpeg', q);
    for (let qq = q - 0.15; d.length > 85000 && qq > 0.3; qq -= 0.15) d = c.toDataURL('image/jpeg', qq);
    return d;
  } finally { if (typeof datei !== 'string') URL.revokeObjectURL(url); }
}
document.querySelectorAll('.eigen-bild input').forEach((inp) => inp.addEventListener('change', async () => {
  const feld = inp.closest('.eigen-bild'), teil = feld.dataset.teil, datei = inp.files && inp.files[0];
  if (!datei) return;
  try {
    eigenDateien[teil] = await bildVerkleinern(datei, 256, 0.82);
    feld.querySelector('.eigen-vorschau').style.backgroundImage = `url("${eigenDateien[teil]}")`;
    feld.classList.add('hat');
    setText(feld.querySelector('.eigen-wahl'), 'Anderes Bild');
    setText($('#eigen-meldung'), '');
  } catch (e) { setText($('#eigen-meldung'), 'Dieses Bild geht nicht. Versuch ein anderes (JPEG oder PNG).'); }
}));
$('#btn-eigen-neu').addEventListener('click', () => {
  for (const k of Object.keys(eigenDateien)) eigenDateien[k] = null;
  document.querySelectorAll('.eigen-bild').forEach((f) => { f.classList.remove('hat'); f.querySelector('.eigen-vorschau').style.backgroundImage = ''; f.querySelector('input').value = ''; setText(f.querySelector('.eigen-wahl'), 'Bild wählen'); });
  $('#eigen-name').value = '';
  setText($('#eigen-meldung'), '');
  $('#dlg-eigen').showModal();
});
$('#btn-eigen-hoch').addEventListener('click', async () => {
  const name = $('#eigen-name').value.trim().replace(/\s+/g, ' ');
  const zeig = (t) => { setText($('#eigen-meldung'), t); Ton.nein(); };
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._!?'-]{2,30}$/.test(name)) return zeig('Gib dem Belag einen Namen (2 bis 30 Zeichen, Buchstaben, Zahlen, . _ - ! ?).');
  const erstes = eigenDateien.wurst || eigenDateien.semmel || eigenDateien.gurkerl;
  if (!erstes) return zeig('Such dir mindestens ein Bild aus.');
  const knopf = $('#btn-eigen-hoch');
  knopf.disabled = true;
  setText($('#eigen-meldung'), 'Wird hochgeladen …');
  try {
    const vorschau = await bildVerkleinern(erstes, 64, 0.7);
    const r = await rpc('belag_hochladen', { ...ich(), p_name: name, p_wurst: eigenDateien.wurst, p_gurkerl: eigenDateien.gurkerl, p_semmel: eigenDateien.semmel, p_vorschau: vorschau }).then(antwort);
    const fehler = { unbekannt: 'Dein Spielstand ist noch nicht am Server. Warte kurz und versuch es noch einmal.', gesperrt: 'Du bist gesperrt.',
      zu_frueh: 'Eigene Beläge gibt es ab einer Million Wurstsemmeln.', zu_viele: 'Du hast schon fünf eigene Beläge (oder gerade erst einen hochgeladen). Lösch einen oder warte eine Minute.',
      ungueltig: 'Das hat nicht gepasst. Versuch kleinere Bilder oder einen anderen Namen.' };
    if (fehler[r] || typeof r !== 'string') { zeig(fehler[r] || fehler.ungueltig); return; }
    $('#dlg-eigen').close();
    meldung(`<b>Hochgeladen:</b> ${esc(name)}. Jetzt können ihn alle verwenden.`);
    eigeneListe = null;
    await eigenWaehlen(r);
    spielerBelaegeLaden();
  } catch (e) { zeig('Geht gerade nicht. Versuch es gleich noch einmal.'); }
  finally { knopf.disabled = false; }
});

// Breaking-Bad-Gruß: „heisenberg“ tippen (oder so heißen) schaltet die blaue Kristallsemmel frei
function heisenberg() {
  const neu = !S.belaege.includes('kristall');
  if (neu) S.belaege.push('kristall');
  belagSetzen('kristall');
  meldung(neu ? '<b>Sag meinen Namen.</b> „Heisenberg.“ Du hast die blaue Kristallsemmel gefunden: 99,1 % reine Semmel.'
    : '<b>„You’re goddamn right.“</b> Die blaue Kristallsemmel liegt wieder in der Theke.', 'gold-toast');
  Ton.gold();
}
let getippt = '';
document.addEventListener('keydown', (e) => {
  if (e.key.length !== 1 || (e.target.closest && e.target.closest('input, textarea'))) return;
  getippt = (getippt + e.key.toLowerCase()).slice(-10);
  if (getippt === 'heisenberg') { getippt = ''; heisenberg(); }
});

/* ================= Stempel ================= */

function stempelPruefen() {
  const neu = STEMPEL.filter((st) => !S.stempel.includes(st.id) && st.pruef(S));
  if (!neu.length) return;
  for (const st of neu) S.stempel.push(st.id);
  if (neu.length === 1) meldung(`<b>Neuer Stempel:</b> ${neu[0].text} Ab jetzt 1 % mehr.`);
  else meldung(`<b>${neu.length} neue Stempel!</b> Ab jetzt ${neu.length} % mehr. Schau auf deine Stempelkarte.`);
  Ton.stempel();
  allesZeichnen();
}

function stempelkarteZeichnen() {
  const ol = $('#stempel');
  ol.textContent = '';
  STEMPEL.forEach((st, i) => {
    const li = document.createElement('li');
    const hat = S.stempel.includes(st.id);
    li.className = hat ? 'hat' : 'offen';
    li.tabIndex = 0;
    li.title = hat ? st.text : `Noch offen: ${st.text}`;
    li.setAttribute('aria-label', (hat ? 'Gestempelt: ' : 'Noch offen: ') + st.text);
    const d = document.createElement('span');
    d.className = hat && st.kurz.replace(/\u00AD/g, '').length > 7 ? 'abdruck lang' : 'abdruck';
    d.style.setProperty('--dreh', ((Math.sin(i * 3.7) * 14) | 0) + 'deg');
    d.textContent = hat ? st.kurz : (i + 1);
    li.append(d);
    li.addEventListener('click', () => { $('#stempel-stand').textContent = (hat ? 'Gestempelt: ' : 'Noch offen: ') + st.text; });
    ol.append(li);
  });
  $('#stempel-stand').textContent = `${S.stempel.length} von ${STEMPEL.length} gestempelt.`;
}

function spielzeitText(sek) {
  const m = Math.floor(sek / 60), h = Math.floor(m / 60), t = Math.floor(h / 24);
  if (m < 1) return 'weniger als eine Minute';
  if (h < 1) return m === 1 ? '1 Minute' : `${m} Minuten`;
  if (t < 1) return `${h} Std. ${m % 60} Min.`;
  return `${t} ${t === 1 ? 'Tag' : 'Tage'} ${h % 24} Std.`;
}

function statistikZeichnen() {
  const stat = [
    ['Wurstsemmeln seit dem Aufsperren', zahl(S.lauf)],
    ['Wurstsemmeln insgesamt', zahl(S.alle)],
    ['Pro Sekunde vom Betrieb', rate(proSekunde())],
    ['Pro Sekunde durch Klicken (gerade)', rate(klickRate())],
    ['Ein Klick bringt', rate(klickWert())],
    ['Klicks auf die Semmel', nf0.format(S.klicks)],
    ['Durch Klicks gemacht', zahl(S.klickSemmeln)],
    ['Personal und Betriebe', nf0.format(anzahlGesamt(S))],
    ['Verbesserungen', `${S.ups.length} von ${AKTIONEN.length}`],
    ['Goldene Gurkerl erwischt', nf0.format(S.gold)],
    ['Semmeln im Regen gefangen', nf0.format(S.gefangen)],
    ['Am Gurkerl-Automaten', S.gesetzt ? `${zahl(S.gesetzt)} gesetzt, ${zahl(S.gewonnen)} gewonnen` : 'noch nie gespielt'],
    ['Stammkunden', `${nf0.format(S.stamm)} (+${nf1.format(S.stamm * (2 + bwert('stammwert', 0) * 100))} %)`],
    ['Stammtisch', `${S.baum.length} von ${BAUM.length} freigeschaltet, ${nf0.format(baumFrei())} Stammkunden frei`],
    ['Neu aufgesperrt', S.neu === 0 ? 'noch nie' : S.neu === 1 ? 'einmal' : `${nf0.format(S.neu)} Mal`],
    ['Rekord bei Flappy Wurstsemmel', S.flappy ? `${nf0.format(S.flappy)} Würstel` : 'noch keiner'],
    [inGruppe() ? 'Gespielt (alle in der Gruppe)' : 'Gespielt', spielzeitText(S.spielzeit)],
    ['Dabei seit', new Date(S.beginn).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' })],
  ];
  const dl = $('#statistik');
  dl.textContent = '';
  for (const [k, v] of stat) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    dl.append(dt, dd);
  }
}

/* ================= Neu aufsperren ================= */

const stammGesamt = () => Math.floor(Math.cbrt(S.alle / 1e9) * (1 + bwert('neustamm', 0)));
const neueStammkunden = () => Math.max(0, stammGesamt() - S.stamm);

function neuAufsperren() {
  const plus = neueStammkunden();
  if (plus < 1) return;
  const behalten = {
    alle: S.alle, klicks: S.klicks, klickSemmeln: S.klickSemmeln, stempel: S.stempel, baum: S.baum,
    gold: S.gold, gefangen: S.gefangen, beginn: S.beginn, geraeusche: S.geraeusche, musik: S.musik, menge: S.menge,
    nacht: S.nacht, frueh: S.frueh, wochenende: S.wochenende, spieler: S.spieler, syncCode: S.syncCode,
  };
  gOp({ t: 'neu' });
  const start = bwert('start', 0);
  S = Object.assign(neuerStand(), behalten, persoenlich(S), { stamm: S.stamm + plus, neu: S.neu + 1, laufBeginn: Date.now() });
  if (start) S.owned = S.owned.map((n, i) => (i < 5 ? start : 0));
  allesNeu();
  stempelPruefen();
  speichern();
  Ton.tuer();
  meldung(`<b>Neu aufgesperrt.</b> ${nf0.format(S.stamm)} Stammkunden halten dir die Treue.`);
}

/* ================= Stammtisch ================= */

const stammtischEl = $('#btn-stammtisch');
$('#stammtisch-icon').innerHTML = iconSvg('stammtisch');
function stammtischKnopf(plus) {
  const zeigen = S.stamm >= 1 || plus >= 1 || S.baum.length > 0;
  if (stammtischEl.hidden === zeigen) stammtischEl.hidden = !zeigen;
  if (!zeigen) return;
  const frei = baumFrei(), kann = BAUM.filter(baumKann).length;
  setText($('#stammtisch-info'), S.stamm < 1 ? 'Nach dem Neu-Aufsperren: mit Stammkunden freischalten'
    : `${nf0.format(frei)} ${frei === 1 ? 'Stammkunde' : 'Stammkunden'} frei · ${S.baum.length} von ${BAUM.length}`);
  setText($('#stammtisch-frei'), kann ? String(kann) : '');
  setAttr($('#stammtisch-frei'), 'title', kann ? `${kann} jetzt freischaltbar` : '');
}
const baumHat = (b) => S.baum.includes(b.id);
const baumOffen = (b) => b.eltern.every((e) => S.baum.includes(e));
const baumKann = (b) => !baumHat(b) && baumOffen(b) && baumFrei() >= b.kosten;
let baumGewaehlt = null;
function baumKnoten(b, gross) {
  const wrap = document.createElement('div');
  wrap.className = 'baum-mitte';
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 'knoten' + (gross ? ' knoten-gross' : '') + (baumHat(b) ? ' hat' : baumKann(b) ? ' kann' : baumOffen(b) ? '' : ' gesperrt') + (baumGewaehlt === b.id ? ' gewaehlt' : '');
  if (b.ast >= 0) k.style.setProperty('--ast', BAUM_AESTE[b.ast].farbe);
  k.innerHTML = iconSvg(b.icon);
  k.setAttribute('aria-label', `${b.name}: ${b.text} ${baumHat(b) ? 'Freigeschaltet.' : `Kostet ${kurzAb(b.kosten)} Stammkunden.`}`);
  k.addEventListener('click', () => { baumGewaehlt = b.id; baumZeichnen(); });
  const pr = document.createElement('span');
  pr.className = 'knoten-preis' + (baumHat(b) ? ' hat' : '');
  pr.textContent = kurzAb(b.kosten);
  wrap.append(k, pr);
  return wrap;
}
function baumZeichnen() {
  const box = $('#baum');
  box.textContent = '';
  const frei = baumFrei();
  $('#baum-kopf').textContent = S.stamm < 1
    ? 'Hier setzt du Stammkunden ein. Die ersten bekommst du beim Neu-Aufsperren.'
    : `Du hast ${nf0.format(S.stamm)} Stammkunden, ${nf0.format(frei)} davon frei. Sie bleiben dir trotzdem und bringen weiter je ${nf1.format(2 + bwert('stammwert', 0) * 100)} %. Was du hier freischaltest, bleibt auch beim Neu-Aufsperren.`;
  const wurzel = BAUM.find((b) => b.ast === -1), ende = BAUM.find((b) => b.ast === -2);
  box.append(baumKnoten(wurzel, true));
  const stiel = (an) => { const d = document.createElement('div'); d.className = 'baum-stiel' + (an ? ' an' : ''); return d; };
  const mitte = (x) => { const d = document.createElement('div'); d.className = 'baum-mitte'; d.append(x); return d; };
  box.append(mitte(stiel(baumHat(wurzel))));
  const schiene = document.createElement('div');
  schiene.className = 'baum-schiene' + (baumHat(wurzel) ? ' an' : '');
  box.append(schiene);
  BAUM_AESTE.forEach((a, i) => {
    const ast = document.createElement('div');
    ast.className = 'baum-ast';
    ast.style.setProperty('--ast', a.farbe);
    const knoten = BAUM.filter((b) => b.ast === i);
    ast.append(stiel(baumHat(wurzel)));
    const name = document.createElement('div');
    name.className = 'baum-astname';
    name.textContent = a.name;
    ast.append(name);
    knoten.forEach((b, j) => {
      if (j) ast.append(stiel(baumHat(b)));
      ast.append(baumKnoten(b));
    });
    ast.append(stiel(baumHat(knoten[knoten.length - 1]) && baumHat(ende)));
    box.append(ast);
  });
  const schiene2 = document.createElement('div');
  schiene2.className = 'baum-schiene' + (baumHat(ende) ? ' an' : '');
  box.append(schiene2);
  box.append(mitte(stiel(baumHat(ende))));
  box.append(baumKnoten(ende, true));
  for (const b of BAUM.filter((x) => x.ast === -3)) {
    box.append(mitte(stiel(baumHat(b))));
    box.append(baumKnoten(b, true));
  }
  baumInfo();
}
function baumInfo() {
  const info = $('#baum-info');
  const b = BAUM_ID[baumGewaehlt];
  if (!b) { info.innerHTML = '<p class="leer-f">Tipp auf einen Kreis, um zu sehen, was er bringt.</p>'; return; }
  const ast = b.ast >= 0 ? BAUM_AESTE[b.ast] : null;
  info.innerHTML = '<span class="ast-name"></span><h3></h3><p></p><div class="baum-zeile"><span class="baum-preis"></span></div>';
  const an = info.querySelector('.ast-name');
  an.textContent = ast ? ast.name : b.ast === -1 ? 'Wurzel' : b.ast === -2 ? 'Krone' : 'Jenseits';
  if (ast) an.style.color = ast.farbe;
  info.querySelector('h3').textContent = b.name;
  info.querySelector('p').textContent = b.text;
  const zeile = info.querySelector('.baum-zeile'), preisEl = info.querySelector('.baum-preis');
  if (baumHat(b)) { preisEl.textContent = 'Freigeschaltet'; return; }
  preisEl.textContent = `${kurzAb(b.kosten)} ${b.kosten === 1 ? 'Stammkunde' : 'Stammkunden'}`;
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 'aktion-knopf haupt';
  k.textContent = 'Freischalten';
  if (!baumKann(b)) {
    k.disabled = true;
    const fehlt = b.eltern.filter((e) => !S.baum.includes(e)).map((e) => BAUM_ID[e].name);
    k.textContent = fehlt.length ? `Zuerst: ${fehlt.join(', ')}` : `Noch ${kurzAb(b.kosten - baumFrei())} Stammkunden`;
  }
  k.addEventListener('click', () => baumKaufen(b));
  zeile.append(k);
}
function baumKaufen(b) {
  if (!baumKann(b)) { Ton.nein(); return; }
  S.baum.push(b.id);
  gOp({ t: 'baum', id: b.id });
  berechnen();
  stempelPruefen();
  speichern();
  Ton.verbesserung();
  meldung(`<b>Stammtisch: ${esc(b.name)}.</b> ${esc(b.text)}`);
  const naechster = BAUM.find((x) => x.eltern.includes(b.id) && !baumHat(x));
  if (naechster) baumGewaehlt = naechster.id;
  baumZeichnen();
  produzentenZeichnen();
  zaehlerZeichnen();
}
stammtischEl.addEventListener('click', () => {
  if (!baumGewaehlt || baumHat(BAUM_ID[baumGewaehlt])) baumGewaehlt = (BAUM.find(baumKann) || BAUM.find((b) => !baumHat(b)) || BAUM[0]).id;
  baumZeichnen();
  $('#dlg-stammtisch').showModal();
});

/* ================= Meldungen ================= */

function toastWeg(d) { d.classList.add('raus'); setTimeout(() => d.remove(), 450); }
function meldung(html, klasse = '', dauer = 5000) {
  const d = document.createElement('div');
  d.className = 'toast ' + klasse;
  d.innerHTML = html;
  // anklickbare Toasts (mit-knopf) bekommen ein × zum Wegklicken
  if (d.classList.contains('mit-knopf')) {
    const zu = document.createElement('button');
    zu.type = 'button';
    zu.className = 'toast-zu';
    zu.setAttribute('aria-label', 'Schließen');
    zu.textContent = '×';
    zu.addEventListener('click', () => toastWeg(d));
    d.append(zu);
  }
  el.toasts.append(d);
  while (el.toasts.childElementCount > 3) el.toasts.firstChild.remove();
  setTimeout(() => toastWeg(d), dauer);
  return d;
}

/* ================= Ticker ================= */

const hilfe = () => {
  const d = new Date();
  return { std: d.getHours(), wtag: d.getDay(), ps: proSekunde(), besitzt: (id) => S.owned[PROD[id].i] > 0 };
};
const zuletztGezeigt = [];
// Die Leiste hat eine feste Höhe, damit darunter nichts springt: lange Meldungen werden kleiner geschrieben
const tickerBox = el.ticker.parentNode;
function tickerEinpassen() {
  el.ticker.classList.remove('eng', 'enger');
  const platz = tickerBox.clientHeight - 8;
  if (el.ticker.offsetHeight > platz) el.ticker.classList.add('eng');
  if (el.ticker.offsetHeight > platz) el.ticker.classList.add('enger');
}
addEventListener('resize', () => tickerEinpassen());
function tickerWechseln(sofort) {
  let quelle, text;
  if (S.alle < 1) {
    quelle = 'In der Schlange';
    text = '„Na, was is? Mach ma a Wurstsemmel!“ Klick auf die Semmel.';
  } else {
    const h = hilfe();
    const schlange = Math.random() < 0.4;
    const pool = (schlange ? T.schlange : T.nachrichten).filter(([b, t]) => (!b || b(S, h)) && !zuletztGezeigt.includes(t));
    // Bedingte Texte (zum Spielstand passend) etwas öfter zeigen
    const passend = pool.filter(([b]) => b);
    const [, t] = zufall(passend.length && Math.random() < 0.5 ? passend : pool);
    zuletztGezeigt.push(t);
    if (zuletztGezeigt.length > 25) zuletztGezeigt.shift();
    quelle = schlange ? 'In der Schlange' : 'Stadtnachrichten';
    text = schlange ? `„${t}“` : t;
  }
  const setzen = () => {
    el.ticker.innerHTML = '';
    const q = document.createElement('span'); q.className = 'quelle'; q.textContent = quelle;
    el.ticker.append(q, document.createTextNode(text));
    tickerEinpassen();
    el.ticker.classList.remove('weg');
  };
  if (sofort || ruhig.matches) { setzen(); return; }
  el.ticker.classList.add('weg');
  setTimeout(setzen, 450);
}

/* ================= Bestenliste ================= */

const LB = window.BESTENLISTE || {};
const lbAktiv = () => !!(LB.url && LB.key);
const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,24}$/;
function nameOk(n) { return typeof n === 'string' && NAME_RE.test(n.trim()) && n.trim().length >= 2; }

function lb(pfad, opts = {}) {
  return fetch(LB.url.replace(/\/+$/, '') + '/rest/v1/' + pfad, {
    ...opts,
    headers: { apikey: LB.key, ...(LB.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + LB.key } : {}), 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
}

// Kleine Schilder neben dem Namen: Level mit Titel, Admin, Gruppe, du
// eigene und vom Admin vergebene Schilder ([{ i, t, f, a }])
// Mit × entfernen: Admins jedes Schild, alle anderen ihre eigenen (die sie sich selbst gegeben haben)
function schilder(box, liste, meins = false) {
  for (const m of liste || []) {
    const x = document.createElement('span');
    x.className = 'marke ' + (m.a ? 'marke-farbe-' + m.f : 'marke-eigen');
    x.textContent = m.t;
    if (m.a) x.title = 'Vom Admin vergeben';
    if (m.i) x.dataset.i = m.i;
    if (m.i && (istAdmin || (meins && !m.a))) {
      const weg = document.createElement('button');
      weg.type = 'button';
      weg.className = 'marke-weg';
      weg.textContent = '×';
      weg.setAttribute('aria-label', `Schild „${m.t}“ entfernen`);
      weg.addEventListener('click', (e) => { e.stopPropagation(); schildWeg(m, x); });
      x.append(weg);
    }
    box.append(x);
  }
}
async function schildWeg(m, chip) {
  chip.style.opacity = '.4';
  try {
    if (istAdmin) await rpc('admin_schild_weg', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_marke: m.i }).then(antwort);
    else eigeneSchilder = (await rpc('marken_eigene', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_neu: null, p_weg: m.i }).then(antwort)).marken;
    // dasselbe Schild steht oft mehrmals da (Bestenliste, jede Chat-Nachricht)
    for (const k of ['alle', 'gruppe']) for (const n of chat.liste[k]) if (n.marken) n.marken = n.marken.filter((x) => x.i !== m.i);
    document.querySelectorAll(`.marke[data-i="${m.i}"]`).forEach((x) => x.remove());
    chip.remove();
    eigeneSchilder = eigeneSchilder.filter((x) => x.i !== m.i);
    eigeneZeichnen();
    meldung(`<b>Schild entfernt:</b> ${esc(m.t)}`);
  } catch (e) {
    chip.style.opacity = '';
    meldung('<b>Entfernen hat nicht geklappt.</b> Prüf die Internetverbindung.');
  }
}
function marken(tr, semmeln, { du = false, admin = false, gruppe = null, eigene = null, neu = 0 } = {}) {
  const box = document.createElement('span');
  box.className = 'marken';
  const marke = (text, klasse, titelText) => {
    const m = document.createElement('span');
    m.className = 'marke ' + klasse;
    m.textContent = text;
    if (titelText) m.title = titelText;
    box.append(m);
  };
  const n = level(semmeln);
  marke(`Lv ${n} · ${titel(n)}`, 'marke-level marke-l' + (n < 30 ? Math.floor(n / 5) : Math.min(11, 6 + Math.floor((n - 30) / 10))), `Level ${n}`);
  if (admin) marke('Admin', 'marke-admin');
  schilder(box, eigene, du);
  if (gruppe !== null) marke(`Gruppe · ${gruppe}`, 'marke-gruppe');
  if (neu > 0) marke(`Neu aufgesperrt ×${neu}`, 'marke-gruppe', 'Nach dem Neu-Aufsperren fängt der Betrieb wieder klein an; darum ist „pro Sekunde“ dann niedrig.');
  if (du) marke('Du', 'marke-du');
  tr.children[1].append(box);
}

async function besteLaden() {
  const status = $('#beste-status');
  const tb = $('#beste');
  if (!lbAktiv()) {
    status.textContent = 'Die Online-Bestenliste ist noch nicht eingerichtet. Sobald sie verbunden ist, erscheinen hier alle Semmelstände.';
    tb.textContent = '';
    return;
  }
  status.textContent = 'Wird geladen …';
  if (!lokal) await abgleich();
  try {
    const r = await lb('bestenliste_oeffentlich?select=*&order=semmeln.desc&limit=100');
    if (!r.ok) throw new Error(r.status);
    const zeilenDaten = await r.json();
    await adminPruefen();
    $('#beste-admin-kopf').hidden = !istAdmin;
    const meineId = !lokal && G && G.id ? G.id : S.spieler.id;
    tb.textContent = '';
    let ichDrin = false;
    const zeile = (platz, name, semmeln, proSek, klasse) => {
      const tr = document.createElement('tr');
      if (klasse) tr.className = klasse;
      tr.innerHTML = '<td></td><td><span class="wer"></span></td><td class="zahl"></td><td class="zahl"></td>';
      tr.children[0].textContent = platz;
      tr.children[1].firstChild.textContent = name;
      tr.children[2].textContent = kurz(semmeln);
      tr.children[3].textContent = rate(proSek);
      tb.append(tr);
      return tr;
    };
    zeilenDaten.forEach((z, i) => {
      const ichs = z.id === meineId;
      if (ichs) ichDrin = true;
      const tr = zeile(i + 1, z.name, z.semmeln, z.pro_sekunde, ichs ? 'ich' : '');
      marken(tr, z.semmeln, { du: ichs, admin: z.admin === true, gruppe: typeof z.mitglieder === 'number' ? z.mitglieder : null, eigene: z.marken, neu: z.neu || 0 });
      if (istAdmin) {
        const td = document.createElement('td');
        td.className = 'verwalten';
        if (z.mitglieder === null || z.mitglieder === undefined) {
          const s1 = document.createElement('button');
          s1.type = 'button';
          s1.className = 'loeschen schild';
          s1.textContent = 'Schild';
          s1.addEventListener('click', () => schildDialog(z.name, { p_stand: z.id, p_nachricht: null }));
          td.append(s1);
        }
        if (!ichs) {
          const g = document.createElement('button');
          g.type = 'button';
          g.className = 'loeschen schild';
          g.textContent = '777';
          g.addEventListener('click', () => geschenkSchicken(z, g));
          td.append(g);
          const sem = document.createElement('button');
          sem.type = 'button';
          sem.className = 'loeschen schild';
          sem.textContent = 'Semmeln';
          sem.addEventListener('click', () => schenkenDialog(z));
          td.append(sem);
          const bo = document.createElement('button');
          bo.type = 'button';
          bo.className = 'loeschen schild';
          bo.textContent = 'Boost';
          bo.addEventListener('click', () => boostDialog(z));
          td.append(bo);
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'loeschen';
          b.textContent = 'Löschen';
          b.addEventListener('click', () => eintragLoeschen(z, b));
          td.append(b);
        }
        tr.append(td);
      }
    });
    if (!ichDrin && !inGruppe() && !gesperrt) {
      // noch nicht in der Liste: eigene Zeile unten, mit dem Platz, den man hätte
      let platz = '–';
      if (S.alle >= 100) {
        const c = await lb(`bestenliste_oeffentlich?select=id&semmeln=gt.${Math.floor(S.alle)}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } });
        const anzahl = Number((c.headers.get('content-range') || '').split('/')[1]);
        if (isFinite(anzahl)) platz = anzahl + 1;
      }
      const tr = zeile(platz, S.spieler.name, S.alle, D.basis, 'ich nachgereiht');
      marken(tr, S.alle, { du: true });
      if (istAdmin) tr.append(document.createElement('td'));
    }
    status.textContent = gesperrt ? 'Dein Stand wurde aus der Bestenliste entfernt.'
      : inGruppe() ? `Gezählt werden alle Wurstsemmeln, die je gemacht wurden. Du spielst gerade in der Gruppe „${G.name}“.`
      : S.alle < 100 ? 'Ab 100 Wurstsemmeln stehst du auch in der Liste.'
      : `Hier zählen alle Wurstsemmeln, die du je gemacht hast, auch die ausgegebenen: bei dir ${zahl(S.alle)}. Oben am Zähler steht, wie viele du gerade hast.`;
  } catch (e) {
    status.textContent = 'Die Bestenliste ist gerade nicht erreichbar. Versuch es gleich noch einmal.';
  }
}

// Admin: Schummel-Schutz ein und aus
const optPruefung = $('#opt-pruefung'), adminMeldung = $('#admin-meldung');
async function pruefungAbfragen(an) {
  const r = await rpc('admin_pruefung', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_an: an }).then(antwort);
  optPruefung.checked = r === true;
  return r;
}
optPruefung.addEventListener('change', async () => {
  const an = optPruefung.checked;
  adminMeldung.textContent = 'Wird gespeichert …';
  try {
    await pruefungAbfragen(an);
    adminMeldung.textContent = an ? 'Schummel-Schutz ist an: der Server rechnet jeden Stand selbst nach.' : 'Schummel-Schutz ist aus: die Browser melden ihren Stand selbst, wie früher.';
    zuletztAbgleich = 0;
  } catch (e) {
    optPruefung.checked = !an;
    adminMeldung.textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.';
  }
});

// Admin: Schild vergeben
let schildZiel = null;
function schildDialog(name, ziel) {
  schildZiel = ziel;
  $('#schild-wer').textContent = name;
  $('#feld-schild').value = '';
  $('#schild-meldung').textContent = '';
  $('#dlg-schild').showModal();
  $('#feld-schild').focus();
}
async function schildSenden(text) {
  const farbe = (document.querySelector('input[name="schild-farbe"]:checked') || {}).value || 'gold';
  try {
    await rpc('admin_marke', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, ...schildZiel, p_text: text, p_farbe: farbe }).then(antwort);
    $('#dlg-schild').close();
    meldung(text ? `<b>Schild vergeben:</b> ${esc(text)}` : '<b>Schild entfernt.</b>');
    if ($('#dlg-beste').open) besteLaden();
    if (chat.offen) { chat.liste[chat.kanal] = []; chat.letzte[chat.kanal] = 0; chatLaden(); }
  } catch (e) { $('#schild-meldung').textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
}
$('#form-schild').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = $('#feld-schild').value.trim();
  if (!t) { $('#schild-meldung').textContent = 'Schreib zuerst, was draufstehen soll.'; return; }
  schildSenden(t);
});

// Admin: alle offenen Spiele neu laden
function sonderGold() {
  if (!istAdmin) return;
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  if (goldEl) goldWeg(goldEl);
  goldErzeugen(true);
}
let sonderTasten = '';
document.addEventListener('keydown', (e) => {
  if (!istAdmin || e.target.closest('input, textarea')) return;
  sonderTasten = (sonderTasten + e.key).slice(-3);
  if (sonderTasten === '777') { sonderTasten = ''; sonderGold(); }
});
let sonderTipps = [];
$('#admin-bereich h3').addEventListener('click', () => {
  const t = Date.now();
  sonderTipps = sonderTipps.filter((x) => t - x < 1200).concat(t);
  if (sonderTipps.length >= 3) { sonderTipps = []; sonderGold(); }
});
const neuKnopf = $('#btn-neuladen');
neuKnopf.addEventListener('click', async () => {
  if (!neuKnopf.classList.contains('scharf')) {
    neuKnopf.classList.add('scharf', 'gefahr');
    neuKnopf.textContent = 'Wirklich bei allen neu laden?';
    setTimeout(() => { neuKnopf.classList.remove('scharf', 'gefahr'); neuKnopf.textContent = 'Alle Spiele neu laden'; }, 4000);
    return;
  }
  neuKnopf.classList.remove('scharf', 'gefahr');
  neuKnopf.textContent = 'Alle Spiele neu laden';
  try {
    await rpc('admin_neuladen', { p_id: S.spieler.id, p_geheim: S.spieler.geheim }).then(antwort);
    adminMeldung.textContent = 'Erledigt. Alle offenen Spiele laden in den nächsten Sekunden neu, auch dieses.';
    zuletztAbgleich = 0;
  } catch (e) { adminMeldung.textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
});

// Feedback: aus dem Spiel an die Datenbank; Admins lesen es unter Verwalten
const feedbackMeldung = $('#feedback-meldung');
$('#btn-feedback').addEventListener('click', () => {
  feedbackMeldung.textContent = lokal ? 'Feedback geht gerade nicht.' : '';
  $('#dlg-feedback').showModal();
  $('#feld-feedback').focus();
});
$('#form-feedback').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('#feld-feedback').value.trim();
  if (text.length < 3) { feedbackMeldung.textContent = 'Schreib zuerst ein paar Worte.'; return; }
  feedbackMeldung.textContent = 'Wird geschickt …';
  try {
    const info = `${innerWidth}×${innerHeight}, Level ${level(S.alle)}${S.konto ? ', Konto ' + S.konto : ''}, ${/Mobi|Android|iPhone/.test(navigator.userAgent) ? 'Handy' : 'Computer'}`;
    const was = await rpc('feedback_senden', { p_spieler: S.spieler.id, p_name: S.spieler.name, p_text: text, p_info: info }).then(antwort);
    if (was === 'ok') {
      $('#feld-feedback').value = '';
      $('#dlg-feedback').close();
      meldung('<b>Danke für dein Feedback!</b>');
    } else feedbackMeldung.textContent = { zu_schnell: 'Gerade erst geschickt. Warte eine Minute.', leer: 'Schreib zuerst ein paar Worte.', gesperrt: 'Du bist gesperrt.' }[was] || 'Hat nicht geklappt.';
  } catch (err) {
    feedbackMeldung.textContent = err.message === '404' ? 'Feedback ist auf dem Server noch nicht eingerichtet.' : 'Schicken hat nicht geklappt. Prüf die Internetverbindung.';
  }
});
async function feedbackLesen(erledigt = null) {
  const ol = $('#feedback-liste');
  ol.hidden = false;
  try {
    const liste = await rpc('admin_feedback', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_erledigt: erledigt }).then(antwort);
    ol.textContent = '';
    if (!liste.length) { ol.innerHTML = '<li class="leer-f">Noch kein Feedback.</li>'; return; }
    // alles auf einmal kopieren, zum Beispiel zum Weitergeben
    const kopf = document.createElement('li');
    kopf.innerHTML = '<button type="button" class="loeschen">Alles kopieren</button>';
    kopf.querySelector('button').addEventListener('click', async (e) => {
      const text = liste.map((f) => `${f.name} (${new Date(f.zeit).toLocaleString('de-AT')}, ${f.info}):\n${f.text}`).join('\n\n');
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Kopiert'; } catch (err) { e.target.textContent = 'Kopieren geht hier nicht'; }
    });
    ol.append(kopf);
    for (const f of liste) {
      const li = document.createElement('li');
      li.innerHTML = '<div class="f-kopf"><b></b><time></time></div><p></p><div class="f-info"></div><button type="button" class="loeschen">Erledigt</button>';
      li.querySelector('b').textContent = f.name;
      li.querySelector('time').textContent = new Date(f.zeit).toLocaleString('de-AT', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
      li.querySelector('p').textContent = f.text;
      li.querySelector('.f-info').textContent = f.info;
      li.querySelector('button').addEventListener('click', () => feedbackLesen(f.id));
      ol.append(li);
    }
    setText($('#btn-feedback-lesen'), `Feedback lesen (${liste.length})`);
  } catch (e) { ol.innerHTML = '<li class="leer-f">Geht gerade nicht. Versuch es gleich noch einmal.</li>'; }
}
$('#btn-feedback-lesen').addEventListener('click', () => feedbackLesen());

// Admin: Gesperrte anzeigen und entsperren
async function gesperrteZeigen(entsperren = null, alle = false) {
  const ol = $('#gesperrte-liste');
  ol.hidden = false;
  try {
    const liste = await rpc('admin_gesperrte', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_entsperren: entsperren, p_alle: alle }).then(antwort);
    ol.textContent = '';
    if (!liste.length) { ol.innerHTML = '<li class="leer-f">Niemand ist gesperrt.</li>'; return; }
    for (const g of liste) {
      const li = document.createElement('li');
      li.innerHTML = '<div class="f-kopf"><b></b><time></time></div><div class="reihe"><button type="button" class="loeschen bearbeiten">Bearbeiten</button><button type="button" class="loeschen">Entsperren</button></div>';
      li.querySelector('b').textContent = g.name;
      li.querySelector('time').textContent = 'gesperrt am ' + new Date(g.seit).toLocaleDateString('de-AT');
      li.querySelector('.bearbeiten').addEventListener('click', () => bearbeitenDialog(g));
      li.querySelectorAll('button')[1].addEventListener('click', () => gesperrteZeigen(g.spieler));
      ol.append(li);
    }
    if (liste.length > 1) {
      const li = document.createElement('li');
      li.innerHTML = '<button type="button" class="loeschen">Alle entsperren</button>';
      li.querySelector('button').addEventListener('click', () => gesperrteZeigen(null, true));
      ol.append(li);
    }
  } catch (e) { ol.innerHTML = '<li class="leer-f">Geht gerade nicht. Versuch es gleich noch einmal.</li>'; }
}
$('#btn-gesperrte').addEventListener('click', () => gesperrteZeigen());

// Admin: den Stand einer (gesperrten) Person bearbeiten: Stammkunden, Wurstsemmeln, Verbesserungen
let bearbeitenZiel = null;
const wertFuellen = (v) => (!isFinite(v) || v <= 0 ? '' : v < 1e15 ? String(Math.round(v)) : v.toExponential(2).replace('+', ''));
function bearbeitenLevelZeigen() {
  const g = mengeLesen($('#feld-geld').value);
  $('#bearbeiten-level').textContent = $('#feld-geld').value.trim() && isFinite(g)
    ? `Daraus wird Level ${nf0.format(level(Math.max(0, g)))}.` : '';
}
async function bearbeitenDialog(z) {
  bearbeitenZiel = z;
  $('#bearbeiten-wer').textContent = z.name;
  $('#bearbeiten-jetzt').textContent = 'Wird geladen …';
  $('#feld-stamm').value = '';
  $('#feld-geld').value = '';
  $('#wahl-ups').value = '';
  $('#wahl-baum').value = '';
  $('#bearbeiten-level').textContent = '';
  $('#bearbeiten-meldung').textContent = '';
  $('#dlg-bearbeiten').showModal();
  try {
    const r = await rpc('admin_bearbeiten', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: z.spieler, p_stamm: null, p_alle: null, p_ups: null, p_baum: null }).then(antwort);
    if (r && r.fehler) { $('#bearbeiten-jetzt').textContent = 'Kein Stand mehr da (vor dieser Änderung gelöscht).'; return; }
    $('#bearbeiten-jetzt').textContent = `Jetzt: ${zahl(r.stamm)} Stammkunden, ${zahl(r.alle)} Semmeln, Level ${nf0.format(r.level)}, ${r.ups}/${r.ups_max} Verbesserungen, ${r.baum}/${r.baum_max} Stammtisch.`;
    $('#feld-stamm').value = wertFuellen(r.stamm);
    $('#feld-geld').value = wertFuellen(r.alle);
    bearbeitenLevelZeigen();
  } catch (e) { $('#bearbeiten-jetzt').textContent = 'Konnte den Stand nicht laden.'; }
}
async function bearbeitenSenden() {
  const s = mengeLesen($('#feld-stamm').value), g = mengeLesen($('#feld-geld').value);
  const ups = $('#wahl-ups').value || null, baum = $('#wahl-baum').value || null;
  try {
    const r = await rpc('admin_bearbeiten', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: bearbeitenZiel.spieler,
      p_stamm: isFinite(s) ? s : null, p_alle: isFinite(g) ? g : null, p_ups: ups, p_baum: baum }).then(antwort);
    if (r && r.fehler) { $('#bearbeiten-meldung').textContent = 'Diesen Stand gibt es nicht mehr.'; return; }
    $('#dlg-bearbeiten').close();
    meldung(`<b>Gespeichert bei ${esc(bearbeitenZiel.name)}:</b> ${zahl(r.stamm)} Stammkunden, ${zahl(r.alle)} Semmeln, Level ${nf0.format(r.level)}. Wirkt beim nächsten Abgleich.`);
    Ton.stempel();
  } catch (e) { $('#bearbeiten-meldung').textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
}
$('#feld-geld').addEventListener('input', bearbeitenLevelZeigen);
$('#form-bearbeiten').addEventListener('submit', (e) => { e.preventDefault(); bearbeitenSenden(); });

// Admin: wer gerade spielt. Online = in den letzten 40 Sekunden gemeldet.
async function onlineZeigen() {
  const zahl = $('#online-zahl'), ol = $('#online-liste');
  zahl.textContent = 'Wird geladen …';
  ol.hidden = true;
  try {
    const d = await rpc('admin_online', { p_id: S.spieler.id, p_geheim: S.spieler.geheim }).then(antwort);
    const a = d.anzahl || 0, st = d.staende || 0;
    zahl.textContent = a === 0 ? 'Gerade spielt niemand.'
      : `${a} ${a === 1 ? 'Person' : 'Personen'} in ${st} ${st === 1 ? 'Stand' : 'Ständen'} online.`;
    ol.textContent = '';
    ol.hidden = a === 0;
    for (const s of (d.spieler || [])) {
      const li = document.createElement('li');
      li.innerHTML = '<div class="f-kopf"><b></b><time></time></div>';
      li.querySelector('b').textContent = s.name || '?';
      const wann = s.vor < 5 ? 'jetzt' : `vor ${s.vor} s`;
      li.querySelector('time').textContent = `${s.stand}${s.allein ? '' : ' · Gruppe'} · ${wann}`;
      ol.append(li);
    }
  } catch (e) { zahl.textContent = 'Geht gerade nicht. Versuch es gleich noch einmal.'; }
}
$('#btn-online-neu').addEventListener('click', () => onlineZeigen());
$('#btn-verwalten').addEventListener('click', () => { $('#dlg-verwalten').showModal(); onlineZeigen(); });

// Admin: Protokoll. Pro Person, wer auffällt, steht oben; antippen zeigt die Einzelheiten.
const pRpc = (o) => rpc('admin_protokoll', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_spieler: null, p_geprueft: null, p_sperren: null, ...o }).then(antwort);
const vorWann = (t) => {
  const min = Math.round((Date.now() - new Date(t)) / 60000);
  return min < 60 ? 'diese Stunde' : min < 1440 ? `vor ${Math.round(min / 60)} Std.` : `vor ${Math.round(min / 1440)} Tg.`;
};
// Jeder Grund fängt mit „Sicher geschummelt:“, „Verdächtig:“ oder „Zum Anschauen:“ an (ältere Einträge ohne gelten als verdächtig)
const grundStufe = (g) => g.startsWith('Sicher') ? 'sicher' : g.startsWith('Zum Anschauen') ? 'hinweis' : 'verdacht';
const gruendeListe = (gruende) => {
  const box = document.createElement('span');
  box.className = 'p-gruende';
  for (const g of gruende) {
    const z = document.createElement('span');
    z.className = 'p-grund ' + grundStufe(g);
    const i = g.indexOf(': ');
    if (i > 0 && i < 20) { z.innerHTML = '<b></b> '; z.firstChild.textContent = g.slice(0, i + 1); z.append(g.slice(i + 2)); } else z.textContent = g;
    box.append(z);
  }
  return box;
};
const grundMarke = (gruende) => {
  const st = gruende.map(grundStufe);
  return st.includes('sicher') ? '<span class="p-marke">schummelt</span>' : st.includes('verdacht') ? '<span class="p-marke">prüfen</span>' : '<span class="p-marke hinweis">anschauen</span>';
};
let protokollDaten = [];
async function protokollZeigen() {
  const status = $('#protokoll-status'), box = $('#protokoll-inhalt');
  $('#protokoll-filter').hidden = false;
  status.textContent = 'Wird geladen …';
  // wer sicher geschummelt hat zuerst, dann Verdächtige, dann Hinweise, dann der Rest (jeweils zuletzt aktiv zuerst)
  const rang = (p) => { const st = p.gruende.map(grundStufe); return st.includes('sicher') ? 0 : st.includes('verdacht') ? 1 : st.length ? 2 : 3; };
  try { protokollDaten = (await pRpc({})).sort((a, b) => rang(a) - rang(b)); } catch (e) { status.textContent = 'Geht gerade nicht. Versuch es gleich noch einmal.'; return; }
  const auffaellig = protokollDaten.filter((p) => p.gruende.length).length;
  setText($('#btn-protokoll'), auffaellig ? `Protokoll (${auffaellig} auffällig)` : 'Protokoll');
  status.textContent = `${protokollDaten.length} ${protokollDaten.length === 1 ? 'Person' : 'Personen'} in den letzten 30 Tagen, ${auffaellig ? auffaellig + ' davon auffällig' : 'niemand auffällig'}. Zahlen: letzte 24 Stunden.`;
  const nur = $('#opt-auffaellig').checked;
  const ul = document.createElement('ul');
  ul.className = 'p-liste';
  for (const p of protokollDaten) {
    if (nur && !p.gruende.length) continue;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p-person';
    b.innerHTML = '<span><b></b></span><span class="p-wann"></span><span class="p-zahlen"></span>';
    b.querySelector('b').textContent = p.name;
    if (p.admin) b.firstChild.insertAdjacentHTML('beforeend', '<span class="p-marke ruhig">Admin</span>');
    if (p.gesperrt) b.firstChild.insertAdjacentHTML('beforeend', '<span class="p-marke ruhig">gesperrt</span>');
    if (p.gruende.length) b.firstChild.insertAdjacentHTML('beforeend', grundMarke(p.gruende));
    b.querySelector('.p-wann').textContent = vorWann(p.letzte);
    b.querySelector('.p-zahlen').textContent = `${nf0.format(p.klicks)} Klicks · ${kurz(p.semmeln)} Semmeln`;
    if (p.gruende.length) b.append(gruendeListe(p.gruende));
    b.addEventListener('click', () => personZeigen(p));
    li.append(b);
    ul.append(li);
  }
  box.textContent = '';
  if (!ul.children.length) box.innerHTML = `<p class="leer-f">${nur ? 'Niemand ist auffällig.' : 'Noch nichts protokolliert.'}</p>`;
  else box.append(ul);
}
async function personZeigen(p, aktion = {}) {
  const status = $('#protokoll-status'), box = $('#protokoll-inhalt');
  status.textContent = 'Wird geladen …';
  let d;
  try { d = await pRpc({ p_spieler: p.spieler, ...aktion }); } catch (e) { status.textContent = 'Geht gerade nicht. Versuch es gleich noch einmal.'; return; }
  $('#protokoll-filter').hidden = true;
  status.textContent = d.gruende.length ? 'Fällt auf, seit zuletzt geprüft:' : 'Nichts Auffälliges seit der letzten Prüfung.';
  box.textContent = '';
  const kopf = document.createElement('div');
  kopf.className = 'p-kopf';
  kopf.innerHTML = '<button type="button" class="loeschen">← Alle</button><h3></h3>';
  kopf.querySelector('h3').textContent = p.name;
  if (d.gesperrt) kopf.querySelector('h3').insertAdjacentHTML('beforeend', '<span class="p-marke ruhig">gesperrt</span>');
  kopf.querySelector('button').addEventListener('click', protokollZeigen);
  box.append(kopf);
  if (d.gruende.length) box.append(gruendeListe(d.gruende));
  if (!p.admin) {
    const akt = document.createElement('div');
    akt.className = 'p-aktionen';
    if (d.gruende.length) {
      const ok = document.createElement('button');
      ok.type = 'button'; ok.className = 'loeschen schild'; ok.textContent = 'Geprüft, ist in Ordnung';
      ok.addEventListener('click', () => personZeigen(p, { p_geprueft: p.spieler }));
      akt.append(ok);
    }
    if (!d.gesperrt) {
      const weg = document.createElement('button');
      weg.type = 'button'; weg.className = 'loeschen'; weg.textContent = 'Löschen und sperren';
      weg.addEventListener('click', () => {
        if (!weg.classList.contains('scharf')) {
          weg.classList.add('scharf'); weg.textContent = 'Sicher?';
          setTimeout(() => { weg.classList.remove('scharf'); weg.textContent = 'Löschen und sperren'; }, 4000);
          return;
        }
        personZeigen(p, { p_sperren: p.spieler });
      });
      akt.append(weg);
    }
    if (akt.children.length) box.append(akt);
  }
  const h1 = document.createElement('h4');
  h1.className = 'p-unter'; h1.textContent = 'Ereignisse';
  box.append(h1);
  const ev = document.createElement('ul');
  ev.className = 'p-ereignisse';
  for (const e of d.ereignisse) {
    const li = document.createElement('li');
    li.innerHTML = '<time></time><span></span>';
    li.firstChild.textContent = new Date(e.zeit).toLocaleString('de-AT', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    li.lastChild.textContent = e.text;
    if (e.verdacht) li.lastChild.className = 'verdacht';
    ev.append(li);
  }
  if (!d.ereignisse.length) ev.innerHTML = '<li class="leer-f">Keine.</li>';
  box.append(ev);
  const h2 = document.createElement('h4');
  h2.className = 'p-unter'; h2.textContent = 'Pro Stunde';
  box.append(h2);
  const wrap = document.createElement('div');
  wrap.className = 'p-stunden-wrap';
  const spalten = [['klicks', 'Klicks'], ['klicks_gekappt', 'über 50/s'], ['flaps', 'Flappy'], ['gold', 'Gurkerl'], ['gold_abgelehnt', 'Gurkerl zu früh'], ['kaeufe', 'Käufe'], ['abgelehnt', 'abgelehnt'], ['semmeln', 'Semmeln'], ['anfragen', 'Abgleiche']];
  const rot = { klicks: 72000, gold_abgelehnt: 0, abgelehnt: 20 };
  let html = '<table class="p-stunden"><thead><tr><th>Stunde</th>' + spalten.map(([, t]) => `<th>${t}</th>`).join('') + '</tr></thead><tbody>';
  for (const z of d.stunden) {
    const t = new Date(z.stunde).toLocaleString('de-AT', { day: 'numeric', month: 'numeric', hour: '2-digit' });
    html += `<tr><td>${esc(t)}</td>` + spalten.map(([k]) => `<td${k in rot && z[k] > rot[k] ? ' class="rot"' : ''}>${k === 'semmeln' ? esc(kurz(z[k])) : nf0.format(z[k])}</td>`).join('') + '</tr>';
  }
  html += '</tbody></table>';
  wrap.innerHTML = d.stunden.length ? html : '<p class="leer-f" style="padding: 8px">Keine.</p>';
  box.append(wrap);
  box.scrollTop = 0;
}
$('#btn-protokoll').addEventListener('click', () => { $('#dlg-protokoll').showModal(); $('#opt-auffaellig').checked = false; protokollZeigen(); });
$('#opt-auffaellig').addEventListener('change', protokollZeigen);

let istAdmin = false, adminBekannt = false;
async function adminPruefen() {
  adminBekannt = true;
  try {
    const r = await lb('rpc/ist_admin', { method: 'POST', body: JSON.stringify({ p_id: S.spieler.id, p_geheim: S.spieler.geheim }) });
    istAdmin = r.ok && (await r.json()) === true;
  } catch (e) { istAdmin = false; }
  $('#btn-verwalten').hidden = !istAdmin;
  optPruefung.disabled = lokal;
  neuKnopf.disabled = lokal;
  if (istAdmin && lokal) adminMeldung.textContent = 'Der Server ist gerade nicht erreichbar.';
  if (istAdmin && !lokal) pruefungAbfragen(null).catch(() => { optPruefung.disabled = true; });
}
async function eintragLoeschen(z, knopf) {
  if (!knopf.classList.contains('scharf')) {
    knopf.classList.add('scharf');
    knopf.textContent = 'Sicher?';
    setTimeout(() => { knopf.classList.remove('scharf'); knopf.textContent = 'Löschen'; }, 4000);
    return;
  }
  knopf.disabled = true;
  try {
    const r = await lb('rpc/admin_loeschen', { method: 'POST', body: JSON.stringify({ p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_ziel: z.id }) });
    if (!r.ok) throw new Error(r.status);
    meldung(`<b>Gelöscht:</b> ${esc(z.name)}`);
  } catch (e) {
    meldung('<b>Löschen hat nicht geklappt.</b> Versuch es noch einmal.');
  }
  besteLaden();
}

/* ================= Server: Spielstand und Gruppen ================= */

// Der Server führt den Spielstand. Der Browser meldet nur, was passiert ist (Klicks, Käufe, Gurkerl);
// Produktion, Preise, Klickwert und Gurkerl-Wirkung rechnet der Server selbst. Bis die Antwort da ist,
// zeigt der Browser seine eigene Schätzung. So lässt sich der Punktestand nicht im Browser verändern.
// Ein eigener Stand ist am Server einfach eine Gruppe mit einem Mitglied.
const GRUPPEN_FELDER = ['owned', 'ups', 'baum', 'stempel', 'stamm', 'neu', 'klicks', 'klickSemmeln', 'gold', 'gefangen', 'nacht', 'frueh', 'wochenende', 'beginn', 'laufBeginn', 'spielzeit', 'lose', 'loseKosten', 'booster', 'vorrat', 'ausgeruestet'];
let lokal = !lbAktiv(), gesperrt = false;
let abgleichLaeuft = false, zuletztAbgleich = 0;
// Schummel-Schutz vom Admin ausgeschaltet: dann gilt für den eigenen Stand wieder, was der Browser rechnet
const vertrauen = () => !!(G && G.allein && G.pruefung === false);
const serverRechnet = () => !!(G && !lokal && !vertrauen());

const rpc = (name, daten, keepalive) => lb('rpc/' + name, { method: 'POST', keepalive: !!keepalive, body: JSON.stringify(daten) });
async function antwort(r) {
  // Funktionen ohne Rückgabe (Neuladen, Schild, Löschen …) antworten mit 204 und leerem Inhalt
  if (r.ok) { const t = await r.text(); return t ? JSON.parse(t) : null; }
  let text = '';
  try { text = (await r.json()).message || ''; } catch (e) { /* egal */ }
  const f = new Error(String(r.status));
  f.text = text;
  throw f;
}
const ich = () => ({ p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_name: S.spieler.name });
const standTun = (g, ops, keepalive) => rpc('stand_tun', { p_code: g.code, ...ich(), p_ops: ops, p_version: g.version }, keepalive).then(antwort);

function zumSenden(ops) {
  if (vertrauen()) {
    const s = { bank: S.bank, lauf: S.lauf, alle: S.alle };
    for (const k of GRUPPEN_FELDER) s[k] = S[k];
    return [{ t: 'setzen', s }];
  }
  return ops.map(({ est, neu, t0, t1, w0, w1, b, ...o }) => {
    if (w0) o.z = Math.round((w0 + w1) / 2 - uhrVersatz);
    return o.t === 'klick' ? { ...o, d: o.n > 1 ? (t1 - t0) / 1000 * o.n / (o.n - 1) : 1 } : o;
  });
}
function mitbringen() {
  const s = { bank: S.bank, lauf: S.lauf, alle: S.alle };
  for (const k of GRUPPEN_FELDER) s[k] = S[k];
  return s;
}

// Spielzeit zählt am Server (pro Stand, also übers Konto auf allen Geräten); hier die noch nicht gemeldeten Sekunden
let zeitOffen = 0, willkommenGefragt = false;
async function abgleich(keepalive) {
  if (!G || lokal || !aktiv || abgleichLaeuft) return;
  abgleichLaeuft = true;
  const g = G, ops = g.ops, zeit = zeitOffen, alt = S.zeitAlt;
  g.ops = [];
  zeitOffen = 0;
  const extra = [];
  if (zeit > 0) extra.push({ t: 'zeit', n: zeit });
  if (alt > 0 && g.allein) extra.push({ t: 'zeitAlt', n: alt });
  try {
    let d = await standTun(g, zumSenden(ops).concat(extra), keepalive);
    if (d === null && g.allein) {
      // Noch nicht am Server: den bisherigen Spielstand mitnehmen. Der Server prüft, ob er möglich war.
      const was = await rpc('stand_anlegen', { p_code: g.code, ...ich(), p_import: mitbringen(), p_gruppe: null }).then(antwort);
      if (was === 'gekuerzt') meldung('<b>Dein Spielstand wurde gekürzt.</b> So viel war in der Zeit nicht zu schaffen.');
      g.version = -1;
      // was beim ersten Versuch dabei war (Klicks, Spielzeit), jetzt noch einmal schicken
      d = await standTun(g, zumSenden(ops).concat(extra), keepalive);
    }
    if (d && alt > 0 && g.allein) S.zeitAlt = 0;
    if (G !== g) return;
    if (d === null) {
      gruppeVerlassen(false);
      meldung('<b>Die Gruppe gibt es nicht mehr.</b> Du spielst wieder deinen eigenen Semmelstand.');
      return;
    }
    standUebernehmen(d, ops);
    if (!willkommenGefragt) { willkommenGefragt = true; setTimeout(willkommenZeigen, 600); }
  } catch (e) {
    if (e.message === '404') {
      // Server-Teil noch nicht eingerichtet: wie früher nur im Browser spielen
      lokal = true;
    } else if (/Gesperrt/.test(e.text || '')) {
      lokal = true;
      gesperrt = true;
      meldung('<b>Dein Stand wurde aus der Bestenliste entfernt.</b> Du kannst weiterspielen, er zählt aber nicht mehr.');
    } else if (G === g) { g.ops = ops.concat(g.ops); zeitOffen += zeit; }
  } finally {
    abgleichLaeuft = false;
    zuletztAbgleich = Date.now();
  }
}

const buffName = (art, mal) => (art === 'prod' ? 'Gurkerl-Rausch' : art === 'klick' ? (mal >= 777 ? 'Großer Mittagsansturm' : 'Mittagsansturm')
  : (PRODUZENTEN[Number(art.slice(1))] || PRODUZENTEN[0]).name.split(' ')[0] + ' im Schwung');

let neuladenSeit = null;
let uhrVersatz = 0; // Gerät minus Server, in ms
function standUebernehmen(d, gesendet) {
  G.id = d.id;
  G.name = d.name || G.name;
  G.allein = d.allein !== false;
  G.pruefung = d.pruefung !== false;
  if (G.allein && G.nameVomServer && d.name) { S.spieler.name = d.name; G.nameVomServer = false; }
  const andereZeigen = () => {
    const r = el.semmel.getBoundingClientRect();
    for (const [name, b, , selbst] of d.mitglieder || []) {
      const alt = G.beitraege[name];
      G.beitraege[name] = b;
      if (selbst || G.allein || alt === undefined || b - alt < 1 || document.hidden) continue;
      plusZeigen(r.left + r.width * (0.2 + Math.random() * 0.6), r.top + r.height * (0.15 + Math.random() * 0.3), `${name} +${kurz(b - alt)}`, 'andere');
    }
    G.mitglieder = d.mitglieder || [];
  };
  // Schummel-Schutz aus: der Browser rechnet selbst, der Server merkt sich nur den Stand
  // Admin hat „Alle Spiele neu laden“ gedrückt
  if (typeof d.neuladen === 'number') {
    if (neuladenSeit === null) neuladenSeit = d.neuladen;
    else if (d.neuladen > neuladenSeit) {
      neuladenSeit = Infinity;
      meldung('<b>Neue Version.</b> Das Spiel lädt gleich neu.');
      speichern();
      setTimeout(() => location.reload(), 1500);
    }
  }
  if (vertrauen()) { andereZeigen(); gruppeZeichnen(); return; }

  const vorStamm = S.stamm;
  if (d.stand) {
    const neu = {};
    for (const k of GRUPPEN_FELDER) if (k in d.stand) neu[k] = d.stand[k];
    const behalten = persoenlich(S);
    S = pruefen({ ...S, ...neu });
    Object.assign(S, behalten);
    // was inzwischen hier passiert ist, gleich wieder draufrechnen
    for (const op of G.ops) {
      if (op.t === 'kauf') S.owned[op.i] += op.k;
      else if (op.t === 'up' && !S.ups.includes(op.id)) S.ups.push(op.id);
      else if (op.t === 'baum' && !S.baum.includes(op.id)) S.baum.push(op.id);
    }
    G.version = d.version;
  }
  // Automat: was der Server gewürfelt hat. Der Gewinn bleibt versteckt, bis die Walzen stehen.
  const wetten = d.wetten || [];
  gesendet.filter((o) => o.t === 'wette').forEach((o, i) => automatAntwort(wetten[i] || { k: 'nein' }, o.e));
  const offen = { plus: 0, aus: automat.versteckt, klicks: 0, klickSemmeln: 0, gold: 0, gefangen: 0, gesetzt: 0, gewonnen: 0 };
  for (const op of G.ops) {
    if (op.t === 'klick' || op.t === 'flappy' || op.t === 'fang') offen.plus += op.est;
    if (op.t === 'klick') { offen.klicks += op.n; offen.klickSemmeln += op.est; }
    if (op.t === 'flappy') { offen.klicks += op.n * 10; offen.klickSemmeln += op.est; }
    if (op.t === 'fang') offen.gefangen += op.n;
    if (op.t === 'gold') offen.gold++;
    if (op.t === 'kauf' || op.t === 'up' || op.t === 'wette') offen.aus += op.est;
  }
  S.bank = Math.max(0, d.bank + offen.plus - offen.aus);
  S.lauf = d.lauf + offen.plus;
  S.alle = d.alle + offen.plus;
  offen.spielzeit = zeitOffen;
  for (const k of ['klicks', 'klickSemmeln', 'gold', 'gefangen', 'spielzeit', 'gesetzt', 'gewonnen']) if (d.zahlen && typeof d.zahlen[k] === 'number') S[k] = d.zahlen[k] + offen[k];
  // Uhr des Servers und des Geräts können ein paar Sekunden auseinander liegen
  const versatz = Date.now() - (d.jetzt || Date.now());
  uhrVersatz = versatz;
  S.buffs = (d.buffs || []).map((b) => ({ art: b.art, mal: b.mal, bis: b.bis + versatz, dauer: b.dauer, name: buffName(b.art, b.mal) }));
  // Inventar rechnet der Server; der Browser übernimmt, was zurückkommt
  if (typeof d.lose === 'number') S.lose = d.lose;
  if (typeof d.loseKosten === 'number') S.loseKosten = d.loseKosten;
  if (d.booster && typeof d.booster === 'object' && !Array.isArray(d.booster)) S.booster = d.booster;
  if (d.vorrat && typeof d.vorrat === 'object' && !Array.isArray(d.vorrat)) S.vorrat = d.vorrat;
  if (Array.isArray(d.ausgeruestet)) S.ausgeruestet = d.ausgeruestet;
  S.losLetzte = (d.losLetzte && typeof d.losLetzte === 'object') ? d.losLetzte : S.losLetzte;
  zuletzt = Date.now();
  berechnen();
  const lokalJetzt = klickLokal();
  // ältere Server-Fassung ohne Klickwert in der Antwort: dort zählte ein Klick nur 1 % je Belag-Verbesserung
  const server = typeof d.klick === 'number' && d.klick > 0 ? d.klick
    : (D.klickMal * D.bonus + 0.01 * S.ups.filter((id) => AKTION[id].anteil).length * proSekunde()) * buffMal('klick');
  klickFaktor = lokalJetzt > 0 ? Math.max(0.0001, Math.min(10000, server / lokalJetzt)) : 1;

  if (typeof d.goldZeit === 'number' && d.goldZeit > 0) goldGefangen = Math.max(goldGefangen, d.goldZeit + versatz);
  // Goldene Gurkerl: was der Server gewürfelt hat
  for (const e of d.gold || []) goldZeigen(e);
  if (d.zurueck > 0 && !istAdmin) zurueckAnbieten();
  // vom Admin geschickt: das Gurkerl erscheint, bis es erwischt wurde
  if (d.geschenk > 0 && !(goldEl && goldEl._admin) && !document.hidden) { if (goldEl) goldWeg(goldEl); goldErzeugen(true); }
  const zurueck = (d.abgelehnt || []).filter((i) => { const o = gesendet[i]; return o && (o.t === 'kauf' || o.t === 'up'); });
  if (zurueck.length) {
    meldung(G.allein ? '<b>Kauf hat nicht geklappt.</b> Dafür haben die Semmeln doch nicht gereicht.' : '<b>Hat nicht geklappt.</b> Jemand aus der Gruppe hat die Semmeln gerade ausgegeben.');
    Ton.nein();
  }
  if (S.stamm > vorStamm && !gesendet.some((o) => o.t === 'neu')) meldung('<b>Die Gruppe hat neu aufgesperrt.</b> Mehr Stammkunden für alle.');
  andereZeigen();
  allesZeichnen();
  buffsZeichnen();
  gruppeZeichnen();
}

function goldZeigen(e) {
  const [x, y] = goldOrt || [innerWidth / 2, innerHeight / 2];
  if (e.art === 'trinkgeld') {
    plusZeigen(x, y, '+' + kurz(e.n), 'gross');
    meldung(`<b>Trinkgeld!</b> ${zufall(T.gold.trinkgeld).replace('{n}', kurz(e.n))}`, 'gold-toast');
  } else if (e.art === 'prod') meldung(`<b>${zufall(T.gold.rausch)}</b>`, 'gold-toast');
  else if (e.art === 'klick') meldung(`<b>${zufall(e.mal >= 777 ? T.gold.grosserAnsturm : T.gold.ansturm)}</b>`, 'gold-toast');
  else if (e.art === 'regen') { semmelregen(); meldung(`<b>${zufall(T.gold.regen)}</b>`, 'gold-toast'); }
  else {
    const p = PRODUZENTEN[Number(e.art.slice(1))] || PRODUZENTEN[0];
    meldung(`<b>${zufall(T.gold.flow).replace('{name}', p.name).replace('{x}', nf0.format(e.mal))}</b>`, 'gold-toast');
  }
}

const gruppeMeldung = $('#gruppe-meldung');
// In eine Gruppe wechseln; der eigene Stand bleibt am Server und im Browser liegen
async function gruppeBetreten(code) {
  const neu = neueSitzung(code, false);
  const d = await standTun(neu, [], false);
  if (!d) return 'leer';
  if (d.allein) return 'allein';
  // was am eigenen Stand noch offen ist, abschicken; der eigene Stand bleibt, wie er ist
  if (G && G.allein && G.ops.length && !lokal) { await standTun(G, zumSenden(G.ops), false).catch(() => {}); G.ops = []; }
  speichern();
  const eigen = persoenlich(S);
  G = neu;
  S = Object.assign(neuerStand(), eigen, { buffs: [] });
  standUebernehmen(d, []);
  zuletzt = Date.now();
  zuletztAbgleich = Date.now();
  angezeigteRate = 0;
  klickVerlauf.length = 0;
  allesNeu();
  speichern();
  tickerWechseln(true);
  return 'ok';
}

// Nur wenn man will: einen Teil der Semmeln vom eigenen Stand in die Gruppe einzahlen
async function gruppeEinzahlen(anteil) {
  if (!inGruppe() || lokal) return;
  gruppeMeldung.textContent = 'Wird eingezahlt …';
  try {
    const mit = await rpc('gruppe_einzahlen', { p_von: S.syncCode, p_nach: G.code, ...ich(), p_anteil: anteil }).then(antwort);
    zuletztAbgleich = 0;
    await abgleich();
    gruppeMeldung.textContent = mit > 0 ? `${mitWort(mit)} aus deinem eigenen Stand in die Gruppe gebracht.` : 'In deinem eigenen Stand ist gerade nichts.';
  } catch (e) {
    gruppeMeldung.textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.';
  }
}

async function gruppeGruenden() {
  const name = $('#feld-gruppe-name').value.trim().replace(/\s+/g, ' ');
  if (!nameOk(name)) { gruppeMeldung.textContent = 'Der Gruppenname braucht 2 bis 24 Buchstaben oder Ziffern.'; return; }
  gruppeMeldung.textContent = 'Wird gegründet …';
  try {
    for (let versuch = 0; versuch < 3; versuch++) {
      const code = neuerSyncCode();
      const was = await rpc('stand_anlegen', { p_code: code, ...ich(), p_import: null, p_gruppe: name }).then(antwort);
      if (was === 'vergeben') continue;
      await gruppeBetreten(code);
      $('#feld-gruppe-name').value = '';
      gruppeMeldung.textContent = 'Gruppe gegründet. Schick den Code an alle, die mitmachen sollen.';
      return;
    }
    throw new Error('kein Code frei');
  } catch (e) {
    gruppeMeldung.textContent = e.message === '404' ? 'Gruppen sind auf dem Server noch nicht eingerichtet.' : 'Gründen hat nicht geklappt. Prüf die Internetverbindung.';
  }
}

async function gruppeBeitreten() {
  const code = $('#feld-gruppe-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) { gruppeMeldung.textContent = 'Der Gruppen-Code hat 6 Zeichen, zum Beispiel ABC-DEF.'; return; }
  gruppeMeldung.textContent = 'Wird verbunden …';
  try {
    const was = await gruppeBetreten(code);
    if (was === 'leer') { gruppeMeldung.textContent = 'Zu diesem Code gibt es keine Gruppe.'; return; }
    if (was === 'allein') { gruppeMeldung.textContent = 'Das ist der Code eines eigenen Stands, keiner Gruppe. Den gibst du unten bei „Anderer Code“ ein.'; return; }
    $('#feld-gruppe-code').value = '';
    gruppeMeldung.textContent = `Du bist jetzt in der Gruppe „${G.name}“.`;
  } catch (e) {
    gruppeMeldung.textContent = e.message === '404' ? 'Gruppen sind auf dem Server noch nicht eingerichtet.' : 'Beitreten hat nicht geklappt. Prüf die Internetverbindung.';
  }
}

// Zurück zum eigenen Stand. Die Zeit dazwischen hat der eigene Betrieb weitergearbeitet (das rechnet der Server).
function gruppeVerlassen(amServer) {
  if (!G || G.allein) return;
  if (amServer) {
    standTun(G, zumSenden(G.ops), true).catch(() => {});
    rpc('stand_verlassen', { p_code: G.code, p_spieler: S.spieler.id, p_geheim: S.spieler.geheim }, true).catch(() => {});
  }
  const eigen = persoenlich(S);
  try { localStorage.removeItem(GRUPPE_SPEICHER); } catch (e) { /* egal */ }
  laden();
  Object.assign(S, eigen, { flappy: Math.max(S.flappy, eigen.flappy) });
  G = neueSitzung(S.syncCode, true);
  berechnen();
  const weg = Date.now() - S.gespeichert;
  if (weg > 1000 && D.basis > 0) verdienen(D.basis * weg / 1000);
  zuletzt = Date.now();
  angezeigteRate = 0;
  klickVerlauf.length = 0;
  allesNeu();
  speichern();
  tickerWechseln(true);
  abgleich();
}

// Auf einem anderen Gerät weiterspielen: dieses Gerät spielt dann den Stand mit dem anderen Code
async function geraetVerbinden() {
  const meld = $('#sync-meldung');
  const code = $('#feld-sync').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) { meld.textContent = 'Der Code hat 6 Zeichen, zum Beispiel ABC-DEF.'; return; }
  if (code === S.syncCode) { meld.textContent = 'Das ist der Code von diesem Gerät. Gib ihn am anderen Gerät ein.'; return; }
  meld.textContent = 'Wird verbunden …';
  try {
    const neu = neueSitzung(code, true);
    const d = await standTun(neu, [], false);
    if (!d) { meld.textContent = 'Zu diesem Code gibt es keinen Spielstand. Prüf den Code am anderen Gerät.'; return; }
    if (!d.allein) { meld.textContent = 'Das ist ein Gruppen-Code. Tritt der Gruppe oben bei.'; return; }
    if (G && G.ops.length) await standTun(G, zumSenden(G.ops), false).catch(() => {});
    staendeMerken();
    S.syncCode = code;
    G = neu;
    standUebernehmen(d, []);
    allesNeu();
    speichern();
    $('#feld-sync').value = '';
    syncCodeZeichnen();
    fruehereZeichnen();
    meld.textContent = 'Verbunden. Dieses Gerät spielt jetzt denselben Stand wie das andere.';
    if (S.konto) rpc('konto_code', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_code: code }).catch(() => {});
  } catch (e) {
    meld.textContent = /Geschuetzt/.test(e.text || '') ? 'Dieser Stand ist mit einem Konto geschützt. Melde dich oben mit Benutzername und Passwort an.'
      : e.message === '404' ? 'Das geht erst, wenn der Server eingerichtet ist.' : 'Verbinden hat nicht geklappt. Prüf die Internetverbindung.';
  }
}
function syncCodeZeichnen() { $('#sync-code').textContent = syncAnzeige(S.syncCode); }

const inGruppe = () => !!(G && !G.allein);
function gruppeZeichnen() {
  const vor = $('#ladenname-vor'), zeile = $('#gruppe-zeile');
  if (inGruppe()) {
    const da = G.mitglieder.filter((m) => m[2]).length;
    setText(vor, 'Gemeinsamer Semmelstand');
    setText(el.name, G.name);
    setText(zeile, `Du bist ${S.spieler.name}${G.mitglieder.length ? ` · ${da} von ${G.mitglieder.length} da` : ''}`);
  } else {
    setText(vor, 'Semmelstand von');
    setText(el.name, S.spieler.name);
  }
  zeile.hidden = !inGruppe();
  $('#btn-name').title = inGruppe() ? 'Gruppe ansehen' : 'Namen ändern';
  if ($('#dlg-optionen').open) gruppeTeilZeichnen();
}

function gruppeTeilZeichnen() {
  $('#gruppe-aus').hidden = inGruppe();
  $('#gruppe-an').hidden = !inGruppe();
  $('#sync-bereich').hidden = inGruppe();
  $('#btn-loeschen').hidden = inGruppe();
  if (!inGruppe()) return;
  setText($('#gruppe-name'), G.name);
  setText($('#gruppe-ich'), S.spieler.name);
  setText($('#gruppe-code'), syncAnzeige(G.code));
  const ul = $('#mitglieder');
  const schluessel = JSON.stringify(G.mitglieder);
  if (ul._k === schluessel) return;
  ul._k = schluessel;
  ul.textContent = '';
  for (const [name, beitrag, da, selbst] of G.mitglieder) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="punkt"></span><span class="wer"></span><span class="beitrag"></span>';
    li.children[0].classList.toggle('da', da);
    li.children[0].title = da ? 'Gerade da' : 'Gerade nicht da';
    li.children[1].textContent = name + (selbst ? ' (du)' : '');
    li.children[1].classList.toggle('ich', selbst);
    li.children[2].textContent = kurzAb(beitrag);
    ul.append(li);
  }
}

/* ================= Frühere Stände ================= */

// Bevor ein Gerät einen anderen Stand spielt (anmelden, Code verbinden, abmelden), merkt es sich den bisherigen,
// damit nichts verloren geht. Am Server bleibt er sowieso; hier steht, wie man wieder hinkommt.
const FRUEHER = 'wurstsemmel-frueher';
const fruehere = () => { try { return JSON.parse(localStorage.getItem(FRUEHER) || '[]').filter((f) => f && /^[A-Z0-9]{6}$/.test(f.code) && f.spieler && f.spieler.id); } catch (e) { return []; } };
function staendeMerken() {
  if (inGruppe() || S.alle < 1) return;
  const liste = fruehere().filter((f) => f.code !== S.syncCode);
  liste.unshift({ code: S.syncCode, spieler: S.spieler, konto: S.konto, name: S.spieler.name, alle: S.alle, zeit: Date.now() });
  try { localStorage.setItem(FRUEHER, JSON.stringify(liste.slice(0, 6))); } catch (e) { /* egal */ }
}
function fruehereZeichnen() {
  const liste = fruehere().filter((f) => f.code !== S.syncCode);
  $('#frueher-bereich').hidden = !liste.length;
  const ul = $('#frueher');
  ul.textContent = '';
  for (const f of liste) {
    const li = document.createElement('li');
    li.innerHTML = '<span><b></b><span class="f-info"></span></span><button type="button" class="aktion-knopf">Zurückholen</button>';
    li.querySelector('b').textContent = f.konto ? `${f.name} (Konto ${f.konto})` : f.name;
    li.querySelector('.f-info').textContent = `${kurzAb(f.alle)} je gemacht · bis ${new Date(f.zeit).toLocaleDateString('de-AT')} · Code ${syncAnzeige(f.code)}`;
    li.querySelector('button').addEventListener('click', () => standZurueck(f));
    ul.append(li);
  }
}
async function standZurueck(f) {
  if (G && G.ops.length && !lokal) await standTun(G, zumSenden(G.ops), false).catch(() => {});
  staendeMerken();
  if (inGruppe()) { try { localStorage.removeItem(GRUPPE_SPEICHER); } catch (e) { /* egal */ } }
  const { geraeusche, musik, menge, flappy, skin, belaege } = S;
  S = Object.assign(neuerStand(), { geraeusche, musik, menge, flappy, skin, belaege, kontoGefragt: true },
    { spieler: f.spieler, syncCode: f.code, konto: f.konto || '', alle: f.alle });
  G = lokal ? null : neueSitzung(f.code, true);
  zuletzt = Date.now();
  angezeigteRate = 0;
  allesNeu();
  await abgleich();
  speichern();
  kontoZeichnen();
  gruppeTeilZeichnen();
  syncCodeZeichnen();
  fruehereZeichnen();
  meldung(`<b>Zurückgeholt.</b> Du spielst wieder „${esc(f.name)}“.`);
}

/* ================= Konto ================= */

// Benutzername und Passwort statt Code: das Konto merkt sich Spieler und Stand, anmelden holt beides aufs Gerät
const kontoMeldung = $('#konto-meldung');
function kontoZeichnen() {
  $('#konto-aus').hidden = !!S.konto;
  $('#konto-an').hidden = !S.konto;
  setText($('#konto-name'), S.konto);
}
// Felder aus den Optionen oder aus dem Willkommens-Fenster
let kontoQuelle = { name: '#feld-konto-name', pw: '#feld-konto-pw', meld: '#konto-meldung' };
const kontoFelder = () => [$(kontoQuelle.name).value.trim(), $(kontoQuelle.pw).value];
async function anmelden() {
  const kontoMeldung = $(kontoQuelle.meld);
  const [name, pw] = kontoFelder();
  if (!name || !pw) { kontoMeldung.textContent = 'Gib Benutzername und Passwort ein.'; return; }
  if (lokal) { kontoMeldung.textContent = 'Konten gehen gerade nicht.'; return; }
  kontoMeldung.textContent = 'Wird angemeldet …';
  try {
    const r = await rpc('konto_login', { p_name: name, p_passwort: pw }).then(antwort);
    if (r.fehler) {
      kontoMeldung.textContent = { falsch: 'Benutzername oder Passwort stimmt nicht.', zu_oft: 'Zu viele Versuche. Warte zehn Minuten.', gesperrt: 'Dieses Konto ist gesperrt.' }[r.fehler] || 'Anmelden hat nicht geklappt.';
      return;
    }
    // was hier noch offen ist, schnell abschicken; dann spielt dieses Gerät den Stand vom Konto
    if (G && G.ops.length) await standTun(G, zumSenden(G.ops), false).catch(() => {});
    const gemerkt = r.code !== S.syncCode && !inGruppe() && S.alle >= 1;
    if (r.code !== S.syncCode) staendeMerken();
    if (inGruppe()) { try { localStorage.removeItem(GRUPPE_SPEICHER); } catch (e) { /* egal */ } }
    const behalten = persoenlich(S);
    S = Object.assign(neuerStand(), behalten, {
      spieler: { id: r.spieler, geheim: r.geheim, name: S.spieler.name }, syncCode: r.code, konto: r.name,
    });
    G = Object.assign(neueSitzung(r.code, true), { nameVomServer: true });
    zuletzt = Date.now();
    angezeigteRate = 0;
    klickVerlauf.length = 0;
    allesNeu();
    await abgleich();
    speichern();
    $(kontoQuelle.pw).value = '';
    kontoZeichnen();
    gruppeTeilZeichnen();
    syncCodeZeichnen();
    fruehereZeichnen();
    S.kontoGefragt = true;
    speichern();
    kontoMeldung.textContent = `Angemeldet. Du spielst jetzt den Stand von ${r.name}.` + (gemerkt ? ' Was vorher auf diesem Gerät lief, findest du unter „Frühere Stände“.' : '');
    if ($('#dlg-willkommen').open) { $('#dlg-willkommen').close(); meldung(`<b>Angemeldet.</b> Servus, ${esc(r.name)}!`); }
  } catch (e) {
    kontoMeldung.textContent = e.message === '404' ? 'Konten sind auf dem Server noch nicht eingerichtet.' : 'Anmelden hat nicht geklappt. Prüf die Internetverbindung.';
  }
}
async function kontoAnlegen() {
  const kontoMeldung = $(kontoQuelle.meld);
  const [name, pw] = kontoFelder();
  if (!/^[A-Za-z0-9._-]{3,24}$/.test(name)) { kontoMeldung.textContent = 'Der Benutzername braucht 3 bis 24 Zeichen: Buchstaben ohne Umlaute, Ziffern, Punkt, Strich.'; return; }
  if (pw.length < 6) { kontoMeldung.textContent = 'Das Passwort braucht mindestens 6 Zeichen.'; return; }
  if (lokal) { kontoMeldung.textContent = 'Konten gehen gerade nicht.'; return; }
  kontoMeldung.textContent = 'Wird angelegt …';
  try {
    if (!inGruppe()) await abgleich();
    const was = await rpc('konto_anlegen', { p_name: name, p_passwort: pw, p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_code: S.syncCode }).then(antwort);
    if (was === 'ok') {
      S.konto = name;
      S.kontoGefragt = true;
      speichern();
      $(kontoQuelle.pw).value = '';
      kontoZeichnen();
      kontoMeldung.textContent = 'Konto angelegt. Auf jedem anderen Gerät kannst du dich jetzt damit anmelden.';
      if ($('#dlg-willkommen').open) { $('#dlg-willkommen').close(); meldung(`<b>Konto angelegt.</b> Melde dich auf anderen Geräten als ${esc(name)} an.`); }
      return;
    }
    kontoMeldung.textContent = {
      vergeben: 'Diesen Benutzernamen gibt es schon. Nimm einen anderen.',
      hat_schon: 'Für diesen Stand gibt es schon ein Konto. Melde dich damit an.',
      name_ungueltig: 'Der Benutzername braucht 3 bis 24 Zeichen: Buchstaben ohne Umlaute, Ziffern, Punkt, Strich.',
      passwort_kurz: 'Das Passwort braucht mindestens 6 Zeichen.',
      kein_stand: 'Spiel zuerst kurz ohne Gruppe, dann geht es.',
      gesperrt: 'Du bist gesperrt.',
    }[was] || 'Anlegen hat nicht geklappt.';
  } catch (e) {
    kontoMeldung.textContent = e.message === '404' ? 'Konten sind auf dem Server noch nicht eingerichtet.' : 'Anlegen hat nicht geklappt. Prüf die Internetverbindung.';
  }
}
// Abmelden: dieses Gerät fängt mit einem neuen Stand an, der Stand im Konto bleibt
const abmeldenKnopf = $('#btn-abmelden');
abmeldenKnopf.addEventListener('click', async () => {
  if (!abmeldenKnopf.classList.contains('scharf')) {
    abmeldenKnopf.classList.add('scharf');
    abmeldenKnopf.textContent = 'Wirklich abmelden?';
    kontoMeldung.textContent = 'Dieses Gerät fängt dann neu an. Dein Stand bleibt im Konto.';
    setTimeout(() => { abmeldenKnopf.classList.remove('scharf'); abmeldenKnopf.textContent = 'Abmelden'; }, 4000);
    return;
  }
  abmeldenKnopf.classList.remove('scharf');
  abmeldenKnopf.textContent = 'Abmelden';
  if (G && G.ops.length) await standTun(G, zumSenden(G.ops), false).catch(() => {});
  staendeMerken();
  try { localStorage.removeItem(GRUPPE_SPEICHER); } catch (e) { /* egal */ }
  const { geraeusche, musik, menge, flappy } = S;
  S = Object.assign(neuerStand(), { geraeusche, musik, menge, flappy, kontoGefragt: true });
  G = lokal ? null : neueSitzung(S.syncCode, true);
  zuletzt = Date.now();
  angezeigteRate = 0;
  allesNeu();
  speichern();
  abgleich();
  kontoZeichnen();
  gruppeTeilZeichnen();
  syncCodeZeichnen();
  fruehereZeichnen();
  kontoMeldung.textContent = 'Abgemeldet. Dieses Gerät spielt jetzt einen neuen Stand.';
});
const ausOptionen = () => { kontoQuelle = { name: '#feld-konto-name', pw: '#feld-konto-pw', meld: '#konto-meldung' }; };
const ausWillkommen = () => { kontoQuelle = { name: '#w-name', pw: '#w-pw', meld: '#w-meldung' }; };
$('#form-konto').addEventListener('submit', (e) => { e.preventDefault(); ausOptionen(); anmelden(); });
$('#btn-konto-neu').addEventListener('click', () => { ausOptionen(); kontoAnlegen(); });
$('#form-willkommen').addEventListener('submit', (e) => { e.preventDefault(); ausWillkommen(); anmelden(); });
$('#w-neu').addEventListener('click', () => { ausWillkommen(); kontoAnlegen(); });
$('#w-ohne').addEventListener('click', () => { S.kontoGefragt = true; speichern(); $('#dlg-willkommen').close(); });
// egal wie geschlossen (Escape, Zurück-Taste der App, Knopf): danach nicht mehr fragen
$('#dlg-willkommen').addEventListener('close', () => { if (!S.kontoGefragt) { S.kontoGefragt = true; speichern(); } });
// Beim ersten Öffnen (und einmal für alle, die noch kein Konto haben): anmelden oder Konto anlegen
function willkommenZeigen() {
  if (S.konto || S.kontoGefragt || lokal || !aktiv) return;
  if (document.querySelector('dialog[open]')) { setTimeout(willkommenZeigen, 3000); return; }
  $('#dlg-willkommen').showModal();
}

/* ================= Chat ================= */

// Ein Kanal für alle, einer für die eigene Gruppe. Offen wird alle 4 Sekunden nachgeschaut, zu nur jede Minute
// (für die Zahl ungelesener Nachrichten).
const CHAT_SPEICHER = 'wurstsemmel-chat';
const chat = { offen: false, kanal: 'alle', letzte: { alle: 0, gruppe: 0 }, gesehen: 0, liste: { alle: [], gruppe: [] }, laeuft: false, zuletzt: 0, gruppeCode: '' };
try { chat.gesehen = Number(JSON.parse(localStorage.getItem(CHAT_SPEICHER) || '{}').gesehen) || 0; } catch (e) { /* egal */ }
const chatEl = { box: $('#chat'), liste: $('#chat-liste'), feld: $('#chat-feld'), hinweis: $('#chat-hinweis'), knopf: $('#btn-chat'), zahl: $('#chat-ungelesen'), tabGruppe: $('#chat-tab-gruppe') };

async function chatLaden(kanal = chat.kanal) {
  if (lokal || chat.laeuft) return;
  // in eine andere Gruppe gewechselt: deren Kanal neu laden
  const code = inGruppe() ? G.code : '';
  if (code !== chat.gruppeCode) { chat.gruppeCode = code; chat.liste.gruppe = []; chat.letzte.gruppe = 0; }
  if (kanal === 'gruppe' && !code) return;
  chat.laeuft = true;
  try {
    const neu = await rpc('chat_laden', { p_spieler: S.spieler.id, p_gruppe: kanal === 'gruppe' ? code : null, p_nach: chat.letzte[kanal] }).then(antwort);
    if (neu.length) {
      // jemand hat mich erwähnt: Meldung, auch wenn der Chat zu ist (nicht beim allerersten Laden)
      if (chat.letzte[kanal] > 0 && !(chat.offen && kanal === chat.kanal)) {
        for (const m of neu) {
          if (m.mein || !erwaehntMich(m.text)) continue;
          meldung(`<b>${esc(m.name)}</b> hat dich ${kanal === 'gruppe' ? 'im Gruppen-Chat' : 'im Chat'} erwähnt: „${esc(m.text.slice(0, 80))}${m.text.length > 80 ? '…' : ''}“`, 'gold-toast');
          Ton.verbesserung();
          chat.erwaehnt = true;
          chatEl.knopf.classList.add('erwaehnt');
        }
      }
      chat.liste[kanal] = chat.liste[kanal].concat(neu).slice(-150);
      chat.letzte[kanal] = neu[neu.length - 1].id;
      if (chat.offen && kanal === chat.kanal) chatZeichnen(true);
    }
    if (kanal === 'alle') chatUngelesen();
  } catch (e) {
    if (e.message === '404') chatEl.hinweis.textContent = 'Der Chat geht, sobald der Server eingerichtet ist.';
  } finally {
    chat.laeuft = false;
    chat.zuletzt = Date.now();
  }
}

// @Name: alle Namen, die man erwähnen kann (aus dem Chat, der Gruppe und der Bestenliste)
let bestenNamen = [];
function chatNamen() {
  const n = new Set(bestenNamen);
  for (const k of ['alle', 'gruppe']) for (const m of chat.liste[k]) n.add(m.name);
  if (G) for (const m of G.mitglieder) n.add(m[0]);
  n.add(S.spieler.name);
  return [...n].filter((x) => x && x !== '?');
}
const klein = (t) => t.toLocaleLowerCase('de');
const erwaehntMich = (text) => klein(text).includes('@' + klein(S.spieler.name));
// Text mit hervorgehobenen @Namen bauen (sicher, ohne innerHTML)
function textMitNamen(p, text) {
  const namen = chatNamen().sort((a, b) => b.length - a.length);
  const kl = klein(text);
  let i = 0, rest = 0;
  while ((i = text.indexOf('@', i)) >= 0) {
    const name = namen.find((n) => kl.startsWith(klein(n), i + 1));
    if (!name) { i++; continue; }
    if (i > rest) p.append(text.slice(rest, i));
    const sp = document.createElement('span');
    sp.className = 'erwaehnung' + (klein(name) === klein(S.spieler.name) ? ' mich' : '');
    sp.textContent = text.slice(i, i + 1 + name.length);
    p.append(sp);
    i += 1 + name.length;
    rest = i;
  }
  if (rest < text.length) p.append(text.slice(rest));
}

function chatUngelesen() {
  if (chat.offen && chat.kanal === 'alle') {
    chat.gesehen = chat.letzte.alle;
    try { localStorage.setItem(CHAT_SPEICHER, JSON.stringify({ gesehen: chat.gesehen })); } catch (e) { /* egal */ }
  }
  // beim allerersten Mal ist nichts ungelesen
  if (!chat.gesehen) chat.gesehen = chat.letzte.alle;
  const n = chat.liste.alle.filter((m) => m.id > chat.gesehen && !m.mein).length;
  chatEl.zahl.hidden = !n;
  setText(chatEl.zahl, n > 9 ? '9+' : String(n));
}

const uhrzeit = (t) => new Date(t).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' });
// Trennlinie zwischen Tagen: „Heute“, „Gestern“ oder das Datum
function tagName(t) {
  const d = new Date(t), h = new Date();
  const tage = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return tage === 0 ? 'Heute' : tage === 1 ? 'Gestern' : d.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
}
let chatGezeigt = { kanal: '', letzte: 0 };
function chatZeichnen(nachUnten) {
  const l = chatEl.liste;
  const unten = l.scrollHeight - l.scrollTop - l.clientHeight < 60;
  const liste = chat.liste[chat.kanal];
  const letzte = liste.length ? liste[liste.length - 1].id : 0;
  // neue Nachrichten, aber man liest gerade weiter oben: nicht wegspringen, sondern einen Knopf zeigen
  const dazu = chatGezeigt.kanal === chat.kanal && letzte > chatGezeigt.letzte && chatGezeigt.letzte > 0;
  chatGezeigt = { kanal: chat.kanal, letzte };
  const hoehe = l.scrollTop;
  l.textContent = '';
  if (!liste.length) {
    const li = document.createElement('li');
    li.className = 'chat-leer';
    li.textContent = chat.kanal === 'gruppe' ? 'Noch nichts in der Gruppe. Schreib als Erste oder Erster.' : 'Noch ist es still an der Theke. Sag Servus!';
    l.append(li);
  }
  let vorher = null;
  for (const m of liste) {
    const tag = tagName(m.zeit);
    if (!vorher || tagName(vorher.zeit) !== tag) {
      const t = document.createElement('li');
      t.className = 'chat-tag';
      t.textContent = tag;
      l.append(t);
    }
    // mehrere Nachrichten hintereinander von derselben Person: der Kopf nur einmal
    const folge = vorher && vorher.name === m.name && vorher.mein === m.mein && m.zeit - vorher.zeit < 5 * 60000 && tagName(vorher.zeit) === tag;
    vorher = m;
    const li = document.createElement('li');
    li.className = 'chat-nachricht' + (m.mein ? ' mein' : '') + (folge ? ' folge' : '');
    if (m.mein && !folge) {
      // eigene Nachricht: nur die Uhrzeit, Name und Schilder kennt man ja
      const t = document.createElement('time');
      t.className = 'chat-zeit';
      t.textContent = uhrzeit(m.zeit);
      li.append(t);
    } else if (!folge) {
      const wer = document.createElement('div');
      wer.className = 'chat-wer';
      wer.innerHTML = '<button type="button" class="chat-name"></button><span class="marken"></span><time></time>';
      const nb = wer.querySelector('.chat-name');
      nb.textContent = m.name;
      nb.title = `@${m.name} schreiben`;
      nb.addEventListener('click', () => erwaehnen(m.name));
      const marken = wer.querySelector('.marken');
      const marke = (text, klasse) => { const x = document.createElement('span'); x.className = 'marke ' + klasse; x.textContent = text; marken.append(x); };
      marke(`Lv ${m.level}`, 'marke-level marke-l' + Math.min(6, Math.floor(m.level / 5)));
      if (m.admin) marke('Admin', 'marke-admin');
      schilder(marken, m.marken);
      wer.querySelector('time').textContent = uhrzeit(m.zeit);
      li.append(wer);
    } else li.title = uhrzeit(m.zeit);
    const p = document.createElement('p');
    textMitNamen(p, m.text);
    li.append(p);
    if (!m.mein && erwaehntMich(m.text)) li.classList.add('fuer-mich');
    if (istAdmin && !m.mein) {
      const box = document.createElement('div');
      box.className = 'chat-admin';
      for (const [text, sperren] of [['Löschen', false], ['Sperren', true]]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.addEventListener('click', () => chatLoeschen(m, b, sperren));
        box.append(b);
      }
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'schild';
      sb.textContent = 'Schild';
      sb.addEventListener('click', () => schildDialog(m.name, { p_stand: null, p_nachricht: m.id }));
      box.append(sb);
      li.append(box);
      // Verwalten-Knöpfe erst beim Zeigen oder Antippen, sonst wird der Chat unübersichtlich
      li.classList.add('verwaltbar');
      li.addEventListener('click', (e) => { if (!e.target.closest('button')) li.classList.toggle('zeigen'); });
    }
    l.append(li);
  }
  const eigene = dazu && liste[liste.length - 1].mein;
  if (nachUnten && (unten || !dazu || eigene)) { l.scrollTop = l.scrollHeight; chatNeu.hidden = true; }
  else if (unten) { l.scrollTop = l.scrollHeight; chatNeu.hidden = true; }
  else { l.scrollTop = hoehe; if (dazu) chatNeu.hidden = false; }
}
const chatNeu = $('#chat-neu');
chatNeu.addEventListener('click', () => { chatEl.liste.scrollTop = chatEl.liste.scrollHeight; chatNeu.hidden = true; });
chatEl.liste.addEventListener('scroll', () => {
  const l = chatEl.liste;
  if (l.scrollHeight - l.scrollTop - l.clientHeight < 60) chatNeu.hidden = true;
}, { passive: true });
// Name antippen: @Name ins Feld
function erwaehnen(name) {
  const f = chatEl.feld;
  const davor = f.value && !/\s$/.test(f.value) ? f.value + ' ' : f.value;
  f.value = davor + '@' + name + ' ';
  f.focus();
  f.setSelectionRange(f.value.length, f.value.length);
  zeichenZeigen();
}
// ab 400 Zeichen zeigen, wie viel noch geht
const chatZeichen = $('#chat-zeichen');
function zeichenZeigen() {
  const n = chatEl.feld.value.length;
  chatZeichen.hidden = n < 400;
  setText(chatZeichen, `${n} / 500`);
}

async function chatLoeschen(m, knopf, sperren) {
  if (!knopf.classList.contains('scharf')) {
    knopf.classList.add('scharf');
    knopf.textContent = sperren ? 'Wirklich sperren?' : 'Sicher?';
    setTimeout(() => { knopf.classList.remove('scharf'); knopf.textContent = sperren ? 'Sperren' : 'Löschen'; }, 4000);
    return;
  }
  try {
    await rpc('admin_chat_loeschen', { p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_nachricht: m.id, p_sperren: sperren }).then(antwort);
    // neu laden, damit auch andere Nachrichten des Gesperrten verschwinden
    chat.liste[chat.kanal] = []; chat.letzte[chat.kanal] = 0;
    await chatLaden();
    chatZeichnen(false);
    chatEl.hinweis.textContent = sperren ? `${m.name} ist gesperrt.` : 'Nachricht gelöscht.';
  } catch (e) { chatEl.hinweis.textContent = 'Hat nicht geklappt.'; }
}

function chatKanal(kanal) {
  chat.kanal = kanal;
  document.querySelectorAll('.chat-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.kanal === kanal)));
  chatEl.feld.placeholder = (kanal === 'gruppe' ? `Nachricht an „${G ? G.name : 'die Gruppe'}“` : 'Nachricht an alle') + ' (@ für einen Namen)';
  chatZeichnen(true);
  chatLaden(kanal);
}

function chatOeffnen(offen) {
  chat.offen = offen;
  chatEl.box.hidden = !offen;
  chatEl.knopf.setAttribute('aria-expanded', String(offen));
  if (!offen) return;
  chatEl.tabGruppe.hidden = !inGruppe();
  if (!inGruppe() && chat.kanal === 'gruppe') chat.kanal = 'alle';
  chatEl.knopf.classList.remove('erwaehnt');
  if (!bestenNamen.length && lbAktiv()) lb('bestenliste_oeffentlich?select=name&order=semmeln.desc&limit=100').then((r) => r.json()).then((l) => { bestenNamen = l.map((x) => x.name); }).catch(() => {});
  chatEl.hinweis.textContent = lokal ? (gesperrt ? 'Du bist gesperrt und kannst nicht schreiben.' : 'Der Chat geht, sobald der Server eingerichtet ist.') : '';
  adminPruefen().then(() => chatZeichnen(false));
  chatKanal(chat.kanal);
  chatUngelesen();
  chatEl.feld.focus();
}

$('#chat-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = chatEl.feld.value.trim();
  const knopf = $('#chat-form button[type="submit"]');
  if (!text || lokal || knopf.disabled) return;
  chatEl.hinweis.textContent = '';
  knopf.disabled = true;
  try {
    const was = await rpc('chat_senden', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_name: S.spieler.name, p_text: text, p_gruppe: chat.kanal === 'gruppe' && inGruppe() ? G.code : null }).then(antwort);
    if (was === 'ok') { chatEl.feld.value = ''; zeichenZeigen(); while (chat.laeuft) await new Promise((r) => setTimeout(r, 50)); await chatLaden(); chatEl.liste.scrollTop = chatEl.liste.scrollHeight; chatNeu.hidden = true; }
    else chatEl.hinweis.textContent = { zu_schnell: 'Kurz warten, dann geht die nächste Nachricht.', gesperrt: 'Du bist gesperrt und kannst nicht schreiben.', leer: '', kein_kanal: 'Du bist in keiner Gruppe mehr.' }[was] || '';
  } catch (err) {
    chatEl.hinweis.textContent = err.message === '404' ? 'Der Chat geht, sobald der Server eingerichtet ist.' : 'Senden hat nicht geklappt.';
  } finally { knopf.disabled = false; }
});
// Vorschläge beim Tippen von @
const vorschlag = { el: $('#chat-vorschlag'), liste: [], wahl: 0, von: 0 };
function vorschlagZeigen() {
  const f = chatEl.feld, vor = f.value.slice(0, f.selectionStart);
  const m = /@([^@\n]{0,24})$/.exec(vor);
  if (!m) { vorschlag.el.hidden = true; vorschlag.liste = []; return; }
  const such = klein(m[1]);
  vorschlag.von = vor.length - m[0].length;
  vorschlag.liste = chatNamen().filter((n) => n !== S.spieler.name && klein(n).includes(such))
    .sort((a, b) => klein(a).startsWith(such) === klein(b).startsWith(such) ? a.localeCompare(b) : klein(a).startsWith(such) ? -1 : 1).slice(0, 6);
  vorschlag.wahl = 0;
  vorschlag.el.textContent = '';
  vorschlag.liste.forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '@' + n;
    b.setAttribute('aria-selected', String(i === 0));
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); vorschlagNehmen(n); });
    vorschlag.el.append(b);
  });
  vorschlag.el.hidden = !vorschlag.liste.length;
}
function vorschlagNehmen(name) {
  const f = chatEl.feld, nach = f.value.slice(f.selectionStart);
  const vorher = f.value.slice(0, vorschlag.von) + '@' + name + ' ';
  f.value = vorher + nach.replace(/^[^\s@]*/, '');
  f.setSelectionRange(vorher.length, vorher.length);
  vorschlag.el.hidden = true;
  vorschlag.liste = [];
  f.focus();
}
chatEl.feld.addEventListener('input', () => { vorschlagZeigen(); zeichenZeigen(); });
chatEl.feld.addEventListener('blur', () => setTimeout(() => { vorschlag.el.hidden = true; }, 150));
chatEl.feld.addEventListener('keydown', (e) => {
  if (vorschlag.el.hidden || !vorschlag.liste.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    vorschlag.wahl = (vorschlag.wahl + (e.key === 'ArrowDown' ? 1 : -1) + vorschlag.liste.length) % vorschlag.liste.length;
    [...vorschlag.el.children].forEach((b, i) => b.setAttribute('aria-selected', String(i === vorschlag.wahl)));
  } else if (e.key === 'Enter' || e.key === 'Tab') {
    e.preventDefault();
    vorschlagNehmen(vorschlag.liste[vorschlag.wahl]);
  } else if (e.key === 'Escape') { e.stopPropagation(); vorschlag.el.hidden = true; }
});
chatEl.knopf.addEventListener('click', () => chatOeffnen(!chat.offen));
$('#chat-zu').addEventListener('click', () => chatOeffnen(false));
document.querySelectorAll('.chat-tabs button').forEach((b) => b.addEventListener('click', () => chatKanal(b.dataset.kanal)));
chatEl.box.addEventListener('keydown', (e) => { if (e.key === 'Escape') chatOeffnen(false); });

/* ================= Schleife ================= */

let zuletzt = Date.now();
function schritt() {
  if (!aktiv) return;
  const jetzt = Date.now();
  const dt = (jetzt - zuletzt) / 1000;
  zuletzt = jetzt;
  if (dt <= 0) return;
  // Länger als zwei Minuten nichts passiert (Rechner im Ruhezustand): voll nachrechnen, ohne Gurkerl-Effekte.
  // Mit Server ist das nur die Anzeige bis zur nächsten Antwort, gezählt wird am Server.
  if (dt > 120) {
    const menge = D.basis * dt;
    if (menge > 0) {
      verdienen(menge);
      meldung(`<b>Wieder da.</b> Nach ${dauer(dt * 1000)} Pause sind ${mitWort(menge)} dazugekommen.`);
    }
    return;
  }
  verdienen(proSekunde() * dt);
}

// Ein einziger Takt für alles: zehnmal pro Sekunde der Zähler, seltener der Rest
let takte = 0;
setInterval(() => {
  if (!aktiv) return;
  schritt();
  zaehlerZeichnen();
  if (takte % 10 === 9 && !document.hidden) { S.spielzeit++; zeitOffen++; }
  if (++takte % 3) return;
  produzentenZeichnen();
  upsZeichnen();
  buffsZeichnen();
  rateZeichnen();
  goldPruefen();
  if (tippQuelle) tippZeichnen();
  // Mit dem Server abgleichen, so selten wie möglich (spart Daten und Akku): die Produktion rechnet der Server sowieso,
  // Klicks sammeln sich und gehen gebündelt hinaus. Öfter nur, wenn andere aus der Gruppe gerade mitspielen.
  if (G && !lokal && !abgleichLaeuft && !document.hidden) {
    const andere = G.mitglieder.some((m) => m[2] && !m[3]);
    const seit = Date.now() - zuletztAbgleich;
    if (andere ? seit > 6000 : G.ops.length ? Date.now() - G.ersteOp > 8000 && seit > 4000 : seit > 90000) abgleich();
  }
  // offen: der sichtbare Kanal alle 6 s; zu: abwechselnd „alle“ und die Gruppe alle 2 Minuten (für @-Erwähnungen)
  if (!lokal && !document.hidden && Date.now() - chat.zuletzt > (chat.offen ? 6000 : 120000)) {
    chatLaden(chat.offen ? chat.kanal : inGruppe() && (chat.wechsel = !chat.wechsel) ? 'gruppe' : 'alle');
  }
  if (takte % 12 === 0) {
    reihenZeichnen();
    const titel = `Wurstsemmeln: ${kurzAb(S.bank)}`;
    if (document.title !== titel) document.title = titel;
    stempelPruefen();
    levelZeichnen();
    belaegePruefen();
    neuZeichnen();
  }
}, 100);
setInterval(speichern, 5000);
setInterval(() => tickerWechseln(), 10000);

/* ================= Nur ein Tab ================= */

// Ein neuer Tab meldet sich, der alte speichert, hält an und gibt Bescheid; dann lädt der neue den frischen Stand
const tabId = neueId();
let kanal = null;
try {
  kanal = new BroadcastChannel('wurstsemmel-clicker');
  kanal.onmessage = (e) => {
    const m = e.data || {};
    if (m.typ === 'da' && m.tab !== tabId && aktiv) {
      speichern();
      aktiv = false;
      if (goldEl) goldEl.remove();
      Ton.einstellen({ geraeusche: false, musik: false });
      $('#anderer-tab').hidden = false;
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      // den Stand gleich mitschicken: localStorage kommt im anderen Tab nicht immer sofort an
      kanal.postMessage({ typ: 'abgegeben', an: m.tab, stand: JSON.stringify(S), sitzung: G && { code: G.code, allein: G.allein, name: G.name, ops: G.ops } });
      if (G) G.ops = [];
    } else if (m.typ === 'abgegeben' && m.an === tabId) {
      try { S = pruefen(JSON.parse(m.stand)); } catch (err) { return; }
      const z = m.sitzung;
      G = z ? Object.assign(neueSitzung(z.code, z.allein, z.name), { ops: z.ops || [] }) : null;
      berechnen();
      const weg = Date.now() - S.gespeichert;
      if (weg > 0 && D.basis > 0) { verdienen(D.basis * weg / 1000); }
      zuletztAbgleich = 0;
      zuletzt = Date.now();
      $('#dlg-zurueck').close();
      allesNeu();
      speichern();
    }
  };
} catch (e) { /* alter Browser */ }
$('#btn-hier').addEventListener('click', () => location.reload());

/* ================= Eingaben ================= */

// Browser spielen Ton erst nach der ersten Eingabe
const entsperren = () => { Ton.entsperren(); removeEventListener('pointerdown', entsperren, true); removeEventListener('keydown', entsperren, true); };
addEventListener('pointerdown', entsperren, true);
addEventListener('keydown', entsperren, true);

el.semmel.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  zeitStempel();
  klick(e.clientX, e.clientY);
  // lange drücken (am Handy statt Rechtsklick): Flappy Wurstsemmel
  if (e.pointerType !== 'mouse') {
    clearTimeout(langDruck.t);
    langDruck.x = e.clientX; langDruck.y = e.clientY;
    langDruck.t = setTimeout(() => { langDruck.t = 0; flappyOeffnen(); }, 650);
  }
});
const langDruck = { t: 0, x: 0, y: 0 };
const langWeg = () => { clearTimeout(langDruck.t); langDruck.t = 0; };
el.semmel.addEventListener('pointerup', langWeg);
el.semmel.addEventListener('pointercancel', langWeg);
el.semmel.addEventListener('pointerleave', langWeg);
el.semmel.addEventListener('pointermove', (e) => { if (langDruck.t && Math.hypot(e.clientX - langDruck.x, e.clientY - langDruck.y) > 12) langWeg(); });
function tastenKlick() {
  zeitStempel();
  const r = el.semmel.getBoundingClientRect();
  klick(r.left + r.width / 2, r.top + r.height * 0.4);
}
el.semmel.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); tastenKlick(); }
});
el.semmel.addEventListener('click', (e) => e.preventDefault());
// Rechtsklick auf die Semmel: Flappy Wurstsemmel
el.semmel.addEventListener('contextmenu', (e) => { e.preventDefault(); flappyOeffnen(); });

// Leertaste klickt überall auf die Semmel, aber erst beim Loslassen (gedrückt halten zählt einmal).
// In Eingabefeldern und offenen Dialogen bleibt sie normal.
const leertaste = (e) => e.code === 'Space' || e.key === ' ';
const tastenFrei = (e) => !(e.target.closest && e.target.closest('input, textarea, select, [contenteditable], dialog[open]'));
document.addEventListener('keydown', (e) => {
  if (leertaste(e) && tastenFrei(e)) e.preventDefault();
}, true);
document.addEventListener('keyup', (e) => {
  if (!leertaste(e) || !tastenFrei(e)) return;
  e.preventDefault();
  if (aktiv && !document.querySelector('dialog[open]')) tastenKlick();
}, true);

// Gedrückt gehaltene Tasten sollen nicht im Laden dauernd kaufen
document.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter' && e.target.closest && e.target.closest('.laden')) e.preventDefault();
}, true);

document.querySelectorAll('.menge button').forEach((b) => {
  b.addEventListener('click', () => {
    S.menge = Number(b.dataset.menge);
    mengeZeichnen();
    produzentenZeichnen();
  });
});
function mengeZeichnen() {
  document.querySelectorAll('.menge button').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.menge) === S.menge)));
}

document.querySelectorAll('.tabs button[data-tab]').forEach((b) => {
  b.addEventListener('click', () => {
    el.app.dataset.tab = b.dataset.tab;
    document.querySelectorAll('.tabs button[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    reihenZeichnen();
    upsKlappen();
  });
});

const mehr = $('#btn-mehr');
function menueZu() { el.app.classList.remove('menue-offen'); mehr.setAttribute('aria-expanded', 'false'); }
mehr.addEventListener('click', (e) => {
  e.stopPropagation();
  const offen = !el.app.classList.contains('menue-offen');
  el.app.classList.toggle('menue-offen', offen);
  mehr.setAttribute('aria-expanded', String(offen));
});
document.addEventListener('click', (e) => { if (!e.target.closest('#menue')) menueZu(); });
$('#menue').addEventListener('click', (e) => { if (e.target.closest('button:not(.schalter)')) menueZu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menueZu(); });

const btnMusik = $('#btn-musik'), optMusik = $('#opt-musik'), optGeraeusche = $('#opt-geraeusche');
function tonZeichnen() {
  el.ton.setAttribute('aria-pressed', String(S.geraeusche));
  btnMusik.setAttribute('aria-pressed', String(S.musik));
  optGeraeusche.checked = S.geraeusche;
  optMusik.checked = S.musik;
}
function tonSetzen(geraeusche, musik) {
  S.geraeusche = geraeusche;
  S.musik = musik;
  tonZeichnen();
  tonEinstellen();
  speichern();
}
el.ton.addEventListener('click', () => { tonSetzen(!S.geraeusche, S.musik); Ton.verbesserung(); });
btnMusik.addEventListener('click', () => tonSetzen(S.geraeusche, !S.musik));
optGeraeusche.addEventListener('change', () => tonSetzen(optGeraeusche.checked, S.musik));
optMusik.addEventListener('change', () => tonSetzen(S.geraeusche, optMusik.checked));

document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-zu]')) d.close();
  });
});

$('.zaehler').addEventListener('click', () => {
  if (mitMaus.matches) return;
  const n = level(S.alle);
  infoText(`<b>${zahl(S.bank)}</b> hast du gerade, <b>${zahl(S.alle)}</b> je gemacht (zählt für die Bestenliste).<br>Level ${n} · ${esc(titel(n))}: noch ${kurz(Math.max(0, levelAb(n + 1) - S.alle))} bis Level ${n + 1}. Jedes Level bringt ${nf0.format(1 + bwert('level', 0) * 100)} % mehr.`);
});
$('#btn-stempel').addEventListener('click', () => { stempelkarteZeichnen(); $('#dlg-stempel').showModal(); });
$('#btn-statistik').addEventListener('click', () => { statistikZeichnen(); $('#dlg-statistik').showModal(); });
$('#btn-belag').addEventListener('click', () => { belaegePruefen(); $('#dlg-belag').showModal(); belaegeZeichnen(); spielerBelaegeLaden(); });
$('#btn-beste').addEventListener('click', () => { $('#dlg-beste').showModal(); besteListe === 'flappy' ? flappyBesteLaden() : besteLaden(); });

/* ---------- Rubbellos und Booster ---------- */
const losKosten = () => Math.floor(3 * Math.pow(1.12, S.lose || 0));
const losLeistbar = () => losKosten() >= 1 && baumFrei() >= losKosten();

// selten gewichtet ziehen, genau wie der Server mit "order by random() * selten"
function boosterZiehen() {
  let best = null, bestWert = Infinity;
  for (const b of BOOSTER) { const w = Math.random() * b.selten; if (w < bestWert) { bestWert = w; best = b.id; } }
  return best;
}
// Nur wenn der Browser selbst rechnen darf (Schummel-Schutz aus oder offline): sonst würfelt der Server
function rubbelLokal() {
  S.loseKosten = (S.loseKosten || 0) + losKosten();
  S.lose = (S.lose || 0) + 1;
  const basis = D.basis || 0, bank = S.bank, r = Math.random();
  let p;
  if (r < 0.50) { const wert = Math.max(basis * (20 + Math.random() * 100), bank * 0.03 + 50); S.bank += wert; p = { art: 'semmeln', wert }; }
  else if (r < 0.68) { const id = VORRAT[Math.floor(Math.random() * VORRAT.length)].id; S.vorrat[id] = (S.vorrat[id] || 0) + 1; p = { art: 'vorrat', id }; }
  else if (r < 0.80) { buffDazu('prod', 2, 90000, 'Rubbel-Rausch'); p = { art: 'buff', buffart: 'prod', mal: 2, sek: 90 }; }
  else if (r < 0.88) { buffDazu('klick', 5, 60000, 'Rubbel-Klickrausch'); p = { art: 'buff', buffart: 'klick', mal: 5, sek: 60 }; }
  else if (r < 0.97) {
    const id = boosterZiehen();
    if (!(S.booster[id] >= 1)) { S.booster[id] = 1; p = { art: 'booster', id }; }
    else { const wert = Math.max(basis * 300, bank * 0.1 + 1000); S.bank += wert; S.booster[id] = (S.booster[id] || 0) + 1; p = { art: 'booster_doppelt', id, wert }; }
  } else { const wert = basis * 1800 + bank * 0.5 + 5000; S.bank += wert; p = { art: 'jackpot', wert }; }
  S.losLetzte = p;
  berechnen();
  return p;
}
async function forceSync() {
  for (let i = 0; i < 25 && abgleichLaeuft; i++) await new Promise((r) => setTimeout(r, 100));
  await abgleich();
}
async function losZiehenAktion() {
  if (!losLeistbar()) return null;
  if (serverRechnet()) {
    gOp({ t: 'rubbel' });
    const vorher = S.lose || 0;
    await forceSync();
    return (S.lose || 0) > vorher ? S.losLetzte : null;
  }
  const p = rubbelLokal();
  speichern();
  return p;
}
function losText(p) {
  if (!p) return '';
  if (p.art === 'semmeln') return `+${kurz(p.wert)} Wurstsemmeln`;
  if (p.art === 'jackpot') return `🎉 Jackpot! +${kurz(p.wert)} Wurstsemmeln`;
  if (p.art === 'buff') return p.buffart === 'klick' ? `Klick ×${p.mal} für ${p.sek} s` : `Wurstsemmeln ×${p.mal} für ${p.sek} s`;
  if (p.art === 'vorrat') return `Vorrat: ${VORRAT_ID[p.id] ? VORRAT_ID[p.id].name : p.id}`;
  if (p.art === 'booster') return `Neuer Booster: ${BOOSTER_ID[p.id] ? BOOSTER_ID[p.id].name : p.id}`;
  if (p.art === 'booster_doppelt') return `Schon im Besitz – dafür +${kurz(p.wert)} Wurstsemmeln`;
  return '';
}
function rubbelResetKarte() {
  $('#los-gewinn').hidden = true;
  $('#los-deckel').hidden = false;
  $('#los-feld').classList.remove('auf', 'rubbelt');
}
function rubbelZeichnen() {
  const k = losKosten();
  setText($('#los-stand'), `Ein Los kostet ${nf0.format(k)} Stammkunden. Frei: ${nf0.format(Math.floor(baumFrei()))}. Schon gezogen: ${nf0.format(S.lose || 0)}.`);
  const btn = $('#btn-los-kaufen');
  btn.disabled = losLaeuft || !losLeistbar();
  btn.textContent = `Los kaufen (${nf0.format(k)} Stammkunden)`;
}
let losLaeuft = false;
async function losKaufenReveal() {
  if (losLaeuft || !losLeistbar()) { rubbelZeichnen(); return; }
  losLaeuft = true;
  const feld = $('#los-feld'), deckel = $('#los-deckel'), gewinn = $('#los-gewinn');
  gewinn.hidden = true; deckel.hidden = false; feld.classList.remove('auf'); feld.classList.add('rubbelt');
  rubbelZeichnen();
  try {
    const p = await losZiehenAktion();
    feld.classList.remove('rubbelt');
    if (!p) return;
    deckel.hidden = true;
    gewinn.hidden = false;
    gewinn.textContent = losText(p);
    gewinn.className = 'los-gewinn art-' + p.art;
    feld.classList.add('auf');
  } finally {
    losLaeuft = false;
    rubbelZeichnen();
  }
}
function ausruestenToggle(id) {
  if (!(S.booster[id] >= 1)) return;
  const a = S.ausgeruestet || [];
  let next;
  if (a.includes(id)) next = a.filter((x) => x !== id);
  else if (a.length >= BOOSTER_SLOTS) return;
  else next = [...a, id];
  S.ausgeruestet = next;
  if (serverRechnet()) gOp({ t: 'ausruesten', ids: next });
  berechnen();
  speichern();
  inventarZeichnen();
  allesZeichnen();
}
function vorratEinsetzen(id) {
  if (!(S.vorrat[id] >= 1)) return;
  const v = VORRAT_ID[id];
  if (!v) return;
  S.vorrat[id] -= 1;
  if (serverRechnet()) gOp({ t: 'vorratEin', id });
  buffDazu(v.art, v.mal, v.sek * 1000, v.name);
  speichern();
  inventarZeichnen();
}
function inventarZeichnen() {
  const samm = $('#inv-sammlung'), vorr = $('#inv-vorrat');
  const haben = BOOSTER.filter((b) => (S.booster[b.id] || 0) >= 1).length;
  setText($('#inv-sammlung-zahl'), `${haben}/${BOOSTER.length}`);
  setText($('#inv-slots'), `Getragen: ${(S.ausgeruestet || []).length} von ${BOOSTER_SLOTS}. Antippen zum Tragen oder Ablegen.`);
  samm.textContent = '';
  for (const b of BOOSTER) {
    const hat = (S.booster[b.id] || 0) >= 1, an = (S.ausgeruestet || []).includes(b.id), anz = S.booster[b.id] || 0;
    const el = document.createElement(hat ? 'button' : 'div');
    el.className = 'inv-karte' + (hat ? ' hat' : ' leer') + (an ? ' an' : '') + (b.selten >= 3 ? ' selten' : '');
    el.innerHTML = `<span class="inv-icon">${iconSvg(b.icon)}</span><b></b><span class="inv-text"></span><span class="inv-status"></span>`;
    el.querySelector('b').textContent = hat ? b.name : '???';
    el.querySelector('.inv-text').textContent = hat ? b.text : 'Noch nicht gewonnen.';
    el.querySelector('.inv-status').textContent = !hat ? '' : an ? 'getragen' : anz > 1 ? `×${anz}` : '';
    if (hat) { el.type = 'button'; el.addEventListener('click', () => ausruestenToggle(b.id)); }
    samm.append(el);
  }
  vorr.textContent = '';
  for (const v of VORRAT) {
    const anz = S.vorrat[v.id] || 0;
    const el = document.createElement('div');
    el.className = 'inv-karte vorrat' + (anz >= 1 ? ' hat' : ' leer');
    el.innerHTML = `<span class="inv-icon">${iconSvg(v.icon)}</span><b></b><span class="inv-text"></span>`;
    el.querySelector('b').textContent = `${v.name}${anz > 1 ? ' ×' + anz : ''}`;
    el.querySelector('.inv-text').textContent = v.text;
    if (anz >= 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aktion-knopf klein-breit';
      btn.textContent = 'Einsetzen';
      btn.addEventListener('click', () => vorratEinsetzen(v.id));
      el.append(btn);
    } else {
      const s = document.createElement('span');
      s.className = 'inv-status';
      s.textContent = 'keiner';
      el.append(s);
    }
    vorr.append(el);
  }
}
$('#btn-rubbel').addEventListener('click', () => { rubbelResetKarte(); rubbelZeichnen(); $('#dlg-rubbel').showModal(); });
$('#btn-inventar').addEventListener('click', () => { inventarZeichnen(); $('#dlg-inventar').showModal(); });
$('#btn-los-kaufen').addEventListener('click', () => losKaufenReveal());
$('#los-feld').addEventListener('click', () => losKaufenReveal());
$('#los-feld').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); losKaufenReveal(); } });

// Bestenliste: Wurstsemmeln oder Flappy Wurstsemmel
let besteListe = 'semmeln';
document.querySelectorAll('.beste-tabs button').forEach((b) => b.addEventListener('click', () => {
  besteListe = b.dataset.liste;
  document.querySelectorAll('.beste-tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  $('#semmel-wrap').hidden = besteListe !== 'semmeln';
  $('#flappy-wrap').hidden = besteListe !== 'flappy';
  if (besteListe === 'flappy') flappyBesteLaden(); else besteLaden();
}));
async function flappyBesteLaden() {
  const status = $('#beste-status'), tb = $('#flappy-beste');
  status.textContent = 'Wird geladen …';
  try {
    const r = await lb('flappy_oeffentlich?select=name,punkte&order=punkte.desc,zeit.asc&limit=50');
    if (!r.ok) throw new Error(r.status);
    const liste = await r.json();
    tb.textContent = '';
    liste.forEach((z, i) => {
      const tr = document.createElement('tr');
      if (z.name === S.spieler.name) tr.className = 'ich';
      tr.innerHTML = '<td></td><td><span class="wer"></span></td><td class="zahl"></td>';
      tr.children[0].textContent = i + 1;
      tr.children[1].firstChild.textContent = z.name;
      tr.children[2].textContent = nf0.format(z.punkte);
      tb.append(tr);
    });
    status.textContent = liste.length
      ? 'Wie viele Würstel jemand bei Flappy Wurstsemmel geschafft hat. Rechtsklick auf die Semmel, am Handy lange drücken.'
      : 'Noch niemand drin. Rechtsklick auf die Semmel (am Handy lange drücken) und los.';
  } catch (e) { status.textContent = 'Die Flappy-Bestenliste ist gerade nicht erreichbar.'; }
}

function nameDialog() {
  $('#feld-name').value = S.spieler.name;
  $('#feld-marke').value = '';
  $('#name-meldung').textContent = '';
  // in der Gruppe heißt nur man selbst anders, der Stand behält den Gruppennamen
  $('#name-titel').textContent = inGruppe() ? 'Wie heißt du?' : 'Wie heißt dein Semmelstand?';
  eigeneZeichnen();
  $('#dlg-name').showModal();
  $('#feld-name').select();
  if (!lokal) eigeneSchilderTun(null).catch(() => {});
}
$('#btn-name').addEventListener('click', nameDialog);

// Eigene Schilder: dazugeben und wegnehmen geht sofort, ohne Speichern
let eigeneSchilder = [];
function eigeneZeichnen() {
  const box = $('#eigene-schilder');
  box.textContent = '';
  schilder(box, eigeneSchilder.map((m) => ({ ...m, a: false })), true);
  box.hidden = !eigeneSchilder.length;
  $('#btn-marke-dazu').disabled = eigeneSchilder.length >= 5;
}
async function eigeneSchilderTun(neu, nochmal = true) {
  const r = await rpc('marken_eigene', { p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_neu: neu, p_weg: null }).then(antwort);
  // der Server kennt das Gerät noch nicht: einmal abgleichen, dann noch einmal
  if (r.was === 'unbekannt' && nochmal && G) { await abgleich(); return eigeneSchilderTun(neu, false); }
  eigeneSchilder = r.marken || [];
  eigeneZeichnen();
  return r.was;
}
async function schildDazu() {
  const feld = $('#feld-marke'), t = feld.value.trim().replace(/\s+/g, ' ');
  const hinweis = $('#name-meldung');
  if (!t) { feld.focus(); return; }
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._!?&+,:;()'"/#*~-]{1,200}$/.test(t) || /admin|moderat|offiziell/i.test(t)) {
    hinweis.textContent = 'Ein Schild darf Buchstaben, Ziffern und die üblichen Satzzeichen haben, aber nicht „Admin“.';
    return;
  }
  if (lokal) { hinweis.textContent = 'Schilder gehen gerade nicht.'; return; }
  hinweis.textContent = '';
  try {
    const was = await eigeneSchilderTun(t);
    if (was === 'ok') feld.value = '';
    hinweis.textContent = { voll: 'Du hast schon 5 Schilder. Nimm zuerst eins weg.', doppelt: 'Das Schild hast du schon.', ungueltig: 'Das Schild geht so nicht.', gesperrt: 'Du bist gesperrt.' }[was] || '';
  } catch (e) { hinweis.textContent = 'Hat nicht geklappt. Prüf die Internetverbindung.'; }
}
$('#btn-marke-dazu').addEventListener('click', schildDazu);
$('#feld-marke').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); schildDazu(); } });
$('#btn-name2').addEventListener('click', () => { $('#dlg-beste').close(); nameDialog(); });
$('#btn-name-zufall').addEventListener('click', () => { $('#feld-name').value = zufallsName(); $('#feld-name').focus(); });
$('#form-name').addEventListener('submit', (e) => {
  const n = $('#feld-name').value.trim().replace(/\s+/g, ' ');
  if (!nameOk(n)) {
    e.preventDefault();
    $('#name-meldung').textContent = 'Erlaubt sind 2 bis 24 Buchstaben, Ziffern, Leerzeichen, Punkte und Bindestriche.';
    return;
  }
  S.spieler.name = n;
  if (n.toLowerCase() === 'heisenberg') setTimeout(heisenberg, 300);
  gruppeZeichnen();
  speichern();
  // der neue Name steht gleich in der Bestenliste
  if (!lokal) abgleich();
});

const optMeldung = $('#optionen-meldung');
const loeschen = $('#btn-loeschen');
function optionenOeffnen() {
  optMeldung.textContent = '';
  $('#sync-meldung').textContent = '';
  gruppeMeldung.textContent = lokal ? 'Gruppen und Gerätewechsel gehen gerade nicht.' : '';
  syncCodeZeichnen();
  tonZeichnen();
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  $('#mitglieder')._k = null;
  kontoMeldung.textContent = '';
  kontoZeichnen();
  fruehereZeichnen();
  // in der App oder schon vom Home-Bildschirm gestartet: kein Hinweis aufs Installieren
  $('#app-bereich').hidden = /WurstsemmelApp/.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('#dlg-optionen').showModal();
  gruppeTeilZeichnen();
}
$('#btn-optionen').addEventListener('click', optionenOeffnen);
$('#btn-gruppe-gruenden').addEventListener('click', gruppeGruenden);
$('#feld-gruppe-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') gruppeGruenden(); });
$('#btn-gruppe-beitreten').addEventListener('click', gruppeBeitreten);
$('#feld-gruppe-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') gruppeBeitreten(); });
document.querySelectorAll('[data-einzahlen]').forEach((k) => k.addEventListener('click', () => {
  // „Alles“ will zweimal gedrückt werden
  if (k.dataset.einzahlen === '1' && !k.classList.contains('scharf')) {
    k.classList.add('scharf'); k.textContent = 'Wirklich alles?';
    setTimeout(() => { k.classList.remove('scharf'); k.textContent = 'Alles'; }, 4000);
    return;
  }
  k.classList.remove('scharf'); if (k.dataset.einzahlen === '1') k.textContent = 'Alles';
  gruppeEinzahlen(Number(k.dataset.einzahlen));
}));
$('#btn-gruppe-kopieren').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(syncAnzeige(G.code)); gruppeMeldung.textContent = 'Code kopiert.'; }
  catch (e) { gruppeMeldung.textContent = 'Kopieren geht hier nicht. Schreib den Code ab.'; }
});
const verlassenKnopf = $('#btn-gruppe-verlassen');
verlassenKnopf.addEventListener('click', () => {
  if (!verlassenKnopf.classList.contains('scharf')) {
    verlassenKnopf.classList.add('scharf');
    verlassenKnopf.textContent = 'Wirklich verlassen?';
    setTimeout(() => { verlassenKnopf.classList.remove('scharf'); verlassenKnopf.textContent = 'Gruppe verlassen'; }, 4000);
    return;
  }
  verlassenKnopf.classList.remove('scharf');
  verlassenKnopf.textContent = 'Gruppe verlassen';
  gruppeVerlassen(true);
  gruppeTeilZeichnen();
  gruppeMeldung.textContent = 'Du spielst wieder deinen eigenen Semmelstand.';
});
$('#btn-sync-kopieren').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(syncAnzeige(S.syncCode)); $('#sync-meldung').textContent = 'Code kopiert.'; }
  catch (e) { $('#sync-meldung').textContent = 'Kopieren geht hier nicht. Schreib den Code ab.'; }
});
$('#btn-sync-verbinden').addEventListener('click', geraetVerbinden);
$('#feld-sync').addEventListener('keydown', (e) => { if (e.key === 'Enter') geraetVerbinden(); });
loeschen.addEventListener('click', () => {
  if (!loeschen.classList.contains('scharf')) {
    loeschen.classList.add('scharf');
    loeschen.textContent = 'Wirklich alles löschen?';
    optMeldung.textContent = 'Noch einmal drücken, dann ist alles weg, auch die Stempel.';
    return;
  }
  gOp({ t: 'loeschen' });
  S = Object.assign(neuerStand(), persoenlich(S));
  zuletzt = Date.now();
  allesNeu();
  speichern();
  abgleich();
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  optMeldung.textContent = 'Alles gelöscht. Frisch aufgesperrt.';
  tickerWechseln(true);
});

el.neu.addEventListener('click', () => {
  const plus = neueStammkunden();
  $('#neu-text').textContent = `Dafür kommen ${nf0.format(plus)} ${plus === 1 ? 'neuer Stammkunde' : 'neue Stammkunden'} dazu. Jeder bringt dauerhaft ${nf1.format(2 + bwert('stammwert', 0) * 100)} % mehr Wurstsemmeln, und am Stammtisch kannst du sie für Verbesserungen einsetzen, die für immer bleiben. Zusammen hättest du dann ${nf0.format(S.stamm + plus)}.`;
  $('#dlg-neu').showModal();
});
$('#btn-neu-ja').addEventListener('click', () => { $('#dlg-neu').close(); neuAufsperren(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { speichern(); abgleich(true); goldPause(); } else { schritt(); zuletztAbgleich = 0; goldWeiter(); goldGesehen = Date.now(); }
});
addEventListener('pagehide', () => { speichern(); goldPause(); });
// Safari holt Seiten aus dem Zwischenspeicher zurück, ohne sie neu zu laden
addEventListener('pageshow', (e) => { if (e.persisted) { goldWeiter(); goldGesehen = Date.now(); } });

// Bildnachweise
const nw = $('#nachweise');
for (const b of window.BILDNACHWEISE || []) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = b.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = b.titel;
  li.append(`${b.wofuer}: `, a, `, ${b.urheber}, ${b.lizenz}`);
  nw.append(li);
}

/* ================= Start ================= */

function allesNeu() {
  zeilen.forEach((z) => { z.zustand = ''; });
  upsSchluessel = '';
  el.buffs._k = null;
  mengeZeichnen();
  tonZeichnen();
  tonEinstellen();
  gruppeZeichnen();
  allesZeichnen();
  levelZuletzt = 0;
  levelZeichnen();
  buffsZeichnen();
  neuZeichnen();
  rateZeichnen();
}

// Falls die 3D-Semmel gar nicht startet (Skript fehlt, sehr alter Browser): nach ein paar Sekunden das Bild zeigen
setTimeout(() => {
  const i = el.semmel.querySelector('img');
  if (!el.semmel.classList.contains('drei-d') && !i.getAttribute('src')) i.src = i.dataset.src;
}, 5000);
laden();
gruppeLaden();
window.SemmelBelag = S.skin;
if (EIGEN_ID.test(S.skin)) eigenWaehlen(S.skin.slice(2), true);
produzentenBauen();
reihenBauen();
allesNeu();

// Zeit seit dem letzten Speichern voll nachrechnen, auch wenn der Tab nur kurz zu war
const weg = Date.now() - S.gespeichert;
zuletzt = Date.now();
if (!G && weg > 1000 && D.basis > 0) {
  const menge = D.basis * (weg / 1000);
  verdienen(menge);
  if (weg > 60000) {
    $('#zurueck-text').textContent = zufall(T.zurueck).replace('{zeit}', dauerNom(weg)).replace('{n}', mitWort(menge));
    $('#dlg-zurueck').showModal();
  } else if (weg > 5000) {
    meldung(`<b>Während du weg warst:</b> +${kurzAb(menge)} ${semmelWort(menge)}.`);
  }
}
speichern();
if (kanal) kanal.postMessage({ typ: 'da', tab: tabId });
tickerWechseln(true);
stempelPruefen();
zaehlerZeichnen();
document.title = `Wurstsemmeln: ${kurzAb(S.bank)}`;
if (!G && !lokal) G = neueSitzung(S.syncCode, true);
abgleich();

// Für Tests
/* ================= Gurkerl-Automat ================= */

// Der Server würfelt (Op „wette“); ohne Server oder mit ausgeschaltetem Schummel-Schutz würfelt der Browser genauso.
// Gewinne gehen nur in die Kassa, nicht in „alle“: Level, Stammkunden und Bestenliste bleiben unberührt.
const AUTOMAT_PLAN = [['sieben', 50, 0.005], ['wurst', 10, 0.02], ['gurkerl', 5, 0.04], ['zwei', 2, 0.15]];
const WALZEN_BILDER = ['sieben', 'extrawurst', 'gurkerl', 'senf', 'kaese', 'pfefferoni'];
const automat = { teil: 0.1, laeuft: false, start: 0, versteckt: 0, takt: 0, warte: 0, offen: [] };
const automatEl = $('#btn-automat'), walzen = [...document.querySelectorAll('#walzen .walze')];
const walzenBild = (s) => (s === 'sieben' ? '<span class="sieben">7</span>' : `<span class="sym sym-${s}">${iconSvg(s)}</span>`);
document.querySelectorAll('.plan-sym[data-sym]').forEach((e) => { e.innerHTML = walzenBild(e.dataset.sym).repeat(3); });
walzen.forEach((w, i) => { w.innerHTML = walzenBild(['gurkerl', 'sieben', 'extrawurst'][i]); });
function automatKnopf() {
  // wird schon beim Start aufgerufen, bevor dieser Teil gelaufen ist: daher das Element hier suchen
  const k = document.getElementById('btn-automat'), zeigen = S.alle >= 10000 && !(G && !G.allein);
  if (k.hidden === zeigen) k.hidden = !zeigen;
}
const automatEinsatz = () => Math.floor(S.bank * automat.teil);
function automatZeichnen() {
  const e = automatEinsatz();
  setText($('#einsatz-text'), e >= 1 ? `Einsatz: ${zahl(e)} Wurstsemmeln` : 'Zu wenig in der Kassa.');
  const knopf = $('#btn-drehen');
  if (knopf.disabled !== (automat.laeuft || e < 1)) knopf.disabled = automat.laeuft || e < 1;
}
function automatWuerfeln() {
  let r = Math.random();
  for (const [k, mal, p] of AUTOMAT_PLAN) { if (r < p) return { k, mal }; r -= p; }
  return { k: 'nix', mal: 0 };
}
// Was auf den Walzen steht, passend zum Ergebnis
function walzenFuer(k) {
  const zufallOhne = (...ohne) => zufall(WALZEN_BILDER.filter((x) => !ohne.includes(x)));
  if (k === 'sieben') return ['sieben', 'sieben', 'sieben'];
  if (k === 'wurst') return ['extrawurst', 'extrawurst', 'extrawurst'];
  if (k === 'gurkerl') return ['gurkerl', 'gurkerl', 'gurkerl'];
  if (k === 'zwei') {
    const a = zufall(WALZEN_BILDER), b = zufallOhne(a), r = [a, a, b];
    const i = Math.floor(Math.random() * 3);
    [r[i], r[2]] = [r[2], r[i]];
    return r;
  }
  const a = zufall(WALZEN_BILDER), b = zufallOhne(a), c = zufallOhne(a, b);
  return [a, b, c];
}
function automatDrehen() {
  const e = automatEinsatz();
  if (automat.laeuft || e < 1) return;
  automat.laeuft = true;
  automat.start = Date.now();
  S.bank -= e;
  Ton.kauf();
  setText($('#automat-ergebnis'), 'Dreht …');
  $('#automat-ergebnis').className = 'automat-ergebnis';
  walzen.forEach((w) => w.classList.add('dreht'));
  clearInterval(automat.takt);
  automat.takt = setInterval(() => walzen.forEach((w) => { if (w.classList.contains('dreht')) w.innerHTML = walzenBild(zufall(WALZEN_BILDER)); }), 80);
  if (serverRechnet()) {
    gOp({ t: 'wette', e, est: e });
    automat.offen.push(e);
    abgleich();
    // läuft gerade ein Abgleich, gleich danach noch einmal; nach 20 Sekunden aufgeben (das Ergebnis kommt dann später)
    let n = 0;
    clearInterval(automat.warte);
    automat.warte = setInterval(() => {
      if (!automat.offen.length) { clearInterval(automat.warte); return; }
      if (++n > 25) { clearInterval(automat.warte); automatStopp(null, e); return; }
      abgleich();
    }, 800);
  } else {
    const w = automatWuerfeln();
    S.gesetzt += e;
    automatErgebnis({ k: w.k, e, n: e * w.mal }, true);
  }
  automatZeichnen();
  allesZeichnen();
}
// Antwort vom Server zu einer Drehung
function automatAntwort(w, e) {
  const i = automat.offen.indexOf(e);
  const wartet = i >= 0 && automat.laeuft;
  if (i >= 0) automat.offen.splice(i, 1);
  if (w.k !== 'nein') automat.versteckt += w.n || 0;
  if (wartet) automatErgebnis({ ...w, e }, false);
  else automatZeigen({ ...w, e }, false);
}
function automatErgebnis(w, lokal) {
  // die Walzen drehen mindestens gut eine Sekunde, dann bleiben sie eine nach der anderen stehen
  const warten = Math.max(0, 1100 - (Date.now() - automat.start));
  setTimeout(() => automatStopp(w, w.e, lokal), warten);
}
function automatStopp(w, e, lokal) {
  clearInterval(automat.warte);
  const bilder = w && w.k !== 'nein' ? walzenFuer(w.k) : null;
  walzen.forEach((wz, i) => setTimeout(() => {
    wz.classList.remove('dreht');
    wz.innerHTML = bilder ? walzenBild(bilder[i]) : '<span class="sieben">?</span>';
    if (i < 2) return;
    clearInterval(automat.takt);
    automat.laeuft = false;
    if (!w) {
      setText($('#automat-ergebnis'), 'Keine Verbindung. Das Ergebnis kommt, sobald der Server wieder antwortet.');
      automatZeichnen();
      return;
    }
    automatZeigen(w, lokal);
  }, i * 260));
}
// Ergebnis zeigen und den Gewinn in die Kassa legen; ist der Automat zu, als Meldung
function automatZeigen(w, lokal) {
  const n = w.n || 0;
  if (w.k !== 'nein' && n > 0) {
    if (lokal) S.gewonnen += n;
    else automat.versteckt = Math.max(0, automat.versteckt - n);
    S.bank += n;
  }
  const texte = {
    nix: `Nichts. ${zahl(w.e)} Wurstsemmeln sind weg.`,
    zwei: `Zwei gleiche! ${zahl(n)} zurück.`,
    gurkerl: `Drei Gurkerl! ×5: ${zahl(n)} Wurstsemmeln.`,
    wurst: `Dreimal Wurst! ×10: ${zahl(n)} Wurstsemmeln.`,
    sieben: `7 7 7, Jackpot! ×50: ${zahl(n)} Wurstsemmeln.`,
    nein: 'Hat nicht geklappt. Der Einsatz ist wieder in der Kassa.',
  };
  const text = texte[w.k] || texte.nein;
  if ($('#dlg-automat').open) {
    setText($('#automat-ergebnis'), text);
    $('#automat-ergebnis').className = 'automat-ergebnis' + (n > w.e ? ' gross' : n > 0 ? ' gewinn' : '');
  } else meldung(`<b>Gurkerl-Automat:</b> ${esc(text)}`, n > 0 ? 'gold-toast' : '');
  if (w.k === 'sieben') { Ton.stempel(); meldung(`<b>Jackpot!</b> ${zahl(n)} Wurstsemmeln aus dem Automaten.`, 'gold-toast'); }
  else if (n > 0) Ton.gold();
  else if (w.k === 'nein') Ton.nein();
  automatZeichnen();
  allesZeichnen();
}
automatEl.addEventListener('click', () => { automatZeichnen(); $('#dlg-automat').showModal(); });
$('#btn-drehen').addEventListener('click', automatDrehen);
document.querySelectorAll('.einsatz-wahl button').forEach((b) => b.addEventListener('click', () => {
  automat.teil = Number(b.dataset.teil);
  document.querySelectorAll('.einsatz-wahl button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  automatZeichnen();
}));

window.Wurstsemmel = {
  get S() { return S; }, set S(v) { S = pruefen(v); allesNeu(); },
  D: () => D, zahl, kurz, allesNeu, proSekunde, klickRate, klickLokal, get G() { return G; }, abgleich, get lokal() { return lokal; },
  daten: { PRODUZENTEN, AKTIONEN, STEMPEL },
  goldJetzt: () => { naechstesGold = 0; goldPruefen(); }, semmelregen,
  goldEffekt: (r) => { goldEffekt(r, innerWidth / 2, innerHeight / 2); allesZeichnen(); },
};
})();
