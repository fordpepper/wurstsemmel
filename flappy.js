// Flappy Wurstsemmel: Rechtsklick auf die Semmel. Jeder Flügelschlag zählt wie zehn Klicks.
// Wird erst geladen, wenn man es zum ersten Mal öffnet.
(() => {
'use strict';

const B = 400, H = 600, BODEN = 556;
const SCHWERE = 2050, SCHLAG = -590, MAX_FALL = 980;
const BREITE = 72, ABSTAND = 236;

const stil = document.createElement('style');
stil.textContent = `
.flappy { width: fit-content; max-width: 96vw; padding: 14px; }
.flappy .karte-kopf { align-items: center; margin-bottom: 10px; }
.flappy h2 { font-size: 21px; }
.flappy canvas { display: block; width: var(--fw); height: calc(var(--fw) * 1.5); border-radius: 10px; touch-action: none; cursor: pointer; }
.flappy canvas:focus-visible { outline-offset: 3px; }
.flappy .karte-klein { margin-top: 8px !important; text-align: center; }
`;
document.head.append(stil);

const dlg = document.createElement('dialog');
dlg.className = 'karte flappy';
dlg.setAttribute('aria-labelledby', 'flappy-titel');
dlg.innerHTML = `<div class="karte-kopf"><h2 id="flappy-titel">Flappy Wurstsemmel</h2><button type="button" class="zu" aria-label="Schließen">×</button></div>
<canvas tabindex="0" aria-label="Spielfeld. Leertaste loslassen, klicken oder tippen zum Flattern."></canvas>
<p class="karte-klein">Leertaste, Klick oder Tippen. Jeder Flügelschlag zählt wie 10 Klicks.</p>`;
document.body.append(dlg);
const cv = dlg.querySelector('canvas');
const g = cv.getContext('2d');
dlg.querySelector('.zu').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

const bild = new Image();
bild.src = 'assets/semmel-klein.webp';

let api = null;
let zustand = 'bereit', y = 0, vy = 0, weite = 0, punkte = 0, verdient = 0, auszeit = 0, wuerstel = [], plusse = [], platz = '';
let laeuft = false, zuletzt = 0, rest = 0;

// Hintergrund einmal malen: helles Schneidbrett mit Maserung
const hg = document.createElement('canvas');
hg.width = B; hg.height = H;
(() => {
  const h = hg.getContext('2d');
  const v = h.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, '#e2bb86'); v.addColorStop(1, '#d1a46c');
  h.fillStyle = v; h.fillRect(0, 0, B, H);
  let s = 3;
  const z = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 70; i++) {
    const y0 = z() * H, a = 2 + z() * 7, f = 0.004 + z() * 0.01, p = z() * 7;
    h.strokeStyle = `rgba(${z() < 0.7 ? '120,70,25' : '255,235,200'},${0.05 + z() * 0.09})`;
    h.lineWidth = 0.6 + z() * 1.8;
    h.beginPath();
    for (let x = 0; x <= B; x += 8) h.lineTo(x, y0 + Math.sin(x * f + p) * a);
    h.stroke();
  }
})();

function neu() {
  zustand = 'bereit'; y = H * 0.42; vy = 0; weite = 0; punkte = 0; verdient = 0; wuerstel = []; plusse = []; platz = '';
}

function wurstDazu(x) {
  const luecke = Math.max(124, 162 - punkte * 2);
  const vorher = wuerstel.length ? wuerstel[wuerstel.length - 1].mitte : H * 0.45;
  const oben = 70 + luecke / 2, unten = BODEN - 50 - luecke / 2;
  const mitte = Math.max(oben, Math.min(unten, vorher + (Math.random() * 2 - 1) * 190));
  wuerstel.push({ x, mitte, luecke, gezaehlt: false });
}

function schlag() {
  if (zustand === 'aus') {
    if (performance.now() < auszeit) return;
    neu();
  }
  if (zustand === 'bereit') { zustand = 'spiel'; wurstDazu(B + 60); }
  vy = SCHLAG;
  const n = api.belohnen(10);
  verdient += n;
  plusse.push({ x: 110, y: y - 26, t: 0, text: '+' + api.kurz(n) });
  if (plusse.length > 6) plusse.shift();
  api.ton('flatter');
}

function aus() {
  zustand = 'aus';
  auszeit = performance.now() + 850;
  api.ton('platsch');
  if (punkte > api.rekord()) api.rekordSetzen(punkte);
  // für die Bestenliste: nur wenn es ein neuer Rekord am Server sein könnte
  if (punkte > 0 && api.melden) {
    const lauf = punkte;
    api.melden(punkte).then((r) => { if (r && r.platz && zustand === 'aus' && punkte === lauf) platz = r.rekord > lauf ? `Dein Rekord ${r.rekord}: Platz ${r.platz}` : `Platz ${r.platz} in der Bestenliste`; });
  }
}

function schritt(dt) {
  for (const p of plusse) p.t += dt;
  plusse = plusse.filter((p) => p.t < 0.9);
  if (zustand === 'bereit') { y = H * 0.42 + Math.sin(performance.now() / 260) * 8; return; }
  if (zustand === 'aus') {
    // nach dem Aufprall fällt die Semmel noch auf das Brett
    if (y < BODEN - 20) { vy = Math.min(MAX_FALL, vy + SCHWERE * dt); y = Math.min(BODEN - 20, y + vy * dt); }
    return;
  }
  const tempo = Math.min(290, 192 + punkte * 4);
  weite += tempo * dt;
  vy = Math.min(MAX_FALL, vy + SCHWERE * dt);
  y += vy * dt;
  for (const w of wuerstel) {
    w.x -= tempo * dt;
    if (!w.gezaehlt && w.x + BREITE / 2 < 110) { w.gezaehlt = true; punkte++; api.ton('punkt'); }
  }
  if (wuerstel.length && wuerstel[0].x < -BREITE) wuerstel.shift();
  const letzte = wuerstel[wuerstel.length - 1];
  if (letzte && letzte.x < B + 60 - ABSTAND) wurstDazu(letzte.x + ABSTAND);
  // Treffer: Kreis gegen die beiden Würstel (als Rechtecke)
  const r = 15;
  if (y + r > BODEN || y - r < 0) { y = Math.max(r, Math.min(BODEN - r, y)); aus(); return; }
  const trifft = (l, o, re, u) => {
    const nx = Math.max(l, Math.min(110, re)), ny = Math.max(o, Math.min(y, u));
    return (nx - 110) ** 2 + (ny - y) ** 2 < r * r;
  };
  for (const w of wuerstel) {
    const l = w.x - BREITE / 2, re = w.x + BREITE / 2;
    if (trifft(l, -999, re, w.mitte - w.luecke / 2) || trifft(l, w.mitte + w.luecke / 2, re, 9999)) { aus(); return; }
  }
}

function wurst(x, y0, y1, kappeOben) {
  // ein langes Frankfurter Würstel mit runden Enden
  const l = x - BREITE / 2, rad = BREITE / 2;
  const v = g.createLinearGradient(l, 0, l + BREITE, 0);
  v.addColorStop(0, '#8c3f1c'); v.addColorStop(0.28, '#d9874f'); v.addColorStop(0.42, '#e9a46c');
  v.addColorStop(0.7, '#b8602f'); v.addColorStop(1, '#7a3416');
  g.fillStyle = v;
  g.beginPath();
  if (kappeOben) { g.moveTo(l, y1); g.lineTo(l, y0 + rad); g.arc(x, y0 + rad, rad, Math.PI, 0); g.lineTo(l + BREITE, y1); }
  else { g.moveTo(l, y0); g.lineTo(l, y1 - rad); g.arc(x, y1 - rad, rad, Math.PI, 0, true); g.lineTo(l + BREITE, y0); }
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(70, 25, 8, .55)'; g.lineWidth = 2; g.stroke();
  // Zipfel am Ende
  const zy = kappeOben ? y0 + 2 : y1 - 2;
  g.fillStyle = '#7a3416';
  g.beginPath(); g.ellipse(x, zy, 6, 5, 0, 0, Math.PI * 2); g.fill();
  // Glanzstreifen
  g.fillStyle = 'rgba(255, 220, 180, .28)';
  g.fillRect(l + BREITE * 0.33, kappeOben ? y0 + rad : y0, 5, Math.max(0, y1 - y0 - rad));
}

function malen() {
  g.drawImage(hg, 0, 0);
  for (const w of wuerstel) {
    wurst(w.x, -20, w.mitte - w.luecke / 2, false);
    wurst(w.x, w.mitte + w.luecke / 2, BODEN + 10, true);
  }
  // Brettkante unten, läuft mit
  g.fillStyle = '#9a6634'; g.fillRect(0, BODEN, B, H - BODEN);
  g.fillStyle = '#b27a43'; g.fillRect(0, BODEN, B, 6);
  g.strokeStyle = 'rgba(60, 30, 10, .35)'; g.lineWidth = 2;
  const off = weite % 28;
  g.beginPath();
  for (let x = -off; x < B + 28; x += 28) { g.moveTo(x, BODEN + 12); g.lineTo(x - 14, H); }
  g.stroke();
  // die Semmel
  const kipp = zustand === 'bereit' ? 0 : Math.max(-0.45, Math.min(1.25, vy / 800));
  g.save();
  g.translate(110, y);
  g.rotate(kipp);
  if (bild.complete && bild.naturalWidth) g.drawImage(bild, -27, -26, 54, 51);
  else { g.fillStyle = '#d99a52'; g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill(); }
  g.restore();
  // +Semmeln
  g.font = '800 18px Archivo, sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  for (const p of plusse) {
    g.globalAlpha = 1 - p.t / 0.9;
    g.lineWidth = 4; g.strokeStyle = 'rgba(40, 20, 5, .85)'; g.strokeText(p.text, p.x, p.y - p.t * 50);
    g.fillStyle = '#fff6e6'; g.fillText(p.text, p.x, p.y - p.t * 50);
  }
  g.globalAlpha = 1;
  // Punkte und Hinweise
  const text = (t, x, yy, groesse) => {
    g.font = `800 ${groesse}px Archivo, sans-serif`;
    g.lineWidth = groesse / 5; g.strokeStyle = 'rgba(40, 20, 5, .9)'; g.strokeText(t, x, yy);
    g.fillStyle = '#fff6e6'; g.fillText(t, x, yy);
  };
  if (zustand !== 'bereit') text(String(punkte), B / 2, 64, 46);
  if (zustand === 'bereit') {
    text('Bereit?', B / 2, H * 0.3, 38);
    text('Leertaste loslassen oder klicken', B / 2, H * 0.58, 18);
    if (api.rekord()) text('Rekord: ' + api.rekord(), B / 2, H * 0.64, 18);
  } else if (zustand === 'aus') {
    text('Aus!', B / 2, H * 0.3, 44);
    text(`${punkte} Würstel geschafft, Rekord ${api.rekord()}`, B / 2, H * 0.38, 18);
    text(`+${api.kurz(verdient)} Wurstsemmeln`, B / 2, H * 0.44, 20);
    if (platz) text(platz, B / 2, H * 0.5, 18);
    if (performance.now() >= auszeit) text('Nochmal: Leertaste oder Klick', B / 2, H * 0.62, 18);
  }
}

function frame(t) {
  if (!dlg.open) { laeuft = false; return; }
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (t - zuletzt) / 1000);
  zuletzt = t;
  // feste Schritte, damit die Physik auf jedem Bildschirm gleich ist
  rest += dt;
  while (rest >= 1 / 120) { schritt(1 / 120); rest -= 1 / 120; }
  malen();
}

function groesse() {
  const w = Math.max(220, Math.min(innerWidth * 0.92 - 28, (innerHeight * 0.9 - 110) / 1.5, 420));
  dlg.style.setProperty('--fw', w + 'px');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * 1.5 * dpr);
  g.setTransform(cv.width / B, 0, 0, cv.height / H, 0, 0);
}

// Leertaste: erst beim Loslassen, gedrückt halten zählt nur einmal
dlg.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); }
}, true);
dlg.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); schlag(); }
}, true);
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.focus(); schlag(); });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { if (dlg.open) groesse(); });

window.Flappy = {
  oeffnen(a) {
    api = a;
    neu();
    groesse();
    dlg.showModal();
    cv.focus();
    if (!laeuft) { laeuft = true; zuletzt = performance.now(); rest = 0; requestAnimationFrame(frame); }
  },
};
})();
