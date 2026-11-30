// Geräusche und Musik, alles live mit der Web Audio API erzeugt: keine Tondateien.
// Die Musik wird laufend neu komponiert (Akkordfolgen, Motive, Begleitung, Instrumente, Tonart, Tempo),
// darum wiederholt sie sich auch nach Stunden nicht.
(() => {
'use strict';

let ac = null, haupt, sfxBus, musikBus, hallBus, rauschen;
const stand = { geraeusche: true, musik: true, entsperrt: false };
const zufall = Math.random;
const wahl = (a) => a[Math.floor(zufall() * a.length)];
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function kontext() {
  if (!stand.entsperrt) return null;
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return null; }
    haupt = ac.createDynamicsCompressor();
    haupt.threshold.value = -14; haupt.ratio.value = 4;
    haupt.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(haupt);
    musikBus = ac.createGain(); musikBus.gain.value = 0; musikBus.connect(haupt);
    // Hall: ein kurzer, dunkler Raum aus abklingendem Rauschen
    const len = Math.floor(ac.sampleRate * 1.8);
    const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      let w = 0;
      for (let i = 0; i < len; i++) { w = w * 0.6 + (zufall() * 2 - 1) * 0.4; d[i] = w * Math.exp(-i / (ac.sampleRate * 0.42)); }
    }
    const hall = ac.createConvolver(); hall.buffer = ir;
    hallBus = ac.createGain(); hallBus.gain.value = 0.9;
    hallBus.connect(hall).connect(haupt);
    rauschen = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
    const r = rauschen.getChannelData(0);
    for (let i = 0; i < r.length; i++) r[i] = zufall() * 2 - 1;
    bisse = Array.from({ length: 6 }, (_, k) => bissMachen(k));
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

// Biss in eine Kaisersemmel, einmal vorberechnet (sechs Varianten): viele kleine Krustensplitter,
// die schnell leiser werden, ein weicher Klang von der Krume darunter und ein dumpfer Unterton.
// Beim Klick wird nur noch eine fertige Aufnahme abgespielt; das spart Rechenzeit.
let bisse = [];
function bissMachen(k) {
  const sr = ac.sampleRate, n = Math.floor(sr * 0.16);
  const buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
  // Krustensplitter: kurze Rauschstöße durch einen Resonator (2 bis 6 kHz)
  const splitter = 9 + Math.floor(zufall() * 7);
  for (let j = 0; j < splitter; j++) {
    const t0 = Math.floor(sr * 0.065 * Math.pow(zufall(), 1.6)), len = Math.floor(sr * (0.0015 + zufall() * 0.004));
    const f = 1800 + zufall() * 4200, rr = 0.985 - zufall() * 0.02, w = 2 * Math.PI * f / sr;
    const a1 = 2 * rr * Math.cos(w), a2 = -rr * rr;
    const laut = (0.55 + zufall() * 0.45) * Math.exp(-t0 / (sr * 0.05));
    let y1 = 0, y2 = 0;
    for (let i = 0; i < len * 6 && t0 + i < n; i++) {
      const x = i < len ? (zufall() * 2 - 1) * (1 - i / len) : 0;
      const y = x + a1 * y1 + a2 * y2;
      y2 = y1; y1 = y;
      d[t0 + i] += y * laut * 0.08;
    }
  }
  // Krume: weiches, tiefes Rauschen
  let lp = 0;
  for (let i = 0; i < n; i++) {
    lp += 0.08 * ((zufall() * 2 - 1) - lp);
    d[i] += lp * 0.5 * Math.exp(-i / (sr * 0.035));
  }
  // dumpfer Unterton
  const f0 = 95 + k * 9 + zufall() * 15;
  for (let i = 0; i < n; i++) d[i] += Math.sin(2 * Math.PI * f0 * i / sr * (1 - i / n * 0.4)) * 0.22 * Math.exp(-i / (sr * 0.025)) * Math.min(1, i / (sr * 0.002));
  // alle Varianten gleich laut (nach Energie), ohne zu übersteuern
  let max = 0, e = 0;
  for (let i = 0; i < n; i++) { max = Math.max(max, Math.abs(d[i])); e += d[i] * d[i]; }
  const f = Math.min(0.09 / (Math.sqrt(e / n) || 1), 0.95 / (max || 1));
  for (let i = 0; i < n; i++) d[i] *= f;
  return buf;
}

// kleine Bausteine
function huelle(g, t, spitze, an, ab) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(spitze, t + an);
  g.gain.exponentialRampToValueAtTime(0.0001, t + an + ab);
}
function osz(typ, f, t, ende) {
  const o = ac.createOscillator(); o.type = typ; o.frequency.value = f;
  o.start(t); o.stop(ende);
  return o;
}
function verstaerker(ziel, hall) {
  const g = ac.createGain(); g.connect(ziel);
  if (hall) { const s = ac.createGain(); s.gain.value = hall; g.connect(s).connect(hallBus); }
  return g;
}
function geraeusch(t, dauer, typ, f, q, laut, ziel, rate = 1) {
  const s = ac.createBufferSource(); s.buffer = rauschen; s.playbackRate.value = rate;
  const fi = ac.createBiquadFilter(); fi.type = typ; fi.frequency.value = f; fi.Q.value = q;
  const g = verstaerker(ziel);
  huelle(g, t, laut, 0.003, dauer);
  s.connect(fi).connect(g);
  s.start(t, zufall() * 0.3, dauer + 0.05);
}
// Glocke mit unharmonischen Teiltönen
function glocke(f, t, laut, dauer, ziel = sfxBus, hall = 0.25) {
  const g = verstaerker(ziel, hall);
  [[1, 1, 1], [2.0, 0.35, 0.6], [2.76, 0.28, 0.45], [5.4, 0.1, 0.25]].forEach(([m, a, d]) => {
    if (f * m > 12000) return; // unhörbar hoch, spart Rechenzeit
    const e = ac.createGain();
    huelle(e, t, laut * a, 0.003, dauer * d);
    osz('sine', f * m, t, t + dauer * d + 0.05).connect(e).connect(g);
  });
}

/* ================= Geräusche ================= */

const G = {
  // Biss in die Semmel: zwei, drei knusprige Splitter und ein weicher Unterton
  knusper() {
    const q = ac.createBufferSource();
    q.buffer = wahl(bisse);
    q.playbackRate.value = 0.9 + zufall() * 0.22;
    const g = ac.createGain();
    g.gain.value = 0.42 + zufall() * 0.12;
    q.connect(g).connect(sfxBus);
    q.start();
  },
  // Registrierkassa: Klacken, dann zwei Glocken
  kauf() {
    const t = ac.currentTime;
    geraeusch(t, 0.025, 'highpass', 2500, 0.7, 0.25, sfxBus);
    glocke(1568, t + 0.03, 0.11, 0.9);
    glocke(2093, t + 0.09, 0.09, 1.1);
  },
  verbesserung() {
    const t = ac.currentTime;
    glocke(1319, t, 0.09, 0.8);
    glocke(1976, t + 0.08, 0.08, 1.2);
  },
  // Goldenes Gurkerl taucht auf: leises Funkeln, damit man hinschaut
  goldDa() {
    const t = ac.currentTime;
    [2637, 3136, 3520, 3951].forEach((f, i) => glocke(f, t + i * 0.07, 0.025, 0.6, sfxBus, 0.5));
  },
  gold() {
    const t = ac.currentTime;
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => glocke(f, t + i * 0.06, 0.07, 1.0, sfxBus, 0.4));
    geraeusch(t, 0.5, 'highpass', 6000, 0.5, 0.05, sfxBus);
  },
  stempel() {
    const t = ac.currentTime;
    geraeusch(t, 0.12, 'lowpass', 500, 0.7, 0.5, sfxBus);
    geraeusch(t + 0.005, 0.05, 'bandpass', 2200, 1.2, 0.12, sfxBus);
    const o = osz('sine', 95, t, t + 0.15);
    const g = verstaerker(sfxBus); huelle(g, t, 0.25, 0.003, 0.12); o.connect(g);
  },
  fang() {
    const t = ac.currentTime;
    const o = osz('sine', 700 + zufall() * 200, t, t + 0.12);
    o.frequency.exponentialRampToValueAtTime(1700 + zufall() * 300, t + 0.06);
    const g = verstaerker(sfxBus, 0.2); huelle(g, t, 0.1, 0.004, 0.09); o.connect(g);
  },
  // Zu wenig Semmeln: dumpfes Holzklopfen
  nein() {
    const t = ac.currentTime;
    const o = osz('sine', 190, t, t + 0.1);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
    const g = verstaerker(sfxBus); huelle(g, t, 0.14, 0.003, 0.08); o.connect(g);
    geraeusch(t, 0.03, 'lowpass', 900, 0.8, 0.08, sfxBus);
  },
  // Flappy Wurstsemmel: Flügelschlag, Punkt, Aufprall
  flatter() {
    geraeusch(ac.currentTime, 0.08, 'bandpass', 700 + zufall() * 300, 0.8, 0.16, sfxBus, 0.5);
  },
  punkt() {
    glocke(2349, ac.currentTime, 0.045, 0.5);
  },
  platsch() {
    const t = ac.currentTime;
    geraeusch(t, 0.22, 'lowpass', 420, 0.7, 0.5, sfxBus);
    const o = osz('sine', 130, t, t + 0.25);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.2);
    const g = verstaerker(sfxBus); huelle(g, t, 0.22, 0.004, 0.2); o.connect(g);
  },
  // Türglocke beim Neu-Aufsperren
  tuer() {
    const t = ac.currentTime;
    glocke(1760, t, 0.1, 1.6, sfxBus, 0.4);
    glocke(1397, t + 0.18, 0.1, 1.8, sfxBus, 0.4);
  },
};

/* ================= Instrumente ================= */

const INSTR = {
  zither(f, t, d, v, ziel) {
    const ende = t + Math.min(2.4, d + 1.4);
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.Q.value = 1.2;
    fi.frequency.setValueAtTime(2200 + v * 2400, t);
    fi.frequency.exponentialRampToValueAtTime(500, t + 0.5);
    const g = verstaerker(ziel, 0.35); huelle(g, t, 0.16 * v, 0.004, ende - t - 0.01);
    osz('sawtooth', f, t, ende).connect(fi);
    const o2 = osz('triangle', f * 2.003, t, ende); const g2 = ac.createGain(); g2.gain.value = 0.4; o2.connect(g2).connect(fi);
    fi.connect(g);
  },
  akkordeon(f, t, d, v, ziel) {
    const ende = t + d + 0.14;
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 1500 + v * 500; fi.Q.value = 0.7;
    const g = verstaerker(ziel, 0.3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06 * v, t + 0.05);
    g.gain.setValueAtTime(0.06 * v, t + Math.max(0.05, d - 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, ende);
    // Musette: zwei leicht verstimmte Zungen
    osz('sawtooth', f, t, ende).connect(fi);
    osz('sawtooth', f * 1.0045, t, ende).connect(fi);
    const o3 = osz('square', f / 2, t, ende); const g3 = ac.createGain(); g3.gain.value = 0.35; o3.connect(g3).connect(fi);
    fi.connect(g);
  },
  floete(f, t, d, v, ziel) {
    const ende = t + d + 0.18;
    const g = verstaerker(ziel, 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.13 * v, t + 0.07);
    g.gain.setValueAtTime(0.11 * v, t + Math.max(0.07, d - 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, ende);
    const o = osz('sine', f, t, ende);
    const o2 = osz('triangle', f, t, ende); const g2 = ac.createGain(); g2.gain.value = 0.25; o2.connect(g2).connect(g);
    if (d > 0.35) {
      const lfo = osz('sine', 5 + zufall(), t + 0.2, ende); const lg = ac.createGain(); lg.gain.value = f * 0.004;
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    }
    o.connect(g);
  },
  klavier(f, t, d, v, ziel) {
    const ende = t + Math.min(3, d + 1.6);
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass';
    fi.frequency.setValueAtTime(1800 + v * 2500, t); fi.frequency.exponentialRampToValueAtTime(700, t + 1.2);
    const g = verstaerker(ziel, 0.35); huelle(g, t, 0.15 * v, 0.003, ende - t - 0.01);
    osz('triangle', f, t, ende).connect(fi);
    const o2 = osz('sine', f * 2, t, ende); const g2 = ac.createGain(); g2.gain.value = 0.3; o2.connect(g2).connect(fi);
    fi.connect(g);
  },
  glockenspiel(f, t, d, v, ziel) {
    glocke(f * 2, t, 0.05 * v, 1.6, ziel, 0.45);
  },
  bass(f, t, d, v, ziel) {
    const ende = t + Math.min(1.6, d + 0.4);
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 520;
    const g = verstaerker(ziel, 0.12); huelle(g, t, 0.26 * v, 0.008, ende - t - 0.01);
    osz('triangle', f, t, ende).connect(fi);
    osz('sine', f, t, ende).connect(fi);
    fi.connect(g);
  },
  flaeche(f, t, d, v, ziel) {
    const ende = t + d + 1.2;
    const fi = ac.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 850;
    const g = verstaerker(ziel, 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.025 * v, t + Math.min(0.9, d * 0.5));
    g.gain.setValueAtTime(0.025 * v, t + d);
    g.gain.exponentialRampToValueAtTime(0.0001, ende);
    osz('sawtooth', f * 0.997, t, ende).connect(fi);
    osz('sawtooth', f * 1.003, t, ende).connect(fi);
    fi.connect(g);
  },
};

/* ================= Komponieren ================= */

const DUR = [0, 2, 4, 5, 7, 9, 11];
const MOLL = [0, 2, 3, 5, 7, 8, 10];
// Wahrscheinlichkeiten für die nächste Stufe (0 = I … 6 = VII)
const WEITER = [
  { 3: 3, 4: 3, 5: 2, 1: 1.5, 2: 0.5 },
  { 4: 4, 6: 0.4, 3: 0.6 },
  { 5: 3, 3: 1 },
  { 4: 3, 0: 2, 1: 1.5 },
  { 0: 4, 5: 1.5, 3: 0.3 },
  { 1: 2, 3: 2.5, 4: 1 },
  { 0: 3 },
];
function gewichtet(tab) {
  let s = 0; for (const k in tab) s += tab[k];
  let r = zufall() * s;
  for (const k in tab) { r -= tab[k]; if (r <= 0) return Number(k); }
  return 0;
}

const STILE = {
  walzer: { takt: 3, tempo: [118, 150], melodie: ['akkordeon', 'zither', 'floete', 'klavier'], begleit: 'zither',
    rhythmen: [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [3], [1.5, 0.5, 1], [0.5, 0.5, 1, 1], [2, 0.5, 0.5]] },
  lied: { takt: 4, tempo: [76, 96], melodie: ['floete', 'klavier', 'zither', 'akkordeon'], begleit: 'klavier',
    rhythmen: [[1, 1, 1, 1], [2, 1, 1], [1, 0.5, 0.5, 2], [1.5, 0.5, 2], [0.5, 0.5, 1, 2], [2, 2], [1, 1, 2], [3, 1]] },
  heuriger: { takt: 4, tempo: [98, 118], melodie: ['akkordeon', 'zither', 'klavier'], begleit: 'zither',
    rhythmen: [[1, 1, 1, 1], [0.5, 0.5, 1, 1, 1], [1, 0.5, 0.5, 1, 1], [2, 1, 1], [1.5, 0.5, 1, 1], [1, 1, 2]] },
  ruhig: { takt: 4, tempo: [58, 70], melodie: ['glockenspiel', 'floete', 'klavier'], begleit: 'flaeche',
    rhythmen: [[2, 2], [4], [3, 1], [1, 1, 2], [2, 1, 1]] },
};

// Ein Stil bleibt eine ganze Weile (12 bis 22 Minuten), darin folgen viele Stücke mit neuer Tonart und Melodie
let satz = null;
function neuesStueck(vorher) {
  const jetzt = ac.currentTime;
  if (!satz || jetzt >= satz.bis) {
    const name = wahl(Object.keys(STILE).filter((s) => !satz || s !== satz.stilName));
    const st = STILE[name];
    satz = { stilName: name, bis: jetzt + (12 + zufall() * 10) * 60, bpm: st.tempo[0] + zufall() * (st.tempo[1] - st.tempo[0]) };
  }
  const stilName = satz.stilName;
  const stil = STILE[stilName];
  const moll = zufall() < (stilName === 'ruhig' ? 0.45 : 0.22);
  // neue Tonart nicht zu weit weg von der alten
  const grund = vorher ? 48 + ((vorher.grund - 48 + wahl([5, 7, 2, -2, 3, -5, 0])) % 12 + 12) % 12 : 48 + Math.floor(zufall() * 12);
  const bpm = Math.max(stil.tempo[0], Math.min(stil.tempo[1], satz.bpm * (0.94 + zufall() * 0.12)));
  const melInstr = wahl(stil.melodie);
  const zweitInstr = wahl(stil.melodie.filter((m) => m !== melInstr));
  // Hauptteil, ein Trio in einer Nachbartonart, dann noch einmal der Anfang
  const form = wahl(['AABA', 'ABAB', 'AABB', 'ABAC', 'AAB', 'ABA']) + wahl(['DDED', 'DEDE', 'DDE', 'DED']) + 'A';
  const trio = wahl([5, 5, 7, -3]);
  const teile = {};
  for (const b of new Set(form)) {
    teile[b] = teilKomponieren(stil, moll, b === 'D' || b === 'E' ? trio : b !== 'A' && zufall() < 0.45 ? wahl([5, 7, -3]) : 0);
  }
  const ablauf = [...form].map((b, i) => ({ teil: teile[b], mal: form.slice(0, i).split(b).length - 1 }));
  return { stilName, stil, moll, grund, schlag: 60 / bpm, melInstr, zweitInstr, ablauf, abschnitt: 0, takt: -2 };
}

// Ein Teil: 8 Takte, Vordersatz endet offen (V), Nachsatz geschlossen (I)
function teilKomponieren(stil, moll, verschiebung) {
  const akk = [];
  let s = 0;
  for (let t = 0; t < 8; t++) {
    if (t === 0) s = zufall() < 0.8 ? 0 : 5;
    else if (t === 3) s = 4;
    else if (t === 6) s = wahl([1, 3, 4, 1]);
    else if (t === 7) s = 0;
    else s = gewichtet(WEITER[s]);
    // im 4/4 manchmal zwei Akkorde pro Takt
    const zweiter = stil.takt === 4 && t !== 3 && t !== 7 && zufall() < 0.25 ? gewichtet(WEITER[s]) : null;
    akk.push([s, zweiter]);
  }
  const r1 = wahl(stil.rhythmen), r2 = wahl(stil.rhythmen), r3 = wahl(stil.rhythmen);
  const lang = stil.takt === 3 ? [3] : wahl([[4], [2, 2], [3, 1]]);
  const rhythmen = [r1, r2, r1, wahl([lang, r3]), r1, r2, r3, lang];
  // Melodie als Stufen (7 = Oktave), Motiv aus Takt 1 kommt in Takt 3 und 5 wieder
  const mel = [];
  let ton = 7 + wahl([0, 2, 4]);
  let motiv = null;
  rhythmen.forEach((rh, t) => {
    const noten = [];
    let pos = 0;
    const akkordBei = (p) => (akk[t][1] !== null && p >= stil.takt / 2 ? akk[t][1] : akk[t][0]);
    const akkordToene = (st) => [st, st + 2, st + 4].flatMap((x) => [x - 7, x, x + 7]);
    if ((t === 2 || t === 4) && motiv && zufall() < 0.75) {
      // Motiv wiederholen, an den neuen Akkord angepasst
      const ziel = akkordToene(akkordBei(0)).reduce((a, b) => (Math.abs(b - ton) < Math.abs(a - ton) ? b : a));
      for (const [p, d, iv] of motiv) noten.push([p, d, Math.max(2, Math.min(13, ziel + iv))]);
      ton = noten[noten.length - 1][2];
    } else {
      rh.forEach((d, k) => {
        const stark = Number.isInteger(pos) && (pos === 0 || d >= 1);
        const toene = akkordToene(akkordBei(pos));
        let ziel;
        if (t === 7 && k === rh.length - 1) ziel = toene.filter((x) => (x % 7 + 7) % 7 === 0).reduce((a, b) => (Math.abs(b - ton) < Math.abs(a - ton) ? b : a));
        else if (t === 3 && k === rh.length - 1) ziel = [4, 6, 8, 11].reduce((a, b) => (Math.abs(b - ton) < Math.abs(a - ton) ? b : a));
        else if (stark) {
          const nah = toene.filter((x) => Math.abs(x - ton) <= 4 && x >= 2 && x <= 13);
          ziel = nah.length ? wahl(nah) : ton;
        } else {
          // Durchgangston: ein Schritt, an den Rändern zurück zur Mitte
          const richtung = ton > 10 ? -1 : ton < 4 ? 1 : (zufall() < 0.5 ? 1 : -1);
          ziel = ton + richtung * (zufall() < 0.85 ? 1 : 2);
        }
        ton = Math.max(2, Math.min(13, ziel));
        // gelegentlich eine Pause statt einer Note (nicht am Taktanfang)
        if (k > 0 && zufall() < 0.07) { pos += d; return; }
        noten.push([pos, d, ton]);
        pos += d;
      });
      if (t === 0) { const a = noten[0][2]; motiv = noten.map(([p, d, x]) => [p, d, x - a]); }
    }
    mel.push(noten);
  });
  return { akk, mel, verschiebung };
}

const stufeZuMidi = (st, leiter, grund) => grund + 12 * Math.floor(st / 7) + leiter[((st % 7) + 7) % 7];

/* ================= Abspielen ================= */

let stueck = null, naechste = 0, planerId = 0;

function taktSpielen(t0) {
  const S = stueck, stil = S.stil;
  const sch = S.schlag;
  const leiter = S.moll ? MOLL : DUR;
  if (S.takt < 0) {
    // kurzes Vorspiel: nur Begleitung auf der Grundstufe
    begleitung(t0, [0, null], S, leiter, S.grund, 0.7);
    S.takt++;
    return stil.takt * sch;
  }
  const ab = S.ablauf[S.abschnitt];
  const teil = ab.teil;
  const grund = S.grund + teil.verschiebung;
  // gegen Ende langsamer werden
  const letzter = S.abschnitt === S.ablauf.length - 1 && S.takt === 7;
  const dehnung = letzter ? 1.25 : 1;
  const ritSch = sch * dehnung;
  begleitung(t0, teil.akk[S.takt], S, leiter, grund, 1, ritSch);
  const instr = ab.mal % 2 === 1 ? S.zweitInstr : S.melInstr;
  for (const [p, d, st] of teil.mel[S.takt]) {
    let m = stufeZuMidi(st, leiter, grund + 12);
    if (S.moll && ((st % 7) + 7) % 7 === 6 && teil.akk[S.takt][0] === 4) m += 1; // Leitton
    const v = (Number.isInteger(p) && p === 0 ? 0.9 : 0.72) * (0.85 + zufall() * 0.3);
    const tt = t0 + p * ritSch + (zufall() - 0.5) * 0.012;
    INSTR[instr](hz(m), tt, d * ritSch * 0.95, v, musikBus);
    // beim zweiten Mal eine zweite Stimme eine Terz darunter auf langen Noten
    if (ab.mal >= 1 && d >= 1 && instr !== 'glockenspiel') INSTR[S.melInstr](hz(stufeZuMidi(st - 2, leiter, grund + 12)), tt + 0.01, d * ritSch * 0.95, v * 0.45, musikBus);
  }
  if (letzter) {
    // Schlussakkord ausklingen lassen
    const tEnde = t0 + stil.takt * ritSch;
    [0, 2, 4].forEach((x) => INSTR[stil.begleit === 'flaeche' ? 'flaeche' : 'klavier'](hz(stufeZuMidi(x, leiter, grund)), tEnde, 2.2, 0.55, musikBus));
    INSTR.bass(hz(grund - 12), tEnde, 2.2, 0.8, musikBus);
  }
  S.takt++;
  if (S.takt >= 8) { S.takt = 0; S.abschnitt++; }
  return stil.takt * ritSch;
}

function begleitung(t0, [st1, st2], S, leiter, grund, laut, sch = S.schlag) {
  const stil = S.stil;
  const akkord = (st) => {
    const toene = [st, st + 2, st + 4].map((x) => stufeZuMidi(x, leiter, grund));
    if (S.moll && st === 4) toene[1] += 1; // Dur-Dominante in Moll
    return toene.map((m) => (m > grund + 8 ? m - 12 : m));
  };
  const bassTon = (st, quinte) => stufeZuMidi(st + (quinte ? 4 : 0), leiter, grund - 24 + 12 * (st + (quinte ? 4 : 0) > 4 ? -1 : 0) + 12);
  const B = INSTR.bass, A = INSTR[stil.begleit];
  const st = (p) => (st2 !== null && p >= stil.takt / 2 ? st2 : st1);
  const v = (x) => x * laut * (0.9 + zufall() * 0.2);
  if (S.stilName === 'walzer') {
    B(hz(bassTon(st1, S.takt % 2 === 1)), t0, sch, v(0.9), musikBus);
    [1, 2].forEach((p) => akkord(st(p)).forEach((m) => A(hz(m), t0 + p * sch + zufall() * 0.008, sch * 0.5, v(0.42), musikBus)));
  } else if (S.stilName === 'heuriger') {
    [0, 2].forEach((p) => B(hz(bassTon(st(p), p === 2)), t0 + p * sch, sch, v(0.85), musikBus));
    [1, 3].forEach((p) => akkord(st(p)).forEach((m) => A(hz(m), t0 + p * sch + zufall() * 0.008, sch * 0.45, v(0.38), musikBus)));
  } else if (S.stilName === 'lied') {
    [0, 2].forEach((p) => B(hz(bassTon(st(p), p === 2 && zufall() < 0.5)), t0 + p * sch, sch * 1.8, v(0.75), musikBus));
    const muster = wahl([[0, 1, 2, 1], [0, 2, 1, 2], [0, 1, 2, 3]]);
    for (let k = 0; k < 8; k++) {
      const tone = akkord(st(k / 2));
      const m = muster[k % 4] === 3 ? tone[0] + 12 : tone[muster[k % 4]];
      A(hz(m), t0 + k * sch / 2, sch * 0.5, v(0.3), musikBus);
    }
  } else {
    B(hz(bassTon(st1, false)), t0, sch * 3.5, v(0.55), musikBus);
    akkord(st1).forEach((m) => INSTR.flaeche(hz(m), t0, sch * 3.8, v(1), musikBus));
    if (zufall() < 0.5) akkord(st1).forEach((m, k) => INSTR.klavier(hz(m + 12), t0 + (1 + k * 0.5) * sch, sch, v(0.25), musikBus));
  }
}

function planen() {
  if (!ac || !stand.musik) return;
  // weit genug voraus, damit es auch im Hintergrund-Tab (Timer nur einmal pro Sekunde) nicht stockt
  const bis = ac.currentTime + 2.5;
  while (naechste < bis) {
    if (!stueck) { stueck = neuesStueck(null); }
    if (stueck.abschnitt >= stueck.ablauf.length) {
      // kurze Pause zwischen den Stücken, eine längere, wenn danach ein anderer Stil kommt
      naechste += stueck.schlag * stueck.stil.takt + (ac.currentTime >= satz.bis ? 6 + zufall() * 4 : 1.5 + zufall() * 2.5);
      stueck = neuesStueck(stueck);
      continue;
    }
    naechste += taktSpielen(naechste);
  }
}

function musikStarten() {
  if (!kontext() || planerId) return;
  musikBus.gain.cancelScheduledValues(ac.currentTime);
  musikBus.gain.setValueAtTime(Math.max(0.0001, musikBus.gain.value), ac.currentTime);
  musikBus.gain.linearRampToValueAtTime(0.5, ac.currentTime + 3);
  naechste = ac.currentTime + 0.3;
  stueck = null;
  satz = null;
  planerId = setInterval(planen, 400);
  planen();
}
function musikStoppen() {
  clearInterval(planerId); planerId = 0;
  if (!ac) return;
  musikBus.gain.cancelScheduledValues(ac.currentTime);
  musikBus.gain.setValueAtTime(musikBus.gain.value, ac.currentTime);
  musikBus.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4);
}
function aufraeumen() {
  // nichts an: Audio ganz anhalten, spart Strom
  if (ac && !stand.geraeusche && !stand.musik) setTimeout(() => { if (!stand.geraeusche && !stand.musik && ac.state === 'running') ac.suspend(); }, 600);
}

const Ton = {
  einstellen({ geraeusche, musik }) {
    stand.geraeusche = geraeusche; stand.musik = musik;
    if (!stand.entsperrt) return;
    if (musik) musikStarten(); else musikStoppen();
    if (geraeusche) kontext();
    aufraeumen();
  },
  // Browser erlauben Ton erst nach einer Eingabe
  entsperren() {
    if (stand.entsperrt) return;
    stand.entsperrt = true;
    if (stand.geraeusche || stand.musik) kontext();
    if (stand.musik) musikStarten();
  },
};
for (const name of Object.keys(G)) Ton[name] = () => { if (stand.geraeusche && kontext()) G[name](); };
window.Ton = Ton;
})();
