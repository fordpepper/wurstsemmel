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
  ['fabrik', 'Semmelfabrik Simmering', 2e7, 7800, ['Längeres Förderband', 'Nachtschicht', 'Roboterarm', 'Vierte Schicht', 'Vollautomatik']],
  ['pipeline', 'Extrawurst-Pipeline', 3.3e8, 44000, ['Dickere Rohre', 'Bessere Kühlung', 'Zweiter Strang', 'Druckpumpe', 'Abzweigung nach Kärnten']],
  ['express', 'Semmel-Express', 5.1e9, 260000, ['Doppelstockwaggons', 'Mehr Lokführer', 'Kein Halt in Amstetten', 'Nachtzug', 'Taktfahrplan']],
  ['raumstation', 'Raumstation Leberkas I', 7.5e10, 1.6e6, ['Andockstation', 'Zweites Modul', 'Gurkerl mit Schwerkraft', 'Mondbasis', 'Bäckerei im Orbit']],
  ['zeitmaschine', 'Zeitmaschine', 1e12, 1e7, ['Zeitreise-Lizenz', 'Vorgestern nachbestellen', 'Paradoxversicherung', 'Zeitschleife', 'Ewige Jause']],
  ['universum', 'Paralleluniversum', 1.4e13, 6.5e7, ['Portalwartung', 'Spiegelsemmeln', 'Zweites Portal', 'Zustellung ins Multiversum', 'Alles ist Semmel']],
].map(([id, name, kosten, rate, ups], i) => ({ id, name, kosten, rate, ups: ups.concat(T.mehrUps[id]), i }));
const PROD = Object.fromEntries(PRODUZENTEN.map((p) => [p.id, p]));

const STUFEN = [[1, 10], [5, 50], [25, 500], [50, 5e4], [100, 5e6], [150, 5e8], [200, 5e10], [250, 5e12]];
const ROEMISCH = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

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
K({ id: 'pfefferoni', name: 'Pfefferoni', kosten: 150000, art: 'klick', anteil: 0.01, icon: 'pfefferoni',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 60000 });
K({ id: 'kren', name: 'Frischer Kren', kosten: 2e7, art: 'klick', anteil: 0.01, icon: 'kren',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 8e6 });
K({ id: 'kaese', name: 'Emmentaler', kosten: 3e9, art: 'klick', anteil: 0.01, icon: 'kaese',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 1e9 });
K({ id: 'zwiebel', name: 'Zwiebelringe', kosten: 5e11, art: 'klick', anteil: 0.01, icon: 'zwiebel',
  wirkung: 'Klick +1 % deiner Semmeln pro Sekunde', frei: (s) => s.lauf >= 2e11 });

K({ id: 'sackerl', name: 'Papiersackerl', kosten: 50000, art: 'alle', mal: 1.1, icon: 'sackerl',
  wirkung: 'Alles +10 %', frei: (s) => s.lauf >= 20000 });
K({ id: 'stammtisch', name: 'Stammtisch am Freitag', kosten: 5e6, art: 'alle', mal: 1.1, icon: 'stammtisch',
  wirkung: 'Alles +10 %', frei: (s) => s.lauf >= 2e6 });
K({ id: 'radio', name: 'Werbung im Radio', kosten: 5e8, art: 'alle', mal: 1.15, icon: 'radio',
  wirkung: 'Alles +15 %', frei: (s) => s.lauf >= 2e8 });
K({ id: 'filialen', name: 'Filialen in ganz Österreich', kosten: 5e10, art: 'alle', mal: 1.2, icon: 'filialen',
  wirkung: 'Alles +20 %', frei: (s) => s.lauf >= 2e10 });
K({ id: 'bayern', name: 'Export nach Bayern', kosten: 5e12, art: 'alle', mal: 1.25, icon: 'bayern',
  wirkung: 'Alles +25 %', frei: (s) => s.lauf >= 2e12 });
K({ id: 'kulturerbe', name: 'Immaterielles Kulturerbe', kosten: 5e14, art: 'alle', mal: 1.3, icon: 'kulturerbe',
  wirkung: 'Alles +30 %', frei: (s) => s.lauf >= 2e14 });

K({ id: 'glas', name: 'Gurkerlglas', kosten: 777777, art: 'gold', oefter: 0.75, icon: 'glas',
  wirkung: 'Goldene Gurkerl kommen öfter', frei: (s) => s.gold >= 3 });
K({ id: 'fass', name: 'Gurkerlfass', kosten: 7.77e9, art: 'gold', laenger: 1.5, icon: 'fass',
  wirkung: 'Gurkerl-Effekte halten länger', frei: (s) => s.gold >= 12 });

const TIER_FARBEN = ['#a8692e', '#8d969e', '#c9971a', '#2f7d63', '#2f5c9e', '#9e2337', '#6d3d99', '#2b2b30'];
const ART_FARBEN = { klick: '#5d7c2a', alle: '#b3122e', gold: '#c9961c' };
const iconSvg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(window.ICONS || {})[name] || ''}</svg>`;
const farbe = (a) => (a.art === 'prod' ? TIER_FARBEN[a.stufe] : ART_FARBEN[a.art]);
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
  ['trillion', 'Trillion', 'Eine Trillion Wurstsemmeln gemacht.', (s) => s.alle >= 1e18],
  ['finger', 'Finger', '100 Mal auf die Semmel geklickt.', (s) => s.klicks >= 100],
  ['sehne', 'Sehnen­scheide', '1.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 1000],
  ['weltmeister', 'Klick-WM', '10.000 Mal auf die Semmel geklickt.', (s) => s.klicks >= 10000],
  ['klickmio', 'Klick­millionär', 'Eine Million Wurstsemmeln nur durch Klicken.', (s) => s.klickSemmeln >= 1e6],
  ['zehn', '10/s', '10 Wurstsemmeln pro Sekunde.', () => D.basis >= 10],
  ['tausendps', '1.000/s', '1.000 Wurstsemmeln pro Sekunde.', () => D.basis >= 1000],
  ['millionps', '1 Mio./s', 'Eine Million Wurstsemmeln pro Sekunde.', () => D.basis >= 1e6],
  ['milliardeps', '1 Mrd./s', 'Eine Milliarde Wurstsemmeln pro Sekunde.', () => D.basis >= 1e9],
  ['sortiment', 'Alles da', 'Von jedem Personal und Betrieb mindestens einen.', (s) => s.owned.every((n) => n > 0)],
  ['gross', 'Groß­betrieb', '100 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 100],
  ['konzern', 'Konzern', '500 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 500],
  ['imperium', 'Imperium', '1.000 Personal und Betriebe insgesamt.', (s) => anzahlGesamt(s) >= 1000],
  ['glueck', 'Glück', 'Das erste Goldene Gurkerl erwischt.', (s) => s.gold >= 1],
  ['jaeger', 'Gurkerl­jäger', '25 Goldene Gurkerl erwischt.', (s) => s.gold >= 25],
  ['fang', 'Fänger', '50 Semmeln aus einem Semmelregen gefangen.', (s) => s.gefangen >= 50],
  ['zehnakt', '10 Verb.', '10 Verbesserungen gekauft.', (s) => s.ups.length >= 10],
  ['vierzigakt', '40 Verb.', '40 Verbesserungen gekauft.', (s) => s.ups.length >= 40],
  ['achtzigakt', '80 Verb.', '80 Verbesserungen gekauft.', (s) => s.ups.length >= 80],
  ['neu', 'Neu offen', 'Das Geschäft einmal neu aufgesperrt.', (s) => s.neu >= 1],
  ['nacht', 'Nacht­schicht', 'Zwischen Mitternacht und vier Uhr früh Semmeln gemacht.', (s) => s.nacht],
  ['frueh', 'Früh­aufsteher', 'Zwischen fünf und sieben Uhr früh Semmeln gemacht.', (s) => s.frueh],
  ['wochenende', 'Wochen­ende', 'Am Wochenende Semmeln gemacht.', (s) => s.wochenende],
].map(([id, kurz, text, pruef]) => ({ id, kurz, text, pruef }));
const STEMPEL_KURZ = { lehrbub: 'Lehrling', oma: 'Oma', maschine: 'Maschine', greissler: 'Greißler', wuerstelstand: 'Würstel', fleischhauer: 'Fleischer', fabrik: 'Fabrik', pipeline: 'Pipeline', express: 'Express', raumstation: 'Station', zeitmaschine: 'Zeit\u00ADmaschine', universum: 'Universum' };
PRODUZENTEN.forEach((p) => [1, 50, 100].forEach((n) => STEMPEL.push({
  id: `p-${p.id}-${n}`,
  kurz: n === 1 ? STEMPEL_KURZ[p.id] : `${n}× ${STEMPEL_KURZ[p.id]}`,
  text: n === 1 ? `${p.name} zum ersten Mal gekauft.` : `${n} Mal ${p.name}.`,
  pruef: (s) => s.owned[p.i] >= n,
})));
const STEMPEL_IDS = new Set(STEMPEL.map((s) => s.id));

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
// Der Server nimmt Codes mit 12 Zeichen und speichert nur deren Hash: ein kurzer Code wird dafür verdoppelt
const serverCode = (c) => (c.length === 6 ? c + c : c);
const zufallsName = () => `${zufall(T.namen.adj)} ${zufall(T.namen.nomen)} ${10 + Math.floor(Math.random() * 90)}`;

const neuerStand = () => ({
  v: VERSION,
  bank: 0, lauf: 0, alle: 0,
  klicks: 0, klickSemmeln: 0,
  owned: PRODUZENTEN.map(() => 0),
  ups: [], stempel: [],
  stamm: 0, gold: 0, neu: 0, gefangen: 0,
  nacht: false, frueh: false, wochenende: false,
  beginn: Date.now(), laufBeginn: Date.now(),
  gespeichert: Date.now(),
  geraeusche: true, musik: true, menge: 1, flappy: 0,
  buffs: [], kassa: [],
  spieler: { id: neueId(), geheim: neuesGeheimnis(), name: zufallsName() },
  syncCode: neuerSyncCode(), altCode: '',
});

let S = neuerStand();
let D = {};

function pruefen(o) {
  const n = neuerStand();
  if (!o || typeof o !== 'object') throw new Error('kein Spielstand');
  for (const k of Object.keys(n)) if (k in o) n[k] = o[k];
  const zahl = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0);
  ['bank', 'lauf', 'alle', 'klicks', 'klickSemmeln', 'stamm', 'gold', 'neu', 'gefangen', 'flappy'].forEach((k) => { n[k] = zahl(n[k]); });
  ['beginn', 'laufBeginn', 'gespeichert'].forEach((k) => { n[k] = zahl(n[k]) || Date.now(); });
  n.owned = PRODUZENTEN.map((_, i) => Math.floor(zahl(Array.isArray(o.owned) ? o.owned[i] : 0)));
  n.ups = Array.isArray(n.ups) ? [...new Set(n.ups.filter((id) => AKTION[id]))] : [];
  n.stempel = Array.isArray(n.stempel) ? [...new Set(n.stempel.filter((id) => STEMPEL_IDS.has(id)))] : [];
  n.buffs = Array.isArray(n.buffs) ? n.buffs.filter((b) => b && b.bis > Date.now()) : [];
  n.kassa = Array.isArray(n.kassa) ? n.kassa.slice(-30) : [];
  n.menge = [1, 10, 100].includes(n.menge) ? n.menge : 1;
  // ältere Spielstände hatten nur einen Schalter für alles
  if (!('geraeusche' in o) && o.ton === false) { n.geraeusche = false; n.musik = false; }
  n.geraeusche = n.geraeusche !== false;
  n.musik = n.musik !== false;
  ['nacht', 'frueh', 'wochenende'].forEach((k) => { n[k] = n[k] === true; });
  const sp = o.spieler;
  if (!sp || typeof sp.id !== 'string' || typeof sp.geheim !== 'string') n.spieler = neuerStand().spieler;
  else n.spieler = { id: sp.id, geheim: sp.geheim, name: nameOk(sp.name) ? sp.name.trim() : zufallsName() };
  // Früher hatte der Sync-Code 12 Zeichen. So einer wird beim Start auf einen kurzen umgezogen.
  if (typeof n.syncCode === 'string' && /^[A-Z0-9]{12}$/.test(n.syncCode)) { n.altCode = n.syncCode; n.syncCode = neuerSyncCode(); }
  if (typeof n.syncCode !== 'string' || !/^[A-Z0-9]{6}$/.test(n.syncCode)) n.syncCode = neuerSyncCode();
  if (typeof n.altCode !== 'string' || !/^[A-Z0-9]{12}$/.test(n.altCode)) n.altCode = '';
  n.v = VERSION;
  return n;
}

function laden() {
  try {
    const roh = localStorage.getItem(SPEICHER);
    S = roh ? pruefen(JSON.parse(roh)) : neuerStand();
  } catch (e) { S = neuerStand(); }
}
// In einer Gruppe liegt der Stand unter einem eigenen Schlüssel; der eigene Spielstand bleibt unberührt
const GRUPPE_SPEICHER = 'wurstsemmel-gruppe';
let G = null;
function gruppeLaden() {
  try {
    const o = JSON.parse(localStorage.getItem(GRUPPE_SPEICHER) || 'null');
    if (!o || !o.g || !/^[A-Z0-9]{6}$/.test(o.g.code)) return;
    const eigen = S;
    S = pruefen(o.s);
    Object.assign(S, persoenlich(eigen));
    G = { code: o.g.code, name: String(o.g.name || 'Gruppe'), version: -1, ops: Array.isArray(o.g.ops) ? o.g.ops : [], mitglieder: [], beitraege: {} };
  } catch (e) { G = null; }
}
// Was immer zum Gerät gehört, auch in der Gruppe
const persoenlich = (x) => ({ spieler: x.spieler, geraeusche: x.geraeusche, musik: x.musik, menge: x.menge, flappy: x.flappy, syncCode: x.syncCode, altCode: x.altCode });

let aktiv = true;
function speichern() {
  if (!aktiv) return;
  S.gespeichert = Date.now();
  try {
    if (G) localStorage.setItem(GRUPPE_SPEICHER, JSON.stringify({ g: { code: G.code, name: G.name, ops: G.ops }, s: S }));
    else localStorage.setItem(SPEICHER, JSON.stringify(S));
  } catch (e) { /* voll oder gesperrt */ }
}
// Eine Aktion für die Gruppe merken; Semmeln und Klicks werden zusammengefasst
function gOp(op) {
  if (!G) return;
  if (op.t === 'plus') {
    const l = G.ops[G.ops.length - 1];
    const neu = l && l.t === 'plus' ? l : { t: 'plus', n: 0, k: 0, ks: 0, gold: 0, gef: 0 };
    neu.n += op.n || 0; neu.k += op.k || 0; neu.ks += op.ks || 0; neu.gold += op.gold || 0; neu.gef += op.gef || 0;
    if (neu !== l) G.ops.push(neu);
    return;
  }
  G.ops.push(op);
}

function kassa(text, betrag) {
  S.kassa.push({ t: Date.now(), text, b: betrag });
  if (S.kassa.length > 30) S.kassa.splice(0, S.kassa.length - 30);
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
const proBetrieb = (i) => S.owned[i] * D.proStueck[i] * buffMal('p' + i);
function proSekunde() {
  let x = 0;
  for (let i = 0; i < PRODUZENTEN.length; i++) if (S.owned[i]) x += proBetrieb(i);
  return x * buffMal('prod');
}
const klickWert = () => (D.klickMal * D.bonus + D.anteil * proSekunde()) * buffMal('klick');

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
    const k = S.menge;
    const kosten = preis(p, k);
    const leistbar = zustand === 'offen' && S.bank >= kosten;
    setAttr(z.b, 'aria-disabled', leistbar ? 'false' : 'true');
    setText(z.stueck, S.owned[p.i] ? nf0.format(S.owned[p.i]) : '');
    setText(z.preis, kurz(kosten));
    setText(z.info, zustand === 'offen' ? `${beschreibung(p)} +${rate(D.proStueck[p.i])}/s` : 'Mach mehr Wurstsemmeln.');
    setAttr(z.b, 'aria-label', zustand === 'offen'
      ? `${p.name}, ${S.owned[p.i]} gekauft. ${k} Stück kosten ${kurz(kosten)} Wurstsemmeln.`
      : 'Noch nicht freigeschaltet');
  });
}

/* --- Laden: Verbesserungen --- */

let upsSchluessel = '';
function upsZeichnen() {
  const frei = AKTIONEN.filter((a) => !S.ups.includes(a.id) && a.frei(S)).sort((a, b) => a.kosten - b.kosten);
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
      b.addEventListener('click', () => aktionKaufen(a));
      tippAn(b, () => tippAktion(a));
      el.ups.append(b);
    }
    el.upsBereich.hidden = frei.length === 0;
    upsKlappen();
  }
  for (const b of el.ups.children) setAttr(b, 'aria-disabled', S.bank >= AKTION[b.dataset.id].kosten ? 'false' : 'true');
}

// Viele Verbesserungen: nur zwei Reihen zeigen, damit der Laden nicht zu scrollen beginnt
const upsMehr = $('#btn-ups-mehr');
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
  const k = S.menge, kosten = preis(p, k);
  const je = D.proStueck[p.i], ges = proBetrieb(p.i), gesamt = proSekunde() || 1;
  const werte = `<b>+${rate(je)}</b>/s pro Stück` + (S.owned[p.i] ? `<br>Zusammen <b>${rate(ges)}</b>/s (${nf1.format(100 * ges / gesamt)} %)` : '');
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
  setText(el.reihenLeer, G ? 'Noch arbeitet hier niemand außer euch. Stellt im Laden den ersten Lehrling ein.' : 'Noch arbeitet hier niemand außer dir. Stell im Laden deinen ersten Lehrling ein.');
}

/* --- Zähler --- */

let angezeigteRate = 0;
function zaehlerZeichnen() {
  const t = zahl(S.bank);
  if (el.anzahl._len !== t.length) { el.anzahl._len = t.length; el.anzahl.style.setProperty('--len', Math.max(t.length, 4)); }
  setText(el.anzahl, t);
  setText(el.einheit, semmelWort(S.bank));
}
function rateZeichnen() {
  const ziel = proSekunde() + klickRate();
  angezeigteRate += (ziel - angezeigteRate) * 0.35;
  if (Math.abs(ziel - angezeigteRate) < 0.05) angezeigteRate = ziel;
  setText(el.rate, rate(angezeigteRate));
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

function neuZeichnen() {
  const plus = neueStammkunden();
  if (el.neu.hidden !== plus < 1) el.neu.hidden = plus < 1;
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
  if (G && Object.keys(neu).length) gOp({ t: 'flags', ...neu });
}

function klick(x, y) {
  const w = klickWert();
  verdienen(w);
  S.klicks++;
  S.klickSemmeln += w;
  gOp({ t: 'plus', n: w, k: 1, ks: w });
  klickVerlauf.push([performance.now(), w]);
  Ton.knusper();
  if (window.Semmel3D) window.Semmel3D.druck();
  el.semmel.classList.add('druck');
  clearTimeout(klick._t);
  klick._t = setTimeout(() => el.semmel.classList.remove('druck'), 70);
  plusZeigen(x, y, '+' + rate(w), buffMal('klick') > 1 ? 'gross' : '');
  if (!ruhig.matches) broesel(x, y);
  zaehlerZeichnen();
}

// Flappy Wurstsemmel: ein Flügelschlag zählt wie n Klicks
function mehrfachKlick(n) {
  const w = klickWert() * n;
  verdienen(w);
  S.klicks += n;
  S.klickSemmeln += w;
  gOp({ t: 'plus', n: w, k: n, ks: w });
  klickVerlauf.push([performance.now(), w]);
  zeitStempel();
  zaehlerZeichnen();
  return w;
}
let flappyLaedt = false;
function flappyOeffnen() {
  if (!aktiv || flappyLaedt) return;
  const api = {
    belohnen: mehrfachKlick, kurz: kurzAb,
    ton: (n) => Ton[n](),
    rekord: () => S.flappy,
    rekordSetzen: (n) => { S.flappy = n; speichern(); },
  };
  if (window.Flappy) { window.Flappy.oeffnen(api); return; }
  flappyLaedt = true;
  const sc = document.createElement('script');
  sc.src = 'flappy.js';
  sc.onload = () => { flappyLaedt = false; window.Flappy.oeffnen(api); };
  sc.onerror = () => { flappyLaedt = false; };
  document.head.append(sc);
}

function plusZeigen(x, y, text, klasse) {
  if (el.fx.childElementCount > 90) return;
  const d = document.createElement('div');
  d.className = 'plus ' + (klasse || '');
  d.textContent = text;
  d.style.left = x + (Math.random() - 0.5) * 30 + 'px';
  d.style.top = y + 'px';
  el.fx.append(d);
  const weg = ruhig.matches ? 0 : 90;
  d.animate([
    { transform: 'translateY(0)', opacity: 1 },
    { transform: `translateY(-${weg}px)`, opacity: 0 },
  ], { duration: 950, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
}

function ausgabeZeigen(betrag) {
  const r = el.anzahl.getBoundingClientRect();
  plusZeigen(r.left + r.width / 2, r.bottom + 34, '−' + kurzAb(betrag), 'minus');
}

const BROESEL = ['#c98a45', '#e7b06a', '#a8652c', '#f1dcb2'];
function broesel(x, y) {
  if (el.fx.childElementCount > 130) return;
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
  if (S.bank < kosten) { Ton.nein(); return; }
  gOp({ t: 'kauf', i: p.i, k, vorher: S.owned[p.i], kosten });
  S.bank -= kosten;
  S.owned[p.i] += k;
  kassa(`${k > 1 ? k + '× ' : ''}${p.name} gekauft`, -kosten);
  Ton.kauf();
  ausgabeZeigen(kosten);
  const z = zeilen[p.i];
  z.b.classList.remove('gekauft'); void z.b.offsetWidth; z.b.classList.add('gekauft');
  allesZeichnen();
  stempelPruefen();
  if (tippQuelle) tippZeichnen();
}

function aktionKaufen(a) {
  if (S.ups.includes(a.id)) return;
  if (S.bank < a.kosten) { Ton.nein(); return; }
  gOp({ t: 'up', id: a.id, kosten: a.kosten });
  S.bank -= a.kosten;
  S.ups.push(a.id);
  kassa(`Verbesserung „${a.name}“`, -a.kosten);
  Ton.verbesserung();
  ausgabeZeigen(a.kosten);
  tippAus();
  allesZeichnen();
  stempelPruefen();
}

/* ================= Goldenes Gurkerl ================= */

let goldEl = null;
let naechstesGold = Date.now() + (40 + Math.random() * 70) * 1000;

function goldPruefen() {
  if (goldEl || document.hidden || Date.now() < naechstesGold) return;
  const b = document.createElement('button');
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

function goldGeklickt(e, b) {
  S.gold++;
  gOp({ t: 'plus', gold: 1 });
  Ton.gold();
  goldEffekt(Math.random(), e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
  goldWeg(b);
  allesZeichnen();
  stempelPruefen();
}

function goldEffekt(r, x, y) {
  const besessen = PRODUZENTEN.filter((p) => S.owned[p.i] > 0);
  if (r >= 0.8 && !besessen.length) r = 0.5;
  if (r < 0.38) {
    const menge = Math.min(S.bank * 0.15, proSekunde() * 900) + 13;
    verdienen(menge);
    gOp({ t: 'plus', n: menge });
    kassa('Trinkgeld vom Goldenen Gurkerl', menge);
    plusZeigen(x, y, '+' + kurz(menge), 'gross');
    meldung(`<b>Trinkgeld!</b> ${zufall(T.gold.trinkgeld).replace('{n}', kurz(menge))}`, 'gold-toast');
  } else if (r < 0.66) {
    buffDazu('prod', 7, 77000, 'Gurkerl-Rausch');
    meldung(`<b>${zufall(T.gold.rausch)}</b>`, 'gold-toast');
  } else if (r < 0.8) {
    buffDazu('klick', 777, 13000, 'Mittagsansturm');
    meldung(`<b>${zufall(T.gold.ansturm)}</b>`, 'gold-toast');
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
  S.buffs = S.buffs.filter((b) => b.name !== name);
  S.buffs.push({ art, mal, bis: Date.now() + dauerMs, dauer: dauerMs, name });
  buffsZeichnen();
}

let regenSumme = 0;
function semmelregen() {
  const anzahl = 24;
  regenSumme = 0;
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
        const g = proSekunde() * 3 + klickWert() * 3 + 7;
        verdienen(g);
        regenSumme += g;
        S.gefangen++;
        gOp({ t: 'plus', n: g, gef: 1 });
        Ton.fang();
        plusZeigen(e.clientX, e.clientY, '+' + kurz(g), 'gross');
        b.remove();
        clearTimeout(semmelregen._t);
        semmelregen._t = setTimeout(() => { if (regenSumme > 0) kassa('Semmelregen eingesammelt', regenSumme); regenSumme = 0; }, 5000);
      }, { once: true });
    }, i * 320 + Math.random() * 200);
  }
}

/* ================= Stempel ================= */

function stempelPruefen() {
  const neu = STEMPEL.filter((st) => !S.stempel.includes(st.id) && st.pruef(S));
  if (!neu.length) return;
  for (const st of neu) S.stempel.push(st.id);
  gOp({ t: 'stempel', ids: neu.map((st) => st.id) });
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
    ol.append(li);
  });
  $('#stempel-stand').textContent = `${S.stempel.length} von ${STEMPEL.length} gestempelt.`;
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
  const ol = $('#kassabuch');
  ol.textContent = '';
  if (!S.kassa.length) {
    ol.innerHTML = '<li><span class="leer-k">Noch keine Einträge.</span></li>';
    return;
  }
  for (const e of [...S.kassa].reverse()) {
    const li = document.createElement('li');
    const zeit = new Date(e.t);
    const heute = zeit.toDateString() === new Date().toDateString();
    li.innerHTML = '<span class="zeit"></span><span class="was"></span><span class="betrag"></span>';
    li.children[0].textContent = heute ? zeit.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }) : zeit.toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric' });
    li.children[1].textContent = e.text;
    li.children[2].textContent = (e.b < 0 ? '−' : '+') + kurzAb(Math.abs(e.b));
    li.children[2].classList.add(e.b < 0 ? 'minus' : 'plus-b');
    ol.append(li);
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
    gold: S.gold, gefangen: S.gefangen, beginn: S.beginn, geraeusche: S.geraeusche, musik: S.musik, menge: S.menge,
    nacht: S.nacht, frueh: S.frueh, wochenende: S.wochenende, kassa: S.kassa, spieler: S.spieler, syncCode: S.syncCode,
  };
  const verloren = S.bank;
  gOp({ t: 'neu' });
  S = Object.assign(neuerStand(), behalten, { stamm: S.stamm + plus, neu: S.neu + 1, laufBeginn: Date.now(), flappy: S.flappy });
  kassa('Neu aufgesperrt, Kassa geleert', -verloren);
  allesNeu();
  stempelPruefen();
  speichern();
  melden(true);
  Ton.tuer();
  meldung(`<b>Neu aufgesperrt.</b> ${nf0.format(S.stamm)} Stammkunden halten dir die Treue.`);
}

/* ================= Meldungen ================= */

function meldung(html, klasse = '') {
  const d = document.createElement('div');
  d.className = 'toast ' + klasse;
  d.innerHTML = html;
  el.toasts.append(d);
  while (el.toasts.childElementCount > 3) el.toasts.firstChild.remove();
  setTimeout(() => { d.classList.add('raus'); setTimeout(() => d.remove(), 450); }, 5000);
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

let zuletztGemeldet = { alle: -1, name: '', t: 0 };
async function melden(sofort) {
  // Erst ab 100 Wurstsemmeln in die Bestenliste, damit neue Geräte keine leeren Einträge anlegen
  if (!lbAktiv() || !aktiv || G || S.alle < 100) return;
  const jetzt = Date.now();
  if (!sofort && jetzt - zuletztGemeldet.t < 50000) return;
  if (Math.floor(S.alle) === zuletztGemeldet.alle && S.spieler.name === zuletztGemeldet.name) return;
  zuletztGemeldet = { alle: Math.floor(S.alle), name: S.spieler.name, t: jetzt };
  try {
    const r = await lb('rpc/punkte_melden', {
      method: 'POST',
      body: JSON.stringify({
        p_id: S.spieler.id, p_geheim: S.spieler.geheim, p_name: S.spieler.name,
        p_semmeln: Math.floor(S.alle), p_rate: Math.floor(D.basis * 10) / 10,
      }),
    });
    if (!r.ok) zuletztGemeldet.alle = -1;
  } catch (e) { zuletztGemeldet.alle = -1; }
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
  await melden(true);
  try {
    const r = await lb('bestenliste_oeffentlich?select=*&order=semmeln.desc&limit=100');
    if (!r.ok) throw new Error(r.status);
    const zeilenDaten = await r.json();
    await adminPruefen();
    $('#beste-admin-kopf').hidden = !istAdmin;
    tb.textContent = '';
    let ichDrin = false;
    zeilenDaten.forEach((z, i) => {
      const tr = document.createElement('tr');
      if (z.id === S.spieler.id) { tr.className = 'ich'; ichDrin = true; }
      tr.innerHTML = '<td></td><td></td><td class="zahl"></td><td class="zahl"></td>';
      tr.children[0].textContent = i + 1;
      tr.children[1].textContent = z.name;
      if (typeof z.mitglieder === 'number') {
        const art = document.createElement('span');
        art.className = 'art';
        art.textContent = `Gruppe · ${z.mitglieder}`;
        tr.children[1].append(art);
        if (G && z.name === G.name) { tr.className = 'ich'; }
      }
      tr.children[2].textContent = kurzAb(z.semmeln);
      tr.children[3].textContent = rate(z.pro_sekunde);
      if (istAdmin) {
        const td = document.createElement('td');
        if (z.id !== S.spieler.id) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'loeschen';
          b.textContent = 'Löschen';
          b.addEventListener('click', () => eintragLoeschen(z, b));
          td.append(b);
        }
        tr.append(td);
      }
      tb.append(tr);
    });
    if (!ichDrin && !G) {
      const c = await lb(`bestenliste_oeffentlich?select=id&semmeln=gt.${Math.floor(S.alle)}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } });
      const anzahl = Number((c.headers.get('content-range') || '').split('/')[1]);
      if (isFinite(anzahl)) {
        const tr = document.createElement('tr');
        tr.className = 'ich';
        tr.innerHTML = '<td></td><td></td><td class="zahl"></td><td class="zahl"></td>';
        tr.children[0].textContent = anzahl + 1;
        tr.children[1].textContent = S.spieler.name;
        tr.children[2].textContent = kurzAb(S.alle);
        tr.children[3].textContent = rate(D.basis);
        if (istAdmin) tr.append(document.createElement('td'));
        tb.append(tr);
      }
    }
    status.textContent = G
      ? `Gezählt werden alle Wurstsemmeln, die je gemacht wurden. Du spielst gerade in der Gruppe „${G.name}“.`
      : `Gezählt werden alle Wurstsemmeln, die du je gemacht hast. Du spielst als „${S.spieler.name}“.`;
  } catch (e) {
    status.textContent = 'Die Bestenliste ist gerade nicht erreichbar. Versuch es gleich noch einmal.';
  }
}

let istAdmin = false;
async function adminPruefen() {
  try {
    const r = await lb('rpc/ist_admin', { method: 'POST', body: JSON.stringify({ p_id: S.spieler.id, p_geheim: S.spieler.geheim }) });
    istAdmin = r.ok && (await r.json()) === true;
  } catch (e) { istAdmin = false; }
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

/* ================= Sync zwischen Geräten ================= */

let zuletztSync = { alle: -1, t: 0 };
let syncLaeuft = false;
// modus: 'normal' (höchstens alle 2 Minuten ohne Fortschritt), 'sofort', 'erzwingen' (auch wenn der Server weiter ist)
async function syncHoch(modus = 'normal') {
  if (!lbAktiv() || !aktiv || G || syncLaeuft) return false;
  const jetzt = Date.now();
  if (modus === 'normal' && Math.floor(S.alle) === zuletztSync.alle && jetzt - zuletztSync.t < 600000) return true;
  syncLaeuft = true;
  let ok = false;
  try {
    S.gespeichert = jetzt;
    const r = await lb('rpc/stand_speichern', {
      method: 'POST', keepalive: true,
      body: JSON.stringify({ p_code: serverCode(S.syncCode), p_daten: S, p_alle: S.alle, p_erzwingen: modus === 'erzwingen' }),
    });
    if (r.ok) {
      ok = true;
      zuletztSync = { alle: Math.floor(S.alle), t: jetzt };
      if ((await r.json()) === 'aelter') { syncLaeuft = false; await syncRunter(); return true; }
    }
  } catch (e) { /* offline, nächstes Mal */ }
  syncLaeuft = false;
  return ok;
}

async function standHolen(code) {
  const r = await lb('rpc/stand_laden', { method: 'POST', body: JSON.stringify({ p_code: serverCode(code) }) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

function uebernehmen(d, code) {
  S = pruefen(d);
  S.syncCode = code;
  S.altCode = '';
  berechnen();
  const weg = Date.now() - S.gespeichert;
  if (weg > 1000 && D.basis > 0) verdienen(D.basis * (weg / 1000));
  zuletzt = Date.now();
  allesNeu();
  speichern();
}

// Mit einem Code verbinden: wer weiter ist, dessen Spielstand gilt dann für beide
async function verbinden(code) {
  const d = await standHolen(code);
  if (d && typeof d.umzug === 'string') return verbinden(d.umzug);
  if (!d) return 'leer';
  if ((d.alle || 0) >= S.alle) { uebernehmen(d, code); return 'uebernommen'; }
  S.syncCode = code;
  S.altCode = '';
  speichern();
  await syncHoch('erzwingen');
  return 'hochgeladen';
}

async function syncRunter() {
  if (!lbAktiv() || !aktiv || G) return;
  try {
    const d = await standHolen(S.syncCode);
    if (d && typeof d.umzug === 'string') { await verbinden(d.umzug); return; }
    if (d && (d.alle || 0) > S.alle + 1) {
      uebernehmen(d, S.syncCode);
      meldung('<b>Synchronisiert.</b> Dein Spielstand vom anderen Gerät ist jetzt auch hier.');
    }
  } catch (e) { /* offline */ }
}

// Alter 12-Zeichen-Code: Spielstand unter dem neuen, kurzen Code ablegen und unter dem alten
// einen Hinweis hinterlassen, damit andere Geräte automatisch mitwandern
async function codeUmziehen() {
  if (!S.altCode || !lbAktiv() || !aktiv || G) return;
  const alt = S.altCode;
  try {
    const d = await standHolen(alt);
    if (d && typeof d.umzug === 'string') { S.altCode = ''; await verbinden(d.umzug); return; }
    if (d && (d.alle || 0) > S.alle + 1) uebernehmen(d, S.syncCode);
    if (!(await syncHoch('erzwingen'))) return;
    const r = await lb('rpc/stand_speichern', {
      method: 'POST',
      body: JSON.stringify({ p_code: alt, p_daten: { umzug: S.syncCode }, p_alle: 1e300, p_erzwingen: true }),
    });
    if (r.ok) { S.altCode = ''; speichern(); }
  } catch (e) { /* nächstes Mal */ }
}

async function geraetVerbinden() {
  const meld = $('#sync-meldung');
  const code = $('#feld-sync').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6 && code.length !== 12) { meld.textContent = 'Der Code hat 6 Zeichen, zum Beispiel ABC-DEF.'; return; }
  if (code === S.syncCode) { meld.textContent = 'Das ist der Code von diesem Gerät. Gib ihn am anderen Gerät ein.'; return; }
  meld.textContent = 'Wird verbunden …';
  try {
    const was = await verbinden(code);
    meld.textContent = {
      leer: 'Zu diesem Code gibt es keinen Spielstand. Prüf den Code am anderen Gerät.',
      uebernommen: 'Verbunden. Du spielst jetzt mit dem Spielstand vom anderen Gerät.',
      hochgeladen: 'Verbunden. Dieses Gerät war weiter, sein Spielstand gilt jetzt für beide.',
    }[was];
    if (was !== 'leer') $('#feld-sync').value = '';
    syncCodeZeichnen();
  } catch (e) {
    meld.textContent = 'Verbinden hat nicht geklappt. Prüf die Internetverbindung.';
  }
}
function syncCodeZeichnen() { $('#sync-code').textContent = syncAnzeige(S.syncCode); }

/* ================= Gruppe ================= */

// Mehrere Leute an derselben Semmel. Jedes Gerät schickt seine Klicks und Käufe, der Server führt sie
// der Reihe nach aus, rechnet die Produktion dazu und schickt den gemeinsamen Stand zurück.
const GRUPPEN_FELDER = ['owned', 'ups', 'stempel', 'stamm', 'neu', 'klicks', 'klickSemmeln', 'gold', 'gefangen', 'nacht', 'frueh', 'wochenende', 'beginn', 'laufBeginn'];
let gruppeLaeuft = false, gruppeZuletzt = 0;

const gruppeRpc = (name, daten, keepalive) => lb('rpc/' + name, { method: 'POST', keepalive: !!keepalive, body: JSON.stringify(daten) });
// rate: Produktion pro Sekunde, mit der der Server bis zur nächsten Meldung weiterrechnet
const gruppeTun = (code, ops, version, keepalive, rate = D.basis || 0) => gruppeRpc('gruppe_tun', {
  p_code: code, p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_name: S.spieler.name, p_ops: ops, p_rate: rate, p_version: version,
}, keepalive);

async function gruppeAbgleich(keepalive) {
  if (!G || !lbAktiv() || !aktiv || gruppeLaeuft) return;
  gruppeLaeuft = true;
  const gruppe = G, ops = G.ops;
  G.ops = [];
  try {
    const r = await gruppeTun(gruppe.code, ops, gruppe.version, keepalive);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if (G !== gruppe) return;
    if (d === null) { gruppeVerlassen(false); meldung('<b>Die Gruppe gibt es nicht mehr.</b> Du spielst wieder deinen eigenen Semmelstand.'); return; }
    gruppeUebernehmen(d, ops);
  } catch (e) {
    if (G === gruppe) G.ops = ops.concat(G.ops);
  } finally {
    gruppeLaeuft = false;
    gruppeZuletzt = Date.now();
  }
}

function gruppeUebernehmen(d, gesendet) {
  const vorStamm = S.stamm;
  if (d.stand) {
    const neu = {};
    for (const k of GRUPPEN_FELDER) if (k in d.stand) neu[k] = d.stand[k];
    const behalten = { buffs: S.buffs, kassa: S.kassa, ...persoenlich(S) };
    S = pruefen({ ...S, ...neu });
    Object.assign(S, behalten);
    // was inzwischen hier passiert ist, gleich wieder draufrechnen
    for (const op of G.ops) {
      if (op.t === 'kauf') S.owned[op.i] += op.k;
      else if (op.t === 'up' && !S.ups.includes(op.id)) S.ups.push(op.id);
      else if (op.t === 'stempel') for (const id of op.ids) if (!S.stempel.includes(id)) S.stempel.push(id);
    }
    G.version = d.version;
  }
  let plus = 0, aus = 0;
  const z = { klicks: 0, klickSemmeln: 0, gold: 0, gefangen: 0 };
  for (const op of G.ops) {
    if (op.t === 'plus') { plus += op.n; z.klicks += op.k; z.klickSemmeln += op.ks; z.gold += op.gold; z.gefangen += op.gef; }
    else if (op.t === 'kauf' || op.t === 'up') aus += op.kosten;
  }
  S.bank = Math.max(0, d.bank + plus - aus);
  S.lauf = d.lauf + plus;
  S.alle = d.alle + plus;
  for (const k of Object.keys(z)) if (d.zahlen && typeof d.zahlen[k] === 'number') S[k] = d.zahlen[k] + z[k];
  zuletzt = Date.now();
  if (d.abgelehnt && d.abgelehnt.length) {
    meldung('<b>Hat nicht geklappt.</b> Jemand aus der Gruppe hat gerade dasselbe gekauft oder die Semmeln ausgegeben.');
    Ton.nein();
  }
  if (S.stamm > vorStamm && !gesendet.some((o) => o.t === 'neu')) meldung('<b>Die Gruppe hat neu aufgesperrt.</b> Mehr Stammkunden für alle.');
  // was die anderen seit dem letzten Mal gemacht haben, fliegt kurz über die Semmel
  const r = el.semmel.getBoundingClientRect();
  for (const [name, b, , ich] of d.mitglieder || []) {
    const alt = G.beitraege[name];
    G.beitraege[name] = b;
    if (ich || alt === undefined || b - alt < 1 || document.hidden) continue;
    plusZeigen(r.left + r.width * (0.2 + Math.random() * 0.6), r.top + r.height * (0.15 + Math.random() * 0.3), `${name} +${kurz(b - alt)}`, 'andere');
  }
  G.mitglieder = d.mitglieder || [];
  G.name = d.name || G.name;
  allesZeichnen();
  gruppeZeichnen();
}

const gruppeMeldung = $('#gruppe-meldung');
async function gruppeBetreten(code) {
  // die Produktion des eigenen Stands gehört nicht in die Gruppe: Rate erst einmal unverändert lassen
  const r = await gruppeTun(code, [], -1, false, -1);
  if (!r.ok) throw new Error(r.status);
  const d = await r.json();
  if (!d) return false;
  speichern(); // der eigene Stand bleibt so liegen, wie er ist
  const eigen = persoenlich(S);
  G = { code, name: d.name, version: -1, ops: [], mitglieder: [], beitraege: {} };
  S = Object.assign(neuerStand(), eigen, { buffs: [], kassa: [] });
  gruppeUebernehmen(d, []);
  zuletzt = Date.now();
  gruppeZuletzt = Date.now();
  angezeigteRate = 0;
  klickVerlauf.length = 0;
  allesNeu();
  speichern();
  tickerWechseln(true);
  return true;
}

async function gruppeGruenden() {
  const name = $('#feld-gruppe-name').value.trim().replace(/\s+/g, ' ');
  if (!nameOk(name)) { gruppeMeldung.textContent = 'Der Gruppenname braucht 2 bis 24 Buchstaben oder Ziffern.'; return; }
  gruppeMeldung.textContent = 'Wird gegründet …';
  try {
    const leer = neuerStand(), stand = {};
    for (const k of GRUPPEN_FELDER) stand[k] = leer[k];
    for (let versuch = 0; versuch < 3; versuch++) {
      const code = neuerSyncCode();
      const r = await gruppeRpc('gruppe_gruenden', { p_code: code, p_name: name, p_spieler: S.spieler.id, p_geheim: S.spieler.geheim, p_spieler_name: S.spieler.name, p_stand: stand });
      if (!r.ok) throw new Error(r.status);
      if ((await r.json()) === 'vergeben') continue;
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
    if (!(await gruppeBetreten(code))) { gruppeMeldung.textContent = 'Zu diesem Code gibt es keine Gruppe.'; return; }
    $('#feld-gruppe-code').value = '';
    gruppeMeldung.textContent = `Du bist jetzt in der Gruppe „${G.name}“.`;
  } catch (e) {
    gruppeMeldung.textContent = e.message === '404' ? 'Gruppen sind auf dem Server noch nicht eingerichtet.' : 'Beitreten hat nicht geklappt. Prüf die Internetverbindung.';
  }
}

// Zurück zum eigenen Spielstand; die Zeit dazwischen hat der eigene Betrieb weitergearbeitet
function gruppeVerlassen(amServer) {
  if (!G) return;
  if (amServer) {
    gruppeTun(G.code, G.ops, G.version, true).catch(() => {});
    gruppeRpc('gruppe_verlassen', { p_code: G.code, p_spieler: S.spieler.id, p_geheim: S.spieler.geheim }, true).catch(() => {});
  }
  const eigen = persoenlich(S);
  G = null;
  try { localStorage.removeItem(GRUPPE_SPEICHER); } catch (e) { /* egal */ }
  laden();
  Object.assign(S, eigen, { flappy: Math.max(S.flappy, eigen.flappy) });
  berechnen();
  const weg = Date.now() - S.gespeichert;
  if (weg > 1000 && D.basis > 0) {
    const menge = D.basis * weg / 1000;
    verdienen(menge);
    kassa(`Während der Gruppe (${dauerNom(weg)})`, menge);
    meldung(`<b>Zurück am eigenen Stand.</b> Deine Leute haben inzwischen ${mitWort(menge)} gemacht.`);
  }
  zuletzt = Date.now();
  angezeigteRate = 0;
  klickVerlauf.length = 0;
  allesNeu();
  speichern();
  tickerWechseln(true);
  syncRunter();
}

function gruppeZeichnen() {
  const vor = $('#ladenname-vor'), zeile = $('#gruppe-zeile');
  if (G) {
    const da = G.mitglieder.filter((m) => m[2]).length;
    setText(vor, 'Gemeinsamer Semmelstand');
    setText(el.name, G.name);
    setText(zeile, `Du bist ${S.spieler.name}${G.mitglieder.length ? ` · ${da} von ${G.mitglieder.length} da` : ''}`);
  } else {
    setText(vor, 'Semmelstand von');
    setText(el.name, S.spieler.name);
  }
  zeile.hidden = !G;
  $('#btn-name').title = G ? 'Gruppe ansehen' : 'Namen ändern';
  if ($('#dlg-optionen').open) gruppeTeilZeichnen();
}

function gruppeTeilZeichnen() {
  $('#gruppe-aus').hidden = !!G;
  $('#gruppe-an').hidden = !G;
  $('#sync-bereich').hidden = !!G;
  $('#spielstand-bereich').hidden = !!G;
  if (!G) return;
  setText($('#gruppe-name'), G.name);
  setText($('#gruppe-ich'), S.spieler.name);
  setText($('#gruppe-code'), syncAnzeige(G.code));
  const ul = $('#mitglieder');
  const schluessel = JSON.stringify(G.mitglieder);
  if (ul._k === schluessel) return;
  ul._k = schluessel;
  ul.textContent = '';
  for (const [name, beitrag, da, ich] of G.mitglieder) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="punkt"></span><span class="wer"></span><span class="beitrag"></span>';
    li.children[0].classList.toggle('da', da);
    li.children[0].title = da ? 'Gerade da' : 'Gerade nicht da';
    li.children[1].textContent = name + (ich ? ' (du)' : '');
    li.children[1].classList.toggle('ich', ich);
    li.children[2].textContent = kurzAb(beitrag);
    ul.append(li);
  }
}

/* ================= Schleife ================= */

let zuletzt = Date.now();
function schritt() {
  if (!aktiv) return;
  const jetzt = Date.now();
  const dt = (jetzt - zuletzt) / 1000;
  zuletzt = jetzt;
  if (dt <= 0) return;
  // Länger als zwei Minuten nichts passiert (Rechner im Ruhezustand): voll nachrechnen, ohne Gurkerl-Effekte
  if (G) {
    // In der Gruppe rechnet der Server die Produktion; hier nur anzeigen und Gurkerl-Extras melden
    const basis = D.basis * dt, mit = dt > 120 ? basis : proSekunde() * dt;
    verdienen(mit);
    if (mit > basis) gOp({ t: 'plus', n: mit - basis });
    return;
  }
  if (dt > 120) {
    const menge = D.basis * dt;
    if (menge > 0) {
      verdienen(menge);
      kassa(`Pause (${dauerNom(dt * 1000)})`, menge);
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
  if (++takte % 3) return;
  produzentenZeichnen();
  upsZeichnen();
  buffsZeichnen();
  rateZeichnen();
  goldPruefen();
  if (tippQuelle) tippZeichnen();
  if (G && !gruppeLaeuft && !document.hidden) {
    const andere = G.mitglieder.some((m) => m[2] && !m[3]);
    if (Date.now() - gruppeZuletzt > (G.ops.length ? 1500 : andere ? 3000 : 12000)) gruppeAbgleich();
  }
  if (takte % 12 === 0) {
    reihenZeichnen();
    const titel = `Wurstsemmeln: ${kurzAb(S.bank)}`;
    if (document.title !== titel) document.title = titel;
    stempelPruefen();
    neuZeichnen();
  }
}, 100);
setInterval(speichern, 5000);
setInterval(() => tickerWechseln(), 10000);
setInterval(() => melden(false), 60000);
// Spielstand für andere Geräte: alle drei Minuten und sofort beim Wegschalten (siehe visibilitychange)
setInterval(() => syncHoch(), 180000);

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
      kanal.postMessage({ typ: 'abgegeben', an: m.tab, stand: JSON.stringify(S), gruppe: G && { code: G.code, name: G.name, ops: G.ops } });
      if (G) G.ops = [];
    } else if (m.typ === 'abgegeben' && m.an === tabId) {
      try { S = pruefen(JSON.parse(m.stand)); } catch (err) { return; }
      G = m.gruppe ? { code: m.gruppe.code, name: m.gruppe.name, version: -1, ops: m.gruppe.ops || [], mitglieder: [], beitraege: {} } : null;
      berechnen();
      const weg = Date.now() - S.gespeichert;
      if (weg > 0 && D.basis > 0) { verdienen(D.basis * weg / 1000); }
      gruppeZuletzt = 0;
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
});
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

$('#btn-stempel').addEventListener('click', () => { stempelkarteZeichnen(); $('#dlg-stempel').showModal(); });
$('#btn-statistik').addEventListener('click', () => { statistikZeichnen(); $('#dlg-statistik').showModal(); });
$('#btn-beste').addEventListener('click', () => { $('#dlg-beste').showModal(); besteLaden(); });

function nameDialog() {
  $('#feld-name').value = S.spieler.name;
  $('#name-meldung').textContent = '';
  $('#dlg-name').showModal();
  $('#feld-name').select();
}
$('#btn-name').addEventListener('click', () => (G ? optionenOeffnen() : nameDialog()));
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
  gruppeZeichnen();
  speichern();
  melden(true);
});

const optMeldung = $('#optionen-meldung');
const loeschen = $('#btn-loeschen');
function optionenOeffnen() {
  optMeldung.textContent = '';
  $('#sync-meldung').textContent = lbAktiv() ? '' : 'Sync ist gerade nicht verfügbar.';
  gruppeMeldung.textContent = lbAktiv() ? '' : 'Gruppen sind gerade nicht verfügbar.';
  syncCodeZeichnen();
  tonZeichnen();
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  $('#mitglieder')._k = null;
  $('#dlg-optionen').showModal();
  gruppeTeilZeichnen();
}
$('#btn-optionen').addEventListener('click', optionenOeffnen);
$('#btn-gruppe-gruenden').addEventListener('click', gruppeGruenden);
$('#feld-gruppe-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') gruppeGruenden(); });
$('#btn-gruppe-beitreten').addEventListener('click', gruppeBeitreten);
$('#feld-gruppe-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') gruppeBeitreten(); });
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
$('#btn-export').addEventListener('click', async () => {
  speichern();
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  const feld = $('#feld-import');
  try {
    await navigator.clipboard.writeText(code);
    optMeldung.textContent = 'Der Spielstand ist in der Zwischenablage.';
  } catch (e) {
    feld.value = code;
    feld.select();
    optMeldung.textContent = 'Der Spielstand steht im Feld. Kopier ihn von dort.';
  }
});
$('#btn-import').addEventListener('click', () => {
  const code = $('#feld-import').value.trim();
  if (!code) { optMeldung.textContent = 'Füg zuerst einen Spielstand in das Feld ein.'; return; }
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(code))));
    const { syncCode } = S;
    S = pruefen(o);
    S.syncCode = syncCode;
    S.altCode = '';
    S.gespeichert = Date.now();
    zuletzt = Date.now();
    kassa('Spielstand geladen', 0);
    allesNeu();
    speichern();
    syncHoch('erzwingen');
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
  const { spieler, syncCode, geraeusche, musik } = S;
  S = Object.assign(neuerStand(), { spieler, syncCode, geraeusche, musik });
  zuletzt = Date.now();
  allesNeu();
  speichern();
  syncHoch('erzwingen');
  loeschen.classList.remove('scharf');
  loeschen.textContent = 'Alles löschen';
  optMeldung.textContent = 'Alles gelöscht. Frisch aufgesperrt.';
  tickerWechseln(true);
});

el.neu.addEventListener('click', () => {
  const plus = neueStammkunden();
  $('#neu-text').textContent = `Dafür kommen ${nf0.format(plus)} ${plus === 1 ? 'neuer Stammkunde' : 'neue Stammkunden'} dazu. Jeder bringt dauerhaft 2 % mehr Wurstsemmeln. Zusammen hättest du dann ${nf0.format(S.stamm + plus)}.`;
  $('#dlg-neu').showModal();
});
$('#btn-neu-ja').addEventListener('click', () => { $('#dlg-neu').close(); neuAufsperren(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { speichern(); syncHoch('sofort'); gruppeAbgleich(true); } else { schritt(); syncRunter(); gruppeZuletzt = 0; }
});
addEventListener('pagehide', speichern);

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
  buffsZeichnen();
  neuZeichnen();
  rateZeichnen();
}

laden();
gruppeLaden();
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
    kassa(`Abwesend (${dauerNom(weg)})`, menge);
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
setTimeout(() => melden(true), 3000);
if (G) gruppeAbgleich();
else (S.altCode ? codeUmziehen() : syncRunter()).then(() => syncHoch());

// Für Tests
window.Wurstsemmel = {
  get S() { return S; }, set S(v) { S = pruefen(v); allesNeu(); },
  D: () => D, zahl, kurz, allesNeu, proSekunde, klickRate, get G() { return G; }, gruppeAbgleich,
  goldJetzt: () => { naechstesGold = 0; goldPruefen(); }, semmelregen,
  goldEffekt: (r) => { goldEffekt(r, innerWidth / 2, innerHeight / 2); allesZeichnen(); },
};
})();
