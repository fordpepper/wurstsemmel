// 3D-Wurstsemmel. Wird mit esbuild zu ../semmel3d.js gebündelt (siehe README).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, CircleGeometry, BufferGeometry,
  Float32BufferAttribute, MeshStandardMaterial, MeshPhysicalMaterial, TextureLoader, SRGBColorSpace, RepeatWrapping,
  Vector2, Vector3, DirectionalLight, HemisphereLight, PMREMGenerator, CanvasTexture, DoubleSide, ACESFilmicToneMapping,
  Color,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const knopf = document.getElementById('semmel');

function start() {
  const canvas = document.createElement('canvas');
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  if (!renderer.getContext()) return;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const kamera = new PerspectiveCamera(28, 1.25, 0.1, 50);
  kamera.position.set(0, 1.75, 4.15);
  kamera.lookAt(0, -0.02, 0);

  // Kräftiges Licht von schräg oben, warmes Gegenlicht von hinten: mehr Form, mehr Tiefe
  const sonne = new DirectionalLight(0xfff0d8, 2.5);
  sonne.position.set(-3.2, 4.5, 2.6);
  scene.add(sonne);
  const gegen = new DirectionalLight(0xffd29a, 1.3);
  gegen.position.set(2.5, 1.6, -3.5);
  scene.add(gegen);
  const fuell = new DirectionalLight(0xdfe8ff, 0.35);
  fuell.position.set(3, 0.5, 3);
  scene.add(fuell);
  scene.add(new HemisphereLight(0xfff6e8, 0x4a3020, 0.3));

  const lader = new TextureLoader();
  const tex = (url, wieder) => {
    const t = lader.load(url, () => { geladen++; });
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (wieder) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(wieder, wieder); }
    return t;
  };
  let geladen = 0;
  const texOben = tex('assets/tex/oben.webp');
  const texUnten = tex('assets/tex/unten.webp');
  const texKrume = tex('assets/tex/krume.webp', 2);
  const texWurst = tex('assets/tex/wurst.webp', 1.4);

  // Relief für die Kaiser-Einschnitte: aus dem Foto, die hellen Falten liegen tiefer
  const reliefCanvas = document.createElement('canvas');
  const relief = new CanvasTexture(reliefCanvas);
  const reliefBild = new Image();
  reliefBild.onload = () => {
    // Hochpass: nur die Falten und die Kruste, nicht die Helligkeit des Fotos
    const N = 512;
    reliefCanvas.width = reliefCanvas.height = N;
    const c = reliefCanvas.getContext('2d', { willReadFrequently: true });
    c.filter = 'grayscale(1)';
    c.drawImage(reliefBild, 0, 0, N, N);
    const scharf = c.getImageData(0, 0, N, N);
    c.filter = 'grayscale(1) blur(14px)';
    c.drawImage(reliefBild, 0, 0, N, N);
    const weich = c.getImageData(0, 0, N, N);
    const d = scharf.data, w = weich.data;
    for (let i = 0; i < d.length; i += 4) {
      // helle Falten liegen tiefer, dazu eine Grundwölbung zur Mitte hin
      const v = 150 - (d[i] - w[i]) * 2.6;
      d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v));
    }
    c.filter = 'none';
    c.putImageData(scharf, 0, 0);
    c.filter = 'blur(1.2px)';
    c.drawImage(reliefCanvas, 0, 0);
    relief.needsUpdate = true;
  };
  reliefBild.src = 'assets/tex/oben.webp';

  const semmel = new Group();
  scene.add(semmel);

  // Nichts an einer echten Semmel ist perfekt rund: Radius und Höhe leicht verbeulen
  const beule = (th, a, b, c) => 1 + 0.032 * Math.sin(2 * th + a) + 0.022 * Math.sin(3 * th + b) + 0.012 * Math.sin(5 * th + c);
  function verbeulen(geo, a, b, c, hoehe) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const th = Math.atan2(z, x);
      const f = beule(th, a, b, c);
      p.setXYZ(i, x * f, y + (hoehe ? hoehe * Math.max(0, y) * Math.sin(2 * th + b + 0.7) : 0), z * f);
    }
    geo.computeVertexNormals();
  }

  // Planare UV-Projektion von oben (für Kuppel und Boden)
  function uvVonOben(geo, r, spiegeln) {
    const p = geo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      uv[i * 2] = 0.5 + (spiegeln ? -x : x) / (2 * r);
      uv[i * 2 + 1] = 0.5 - z / (2 * r);
    }
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  }

  // Obere Hälfte: Kuppel
  const profilOben = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const a = t * Math.PI / 2;
    const r = 1.0 * Math.pow(Math.sin(a), 0.8) * (1 - 0.03 * Math.pow(t, 6));
    const y = 0.6 * Math.cos(a) * (1 - 0.06 * Math.sin(a * 2)) + 0.03;
    profilOben.push(new Vector2(Math.max(0.0001, r), y));
  }
  profilOben.push(new Vector2(0.98, 0.0), new Vector2(0.9, -0.03));
  profilOben.reverse(); // von unten nach oben, damit die Flächen nach außen zeigen
  const geoOben = new LatheGeometry(profilOben, 180);
  // Kuppel "abrollen": Abstand vom Scheitel entlang der Oberfläche statt senkrechter Projektion,
  // so wird das Foto an den Seiten nicht in Streifen gezogen
  {
    const n = profilOben.length;
    const bogen = new Array(n).fill(0);
    for (let j = n - 2; j >= 0; j--) bogen[j] = bogen[j + 1] + profilOben[j].distanceTo(profilOben[j + 1]);
    let rand = n - 1; // Index des breitesten Punkts (Äquator)
    profilOben.forEach((p, j) => { if (p.x > profilOben[rand].x) rand = j; });
    const p = geoOben.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const j = i % n;
      const rho = Math.min(1.06, bogen[j] / bogen[rand]) * 0.47;
      const x = p.getX(i), z = p.getZ(i);
      const th = Math.atan2(z, x);
      uv[i * 2] = 0.5 + Math.cos(th) * rho;
      uv[i * 2 + 1] = 0.5 - Math.sin(th) * rho;
    }
    geoOben.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  }
  verbeulen(geoOben, 0.4, 1.9, 0.8, 0.09);
  const matOben = new MeshStandardMaterial({ map: texOben, color: 0xd9cfc2, bumpMap: relief, bumpScale: 4, displacementMap: relief, displacementScale: 0.07, displacementBias: -0.04, roughness: 0.66, metalness: 0 });
  const oben = new Mesh(geoOben, matOben);

  // Schnittflächen (Krume)
  const matKrume = new MeshStandardMaterial({ map: texKrume, color: 0xe2d2b4, roughness: 0.95, side: DoubleSide });
  const geoSchnittOben = new CircleGeometry(0.91, 96);
  geoSchnittOben.rotateX(Math.PI / 2);
  verbeulen(geoSchnittOben, 0.4, 1.9, 0.8, 0);
  const schnittOben = new Mesh(geoSchnittOben, matKrume);
  schnittOben.position.y = -0.03;

  const obereHaelfte = new Group();
  obereHaelfte.add(oben, schnittOben);
  obereHaelfte.position.set(0.035, 0.2, -0.02);
  obereHaelfte.rotation.set(-0.04, 0.3, 0.05);

  // Untere Hälfte
  const profilUnten = [new Vector2(0.0001, -0.46), new Vector2(0.62, -0.46), new Vector2(0.84, -0.44), new Vector2(0.95, -0.38),
    new Vector2(1.01, -0.27), new Vector2(1.02, -0.14), new Vector2(0.99, -0.04), new Vector2(0.92, 0.0)];
  const geoUnten = new LatheGeometry(profilUnten, 128);
  uvVonOben(geoUnten, 1.08, true);
  verbeulen(geoUnten, 2.2, 0.3, 1.4, 0);
  const unten = new Mesh(geoUnten, new MeshStandardMaterial({ map: texUnten, color: 0xf4e6d4, bumpMap: texKrume, bumpScale: 0.6, roughness: 0.75 }));
  const geoSchnittUnten = new CircleGeometry(0.92, 96);
  geoSchnittUnten.rotateX(-Math.PI / 2);
  verbeulen(geoSchnittUnten, 2.2, 0.3, 1.4, 0);
  const schnittUnten = new Mesh(geoSchnittUnten, matKrume);
  const untereHaelfte = new Group();
  untereHaelfte.add(unten, schnittUnten);
  untereHaelfte.position.y = -0.02;

  // Extrawurst: dünne, leicht gewellte Scheiben, die über den Rand hängen
  function scheibe(r, dicke, ox, oz, hoehe, drehung, zufall) {
    const seg = 120, ringe = 16;
    const pos = [], uv = [], idx = [];
    const punkt = (i, j, unten) => {
      const th = (j / seg) * Math.PI * 2;
      const welle = 1 + 0.04 * Math.sin(th * 3 + zufall) + 0.025 * Math.sin(th * 7 + zufall * 2) + 0.012 * Math.sin(th * 13 + zufall * 3);
      const rr = r * (i / ringe) * welle;
      const lx = Math.cos(th) * rr, lz = Math.sin(th) * rr;
      const c = Math.cos(drehung), s = Math.sin(drehung);
      const wx = lx * c - lz * s + ox, wz = lx * s + lz * c + oz;
      const d = Math.hypot(wx, wz);
      let y = hoehe + 0.018 * Math.sin(th * 3 + zufall) * (i / ringe) + 0.01 * Math.sin(th * 9 + zufall * 1.7) * (i / ringe) ** 2;
      const lasch = 0.8 + 0.5 * (0.5 + 0.5 * Math.sin(th + zufall));
      if (d > 0.93) { const u = d - 0.93; y -= (u * 0.3 + u * u * 1.4) * lasch; }
      return [wx, y - (unten ? dicke : 0), wz, 0.5 + lx / (2 * r), 0.5 + lz / (2 * r)];
    };
    const reihe = (unten) => {
      const basis = pos.length / 3;
      for (let i = 0; i <= ringe; i++) for (let j = 0; j <= seg; j++) {
        const [x, y, z, u, v] = punkt(i, j, unten);
        pos.push(x, y, z); uv.push(u, v);
      }
      for (let i = 0; i < ringe; i++) for (let j = 0; j < seg; j++) {
        const a = basis + i * (seg + 1) + j, b = a + seg + 1;
        if (unten) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      return basis;
    };
    const o = reihe(false), u = reihe(true);
    const rand = ringe * (seg + 1);
    for (let j = 0; j < seg; j++) {
      const a = o + rand + j, b = u + rand + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const matWurst = new MeshPhysicalMaterial({ map: texWurst, color: 0xf2c4c0, roughness: 0.45, clearcoat: 0.15, clearcoatRoughness: 0.6, side: DoubleSide });
  const wurst = new Group();
  [[0.9, 0.16, -0.08, 0.035, 0.3, 1.2], [0.88, -0.18, 0.07, 0.07, 2.1, 3.4], [0.88, 0.03, 0.17, 0.105, 4.0, 5.1]]
    .forEach(([r, ox, oz, h, dreh, z]) => wurst.add(new Mesh(scheibe(r, 0.022, ox, oz, h, dreh, z), matWurst)));

  semmel.add(untereHaelfte, wurst, obereHaelfte);
  semmel.rotation.x = 0.05;

  /* ---- Bewegung ---- */
  let breite = 0, hoehe = 0;
  function groesse() {
    const r = knopf.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (w === breite && h === hoehe) return;
    breite = w; hoehe = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
  }
  new ResizeObserver(groesse).observe(knopf);

  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let winkel = 0.6, drall = 0, druck = 0, druckV = 0, neigX = 0, neigZ = 0, zielX = 0, zielZ = 0;
  let zuletzt = performance.now();

  knopf.addEventListener('pointermove', (e) => {
    const r = knopf.getBoundingClientRect();
    zielX = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    zielZ = -((e.clientX - r.left) / r.width - 0.5) * 0.35;
  });
  knopf.addEventListener('pointerleave', () => { zielX = 0; zielZ = 0; });

  window.Semmel3D = {
    druck() { druckV -= 7; drall += 1.3; },
  };

  function frame(jetzt) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    if (document.hidden) return;
    groesse();
    const grund = ruhig.matches ? 0 : 0.4;
    winkel += (grund + drall) * dt;
    drall *= Math.pow(0.12, dt);
    // Feder für das Zusammendrücken
    druckV += (-druck * 260 - druckV * 16) * dt;
    druck += druckV * dt;
    neigX += (zielX - neigX) * Math.min(1, dt * 6);
    neigZ += (zielZ - neigZ) * Math.min(1, dt * 6);
    // langsames Kippen, damit man abwechselnd mehr von oben und mehr von der Seite sieht
    const t = jetzt / 1000;
    const kipp = ruhig.matches ? 0 : 0.16 * Math.sin(t * 0.45);
    semmel.rotation.y = winkel;
    semmel.rotation.x = 0.08 + kipp + neigX;
    semmel.rotation.z = neigZ + (ruhig.matches ? 0 : 0.05 * Math.sin(t * 0.31));
    semmel.position.y = ruhig.matches ? 0 : 0.03 * Math.sin(t * 0.9);
    const sq = Math.max(-0.12, Math.min(0.12, druck));
    semmel.scale.set(1 - sq * 0.45, 1 + sq, 1 - sq * 0.45);
    renderer.render(scene, kamera);
  }

  // Erst umschalten, wenn die Texturen da sind, damit nichts leer aufblitzt
  const warten = () => {
    if (geladen < 4) { setTimeout(warten, 50); return; }
    knopf.classList.add('drei-d');
    knopf.prepend(canvas);
    groesse();
    requestAnimationFrame(frame);
  };
  warten();
}

start();

/* ================= Goldenes Gurkerl in 3D ================= */

function gurkerlGeometrie() {
  // Glattes, an den Enden gerundetes Profil, dann Warzen und eine leichte Krümmung
  const L = 1.35, profil = [];
  for (let i = 0; i <= 80; i++) {
    const y = -L + (2 * L * i) / 80;
    const t = y / L;
    const r = 0.43 * Math.pow(Math.max(0, 1 - t * t), 0.42) * (1 - 0.1 * t) * (1 + 0.06 * Math.sin(t * 5.3 + 0.8) + 0.03 * Math.sin(t * 11 + 2));
    profil.push(new Vector2(Math.max(0.0001, r), y));
  }
  const g = new LatheGeometry(profil, 120);
  const p = g.attributes.position;
  const v = new Vector3();
  const warzen = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 140; i++) warzen.push([(rnd() - 0.5) * 2.2, rnd() * Math.PI * 2, 0.018 + rnd() * 0.026]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = Math.hypot(v.x, v.z);
    if (r < 0.0002) continue;
    const th = Math.atan2(v.z, v.x);
    let h = 0;
    for (const [wy, wt, groesse] of warzen) {
      const dt = Math.atan2(Math.sin(th - wt), Math.cos(th - wt)) * 0.45;
      const dd = (v.y - wy) ** 2 + dt * dt;
      if (dd < 0.05) h += groesse * Math.exp(-dd / 0.0045);
    }
    h *= Math.min(1, r / 0.25);
    const f = (r + h) / r;
    v.x *= f; v.z *= f;
    v.x += 0.28 * (1 - (v.y / L) ** 2) + 0.06 * Math.sin(v.y * 2.3 + 0.5);
    v.z += 0.05 * Math.sin(v.y * 1.7 + 1.1);
    const th2 = Math.atan2(v.z, v.x);
    v.x *= 1 + 0.04 * Math.sin(th2 * 2 + v.y);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

window.Gurkerl3D = {
  erzeuge(knopfGold) {
    const canvas = document.createElement('canvas');
    let r;
    try { r = new WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = ACESFilmicToneMapping;
    r.setClearColor(0, 0);
    const sc = new Scene();
    const pm = new PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.02).texture;
    pm.dispose();
    const k = new PerspectiveCamera(30, 1.4, 0.1, 30);
    k.position.set(0, 0, 4.2);
    const l1 = new DirectionalLight(0xfff2cc, 2.2); l1.position.set(-2, 3, 3); sc.add(l1);
    const l2 = new DirectionalLight(0xffc860, 1.2); l2.position.set(3, -1, -2); sc.add(l2);
    const gurkerl = new Mesh(gurkerlGeometrie(), new MeshPhysicalMaterial({
      color: new Color(0xe9b335), metalness: 0.9, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25,
    }));
    gurkerl.rotation.z = Math.PI / 2 + 0.3;
    const halter = new Group(); halter.add(gurkerl); sc.add(halter);
    knopfGold.prepend(canvas);
    knopfGold.classList.add('drei-d');
    let lebt = true, w0 = 0, h0 = 0;
    const loop = (t) => {
      if (!lebt) return;
      requestAnimationFrame(loop);
      const b = knopfGold.getBoundingClientRect();
      if (b.width !== w0 || b.height !== h0) {
        w0 = b.width; h0 = b.height;
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        r.setSize(w0, h0, false);
        k.aspect = w0 / h0; k.updateProjectionMatrix();
      }
      halter.rotation.y = t / 700;
      halter.rotation.x = 0.35 * Math.sin(t / 900);
      r.render(sc, k);
    };
    requestAnimationFrame(loop);
    return () => { lebt = false; r.dispose(); r.forceContextLoss(); };
  },
};
