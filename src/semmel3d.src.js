// 3D-Wurstsemmel. Wird mit esbuild zu ../semmel3d.js gebündelt (siehe README).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, CircleGeometry, BufferGeometry,
  Float32BufferAttribute, MeshStandardMaterial, MeshPhysicalMaterial, TextureLoader, SRGBColorSpace, RepeatWrapping,
  Vector2, DirectionalLight, HemisphereLight, PMREMGenerator, CanvasTexture, DoubleSide, ACESFilmicToneMapping,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const knopf = document.getElementById('semmel');
const foto = knopf.querySelector('img');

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
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const kamera = new PerspectiveCamera(28, 1.25, 0.1, 50);
  kamera.position.set(0, 1.75, 4.15);
  kamera.lookAt(0, -0.02, 0);

  const sonne = new DirectionalLight(0xfff1dc, 1.6);
  sonne.position.set(-3, 5, 3);
  scene.add(sonne);
  scene.add(new HemisphereLight(0xfff6e8, 0x6b4a2c, 0.55));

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
    reliefCanvas.width = reliefCanvas.height = 512;
    const c = reliefCanvas.getContext('2d');
    c.filter = 'grayscale(1) invert(1) contrast(1.4) blur(1px)';
    c.drawImage(reliefBild, 0, 0, 512, 512);
    relief.needsUpdate = true;
  };
  reliefBild.src = 'assets/tex/oben.webp';

  const semmel = new Group();
  scene.add(semmel);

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
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = t * Math.PI / 2;
    const r = 1.0 * Math.pow(Math.sin(a), 0.8) * (1 - 0.03 * Math.pow(t, 6));
    const y = 0.6 * Math.cos(a) * (1 - 0.06 * Math.sin(a * 2)) + 0.03;
    profilOben.push(new Vector2(Math.max(0.0001, r), y));
  }
  profilOben.push(new Vector2(0.98, 0.0), new Vector2(0.9, -0.03));
  profilOben.reverse(); // von unten nach oben, damit die Flächen nach außen zeigen
  const geoOben = new LatheGeometry(profilOben, 96);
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
  const matOben = new MeshStandardMaterial({ map: texOben, color: 0xd9cfc2, bumpMap: relief, bumpScale: 2.5, roughness: 0.7, metalness: 0 });
  const oben = new Mesh(geoOben, matOben);

  // Schnittflächen (Krume)
  const matKrume = new MeshStandardMaterial({ map: texKrume, color: 0xe2d2b4, roughness: 0.95, side: DoubleSide });
  const schnittOben = new Mesh(new CircleGeometry(0.91, 96), matKrume);
  schnittOben.rotation.x = Math.PI / 2;
  schnittOben.position.y = -0.03;

  const obereHaelfte = new Group();
  obereHaelfte.add(oben, schnittOben);
  obereHaelfte.position.y = 0.2;
  obereHaelfte.rotation.z = 0.035;
  obereHaelfte.rotation.x = -0.025;

  // Untere Hälfte
  const profilUnten = [new Vector2(0.0001, -0.46), new Vector2(0.62, -0.46), new Vector2(0.84, -0.44), new Vector2(0.95, -0.38),
    new Vector2(1.01, -0.27), new Vector2(1.02, -0.14), new Vector2(0.99, -0.04), new Vector2(0.92, 0.0)];
  const geoUnten = new LatheGeometry(profilUnten, 96);
  uvVonOben(geoUnten, 1.08, true);
  const unten = new Mesh(geoUnten, new MeshStandardMaterial({ map: texUnten, color: 0xf4e6d4, roughness: 0.72 }));
  const schnittUnten = new Mesh(new CircleGeometry(0.92, 96), matKrume);
  schnittUnten.rotation.x = -Math.PI / 2;
  const untereHaelfte = new Group();
  untereHaelfte.add(unten, schnittUnten);
  untereHaelfte.position.y = -0.02;

  // Extrawurst: dünne, leicht gewellte Scheiben, die über den Rand hängen
  function scheibe(r, dicke, ox, oz, hoehe, drehung, zufall) {
    const seg = 120, ringe = 16;
    const pos = [], uv = [], idx = [];
    const punkt = (i, j, unten) => {
      const th = (j / seg) * Math.PI * 2;
      const welle = 1 + 0.025 * Math.sin(th * 5 + zufall) + 0.015 * Math.sin(th * 11 + zufall * 2);
      const rr = r * (i / ringe) * welle;
      const lx = Math.cos(th) * rr, lz = Math.sin(th) * rr;
      const c = Math.cos(drehung), s = Math.sin(drehung);
      const wx = lx * c - lz * s + ox, wz = lx * s + lz * c + oz;
      const d = Math.hypot(wx, wz);
      let y = hoehe + 0.012 * Math.sin(th * 3 + zufall) * (i / ringe);
      if (d > 0.93) { const u = d - 0.93; y -= u * 0.3 + u * u * 1.4; }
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
    const grund = ruhig.matches ? 0 : 0.32;
    winkel += (grund + drall) * dt;
    drall *= Math.pow(0.12, dt);
    // Feder für das Zusammendrücken
    druckV += (-druck * 260 - druckV * 16) * dt;
    druck += druckV * dt;
    neigX += (zielX - neigX) * Math.min(1, dt * 6);
    neigZ += (zielZ - neigZ) * Math.min(1, dt * 6);
    semmel.rotation.y = winkel;
    semmel.rotation.x = 0.05 + neigX;
    semmel.rotation.z = neigZ;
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
