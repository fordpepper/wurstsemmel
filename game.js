(() => {
'use strict';

const SPEICHER = 'wurstsemmel-clicker';
const VERSION = 1;
const $ = (s) => document.querySelector(s);
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

/* ================= Daten ================= */

const PRODUZENTEN = [
  ['lehrbub', 'Lehrbub', 15, 0.1, 'Schneidet die Semmel meistens auf der richtigen Seite auf.',
    ['Gscheites Messer', 'Lehrabschlussprüfung', 'Zweites Paar Hände', 'Handyverbot in der Arbeit', 'Meisterbrief']],
  ['oma', 'Oma Hermi', 100, 1, 'Streicht Butter drauf, ob du willst oder nicht.',
    ['Neue Lesebrille', 'Kaffee und Kuchen', 'Rheumasalbe', 'Kaffeekränzchen', 'Oma-Netzwerk']],
  ['maschine', 'Aufschnittmaschine', 1100, 8, 'Surrt den ganzen Tag. Schneidet die Extrawurst hauchdünn.',
    ['Frisch geschliffen', 'Zweite Stufe', 'Stärkerer Motor', 'Diamantklinge', 'Dauerbetrieb']],
  ['greissler', 'Greißler ums Eck', 12000, 47, 'Hat seit 1974 offen und kennt jeden beim Namen.',
    ['Neue Kühlvitrine', 'Anschreiben lassen', 'Auch am Samstag offen', 'Zweite Kassa', 'Greißler-Kette']],
  ['wuerstelstand', 'Würstelstand', 130000, 260, 'Um drei in der Früh die wichtigste Adresse der Stadt.',
    ['Neue Markise', 'Bier vom Fass', 'Rund um die Uhr offen', 'Zweiter Standplatz', 'Kultstatus']],
  ['fleischhauer', 'Fleischhauerei', 1.4e6, 1400, 'Macht die Extrawurst noch selber, nach Großvaters Rezept.',
    ['Hausgemachte Extrawurst', 'Eigene Selcherei', 'Größerer Kühlraum', 'Lehrlingsoffensive', 'Seit 1890 im Familienbesitz']],
  ['fabrik', 'Semmelfabrik Simmering', 2e7, 7800, 'Drei Schichten, ein Förderband, kein Feierabend.',
    ['Längeres Förderband', 'Nachtschicht', 'Roboterarm', 'Vierte Schicht', 'Vollautomatik']],
  ['pipeline', 'Extrawurst-Pipeline', 3.3e8, 44000, 'Direkt aus der Steiermark. Durchgehend gekühlt.',
    ['Dickere Rohre', 'Bessere Kühlung', 'Zweiter Strang', 'Druckpumpe', 'Abzweigung nach Kärnten']],
  ['express', 'Semmel-Express', 5.1e9, 260000, 'Wien–Bregenz, jeder Waggon bis oben hin voll.',
    ['Doppelstockwaggons', 'Mehr Lokführer', 'Kein Halt in Amstetten', 'Nachtzug', 'Taktfahrplan']],
  ['raumstation', 'Raumstation Leberkas I', 7.5e10, 1.6e6, 'Schwerelos belegt. Die Gurkerl schweben noch.',
    ['Andockstation', 'Zweites Modul', 'Gurkerl mit Schwerkraft', 'Mondbasis', 'Bäckerei im Orbit']],
  ['zeitmaschine', 'Zeitmaschine', 1e12, 1e7, 'Holt Wurstsemmeln von vorgestern. Die sind eh noch gut.',
    ['Zeitreise-Lizenz', 'Vorgestern nachbestellen', 'Paradoxversicherung', 'Zeitschleife', 'Ewige Jause']],
  ['universum', 'Paralleluniversum', 1.4e13, 6.5e7, 'Dort ist alles eine Wurstsemmel. Auch du.',
    ['Portalwartung', 'Spiegelsemmeln', 'Zweites Portal', 'Zustellung ins Multiversum', 'Alles ist Semmel']],
].map(([id, name, kosten, rate, text, ups], i) => ({ id, name, kosten, rate, text, ups, i }));

const STUFEN = [[1, 10], [10, 50], [25, 500], [50, 50000], [100, 5e6]];

const AKTIONEN = [];
PRODUZENTEN.forEach((p) => p.ups.forEach((name, t) => AKTIONEN.push({
  id: p.id + '-' + t, name, kosten: p.kosten * STUFEN[t][1], art: 'prod', p: p.i,
  wirkung: `${p.name} schafft doppelt so viel.`,
  frei: (s) => s.owned[p.i] >= STUFEN[t][0],
})));

AKTIONEN.push(
  { id: 'messer', name: 'Schärferes Messer', kosten: 100, art: 'klick', mal: 2,
    wirkung: 'Jeder Klick bringt doppelt so viel.', frei: (s) => s.klicks >= 15 },
  { id: 'gurkerl', name: 'Gurkerl dazu', kosten: 600, art: 'klick', mal: 2, belag: 'gurkerl',
    wirkung: 'Jeder Klick bringt doppelt so viel.', frei: (s) => s.klicks >= 60 || s.lauf >= 400 },
  { id: 'senf', name: 'Süßer Senf', kosten: 9000, art: 'klick', mal: 2, belag: 'senf',
    wirkung: 'Jeder Klick bringt doppelt so viel.', frei: (s) => s.lauf >= 4000 },
  { id: 'pfefferoni', name: 'Pfefferoni', kosten: 150000, art: 'klick', anteil: 0.01, belag: 'pfefferoni',
    wirkung: 'Jeder Klick bringt zusätzlich 1 % deiner Semmeln pro Sekunde.', frei: (s) => s.lauf >= 60000 },
  { id: 'kren', name: 'Frischer Kren', kosten: 2e7, art: 'klick', anteil: 0.01, belag: 'kren',
    wirkung: 'Jeder Klick bringt noch einmal 1 % deiner Semmeln pro Sekunde.', frei: (s) => s.lauf >= 8e6 },
  { id: 'kaese', name: 'Emmentaler', kosten: 3e9, art: 'klick', anteil: 0.01, belag: 'kaese',
    wirkung: 'Jeder Klick bringt noch einmal 1 % deiner Semmeln pro Sekunde.', frei: (s) => s.lauf >= 1e9 },
  { id: 'zwiebel', name: 'Zwiebelringe', kosten: 5e11, art: 'klick', anteil: 0.01, belag: 'zwiebel',
    wirkung: 'Jeder Klick bringt noch einmal 1 % deiner Semmeln pro Sekunde.', frei: (s) => s.lauf >= 2e11 },

  { id: 'sackerl', name: 'Papiersackerl', kosten: 50000, art: 'alle', mal: 1.1,
    wirkung: 'Alles läuft um 10 % schneller.', frei: (s) => s.lauf >= 20000 },
  { id: 'stammtisch', name: 'Stammtisch am Freitag', kosten: 5e6, art: 'alle', mal: 1.1,
    wirkung: 'Alles läuft um 10 % schneller.', frei: (s) => s.lauf >= 2e6 },
  { id: 'radio', name: 'Werbung im Radio', kosten: 5e8, art: 'alle', mal: 1.15,
    wirkung: 'Alles läuft um 15 % schneller.', frei: (s) => s.lauf >= 2e8 },
  { id: 'filialen', name: 'Filialen in ganz Österreich', kosten: 5e10, art: 'alle', mal: 1.2,
    wirkung: 'Alles läuft um 20 % schneller.', frei: (s) => s.lauf >= 2e10 },
  { id: 'bayern', name: 'Export nach Bayern', kosten: 5e12, art: 'alle', mal: 1.25,
    wirkung: 'Alles läuft um 25 % schneller. Die sagen auch Semmel.', frei: (s) => s.lauf >= 2e12 },
  { id: 'kulturerbe', name: 'Immaterielles Kulturerbe', kosten: 5e14, art: 'alle', mal: 1.3,
    wirkung: 'Alles läuft um 30 % schneller.', frei: (s) => s.lauf >= 2e14 },

  { id: 'glas', name: 'Gurkerlglas', kosten: 777777, art: 'gold', oefter: 0.75,
    wirkung: 'Goldene Gurkerl kommen öfter vorbei.', frei: (s) => s.gold >= 3 },
  { id: 'fass', name: 'Gurkerlfass', kosten: 7.77e9, art: 'gold', laenger: 1.5,
    wirkung: 'Was ein Goldenes Gurkerl auslöst, hält länger.', frei: (s) => s.gold >= 12 },
);
const AKTION = Object.fromEntries(AKTIONEN.map((a) => [a.id, a]));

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
  ['finger', 'Finger', '100 Mal auf die Semmel geklickt.', (s) => s.klicks >= 100],
  ['sehne', 'Sehnen­scheide', '1.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 1000],
  ['weltmeister', 'Klick-WM', '10.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 10000],
  ['zehn', '10/s', '10 Wurstsemmeln pro Sekunde.', () => D.basis >= 10],
  ['tausendps', '1.000/s', '1.000 Wurstsemmeln pro Sekunde.', () => D.basis >= 1000],
  ['millionps', '1 Mio./s', 'Eine Million Wurstsemmeln pro Sekunde.', () => D.basis >= 1e6],
  ['sortiment', 'Alles da', 'Von jedem Personal und Betrieb mindestens einen.', (s) => s.owned.every((n) => n > 0)],
  ['gross', 'Groß­betrieb', '100 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 100],
  ['konzern', 'Konzern', '500 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 500],
  ['glueck', 'Glück', 'Das erste Goldene Gurkerl erwischt.', (s) => s.gold >= 1],
  ['jaeger', 'Gurkerl­jäger', '25 Goldene Gurkerl erwischt.', (s) => s.gold >= 25],
  ['zehnakt', '10 Aktionen', '10 Aktionen gekauft.', (s) => s.ups.length >= 10],
  ['vierzigakt', '40 Aktionen', '40 Aktionen gekauft.', (s) => s.ups.length >= 40],
  ['neu', 'Neu offen', 'Das Geschäft einmal neu aufgesperrt.', (s) => s.neu >= 1],
].map(([id, kurz, text, pruef]) => ({ id, kurz, text, pruef }));

const SPRUECHE = [
  [null, 'Is die Extrawurst eh frisch?'],
  [null, 'A Wurstsemmel, bitte. Na, doch zwa.'],
  [null, 'Früher hat die Semmel an Schilling kost.'],
  [null, 'Darf’s a bissl mehr sein? Immer.'],
  [null, 'Ich hab’s eilig, ich nimm nur schnell a Wurstsemmel.'],
  [null, 'Ohne Senf. Na gut, mit Senf.'],
  [null, 'Wer hat die letzte Semmel g’nommen?'],
  [null, 'Kann i a Sackerl haben?'],
  [null, 'Leberkässemmel? Na, i bin wegen der Wurstsemmel da.'],
  [null, 'Zahlen bitte. Mit Karte geht’s eh, oder?'],
  [null, 'Die Semmel muss krachen, sonst is ka Semmel.'],
  [null, 'Mei Doktor sagt, i soll weniger Wurst essen. I iss eh mehr Semmel.'],
  [null, 'Schmeckt wie immer. Nur irgendwie mehr.'],
  [null, 'Halbe Extrawurst, halbe Semmel? Na, so geht des net.'],
  [(s) => s.owned[0] > 0, 'Der Lehrbub schneidet scho wieder schief.'],
  [(s) => s.owned[1] > 0, 'Die Oma macht die besten. Sag’s aber net weiter.'],
  [(s) => s.owned[2] > 0, 'Hörst, die Maschine surrt bis zu mir heraus.'],
  [(s) => s.owned[3] > 0, 'Beim Greißler ums Eck kriegst die jetzt a scho.'],
  [(s) => s.owned[4] > 0, 'Um drei in der Früh am Würstelstand: a Wurstsemmel und a Seiterl.'],
  [(s) => s.owned[5] > 0, 'Die Extrawurst is hausgemacht, des schmeckt ma.'],
  [(s) => s.owned[6] > 0, 'Mei Nachbar sagt, in Simmering gibt’s jetzt a Fabrik nur für Wurstsemmeln.'],
  [(s) => s.owned[7] > 0, 'Angeblich kommt die Extrawurst jetzt durch a Rohr.'],
  [(s) => s.owned[8] > 0, 'Im Zug nach Salzburg riecht’s nur mehr nach Wurstsemmel.'],
  [(s) => s.owned[9] > 0, 'Mei Bua will Astronaut werden. Wegen der Semmeln.'],
  [(s) => s.owned[10] > 0, 'Die von morgen schmecken besser als die von heut.'],
  [(s) => s.owned[11] > 0, 'I hab grad mi selber in der Schlange troffen.'],
  [() => D.basis >= 100, 'Heast, die Schlange geht bis zur U-Bahn.'],
  [() => D.basis >= 1e5, 'Die ganze Stadt riecht nach Extrawurst. Herrlich.'],
  [(s) => s.ups.includes('gurkerl'), 'Mit Gurkerl? Na sicher mit Gurkerl.'],
  [(s) => s.ups.includes('pfefferoni'), 'Pfefferoni drauf? Du bist a Wilder.'],
  [(s) => s.gold > 0, 'I hab grad a goldenes Gurkerl g’sehn. Ehrlich!'],
  [(s) => s.neu > 0, 'I war scho da, wie’s nur an Lehrbuben g’habt habt’s.'],
];

/* ================= Zustand ================= */

const neuerStand = () => ({
  v: VERSION,
  bank: 0, lauf: 0, alle: 0,
  klicks: 0, klickSemmeln: 0,
  owned: PRODUZENTEN.map(() => 0),
  ups: [], stempel: [],
  stamm: 0, gold: 0, neu: 0,
  beginn: Date.now(), laufBeginn: Date.now(),
  gespeichert: Date.now(),
  ton: true, menge: 1,
  buffs: [],
});

let S = neuerStand();
let D = {};

function laden() {
  try {
    const roh = localStorage.getItem(SPEICHER);
    if (roh) S = pruefen(JSON.parse(roh));
  } catch (e) { S = neuerStand(); }
}

function pruefen(o) {
  const n = neuerStand();
  if (!o || typeof o !== 'object') throw new Error('kein Spielstand');
  for (const k of Object.keys(n)) if (k in o) n[k] = o[k];
  const zahl = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0);
  ['bank', 'lauf', 'alle', 'klicks', 'klickSemmeln', 'stamm', 'gold', 'neu'].forEach((k) => { n[k] = zahl(n[k]); });
  n.owned = PRODUZENTEN.map((_, i) => Math.floor(zahl(Array.isArray(o.owned) ? o.owned[i] : 0)));
  n.ups = Array.isArray(n.ups) ? n.ups.filter((id) => AKTION[id]) : [];
  n.stempel = Array.isArray(n.stempel) ? n.stempel.filter((id) => STEMPEL.some((x) => x.id === id)) : [];
  n.buffs = Array.isArray(n.buffs) ? n.buffs.filter((b) => b && b.bis > Date.now()) : [];
  n.menge = [1, 10, 100].includes(n.menge) ? n.menge : 1;
  n.ton = n.ton !== false;
  return n;
}

function speichern() {
  S.gespeichert = Date.now();
  try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt */ }
}

function berechnen() {
  const prod = PRODUZENTEN.map(() => 1);
  let klickMal = 1, anteil = 0, alle = 1, oefter = 1, laenger = 1;
  for (const id of S.ups) {
    const a = AKTION[id];
    if (a.art === 'prod') prod[a.p] *= 2;
    else if (a.art === 'klick') { if (a.mal) klickMal *= a.mal; if (a.anteil) anteil += a.anteil; }
    else if (a.art === 'alle') alle *= a.mal;
    else if (a.art === 'gold') { if (a.oefter) oefter *= a.oefter; if (a.laenger) laenger *= a.laenger; }
  }
  const bonus = (1 + 0.01 * S.stempel.length) * (1 + 0.02 * S.stamm);
  alle *= bonus;
  D = {
    prod, klickMal, anteil, alle, bonus, oefter, laenger,
    proStueck: PRODUZENTEN.map((p) => p.rate * prod[p.i] * alle),
  };
  D.basis = PRODUZENTEN.reduce((a, p) => a + S.owned[p.i] * D.proStueck[p.i], 0);
}

function buffMal(art) {
  const jetzt = Date.now();
  let m = 1;
  for (const b of S.buffs) if (b.art === art && b.bis > jetzt) m *= b.mal;
  return m;
}
const proSekunde = () => D.basis * buffMal('prod');
const klickWert = () => (D.klickMal * D.bonus + D.anteil * proSekunde()) * buffMal('klick');

function verdienen(n) {
  S.bank += n; S.lauf += n; S.alle += n;
}

const preis = (p, k) => {
  const r = 1.15;
  return Math.ceil(p.kosten * Math.pow(r, S.owned[p.i]) * (Math.pow(r, k) - 1) / (r - 1));
};

/* ================= Zahlen ================= */

const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const LANG = ['Millionen', 'Milliarden', 'Billionen', 'Billiarden', 'Trillionen', 'Trilliarden',
  'Quadrillionen', 'Quadrilliarden', 'Quintillionen', 'Quintilliarden', 'Sextillionen', 'Sextilliarden'];
const KURZ = ['Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadr.', 'Qd.', 'Quint.', 'Qid.', 'Sext.', 'Sxd.'];

function stufe(n) {
  let e = Math.floor(Math.log10(n) / 3) - 2;
  let v = n / Math.pow(10, (e + 2) * 3);
  if (v >= 999.9995) { e++; v /= 1000; }
  return [e, v];
}
// Ganze Wörter, für den großen Zähler
function zahl(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1e6) return nf0.format(Math.floor(n));
  const [e, v] = stufe(n);
  if (e >= LANG.length) return n.toExponential(3).replace('.', ',');
  return nf3.format(Math.floor(v * 1000) / 1000) + ' ' + LANG[e];
}
// Kurz, für Preise und kleine Anzeigen
function kurz(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1e6) return nf0.format(Math.ceil(n));
  const [e, v] = stufe(n);
  if (e >= KURZ.length) return n.toExponential(2).replace('.', ',');
  return nf2.format(Math.floor(v * 100) / 100) + ' ' + KURZ[e];
}
function rate(n) {
  if (n < 1000) return nf1.format(Math.floor(n * 10) / 10);
  if (n < 1e6) return nf0.format(Math.floor(n));
  return kurz(n);
}
const semmelWort = (n) => (Math.floor(n) === 1 && n < 2 ? 'Wurstsemmel' : 'Wurstsemmeln');

function dauer(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'weniger als einer Minute';
  if (m < 60) return m === 1 ? 'einer Minute' : `${m} Minuten`;
  const h = Math.floor(m / 60);
  if (h < 48) return h === 1 ? 'einer Stunde' : `${h} Stunden`;
  const t = Math.floor(h / 24);
  return `${t} Tagen`;
}

/* ================= Ton ================= */

let ac = null;
let rausch = null;
function audio() {
  if (!S.ton) return null;
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const len = ac.sampleRate * 0.25;
      rausch = ac.createBuffer(1, len, ac.sampleRate);
      const d = rausch.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
const master = () => {
  if (!ac._out) { ac._out = ac.createGain(); ac._out.gain.value = 0.5; ac._out.connect(ac.destination); }
  return ac._out;
};

function knusper() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  const bisse = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let k = 0; k < bisse; k++) {
    const t0 = t + k * (0.018 + Math.random() * 0.02);
    const q = a.createBufferSource(); q.buffer = rausch;
    q.playbackRate.value = 0.8 + Math.random() * 0.5;
    const f = a.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = 1400 + Math.random() * 2600; f.Q.value = 0.9;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.32 - k * 0.07, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05 + Math.random() * 0.03);
    q.connect(f).connect(g).connect(master());
    q.start(t0, Math.random() * 0.15, 0.1);
  }
}

function ton(freqs, typ = 'triangle', abstand = 0.07, laenge = 0.35, laut = 0.16) {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  freqs.forEach((fr, i) => {
    const o = a.createOscillator(); o.type = typ; o.frequency.value = fr;
    const g = a.createGain();
    const t0 = t + i * abstand;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(laut, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + laenge);
    o.connect(g).connect(master());
    o.start(t0); o.stop(t0 + laenge + 0.05);
  });
}
const kassa = () => ton([1318.5, 1975.5], 'triangle', 0.06, 0.28, 0.12);
const kassaKlein = () => ton([987.8, 1318.5], 'sine', 0.05, 0.2, 0.1);
const goldTon = () => ton([784, 988, 1175, 1568], 'sine', 0.06, 0.5, 0.12);
function stempelTon() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  const q = a.createBufferSource(); q.buffer = rausch;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
  const g = a.createGain();
  g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  q.connect(f).connect(g).connect(master()); q.start(t, 0, 0.15);
}

/* ================= Oberfläche ================= */

const el = {
  anzahl: $('#anzahl'), einheit: $('#einheit'), rate: $('#rate'), buffs: $('#buffs'),
  semmel: $('#semmel'), fx: $('#fx'), toasts: $('#toasts'), spruch: $('#spruch'),
  produzenten: $('#produzenten'), aktionen: $('#aktionen'), aktionenBereich: $('#aktionen-bereich'),
  neu: $('#btn-neu'), ton: $('#btn-ton'),
};

// Steckbuchstaben sitzen nie ganz gerade
function steck(text, salz = 0) {
  const frag = document.createDocumentFragment();
  [...text.toUpperCase()].forEach((ch, i) => {
    if (ch === ' ') { frag.append(' '); return; }
    const s = document.createElement('span');
    s.className = 'l';
    const h = Math.sin((i + 1) * 12.9898 + salz * 78.233) * 43758.5453;
    const r = h - Math.floor(h);
    const r2 = (h * 7.13) - Math.floor(h * 7.13);
    s.style.transform = `translateY(${((r - 0.5) * 2.2).toFixed(2)}px) rotate(${((r2 - 0.5) * 3.2).toFixed(2)}deg)`;
    s.textContent = ch;
    frag.append(s);
  });
  return frag;
}

const zeilen = [];
function produzentenBauen() {
  el.produzenten.textContent = '';
  PRODUZENTEN.forEach((p) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span class="stueck"></span><span class="name"></span><span class="preis"></span><span class="info"></span>';
    b.addEventListener('click', () => kaufen(p));
    li.append(b);
    el.produzenten.append(li);
    zeilen.push({ li, b, stueck: b.children[0], name: b.children[1], preis: b.children[2], info: b.children[3], zustand: '' });
  });
}

function sichtbar(p) {
  return p.i === 0 || S.owned[p.i] > 0 || S.owned[p.i - 1] > 0 || S.lauf >= p.kosten * 0.6;
}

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
      z.li.classList.toggle('geheim', zustand === 'geheim');
      z.name.textContent = '';
      if (zustand === 'offen') z.name.append(steck(p.name, p.i));
      else z.name.textContent = '???';
      z.name._text = null;
    }
    if (zustand === 'weg') return;
    const k = S.menge;
    const kosten = preis(p, k);
    const leistbar = zustand === 'offen' && S.bank >= kosten;
    z.b.setAttribute('aria-disabled', leistbar ? 'false' : 'true');
    setText(z.stueck, S.owned[p.i] ? nf0.format(S.owned[p.i]) : '0');
    z.stueck.classList.toggle('null', !S.owned[p.i]);
    setText(z.preis, kurz(kosten));
    if (zustand === 'offen') {
      const je = D.proStueck[p.i];
      const html = `${p.text} <b>+${rate(je)}/s</b> pro Stück` +
        (S.owned[p.i] ? `, zusammen <b>${rate(je * S.owned[p.i])}/s</b>.` : '.');
      if (z.info._html !== html) { z.info.innerHTML = html; z.info._html = html; }
      z.b.setAttribute('aria-label', `${p.name}, ${S.owned[p.i]} gekauft. ${k} Stück kosten ${kurz(kosten)} Wurstsemmeln.`);
    } else {
      setText(z.info, 'Noch nicht bekannt. Mach mehr Semmeln.');
      z.b.setAttribute('aria-label', 'Noch nicht freigeschaltet');
    }
  });
}

function setText(n, t) { if (n._t !== t) { n.textContent = t; n._t = t; } }

let aktionenSchluessel = '';
function aktionenZeichnen() {
  const frei = AKTIONEN.filter((a) => !S.ups.includes(a.id) && a.frei(S)).sort((a, b) => a.kosten - b.kosten).slice(0, 5);
  const schluessel = frei.map((a) => a.id).join(',');
  if (schluessel !== aktionenSchluessel) {
    aktionenSchluessel = schluessel;
    el.aktionen.textContent = '';
    for (const a of frei) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'schildchen';
      b.dataset.id = a.id;
      b.innerHTML = '<span class="titel"></span><span class="preis"></span><span class="wirkung"></span>';
      b.children[0].textContent = a.name;
      b.children[1].textContent = kurz(a.kosten);
      b.children[2].textContent = a.wirkung;
      b.setAttribute('aria-label', `Aktion ${a.name}, ${kurz(a.kosten)} Wurstsemmeln. ${a.wirkung}`);
      b.addEventListener('click', () => aktionKaufen(a));
      li.append(b);
      el.aktionen.append(li);
    }
    el.aktionenBereich.hidden = frei.length === 0;
  }
  for (const b of el.aktionen.querySelectorAll('button')) {
    const a = AKTION[b.dataset.id];
    b.setAttribute('aria-disabled', S.bank >= a.kosten ? 'false' : 'true');
  }
}

function zaehlerZeichnen() {
  const t = zahl(S.bank);
  if (el.anzahl._len !== t.length) { el.anzahl._len = t.length; el.anzahl.style.setProperty('--len', Math.max(t.length, 4)); }
  setText(el.anzahl, t);
  setText(el.einheit, semmelWort(S.bank));
  setText(el.rate, rate(proSekunde()));
}

function buffsZeichnen() {
  const jetzt = Date.now();
  const vorher = S.buffs.length;
  S.buffs = S.buffs.filter((b) => b.bis > jetzt);
  if (S.buffs.length !== vorher) berechnenUndZeichnen();
  const schluessel = S.buffs.map((b) => b.name).join('|');
  if (el.buffs._k !== schluessel) {
    el.buffs._k = schluessel;
    el.buffs.textContent = '';
    for (const b of S.buffs) {
      const d = document.createElement('div');
      d.className = 'buff';
      d.innerHTML = '<span></span><i></i>';
      el.buffs.append(d);
    }
  }
  [...el.buffs.children].forEach((d, i) => {
    const b = S.buffs[i];
    const rest = Math.max(0, b.bis - jetzt);
    setText(d.firstChild, `${b.name} ×${b.mal}, noch ${Math.ceil(rest / 1000)} s`);
    d.lastChild.style.width = (100 * rest / b.dauer).toFixed(1) + '%';
  });
}

function belagZeichnen() {
  for (const a of AKTIONEN) {
    if (!a.belag) continue;
    if (S.ups.includes(a.id)) el.semmel.dataset[a.belag] = '';
    else delete el.semmel.dataset[a.belag];
  }
}

function neuZeichnen() {
  const plus = neueStammkunden();
  el.neu.hidden = plus < 1;
  if (plus >= 1) setText(el.neu, `Neu aufsperren: ${nf0.format(plus)} ${plus === 1 ? 'neuer Stammkunde' : 'neue Stammkunden'}`);
}

function berechnenUndZeichnen() {
  berechnen();
  produzentenZeichnen();
  aktionenZeichnen();
  zaehlerZeichnen();
}

/* ================= Aktionen des Spielers ================= */

function klick(x, y) {
  const w = klickWert();
  verdienen(w);
  S.klicks++;
  S.klickSemmeln += w;
  knusper();
  el.semmel.classList.add('druck');
  clearTimeout(klick._t);
  klick._t = setTimeout(() => el.semmel.classList.remove('druck'), 70);
  plusZeigen(x, y, '+' + rate(w), buffMal('klick') > 1);
  if (!ruhig.matches) broesel(x, y);
  zaehlerZeichnen();
}

function plusZeigen(x, y, text, gross) {
  if (el.fx.childElementCount > 80) return;
  const d = document.createElement('div');
  d.className = 'plus' + (gross ? ' gross' : '');
  d.textContent = text;
  const dx = (Math.random() - 0.5) * 30;
  d.style.left = x + dx + 'px';
  d.style.top = y + 'px';
  el.fx.append(d);
  const weg = ruhig.matches ? 0 : 90;
  d.animate([
    { transform: 'translateY(0)', opacity: 1 },
    { transform: `translateY(-${weg}px)`, opacity: 0 },
  ], { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
}

const BROESEL = ['#c97d35', '#e3a85c', '#a5602a', '#f2dcae'];
function broesel(x, y) {
  if (el.fx.childElementCount > 120) return;
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'broesel';
    const s = 3 + Math.random() * 5;
    d.style.width = s + 'px';
    d.style.height = s * (0.7 + Math.random() * 0.5) + 'px';
    d.style.background = BROESEL[i % BROESEL.length];
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    el.fx.append(d);
    const vx = (Math.random() - 0.5) * 220;
    const hoch = 40 + Math.random() * 70;
    const fall = 120 + Math.random() * 120;
    d.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${vx * 0.5}px, ${-hoch}px) rotate(${vx}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${vx}px, ${fall}px) rotate(${vx * 2}deg)`, opacity: 0 },
    ], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.3,.6,.6,1)' }).onfinish = () => d.remove();
  }
}

function kaufen(p) {
  if (!sichtbar(p)) return;
  const k = S.menge;
  const kosten = preis(p, k);
  if (S.bank < kosten) return;
  S.bank -= kosten;
  S.owned[p.i] += k;
  kassa();
  const z = zeilen[p.i];
  z.b.classList.remove('gekauft'); void z.b.offsetWidth; z.b.classList.add('gekauft');
  berechnenUndZeichnen();
  stempelPruefen();
}

function aktionKaufen(a) {
  if (S.ups.includes(a.id) || S.bank < a.kosten) return;
  S.bank -= a.kosten;
  S.ups.push(a.id);
  kassaKlein();
  belagZeichnen();
  berechnenUndZeichnen();
  stempelPruefen();
}

/* ================= Goldenes Gurkerl ================= */

const GURKERL_SVG = `<svg viewBox="0 0 96 64" aria-hidden="true"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#f3c431"/><stop offset="1" stop-color="#b5800f"/></linearGradient></defs><path d="M10 38 C 6 22, 24 12, 46 13 C 70 14, 90 20, 88 34 C 86 48, 64 54, 44 52 C 24 50, 12 48, 10 38 Z" fill="url(#gg)" stroke="#8f6208" stroke-width="2.5"/><g fill="#c99417"><circle cx="26" cy="26" r="2.6"/><circle cx="40" cy="22" r="2.2"/><circle cx="56" cy="24" r="2.6"/><circle cx="70" cy="28" r="2.2"/><circle cx="32" cy="40" r="2.2"/><circle cx="50" cy="40" r="2.6"/><circle cx="68" cy="42" r="2.2"/></g><path d="M22 22 C 34 16, 52 16, 66 19" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M88 32 C 92 30, 94 28, 94 25" fill="none" stroke="#8f6208" stroke-width="3" stroke-linecap="round"/></svg>`;

let goldEl = null;
let naechstesGold = Date.now() + (40 + Math.random() * 70) * 1000;

function goldPruefen() {
  if (goldEl || document.hidden || Date.now() < naechstesGold) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'gold';
  b.setAttribute('aria-label', 'Goldenes Gurkerl, schnell anklicken');
  b.innerHTML = GURKERL_SVG;
  const rand = 70;
  b.style.left = rand + Math.random() * (innerWidth - 2 * rand - 96) + 'px';
  b.style.top = rand + Math.random() * (innerHeight - 2 * rand - 64) + 'px';
  b.addEventListener('click', (e) => goldGeklickt(e, b), { once: true });
  document.body.append(b);
  goldEl = b;
  b._weg = setTimeout(() => goldWeg(b), 13000);
}

function goldWeg(b) {
  clearTimeout(b._weg);
  if (goldEl === b) goldEl = null;
  b.classList.add('geht');
  b.disabled = true;
  setTimeout(() => b.remove(), 1000);
  naechstesGold = Date.now() + (90 + Math.random() * 150) * 1000 * D.oefter;
}

function goldGeklickt(e, b) {
  S.gold++;
  goldTon();
  const r = Math.random();
  const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
  if (r < 0.45) {
    const menge = Math.min(S.bank * 0.15, proSekunde() * 900) + 13;
    verdienen(menge);
    plusZeigen(x, y, '+' + kurz(menge), true);
    meldung(`<b>Trinkgeld!</b> Ein Stammgast lässt ${kurz(menge)} Wurstsemmeln springen.`, 'gold-toast');
  } else if (r < 0.87) {
    buffDazu('prod', 7, 77000, 'Gurkerl-Rausch');
    meldung('<b>Gurkerl-Rausch!</b> 77 Sekunden lang siebenfache Produktion.', 'gold-toast');
  } else {
    buffDazu('klick', 777, 13000, 'Mittagsansturm');
    meldung('<b>Mittagsansturm!</b> 13 Sekunden lang zählt jeder Klick 777-fach. Los!', 'gold-toast');
  }
  goldWeg(b);
  berechnenUndZeichnen();
  stempelPruefen();
}

function buffDazu(art, mal, ms, name) {
  const dauer = ms * D.laenger;
  S.buffs = S.buffs.filter((b) => b.name !== name);
  S.buffs.push({ art, mal, bis: Date.now() + dauer, dauer, name });
  buffsZeichnen();
}

/* ================= Stempel ================= */

function stempelPruefen() {
  const neu = STEMPEL.filter((st) => !S.stempel.includes(st.id) && st.pruef(S));
  if (!neu.length) return;
  for (const st of neu) S.stempel.push(st.id);
  if (neu.length === 1) meldung(`<b>Neuer Stempel:</b> ${neu[0].text} Ab jetzt 1 % mehr.`);
  else meldung(`<b>${neu.length} neue Stempel!</b> Ab jetzt ${neu.length} % mehr. Schau auf deine Stempelkarte.`);
  stempelTon();
  berechnenUndZeichnen();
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
    d.className = 'abdruck';
    d.style.setProperty('--dreh', ((Math.sin(i * 3.7) * 14) | 0) + 'deg');
    d.textContent = hat ? st.kurz : (i + 1);
    li.append(d);
    ol.append(li);
  });
  $('#stempel-stand').textContent = `${S.stempel.length} von ${STEMPEL.length} gestempelt.`;
  const stat = [
    ['Wurstsemmeln seit dem Aufsperren', zahl(S.lauf)],
    ['Wurstsemmeln insgesamt', zahl(S.alle)],
    ['Klicks auf die Semmel', nf0.format(S.klicks)],
    ['Davon durch Klicks', zahl(S.klickSemmeln)],
    ['Goldene Gurkerl erwischt', nf0.format(S.gold)],
    ['Stammkunden', `${nf0.format(S.stamm)} (+${nf0.format(S.stamm * 2)} %)`],
    ['Neu aufgesperrt', S.neu === 0 ? 'noch nie' : S.neu === 1 ? 'einmal' : `${nf0.format(S.neu)} Mal`],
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

const stammGesamt = () => Math.floor(Math.cbrt(S.alle / 1e9));
const neueStammkunden = () => Math.max(0, stammGesamt() - S.stamm);

function neuAufsperren() {
  const plus = neueStammkunden();
  if (plus < 1) return;
  const behalten = {
    alle: S.alle, klicks: S.klicks, klickSemmeln: S.klickSemmeln, stempel: S.stempel,
    gold: S.gold, beginn: S.beginn, ton: S.ton, menge: S.menge,
  };
  S = Object.assign(neuerStand(), behalten, { stamm: S.stamm + plus, neu: S.neu + 1, laufBeginn: Date.now() });
  zeilen.forEach((z) => { z.zustand = ''; });
  aktionenSchluessel = '';
  belagZeichnen();
  berechnenUndZeichnen();
  buffsZeichnen();
  stempelPruefen();
  speichern();
  kassa();
  meldung(`<b>Neu aufgesperrt.</b> ${nf0.format(S.stamm)} Stammkunden halten dir die Treue.`);
}

/* ================= Meldungen ================= */

function meldung(html, klasse = '') {
  const d = document.createElement('div');
  d.className = 'toast ' + klasse;
  d.innerHTML = html;
  el.toasts.append(d);
  while (el.toasts.childElementCount > 2) el.toasts.firstChild.remove();
  setTimeout(() => { d.classList.add('raus'); setTimeout(() => d.remove(), 450); }, 4200);
}

/* ================= Sprüche ================= */

let letzterSpruch = '';
function spruchWechseln(sofort) {
  if (S.alle < 1) return;
  const pool = SPRUECHE.filter(([b, t]) => (!b || b(S)) && t !== letzterSpruch);
  const neue = pool.filter(([b]) => b);
  const auswahl = neue.length && Math.random() < 0.45 ? neue : pool;
  const t = auswahl[Math.floor(Math.random() * auswahl.length)][1];
  letzterSpruch = t;
  if (sofort || ruhig.matches) { el.spruch.textContent = `„${t}“`; return; }
  el.spruch.classList.add('weg');
  setTimeout(() => { el.spruch.textContent = `„${t}“`; el.spruch.classList.remove('weg'); }, 400);
}

/* ================= Schleife ================= */

let zuletzt = Date.now();
function schritt() {
  const jetzt = Date.now();
  const dt = Math.min((jetzt - zuletzt) / 1000, 86400);
  zuletzt = jetzt;
  if (dt > 0) verdienen(proSekunde() * dt);
}

function frame() {
  schritt();
  zaehlerZeichnen();
  requestAnimationFrame(frame);
}

let titelZaehler = 0;
setInterval(() => {
  schritt();
  produzentenZeichnen();
  aktionenZeichnen();
  buffsZeichnen();
  goldPruefen();
  if (++titelZaehler % 4 === 0) {
    document.title = `${kurz(S.bank)} ${semmelWort(S.bank)} | Wurstsemmel-Clicker`;
    stempelPruefen();
    neuZeichnen();
  }
}, 250);
setInterval(speichern, 10000);
setInterval(() => spruchWechseln(), 9000);

/* ================= Eingaben ================= */

el.semmel.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  klick(e.clientX, e.clientY);
});
el.semmel.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
    e.preventDefault();
    const r = el.semmel.getBoundingClientRect();
    klick(r.left + r.width / 2, r.top + r.height * 0.4);
  }
});
el.semmel.addEventListener('click', (e) => e.preventDefault());
el.semmel.addEventListener('contextmenu', (e) => e.preventDefault());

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

function tonZeichnen() { el.ton.setAttribute('aria-pressed', String(S.ton)); }
el.ton.addEventListener('click', () => {
  S.ton = !S.ton;
  tonZeichnen();
  if (S.ton) kassaKlein();
});

document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-zu]')) d.close();
  });
});

$('#btn-stempel').addEventListener('click', () => { stempelkarteZeichnen(); $('#dlg-stempel').showModal(); });

const optMeldung = $('#optionen-meldung');
const loeschen = $('#btn-loeschen');
$('#btn-optionen').addEventListener('click', () => {
  optMeldung.textContent = '';
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  $('#dlg-optionen').showModal();
});
$('#btn-speichern').addEventListener('click', () => { speichern(); optMeldung.textContent = 'Gespeichert.'; });
$('#btn-export').addEventListener('click', async () => {
  speichern();
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  const feld = $('#feld-import');
  try {
    await navigator.clipboard.writeText(code);
    optMeldung.textContent = 'Spielstand ist in der Zwischenablage. Heb ihn irgendwo gut auf.';
  } catch (e) {
    feld.value = code;
    feld.select();
    optMeldung.textContent = 'Der Spielstand steht jetzt im Feld unten. Kopier ihn von dort.';
  }
});
$('#btn-import').addEventListener('click', () => {
  const code = $('#feld-import').value.trim();
  if (!code) { optMeldung.textContent = 'Das Feld ist leer. Füg zuerst einen Spielstand ein.'; return; }
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(code))));
    S = pruefen(o);
    S.gespeichert = Date.now();
    zuletzt = Date.now();
    allesNeu();
    speichern();
    optMeldung.textContent = 'Spielstand geladen.';
  } catch (e) {
    optMeldung.textContent = 'Das ist kein gültiger Spielstand. Kopier ihn noch einmal vollständig.';
  }
});
loeschen.addEventListener('click', () => {
  if (!loeschen.classList.contains('scharf')) {
    loeschen.classList.add('scharf');
    loeschen.textContent = 'Wirklich alles löschen?';
    optMeldung.textContent = 'Noch einmal drücken, dann ist alles weg, auch die Stempel.';
    return;
  }
  localStorage.removeItem(SPEICHER);
  S = neuerStand();
  zuletzt = Date.now();
  allesNeu();
  speichern();
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  optMeldung.textContent = 'Alles gelöscht. Frisch aufgesperrt.';
  el.spruch.textContent = '„Na, was is? Mach ma a Wurstsemmel!“';
});

el.neu.addEventListener('click', () => {
  const plus = neueStammkunden();
  $('#neu-text').textContent = `Dafür kommen ${nf0.format(plus)} ${plus === 1 ? 'neuer Stammkunde' : 'neue Stammkunden'} dazu. Jeder bringt dauerhaft 2 % mehr Wurstsemmeln. Zusammen hättest du dann ${nf0.format(S.stamm + plus)}.`;
  $('#dlg-neu').showModal();
});
$('#btn-neu-ja').addEventListener('click', () => { $('#dlg-neu').close(); neuAufsperren(); });

document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });
addEventListener('pagehide', speichern);

/* ================= Start ================= */

function allesNeu() {
  zeilen.forEach((z) => { z.zustand = ''; });
  aktionenSchluessel = '';
  el.buffs._k = null;
  mengeZeichnen();
  tonZeichnen();
  belagZeichnen();
  berechnenUndZeichnen();
  buffsZeichnen();
  neuZeichnen();
}

laden();
produzentenBauen();
allesNeu();

const weg = Date.now() - S.gespeichert;
zuletzt = Date.now();
if (weg > 60000 && D.basis > 0) {
  const sek = Math.min(weg / 1000, 86400);
  const menge = D.basis * sek * 0.5;
  verdienen(menge);
  $('#zurueck-text').textContent = `Du warst ${dauer(weg)} weg. Deine Leute haben inzwischen ${zahl(menge)} ${semmelWort(menge)} gemacht. Ohne Chef geht’s halt nur halb so schnell.`;
  $('#dlg-zurueck').showModal();
}
if (S.alle >= 1) spruchWechseln(true);
stempelPruefen();
requestAnimationFrame(frame);

// Für Tests
window.Wurstsemmel = { get S() { return S; }, set S(v) { S = pruefen(v); allesNeu(); }, D: () => D, zahl, kurz, berechnenUndZeichnen, allesNeu, goldJetzt: () => { naechstesGold = 0; goldPruefen(); } };
})();
