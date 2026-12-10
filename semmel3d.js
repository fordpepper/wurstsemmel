// 3D-Wurstsemmel und Goldenes Gurkerl: kleine eigene WebGL-Darstellung, ohne Bibliothek.
// Gezeichnet wird nur, solange man es sieht, und höchstens 30 Mal pro Sekunde (beim Klick flüssiger).
(() => {
'use strict';

const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

/* ================= Mathe (Spaltenmatrizen wie in WebGL) ================= */

function perspektive(fov, seite, nah, fern) {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (nah - fern);
  return new Float32Array([f / seite, 0, 0, 0, 0, f, 0, 0, 0, 0, (fern + nah) * nf, -1, 0, 0, 2 * fern * nah * nf, 0]);
}
function blick(auge, ziel) {
  let zx = auge[0] - ziel[0], zy = auge[1] - ziel[1], zz = auge[2] - ziel[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // (0,1,0) × z
  l = Math.hypot(xx, xy, xz); xx /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * auge[0] + xy * auge[1] + xz * auge[2]), -(yx * auge[0] + yy * auge[1] + yz * auge[2]), -(zx * auge[0] + zy * auge[1] + zz * auge[2]), 1]);
}
function mal(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
// Drehung um y, dann x, dann z (R = Rz·Rx·Ry) als 3×3
function drehung(ry, rx, rz) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  const ry3 = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const rx3 = [1, 0, 0, 0, cx, sx, 0, -sx, cx];
  const rz3 = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
  const m3 = (a, b) => {
    const o = new Array(9);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    return o;
  };
  return m3(rz3, m3(rx3, ry3));
}
// Modell = T · R · S, Normalen = R · S⁻¹
function modell(R, s, t) {
  return {
    m: new Float32Array([R[0] * s[0], R[1] * s[0], R[2] * s[0], 0, R[3] * s[1], R[4] * s[1], R[5] * s[1], 0,
      R[6] * s[2], R[7] * s[2], R[8] * s[2], 0, t[0], t[1], t[2], 1]),
    n: new Float32Array([R[0] / s[0], R[1] / s[0], R[2] / s[0], R[3] / s[1], R[4] / s[1], R[5] / s[1], R[6] / s[2], R[7] / s[2], R[8] / s[2]]),
  };
}

/* ================= Netze ================= */

const neuesNetz = () => ({ p: [], uv: [], ao: [], i: [], n: null });

// Gitterfläche: f(a, b) mit a, b in [0, 1] liefert [x, y, z, u, v, ao]. ringsum: b schließt sich zum Kreis.
function gitter(N, zeilen, spalten, ringsum, f, richtung) {
  const basis = N.p.length / 3;
  const sp = ringsum ? spalten : spalten + 1;
  for (let r = 0; r <= zeilen; r++) for (let c = 0; c < sp; c++) {
    const v = f(r / zeilen, c / spalten);
    N.p.push(v[0], v[1], v[2]); N.uv.push(v[3], v[4]); N.ao.push(v[5] === undefined ? 1 : v[5]);
  }
  const start = N.i.length;
  for (let r = 0; r < zeilen; r++) for (let c = 0; c < spalten; c++) {
    const c1 = ringsum ? (c + 1) % spalten : c + 1;
    const a = basis + r * sp + c, b = basis + r * sp + c1, d = basis + (r + 1) * sp + c, e = basis + (r + 1) * sp + c1;
    N.i.push(a, b, d, b, e, d);
  }
  // Dreiecke so drehen, dass sie im Mittel in die gewünschte Richtung zeigen (nach außen)
  let summe = 0;
  for (let k = start; k < N.i.length; k += 3) {
    const [nx, ny, nz, cx, cy, cz] = flaeche(N, k);
    const w = richtung(cx, cy, cz);
    summe += nx * w[0] + ny * w[1] + nz * w[2];
  }
  if (summe < 0) for (let k = start; k < N.i.length; k += 3) { const t = N.i[k + 1]; N.i[k + 1] = N.i[k + 2]; N.i[k + 2] = t; }
  return { basis, zeilen, sp };
}
function flaeche(N, k) {
  const P = N.p, a = N.i[k] * 3, b = N.i[k + 1] * 3, c = N.i[k + 2] * 3;
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
  const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, (P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3];
}
function normalen(N) {
  const n = new Float32Array(N.p.length);
  for (let k = 0; k < N.i.length; k += 3) {
    const [x, y, z] = flaeche(N, k);
    for (let j = 0; j < 3; j++) { const q = N.i[k + j] * 3; n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let q = 0; q < n.length; q += 3) {
    const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1;
    n[q] /= l; n[q + 1] /= l; n[q + 2] /= l;
  }
  N.n = n;
}
// Alle Punkte einer Gitterzeile (z. B. die Spitze einer Kuppel) bekommen dieselbe Normale
function zeileGlaetten(N, g, r) {
  let x = 0, y = 0, z = 0;
  for (let c = 0; c < g.sp; c++) { const q = (g.basis + r * g.sp + c) * 3; x += N.n[q]; y += N.n[q + 1]; z += N.n[q + 2]; }
  const l = Math.hypot(x, y, z) || 1;
  for (let c = 0; c < g.sp; c++) { const q = (g.basis + r * g.sp + c) * 3; N.n[q] = x / l; N.n[q + 1] = y / l; N.n[q + 2] = z / l; }
}

// Zufall mit Startwert, damit die Semmel bei jedem Laden gleich (ungleichmäßig) aussieht
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ================= WebGL ================= */

const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aUv; attribute float aAo;
uniform mat4 uM; uniform mat4 uVP; uniform mat3 uNM;
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying float vAo; varying vec3 vO; varying vec3 vON;
void main() {
  vec4 w = uM * vec4(aP, 1.0);
  vP = w.xyz; vN = uNM * aN; vUv = aUv; vAo = aAo; vO = aP; vON = aN;
  gl_Position = uVP * w;
}`;
const FS = `
precision mediump float;
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying float vAo; varying vec3 vO; varying vec3 vON;
uniform sampler2D uTex; uniform sampler2D uDetail; uniform vec3 uTint; uniform vec3 uCam;
uniform float uSpec; uniform float uGlanz; uniform float uWrap; uniform float uGold; uniform float uSamt; uniform float uPoren; uniform vec3 uSss; uniform float uLeucht;
// Licht greift um die Rundung; mit uSss je Farbe verschieden weit (Wurst und Gurkerl lassen etwas Licht durch)
vec3 licht(vec3 n, vec3 l) { vec3 w = vec3(uWrap) + uSss; return max(vec3(0.0), (vec3(dot(n, l)) + w) / (1.0 + w)); }
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(uCam - vP);
  vec3 t = texture2D(uTex, vUv).rgb;
  vec3 basis = t * t;
  basis = mix(basis, vec3(dot(basis, vec3(0.3, 0.55, 0.15))), 0.18) * uTint;
  if (uPoren > 0.0) {
    // feine Poren aus drei Richtungen, damit auch die Seiten nicht glatt wirken
    vec3 g = abs(normalize(vON)); g /= g.x + g.y + g.z;
    float d = texture2D(uDetail, vO.yz * 2.3).r * g.x + texture2D(uDetail, vO.xz * 2.3).r * g.y + texture2D(uDetail, vO.xy * 2.3).r * g.z;
    basis *= mix(1.0, d * 1.3, uPoren);
  }
  vec3 l1 = normalize(vec3(-0.6, 0.8, 0.5));
  vec3 l2 = normalize(vec3(0.7, 0.35, -0.6));
  vec3 l3 = normalize(vec3(0.8, 0.05, 0.6));
  vec3 k1 = vec3(1.0, 0.92, 0.8) * 1.55;
  vec3 k2 = vec3(1.0, 0.74, 0.45) * 0.8;
  vec3 k3 = vec3(0.7, 0.78, 0.95) * 0.32;
  vec3 himmel = mix(vec3(0.12, 0.08, 0.05), vec3(0.36, 0.34, 0.32), n.y * 0.5 + 0.5);
  float ao = vAo;
  vec3 farbe = basis * (k1 * licht(n, l1) * mix(1.0, ao, 0.6) + k2 * licht(n, l2) + k3 * licht(n, l3) + himmel * ao);
  // matter Glanz, kein Plastik
  vec3 h = normalize(l1 + v);
  float nv = max(dot(n, v), 0.0);
  farbe += k1 * pow(max(dot(n, h), 0.0), uGlanz) * uSpec * ao;
  // Samtiger Rand wie bei Mehlstaub auf der Kruste
  farbe += basis * k2 * pow(1.0 - nv, 2.5) * uSamt;
  // dünne Ränder leuchten ein bisschen durch
  farbe += basis * uSss * k1 * 0.35 * pow(1.0 - nv, 2.0) * max(0.0, dot(-v, l1) * 0.5 + 0.5);
  if (uGold > 0.5) {
    vec3 r = reflect(-v, n);
    vec3 umgebung = mix(vec3(0.12, 0.08, 0.04), vec3(1.15, 1.0, 0.8), smoothstep(-0.15, 0.75, r.y));
    umgebung += vec3(0.35, 0.25, 0.12) * exp(-pow(r.y * 5.0, 2.0));
    umgebung += vec3(0.7, 0.5, 0.25) * exp(-pow((r.x + 0.45) * 2.0, 2.0) - pow((r.y - 0.45) * 1.8, 2.0));
    farbe = basis * (umgebung * 0.95 + 0.25 * licht(n, l1).r) * mix(0.55, 1.0, ao) + k1 * pow(max(dot(n, h), 0.0), uGlanz) * uSpec;
  }
  // leuchtet von selbst (Lava, Neon, Sterne)
  farbe += basis * uLeucht * 1.8;
  farbe *= 0.92;
  farbe = (farbe * (2.51 * farbe + 0.03)) / (farbe * (2.43 * farbe + 0.59) + 0.14);
  gl_FragColor = vec4(sqrt(clamp(farbe, 0.0, 1.0)), 1.0);
}`;

const NULL3 = new Float32Array(3);
function bühne(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const shader = (typ, src) => {
    const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  ['aP', 'aN', 'aUv', 'aAo'].forEach((n, i) => gl.bindAttribLocation(prog, i, n));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {};
  ['uM', 'uVP', 'uNM', 'uTex', 'uDetail', 'uTint', 'uCam', 'uSpec', 'uGlanz', 'uWrap', 'uGold', 'uSamt', 'uPoren', 'uSss', 'uLeucht'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  const teile = [];
  let leerTex = null;
  const leer = () => {
    if (!leerTex) {
      leerTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, leerTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    }
    return leerTex;
  };
  return {
    gl,
    textur(quelle, wiederholen) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, quelle);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const w = wiederholen ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    },
    // Netz hochladen; danach werden die Arrays nicht mehr gebraucht
    teil(N, mat) {
      if (!N.n) normalen(N);
      const anzahl = N.p.length / 3;
      if (anzahl > 65535) throw new Error('Netz zu groß für 16-Bit-Indizes');
      const d = new Float32Array(anzahl * 9);
      for (let k = 0; k < anzahl; k++) {
        d.set([N.p[k * 3], N.p[k * 3 + 1], N.p[k * 3 + 2], N.n[k * 3], N.n[k * 3 + 1], N.n[k * 3 + 2], N.uv[k * 2], N.uv[k * 2 + 1], N.ao[k]], k * 9);
      }
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(N.i), gl.STATIC_DRAW);
      const t = { vb, ib, anzahl: N.i.length, mat };
      teile.push(t);
      return t;
    },
    entfernen(t) {
      const i = teile.indexOf(t);
      if (i < 0) return;
      teile.splice(i, 1);
      gl.deleteBuffer(t.vb); gl.deleteBuffer(t.ib);
    },
    zeichnen(M, VP, auge) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(U.uM, false, M.m);
      gl.uniformMatrix3fv(U.uNM, false, M.n);
      gl.uniformMatrix4fv(U.uVP, false, VP);
      gl.uniform3fv(U.uCam, auge);
      gl.uniform1i(U.uTex, 0);
      gl.uniform1i(U.uDetail, 1);
      for (const t of teile) {
        const m = t.mat;
        if (!m.tex) continue;
        gl.uniform1f(U.uPoren, m.detail ? m.poren : 0);
        // Einheit 1 braucht immer eine Textur, sonst warnen manche Handys bei jedem Bild (und zeichnen langsamer)
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.detail || leer()); gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, m.tex);
        gl.uniform3fv(U.uTint, m.tint);
        gl.uniform1f(U.uSpec, m.spec); gl.uniform1f(U.uGlanz, m.glanz); gl.uniform1f(U.uWrap, m.wrap);
        gl.uniform1f(U.uGold, m.gold ? 1 : 0); gl.uniform1f(U.uSamt, m.samt || 0);
        gl.uniform3fv(U.uSss, m.sss || NULL3);
        gl.uniform1f(U.uLeucht, m.leucht || 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, t.vb);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.ib);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 24);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 36, 32);
        gl.drawElements(gl.TRIANGLES, t.anzahl, gl.UNSIGNED_SHORT, 0);
      }
    },
    weg() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
  };
}

function bildLaden(url) {
  return new Promise((ok, fehler) => { const b = new Image(); b.onload = () => ok(b); b.onerror = fehler; b.src = url; });
}

// Größe des Zeichenpuffers: scharf genug, aber nicht mehr Pixel als nötig
function puffer(canvas, w, h, maxPixel) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(maxPixel / Math.max(1, w * h)));
  const bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
}

/* ================= Texturen aus dem Code ================= */

// Wertrauschen auf einem groben Gitter, weich verbunden; x, y in [0, 1]
function rauschen(z, gx, gy) {
  const gr = Array.from({ length: gx * gy }, z);
  return (x, y) => {
    const fx = x * (gx - 1), fy = y * (gy - 1), x0 = Math.min(gx - 2, fx | 0), y0 = Math.min(gy - 2, fy | 0), u = fx - x0, v = fy - y0;
    return (gr[y0 * gx + x0] * (1 - u) + gr[y0 * gx + x0 + 1] * u) * (1 - v) + (gr[(y0 + 1) * gx + x0] * (1 - u) + gr[(y0 + 1) * gx + x0 + 1] * u) * v;
  };
}
const mischen = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Rundes Bild für eine Scheibe: f(r, x, y) mit r = Abstand zur Mitte (1 = Rand), liefert [r, g, b]
function scheibenBild(N, f) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const bild = g.createImageData(N, N);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = (px + 0.5) / N, y = (py + 0.5) / N;
    const farbe = f(Math.hypot(x * 2 - 1, y * 2 - 1), x, y, py * N + px);
    const i = (py * N + px) * 4;
    bild.data[i] = farbe[0]; bild.data[i + 1] = farbe[1]; bild.data[i + 2] = farbe[2]; bild.data[i + 3] = 255;
  }
  g.putImageData(bild, 0, 0);
  return c;
}
// kleine runde Flecken (Fett, Löcher, Brösel): Karte mit dem Abstand zur Fleckmitte (0 bis 1), sonst -1
function flecken(z, n, rMin, rMax, N = 256) {
  const k = new Float32Array(N * N).fill(-1);
  for (let j = 0; j < n; j++) {
    const fx = z() * N, fy = z() * N, r = (rMin + z() * (rMax - rMin)) * N;
    for (let y = Math.max(0, Math.floor(fy - r)); y <= Math.min(N - 1, Math.ceil(fy + r)); y++) {
      for (let x = Math.max(0, Math.floor(fx - r)); x <= Math.min(N - 1, Math.ceil(fx + r)); x++) {
        const d = Math.hypot(x + 0.5 - fx, y + 0.5 - fy) / r;
        if (d < 1 && (k[y * N + x] < 0 || d < k[y * N + x])) k[y * N + x] = d;
      }
    }
  }
  return k;
}

// Leberkäse: rosa-beige mit feinen Poren, außen die braune Kruste vom Wecken
function leberkasBild() {
  const z = rng(31), n = rauschen(z, 24, 24), poren = flecken(z, 500, 0.002, 0.006);
  return scheibenBild(256, (r, x, y, i) => {
    const v = n(x, y);
    if (r > 0.9) return mischen([112, 62, 32], [150, 88, 48], v);
    let f = mischen([196, 122, 100], [212, 140, 118], v);
    if (r > 0.84) f = mischen(f, [178, 118, 84], (r - 0.84) / 0.06);
    if (poren[i] >= 0) f = mischen(f, [184, 120, 104], 0.6);
    return f;
  });
}
// Salami: dunkelrot, weiße Fettstücke, dünne Haut
function salamiBild() {
  const z = rng(41), n = rauschen(z, 32, 32), fett = flecken(z, 260, 0.005, 0.013), dunkel = flecken(z, 160, 0.005, 0.014);
  return scheibenBild(256, (r, x, y, i) => {
    if (r > 0.95) return [74, 34, 30];
    let f = mischen([118, 34, 36], [146, 50, 48], n(x, y));
    if (dunkel[i] >= 0) f = mischen(f, [96, 22, 26], 0.7);
    const d = fett[i];
    if (d >= 0) f = mischen([226, 196, 184], [190, 140, 130], d * d);
    return f;
  });
}
// Emmentaler: hellgelb mit Löchern (dunkler, am Rand schattig)
function kaeseBild() {
  const z = rng(53), n = rauschen(z, 16, 16), loecher = flecken(z, 14, 0.03, 0.075);
  return scheibenBild(256, (r, x, y, i) => {
    let f = mischen([236, 190, 86], [244, 204, 108], n(x, y));
    const d = loecher[i];
    if (d >= 0) f = mischen([170, 120, 40], [214, 164, 70], d * d);
    return f;
  });
}
// Farbe aus Farbton (0 bis 1), für Regenbogen und Neon
function farbton(h, sat = 0.85, hell = 0.55) {
  const k = (n) => (n + h * 12) % 12, a = sat * Math.min(hell, 1 - hell);
  const f = (n) => hell - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
// Regenbogenwurst: Ringe in allen Farben, ein bisschen fleckig
function regenbogenBild() {
  const z = rng(83), n = rauschen(z, 20, 20);
  return scheibenBild(256, (r, x, y) => {
    const f = farbton((r * 1.15 + n(x, y) * 0.08) % 1, 0.95, 0.5);
    return r > 0.95 ? mischen(f, [255, 255, 255], 0.4) : f;
  });
}
// Lavawurst: dunkle Kruste, dazwischen glühende Risse
function lavaBild() {
  const z = rng(97), n = rauschen(z, 18, 18), m = rauschen(z, 60, 60);
  return scheibenBild(256, (r, x, y) => {
    const v = n(x, y) * 0.75 + m(x, y) * 0.25, riss = Math.abs(v - 0.5);
    if (riss < 0.035) return mischen([255, 236, 140], [255, 140, 30], riss / 0.035);
    if (riss < 0.07) return mischen([240, 90, 20], [90, 20, 10], (riss - 0.035) / 0.035);
    return mischen([46, 14, 10], [80, 24, 14], m(x, y));
  });
}
// Galaxie: dunkles Violett mit Nebel und Sternen
function galaxieBild(rund) {
  const z = rng(rund ? 101 : 103), n = rauschen(z, 14, 14), sterne = flecken(z, 160, 0.003, 0.009);
  return scheibenBild(256, (r, x, y, i) => {
    let f = mischen([18, 16, 52], [90, 40, 130], Math.pow(n(x, y), 2));
    f = mischen(f, [40, 90, 170], Math.max(0, n(y, x) - 0.6));
    if (sterne[i] >= 0) f = mischen([255, 255, 255], f, sterne[i]);
    return f;
  });
}
// Neonwurst: grelles Pink mit Glitzer
function neonBild() {
  const z = rng(107), n = rauschen(z, 24, 24), glitzer = flecken(z, 140, 0.003, 0.008);
  return scheibenBild(256, (r, x, y, i) => {
    if (glitzer[i] >= 0) return [255, 255, 255];
    return mischen([255, 40, 160], [255, 110, 200], n(x, y));
  });
}
// Spiegelkugel: kleine Spiegelfliesen mit dunklen Fugen
function discoBild() {
  const z = rng(109), hell = Array.from({ length: 24 * 24 }, z);
  return scheibenBild(256, (r, x, y) => {
    const fx = x * 24, fy = y * 24, u = fx % 1, v = fy % 1;
    if (u < 0.1 || v < 0.1) return [60, 60, 70];
    const h = hell[(fy | 0) * 24 + (fx | 0)];
    return mischen([150, 155, 175], [250, 250, 255], h);
  });
}
// Marzipan (grün) und Nougat (braun) für die Mozartsemmel
function marzipanBild() {
  const z = rng(113), n = rauschen(z, 20, 20);
  return scheibenBild(256, (r, x, y) => mischen([146, 176, 88], [176, 200, 116], n(x, y)));
}
function nougatBild() {
  const z = rng(127), n = rauschen(z, 30, 8);
  return scheibenBild(256, (r, x, y) => mischen([116, 72, 40], [168, 116, 70], Math.pow(n(x, y), 1.5)));
}

// Blaue Kristalle: Facetten (Voronoi) in Blautönen mit hellen Kanten
function kristallBild() {
  const z = rng(131), punkte = Array.from({ length: 70 }, () => [z(), z(), z()]);
  return scheibenBild(256, (r, x, y) => {
    let d1 = 9, d2 = 9, k = 0;
    for (let i = 0; i < punkte.length; i++) {
      const [px, py] = punkte[i];
      const dx = Math.min(Math.abs(x - px), 1 - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), 1 - Math.abs(y - py));
      const d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d;
    }
    const kante = Math.sqrt(d2) - Math.sqrt(d1);
    let f = mischen([40, 110, 190], [150, 215, 255], punkte[k][2]);
    if (kante < 0.008) f = mischen([235, 250, 255], f, kante / 0.008);
    return f;
  });
}

// Kürbiskernöl: tiefgrün, rotbraun schimmernde Schlieren
function kernoelBild() {
  const z = rng(137), n = rauschen(z, 10, 10), m = rauschen(z, 40, 40);
  return scheibenBild(256, (r, x, y) => {
    const v = Math.sin((x + y) * 18 + n(x, y) * 9);
    let f = mischen([24, 44, 12], [62, 84, 18], m(x, y));
    if (v > 0.6) f = mischen(f, [120, 52, 14], (v - 0.6) * 2);
    return r > 0.95 ? mischen(f, [10, 20, 6], 0.5) : f;
  });
}
// Ofenkäse: weiße Rinde, im Rohr goldbraun gebacken, mit ein paar Rosmarinnadeln
function ofenkaeseBild() {
  const z = rng(149), n = rauschen(z, 18, 18), braun = flecken(z, 70, 0.012, 0.045), rosmarin = flecken(z, 26, 0.004, 0.007);
  return scheibenBild(256, (r, x, y, i) => {
    let f = mischen([236, 226, 204], [248, 240, 222], n(x, y));
    const d = braun[i];
    if (d >= 0) f = mischen(mischen([168, 104, 38], [214, 160, 82], d), f, d * d);
    if (rosmarin[i] >= 0) f = [52, 74, 34];
    if (r > 0.92) f = mischen(f, [200, 184, 150], (r - 0.92) / 0.08);
    return f;
  });
}
// geschmolzener Käse: glänzend hellgelb mit Schlieren
function schmelzBild() {
  const z = rng(151), n = rauschen(z, 12, 12), m = rauschen(z, 36, 36);
  return scheibenBild(256, (r, x, y) => {
    const v = Math.sin((x * 3 + n(x, y) * 4) * 6) * 0.5 + 0.5;
    return mischen(mischen([238, 196, 92], [252, 226, 140], v), [255, 240, 190], m(x, y) * 0.35);
  });
}
// Pixelwurst: grobe Quadrate wie in alten Videospielen
function pixelBild() {
  const z = rng(139), farben = [[232, 120, 140], [250, 160, 170], [200, 80, 110], [255, 210, 220]], feld = Array.from({ length: 16 * 16 }, () => farben[Math.floor(z() * 4)]);
  return scheibenBild(256, (r, x, y) => {
    const fx = Math.floor(x * 16), fy = Math.floor(y * 16);
    const rq = Math.hypot((fx + 0.5) / 8 - 1, (fy + 0.5) / 8 - 1);
    return rq > 0.86 ? [120, 40, 60] : feld[fy * 16 + fx];
  });
}
// Zebrawurst: schwarz-weiße Wellenstreifen
function zebraBild() {
  const z = rng(149), n = rauschen(z, 8, 8);
  return scheibenBild(256, (r, x, y) => (Math.sin((x * 9 + n(x, y) * 2.2 + y * 2) * Math.PI) > 0 ? [240, 236, 228] : [26, 24, 24]));
}
// Eis: hellblau mit weißen Sprüngen
function eisBild() {
  const z = rng(151), punkte = Array.from({ length: 40 }, () => [z(), z(), z()]);
  return scheibenBild(256, (r, x, y) => {
    let d1 = 9, d2 = 9, k = 0;
    for (let i = 0; i < punkte.length; i++) {
      const dx = x - punkte[i][0], dy = y - punkte[i][1], d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d;
    }
    const kante = Math.sqrt(d2) - Math.sqrt(d1);
    let f = mischen([150, 200, 240], [214, 240, 255], punkte[k][2]);
    if (kante < 0.006) f = [250, 254, 255];
    return f;
  });
}
// Matrix: schwarz mit fallenden grünen Zeichen
function matrixBild() {
  const z = rng(157), spalten = Array.from({ length: 28 }, () => [z(), 0.3 + z() * 0.6]), punkte = Array.from({ length: 28 * 40 }, z);
  return scheibenBild(256, (r, x, y) => {
    const sx = Math.floor(x * 28), sy = Math.floor(y * 40);
    const [kopf, laenge] = spalten[sx];
    const abstand = (kopf - y + 1) % 1;
    if (abstand > laenge || punkte[sy * 28 + sx] < 0.35) return [4, 14, 6];
    const u = (x * 28) % 1, v = (y * 40) % 1;
    if (u < 0.15 || u > 0.85 || v < 0.1 || v > 0.9) return [4, 14, 6];
    const h = 1 - abstand / laenge;
    return abstand < 0.03 ? [200, 255, 210] : mischen([10, 60, 20], [60, 230, 90], h);
  });
}
// Marmor: weiß mit grauen und goldenen Adern
function marmorBild() {
  const z = rng(163), n = rauschen(z, 6, 6), m = rauschen(z, 30, 30);
  return scheibenBild(256, (r, x, y) => {
    const v = Math.abs(Math.sin(x * 5 + y * 3 + n(x, y) * 7 + m(x, y) * 0.6));
    let f = mischen([236, 232, 226], [250, 248, 244], m(x, y));
    if (v < 0.07) f = mischen([120, 116, 112], f, v / 0.07);
    else if (v > 0.985) f = [214, 170, 70];
    return f;
  });
}
// Plasma: leuchtende Wellen in Lila und Türkis
function plasmaBild() {
  return scheibenBild(256, (r, x, y) => {
    const v = Math.sin(x * 14) + Math.sin(y * 11 + x * 4) + Math.sin(Math.hypot(x - 0.5, y - 0.5) * 30);
    return farbton(0.5 + v * 0.07, 0.95, 0.55);
  });
}
// Ereignishorizont: schwarzes Loch mit glühender Scheibe
function lochBild() {
  const z = rng(167), n = rauschen(z, 30, 30);
  return scheibenBild(256, (r, x, y) => {
    if (r < 0.42) return [0, 0, 0];
    const ring = Math.exp(-Math.pow((r - 0.58) / 0.09, 2)) * (0.75 + 0.5 * n(x, y));
    return mischen([10, 6, 14], [255, 190, 90], Math.min(1, ring));
  });
}
// Opal: milchig mit Farbsplittern
function opalBild() {
  const z = rng(173), n = rauschen(z, 14, 14), m = rauschen(z, 50, 50);
  return scheibenBild(256, (r, x, y) => {
    const v = n(x, y), s = m(x, y);
    const f = mischen([236, 238, 244], farbton((v * 3 + x) % 1, 0.8, 0.65), Math.max(0, s - 0.35) * 1.6);
    return f;
  });
}
// Urknall: weißglühende Mitte, dann Feuer, dann Galaxie mit Sternen
function urknallBild() {
  const z = rng(179), n = rauschen(z, 16, 16), sterne = flecken(z, 200, 0.003, 0.008);
  return scheibenBild(256, (r, x, y, i) => {
    const t = Math.min(1, r * 1.2 + (n(x, y) - 0.5) * 0.25);
    let f;
    if (t < 0.2) f = mischen([255, 255, 250], [255, 230, 140], t / 0.2);
    else if (t < 0.45) f = mischen([255, 230, 140], [255, 110, 30], (t - 0.2) / 0.25);
    else if (t < 0.7) f = mischen([255, 110, 30], [120, 30, 120], (t - 0.45) / 0.25);
    else f = mischen([120, 30, 120], [16, 12, 48], (t - 0.7) / 0.3);
    if (t > 0.55 && sterne[i] >= 0) f = [255, 255, 255];
    return f;
  });
}
// Unendlichkeit: Gold mit einem Regenbogenrand, der rundherum läuft
function unendlichBild() {
  const z = rng(181), n = rauschen(z, 20, 20);
  return scheibenBild(256, (r, x, y) => {
    const w = (Math.atan2(y - 0.5, x - 0.5) / (Math.PI * 2) + 1) % 1;
    if (r > 0.8) return farbton(w, 0.9, 0.6);
    return mischen([200, 150, 40], [255, 226, 120], n(x, y));
  });
}

// Panier: goldbraun, gröbere dunkle und helle Brösel
function schnitzelBild() {
  const z = rng(67), n = rauschen(z, 40, 40), m = rauschen(z, 10, 10), dunkel = flecken(z, 420, 0.004, 0.012), hell = flecken(z, 380, 0.003, 0.01);
  return scheibenBild(256, (r, x, y, i) => {
    let f = mischen([150, 84, 30], [198, 130, 54], n(x, y) * 0.6 + m(x, y) * 0.4);
    if (dunkel[i] >= 0) f = mischen(f, [122, 70, 30], 0.75);
    else if (hell[i] >= 0) f = mischen(f, [240, 196, 118], 0.7);
    if (r > 0.94) f = mischen(f, [140, 84, 36], 0.5);
    return f;
  });
}

// Längs aufgeschnittenes Essiggurkerl: dünne dunkle Schale, glasiges Fleisch, Kernhaus mit zwei Reihen Kernen
function gurkerlScheibeBild() {
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bild = g.createImageData(W, H);
  const z = rng(7);
  // grobes Rauschen für Flecken und Fasern
  const gx = 33, gy = 17, gr = Array.from({ length: gx * gy }, z);
  const rausch = (x, y) => {
    const fx = x * (gx - 1), fy = y * (gy - 1), x0 = Math.min(gx - 2, fx | 0), y0 = Math.min(gy - 2, fy | 0), u = fx - x0, v = fy - y0;
    return (gr[y0 * gx + x0] * (1 - u) + gr[y0 * gx + x0 + 1] * u) * (1 - v) + (gr[(y0 + 1) * gx + x0] * (1 - u) + gr[(y0 + 1) * gx + x0 + 1] * u) * v;
  };
  const kerne = [];
  for (let i = 0; i < 22; i++) {
    const t = (i + 0.5) / 22, x = 0.16 + t * 0.68;
    kerne.push([x + (z() - 0.5) * 0.015, (i % 2 ? 0.1 : -0.1) * (1 - Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.5) + (z() - 0.5) * 0.03, 0.022 + z() * 0.008]);
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = (px + 0.5) / W, y = (py + 0.5) / H;
    const dx = x * 2 - 1, dy = y * 2 - 1;
    const e = Math.hypot(dx, dy * 1.0);
    const n = rausch(x, y), faser = Math.sin(y * 140 + n * 6) * 0.5 + 0.5;
    let f;
    if (e > 0.955) f = mix([52, 60, 24], [70, 80, 34], n);
    else if (e > 0.9) f = mix([78, 90, 36], [128, 134, 64], (0.955 - e) / 0.055);
    else {
      f = mix([150, 152, 72], [196, 188, 118], Math.min(1, (0.9 - e) / 0.55));
      f = mix(f, [170, 165, 90], n * 0.35);
      // Kernhaus: länglich, heller und glasig
      const k = Math.hypot((x - 0.5) / 0.36, dy / 0.34);
      if (k < 1) f = mix(f, [214, 206, 150], Math.min(1, (1 - k) * 2.2) * 0.75);
      for (const [kx, ky, r] of kerne) {
        const d = Math.hypot((x - kx) / r, (dy - ky) / (r * 3.2));
        if (d < 1) f = mix(f, d > 0.75 ? [176, 168, 112] : [238, 232, 196], 0.85);
      }
    }
    f = mix(f, [f[0] * 0.92, f[1] * 0.95, f[2] * 0.9], faser * 0.5);
    const i = (py * W + px) * 4;
    bild.data[i] = f[0]; bild.data[i + 1] = f[1]; bild.data[i + 2] = f[2]; bild.data[i + 3] = 255;
  }
  g.putImageData(bild, 0, 0);
  return c;
}
// Gurkerlhaut für das Goldene Gurkerl: Längsstreifen und Flecken (wird golden eingefärbt)
function gurkerlHautBild() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const z = rng(11);
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(90,90,90,${0.08 + z() * 0.1})`;
    g.fillRect(0, i * 9 + z() * 4, 128, 2 + z() * 3);
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${z() < 0.5 ? '70,70,70' : '255,255,255'},${0.1 + z() * 0.15})`;
    g.beginPath(); g.ellipse(z() * 128, z() * 128, 1 + z() * 4, 1 + z() * 2, 0, 0, Math.PI * 2); g.fill();
  }
  return c;
}

/* ================= Wurstsemmel ================= */

const knopf = document.getElementById('semmel');

// Das Ersatzbild der Semmel wird nur geladen, wenn 3D nicht geht (spart den Download)
function bildZeigen() {
  const i = knopf && knopf.querySelector('img');
  if (i && !i.getAttribute('src') && i.dataset.src) i.src = i.dataset.src;
}

async function semmelStarten() {
  if (!knopf) return false;
  const canvas = document.createElement('canvas');
  let B;
  try { B = bühne(canvas); } catch (e) { return false; }
  if (!B) return false;

  let bilder;
  try { bilder = await Promise.all(['assets/tex/oben.webp', 'assets/tex/krume.webp', 'assets/tex/wurst.webp'].map(bildLaden)); } catch (e) { return false; }
  const [bildOben, bildKrume, bildWurst] = bilder;

  // Relief aus dem Foto: Hochpass, die hellen Einschnitte liegen tiefer
  const RN = 256;
  const rc = document.createElement('canvas'); rc.width = rc.height = RN;
  const rx = rc.getContext('2d', { willReadFrequently: true });
  rx.filter = 'grayscale(1)'; rx.drawImage(bildOben, 0, 0, RN, RN);
  const scharf = rx.getImageData(0, 0, RN, RN).data;
  rx.filter = 'grayscale(1) blur(7px)'; rx.drawImage(bildOben, 0, 0, RN, RN);
  const weich = rx.getImageData(0, 0, RN, RN).data;
  const relief = new Float32Array(RN * RN);
  for (let i = 0; i < relief.length; i++) relief[i] = Math.max(-1, Math.min(1, -(scharf[i * 4] - weich[i * 4]) / 40));
  const reliefBei = (u, v) => {
    const x = Math.max(0, Math.min(RN - 1.001, u * (RN - 1))), y = Math.max(0, Math.min(RN - 1.001, v * (RN - 1)));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
    const a = relief[y0 * RN + x0], b = relief[y0 * RN + x0 + 1], c = relief[(y0 + 1) * RN + x0], d = relief[(y0 + 1) * RN + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  };

  const texOben = B.textur(bildOben, false);
  const texKrume = B.textur(bildKrume, true);
  const texWurst = B.textur(bildWurst, true);
  const texGurkerl = B.textur(gurkerlScheibeBild(), false);

  // Matt: kaum Glanz, weiches Licht, das um die Rundung greift
  const KRUSTE = { tex: texOben, tint: [0.76, 0.62, 0.5], spec: 0.035, glanz: 12, wrap: 0.35, samt: 0.35, detail: texKrume, poren: 0.4 };
  const KRUME = { tex: texKrume, tint: [0.84, 0.77, 0.64], spec: 0.0, glanz: 4, wrap: 0.5 };
  const WURST = { tex: texWurst, tint: [0.97, 0.58, 0.56], spec: 0.05, glanz: 22, wrap: 0.35, sss: [0.4, 0.1, 0.09] };
  const GURKERL = { tex: texGurkerl, tint: [0.84, 0.84, 0.7], spec: 0.12, glanz: 40, wrap: 0.3, sss: [0.12, 0.16, 0.04] };

  const z = rng(20251127);
  // Keine Semmel ist rund: Radius nach Winkel verbeult, dazu ein bisschen oval
  const beule = (th, a, b, c) => 1 + 0.035 * Math.sin(2 * th + a) + 0.024 * Math.sin(3 * th + b) + 0.013 * Math.sin(5 * th + c);
  const oval = (x, zz) => [x * 1.03, zz * 0.975];
  const raus = (cx, cy, cz) => (x, y, zz) => [x - cx, y - cy, zz - cz];

  /* --- Obere Hälfte: Kuppel mit Kaiser-Einschnitten --- */
  const oben = neuesNetz();
  const [oa, ob, oc] = [0.4, 1.9, 0.8];
  const kuppelH = 0.62;
  const gOben = gitter(oben, 72, 168, true, (a, b) => {
    // a: 0 = Spitze, 1 = Rand unten; b: Winkel
    const th = b * Math.PI * 2;
    const w = a * Math.PI / 2;
    let r = Math.pow(Math.sin(w), 0.78) * (1 - 0.035 * Math.pow(a, 6));
    let y = kuppelH * Math.cos(w) * (1 - 0.05 * Math.sin(w * 2)) + 0.03;
    if (a > 0.97) { const k = (a - 0.97) / 0.03; r *= 1 - 0.03 * k; y -= 0.035 * k; }
    const f = beule(th, oa, ob, oc);
    // Höhe schwankt mit dem Winkel, die Spitze sitzt etwas aus der Mitte
    y *= 1 + 0.06 * Math.sin(2 * th + ob + 0.7) * (1 - a);
    let x = Math.cos(th) * r * f + 0.05 * (1 - a) * (1 - a), zz = Math.sin(th) * r * f;
    [x, zz] = oval(x, zz);
    const rho = Math.min(1.04, a * 1.06) * 0.455;
    const u = 0.5 + Math.cos(th) * rho, v = 0.5 - Math.sin(th) * rho;
    const ao = 0.55 + 0.45 * Math.min(1, y / 0.22);
    return [x, y, zz, u, v, ao];
  }, raus(0, -0.3, 0));
  normalen(oben);
  // Relief entlang der Normalen eindrücken, dann Normalen neu
  for (let k = 0; k < oben.p.length / 3; k++) {
    const h = reliefBei(oben.uv[k * 2], oben.uv[k * 2 + 1]);
    const rand = Math.min(1, Math.max(0, (oben.p[k * 3 + 1] - 0.02) / 0.1));
    const s = 0.042 * h * rand;
    oben.p[k * 3] += oben.n[k * 3] * s; oben.p[k * 3 + 1] += oben.n[k * 3 + 1] * s; oben.p[k * 3 + 2] += oben.n[k * 3 + 2] * s;
  }
  normalen(oben);
  zeileGlaetten(oben, gOben, 0);

  // Schnittfläche oben (Krume), schaut nach unten
  const schnittOben = neuesNetz();
  gitter(schnittOben, 10, 96, true, (a, b) => {
    const th = b * Math.PI * 2, r = 0.95 * a * beule(th, oa, ob, oc);
    const [x, zz] = oval(Math.cos(th) * r, Math.sin(th) * r);
    return [x, -0.005 + 0.03 * (1 - a * a), zz, x * 0.8, zz * 0.8, 0.5];
  }, () => [0, -1, 0]);

  // obere Hälfte etwas schief und verschoben aufsetzen
  const versetzen = (N, R, t) => {
    for (let k = 0; k < N.p.length; k += 3) {
      const x = N.p[k], y = N.p[k + 1], zz = N.p[k + 2];
      N.p[k] = R[0] * x + R[3] * y + R[6] * zz + t[0];
      N.p[k + 1] = R[1] * x + R[4] * y + R[7] * zz + t[1];
      N.p[k + 2] = R[2] * x + R[5] * y + R[8] * zz + t[2];
    }
    if (N.n) for (let k = 0; k < N.n.length; k += 3) {
      const x = N.n[k], y = N.n[k + 1], zz = N.n[k + 2];
      N.n[k] = R[0] * x + R[3] * y + R[6] * zz;
      N.n[k + 1] = R[1] * x + R[4] * y + R[7] * zz;
      N.n[k + 2] = R[2] * x + R[5] * y + R[8] * zz;
    }
  };
  const Roben = drehung(0.3, -0.05, 0.06);
  versetzen(oben, Roben, [0.03, 0.235, -0.02]);
  normalen(schnittOben);
  versetzen(schnittOben, Roben, [0.03, 0.235, -0.02]);

  /* --- Untere Hälfte --- */
  const [ua, ub, uc] = [2.2, 0.3, 1.4];
  const profilUnten = [[0, -0.44], [0.55, -0.445], [0.8, -0.43], [0.92, -0.39], [0.99, -0.31], [1.02, -0.2], [1.01, -0.1], [0.98, -0.035], [0.95, 0.0]];
  const profil = (prof, a) => {
    const s = a * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(s)), f = s - i;
    const g = f * f * (3 - 2 * f);
    return [prof[i][0] + (prof[i + 1][0] - prof[i][0]) * g, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * g];
  };
  const unten = neuesNetz();
  const gUnten = gitter(unten, 40, 140, true, (a, b) => {
    const th = b * Math.PI * 2;
    const [r0, y] = profil(profilUnten, a);
    const f = beule(th, ua, ub, uc);
    const [x, zz] = oval(Math.cos(th) * r0 * f, Math.sin(th) * r0 * f);
    // Kruste aus dem äußeren Ring des Fotos, damit die Seiten nach Kruste aussehen
    const rho = 0.3 + 0.15 * Math.min(1, a * 1.15);
    const ao = 0.6 + 0.4 * Math.min(1, (y + 0.44) / 0.25) - 0.25 * Math.max(0, (y + 0.06) / 0.06);
    return [x, y, zz, 0.5 + Math.cos(th + 1.3) * rho, 0.5 - Math.sin(th + 1.3) * rho, ao];
  }, raus(0, -0.2, 0));
  normalen(unten);
  for (let k = 0; k < unten.p.length / 3; k++) {
    const s = 0.025 * reliefBei(unten.uv[k * 2], unten.uv[k * 2 + 1]) * Math.min(1, Math.max(0, -unten.p[k * 3 + 1] / 0.06));
    unten.p[k * 3] += unten.n[k * 3] * s; unten.p[k * 3 + 1] += unten.n[k * 3 + 1] * s; unten.p[k * 3 + 2] += unten.n[k * 3 + 2] * s;
  }
  normalen(unten);
  zeileGlaetten(unten, gUnten, 0);

  const schnittUnten = neuesNetz();
  gitter(schnittUnten, 10, 96, true, (a, b) => {
    const th = b * Math.PI * 2, r = 0.95 * a * beule(th, ua, ub, uc);
    const [x, zz] = oval(Math.cos(th) * r, Math.sin(th) * r);
    return [x, -0.02 * (1 - a * a), zz, x * 0.8 + 0.3, zz * 0.8, 0.62 + 0.25 * a];
  }, () => [0, 1, 0]);

  /* --- Belag: Scheiben, die über den Rand hängen und dort Falten werfen --- */
  // Radius der unteren Hälfte auf Höhe y in Richtung phi, damit der Belag außen vorbeihängt statt hinein
  const kanteY = [], kanteR = [];
  for (let i = 0; i <= 120; i++) { const [r, y] = profil(profilUnten, 0.45 + 0.55 * i / 120); kanteY.push(y); kanteR.push(r); }
  const untenRadius = (y, phi) => {
    let r = kanteR[0];
    if (y >= kanteY[120]) r = kanteR[120];
    else for (let i = 1; i <= 120; i++) if (kanteY[i] >= y) { const t = (y - kanteY[i - 1]) / Math.max(1e-6, kanteY[i] - kanteY[i - 1]); r = kanteR[i - 1] + (kanteR[i] - kanteR[i - 1]) * t; break; }
    return r * beule(phi, ua, ub, uc) * Math.hypot(1.03 * Math.cos(phi), 0.975 * Math.sin(phi));
  };
  // Wellen, Durchhängen und Falten hängen nur vom Ort ab, nicht von der Scheibe:
  // so liegen die Scheiben eines Stapels sauber übereinander und durchdringen sich nicht.
  function lage3d(x, zz, h, lage, steif, falten, faltTiefe, s) {
    const d = Math.hypot(x, zz), phi = Math.atan2(zz, x);
    const oberkante = untenRadius(0, phi);
    let y = h + 0.011 * Math.sin(x * 3.1 + 0.4) * Math.cos(zz * 2.6 - 0.3) + 0.006 * Math.sin(x * 7.3 - zz * 5.1);
    let ao = 1, k = 0;
    // über der Semmel bleibt jede Scheibe liegen, ab der Kante fällt sie, erst sanft, dann steiler
    const R0 = oberkante - 0.03;
    if (d > R0) {
      const q = d - R0;
      k = Math.min(1, q / 0.12);
      const fa = Math.sin(phi * falten + s) + 0.4 * Math.sin(phi * falten * 2.13 + s * 1.7);
      const lasch = 0.8 + 0.45 * (0.5 + 0.5 * Math.sin(phi * 2 + s));
      y -= (q * q * 5 + q * q * q * 6) * lasch / steif;
      y += fa * faltTiefe * k * k;
      ao = 1 - 0.16 * k * (0.5 - 0.5 * fa);
    }
    y = Math.max(-0.2 + lage * 0.02, y);
    // in den Falten etwas zusammengerafft
    const rafft = 1 - 0.03 * k * (1 + Math.sin(phi * falten + s + 1.57)) / steif;
    let px = x * rafft, pz = zz * rafft;
    // außen an der Kruste vorbei
    if (y < 0.012) {
      const noetig = untenRadius(y, phi) + 0.028 + lage * 0.014;
      const dd = Math.hypot(px, pz);
      if (dd < noetig) { const f = noetig / Math.max(1e-6, dd); px *= f; pz *= f; }
    }
    return [px, y, pz, ao];
  }
  // rx, rz: Halbachsen; (ox, oz): Mitte; h: Höhe; dreh: Ausrichtung; welle: wie stark der Rand wellt
  function scheibe(N, o) {
    const { rx: ax, rz: az, ox, oz, h, dreh, dicke, welle, s, lage = 0, steif = 1, falten = 9, faltTiefe = 0.03, faltS = 0.7, uv = 0, ecke = 0, ringe = 24, ecken = 200 } = o;
    const c = Math.cos(dreh), sn = Math.sin(dreh);
    const punkt = (a, b, unterseite) => {
      const th = b * Math.PI * 2;
      let wl = 1 + welle * (0.05 * Math.sin(th * 3 + s) + 0.03 * Math.sin(th * 7 + s * 2) + 0.015 * Math.sin(th * 13 + s * 3));
      // eckig (Käse, Leberkäse): Superellipse statt Kreis
      if (ecke) wl *= Math.pow(Math.pow(Math.abs(Math.cos(th)), ecke) + Math.pow(Math.abs(Math.sin(th)), ecke), -1 / ecke);
      const lx = Math.cos(th) * ax * a * wl, lz = Math.sin(th) * az * a * wl;
      const [x, y, zz, ao] = lage3d(lx * c - lz * sn + ox, lx * sn + lz * c + oz, h, lage, steif, falten, faltTiefe, faltS);
      return [x, unterseite ? y - dicke : y, zz, uv + 0.5 + Math.cos(th) * a * 0.5, uv * 0.7 + 0.5 + Math.sin(th) * a * 0.5, ao * (0.82 + 0.18 * a)];
    };
    gitter(N, ringe, ecken, true, (a, b) => punkt(a, b, false), () => [0, 1, 0]);
    gitter(N, ringe, ecken, true, (a, b) => { const p = punkt(a, b, true); p[5] *= 0.6; return p; }, () => [0, -1, 0]);
    // Schnittkante
    gitter(N, 2, ecken, true, (a, b) => {
      const p = punkt(1, b, false), q = punkt(1, b, true);
      return [p[0], p[1] + (q[1] - p[1]) * a, p[2], p[3] * 0.985 + 0.0075, p[4] * 0.985 + 0.0075, p[5] * 0.8];
    }, (x, y, zz) => [x - ox, 0, zz - oz]);
  }
  // Jeder Belag ist eine Liste aus [Netz, Material]
  // Extrawurst-Stapel mit Gurkerl; die verrückten Semmeln nehmen dieselbe Form mit anderer Wurst
  function wurstStapel(wurstMat, gurkMat) {
      const z = rng(20251128);
      const wurst = neuesNetz();
      // fünf Scheiben, jede in eine andere Richtung verschoben: rundherum Wurst, an ein paar Stellen hängt sie weit heraus
      for (let k = 0; k < 5; k++) {
        const w = 0.5 + k * 2.51 + (z() - 0.5) * 0.4, r = 0.97 + z() * 0.05, weit = 0.1 + z() * 0.06;
        scheibe(wurst, { rx: r, rz: r * (0.95 + z() * 0.05), ox: Math.cos(w) * weit, oz: Math.sin(w) * weit, h: 0.014 + k * 0.026, dreh: z() * 6.28, dicke: 0.02, welle: 1, s: z() * 6.28, lage: k, uv: k * 0.37 });
      }
      const gurkerl = neuesNetz();
      // längs geschnittene Gurkerlscheiben, die seitlich herausschauen
      [[0.35, 0.74, 0.15], [2.45, 0.72, 0.152], [4.6, 0.7, 0.148]].forEach(([w, weit, h], k) => {
        scheibe(gurkerl, { rx: 0.56, rz: 0.16 + k * 0.012, ox: Math.cos(w) * weit, oz: Math.sin(w) * weit, h, dreh: -w + 0.15 * (z() - 0.5), dicke: 0.026, welle: 0.15, s: k * 2.1, lage: 5, steif: 9, faltTiefe: 0.006 });
      });
      return [[wurst, wurstMat], [gurkerl, gurkMat]];
  }
  const tex = {};
  const textur = (name, f, wdh = true) => tex[name] || (tex[name] = B.textur(f(), wdh));
  const BELAEGE = {
    extrawurst: () => wurstStapel(WURST, GURKERL),
    gold: () => wurstStapel(WURST, GURKERL),
    regenbogen: () => wurstStapel({ ...WURST, tex: textur('regenbogen', regenbogenBild), tint: [1, 1, 1], sss: [0.15, 0.15, 0.15], leucht: 0.08 }, GURKERL),
    hoelle: () => wurstStapel({ tex: textur('lava', lavaBild), tint: [1, 1, 1], spec: 0.1, glanz: 20, wrap: 0.3, leucht: 0.55 },
      { ...GURKERL, tint: [0.35, 0.3, 0.25], leucht: 0 }),
    weltraum: () => wurstStapel({ tex: textur('galaxie', () => galaxieBild(true)), tint: [1, 1, 1], spec: 0.3, glanz: 40, wrap: 0.3, leucht: 0.35 },
      { ...GURKERL, tint: [0.6, 1.1, 0.7], leucht: 0.35 }),
    disco: () => wurstStapel({ tex: textur('neon', neonBild), tint: [1, 1, 1], spec: 0.4, glanz: 50, wrap: 0.3, leucht: 0.3 },
      { ...GURKERL, tint: [0.7, 1.3, 0.5], leucht: 0.45 }),
    kristall: () => wurstStapel({ tex: textur('kristall', kristallBild), tint: [0.9, 1, 1.1], spec: 0.6, glanz: 80, wrap: 0.2, leucht: 0.15 },
      { ...GURKERL, tint: [0.5, 0.8, 1.2], spec: 0.5, glanz: 60 }),
    kernoel: () => wurstStapel({ tex: textur('kernoel', kernoelBild), tint: [1, 1, 1], spec: 0.5, glanz: 60, wrap: 0.3 }, GURKERL),
    pixel: () => wurstStapel({ tex: textur('pixel', pixelBild), tint: [1, 1, 1], spec: 0.02, glanz: 8, wrap: 0.4 }, { ...GURKERL, tint: [0.5, 1.1, 0.4] }),
    zebra: () => wurstStapel({ tex: textur('zebra', zebraBild), tint: [1, 1, 1], spec: 0.1, glanz: 24, wrap: 0.35 }, { ...GURKERL, tint: [0.4, 0.4, 0.4] }),
    eis: () => wurstStapel({ tex: textur('eis', eisBild), tint: [1, 1, 1.05], spec: 0.8, glanz: 90, wrap: 0.2, leucht: 0.12 }, { ...GURKERL, tint: [0.7, 0.95, 1.2], spec: 0.6, glanz: 70 }),
    matrix: () => wurstStapel({ tex: textur('matrix', matrixBild), tint: [1, 1, 1], spec: 0.2, glanz: 40, wrap: 0.3, leucht: 0.7 }, { ...GURKERL, tint: [0.2, 1.2, 0.3], leucht: 0.5 }),
    marmor: () => wurstStapel({ tex: textur('marmor', marmorBild), tint: [1, 1, 1], spec: 0.6, glanz: 70, wrap: 0.25 }, { ...GURKERL, tint: [1, 0.8, 0.35], spec: 0.5, glanz: 50, gold: true }),
    plasma: () => wurstStapel({ tex: textur('plasma', plasmaBild), tint: [1, 1, 1], spec: 0.4, glanz: 50, wrap: 0.3, leucht: 0.65 }, { ...GURKERL, tint: [0.9, 0.5, 1.3], leucht: 0.5 }),
    ereignis: () => wurstStapel({ tex: textur('loch', lochBild), tint: [1, 1, 1], spec: 0.3, glanz: 40, wrap: 0.3, leucht: 0.6 }, { ...GURKERL, tint: [0.15, 0.12, 0.12] }),
    opal: () => wurstStapel({ tex: textur('opal', opalBild), tint: [1, 1, 1], spec: 0.8, glanz: 90, wrap: 0.2, leucht: 0.1 }, { ...GURKERL, tint: [0.9, 0.95, 1.1], spec: 0.7, glanz: 80 }),
    urknall: () => wurstStapel({ tex: textur('urknall', urknallBild), tint: [1, 1, 1], spec: 0.3, glanz: 40, wrap: 0.3, leucht: 0.75 }, { ...GURKERL, tint: [1.2, 0.9, 0.5], leucht: 0.5 }),
    unendlich: () => wurstStapel({ tex: textur('unendlich', unendlichBild), tint: [1, 1, 1], spec: 0.5, glanz: 50, wrap: 0.25, leucht: 0.25, gold: true }, { ...GURKERL, tint: [1.0, 0.75, 0.3], gold: true }),
    mozart() {
      const N = neuesNetz(), M = neuesNetz();
      scheibe(N, { rx: 0.98, rz: 0.95, ox: 0.02, oz: 0, h: 0.07, dreh: 0.2, dicke: 0.06, welle: 0.3, s: 1, lage: 0, steif: 30, falten: 0, faltTiefe: 0 });
      scheibe(M, { rx: 0.95, rz: 0.92, ox: -0.02, oz: 0.02, h: 0.15, dreh: 1.1, dicke: 0.075, welle: 0.3, s: 2, lage: 1, steif: 30, falten: 0, faltTiefe: 0 });
      return [[N, { tex: textur('marzipan', marzipanBild), tint: [1, 1, 1], spec: 0.05, glanz: 16, wrap: 0.4, sss: [0.1, 0.15, 0.05] }],
        [M, { tex: textur('nougat', nougatBild), tint: [1, 1, 1], spec: 0.2, glanz: 30, wrap: 0.35 }]];
    },
    leberkas() {
      const N = neuesNetz();
      scheibe(N, { rx: 1.04, rz: 0.94, ox: 0.04, oz: -0.02, h: 0.16, dreh: 0.35, dicke: 0.14, welle: 0.25, s: 1, lage: 0, steif: 40, falten: 0, faltTiefe: 0, ecke: 5 });
      return [[N, { tex: B.textur(leberkasBild(), false), tint: [0.95, 0.86, 0.82], spec: 0.05, glanz: 20, wrap: 0.35, sss: [0.28, 0.08, 0.06] }]];
    },
    salami() {
      const z = rng(77), N = neuesNetz();
      // ein Kranz aus zehn Scheiben, die über den Rand schauen, abwechselnd oben und unten; innen ein paar mehr
      const orte = [];
      for (let k = 0; k < 10; k++) { const w = k * 0.628 + (z() - 0.5) * 0.2, r = 0.76 + z() * 0.06; orte.push([Math.cos(w) * r, Math.sin(w) * r, k % 2]); }
      for (let k = 0; k < 4; k++) { const w = k * 1.57 + 0.4; orte.push([Math.cos(w) * 0.36, Math.sin(w) * 0.36, 2]); }
      orte.forEach(([ox, oz, lage], k) => scheibe(N, { rx: 0.4 + z() * 0.03, rz: 0.4 + z() * 0.03, ox, oz, h: 0.016 + lage * 0.019, dreh: z() * 6.28, dicke: 0.015, welle: 0.2, s: z() * 6.28, lage, steif: 3, falten: 0, faltTiefe: 0, uv: k * 0.21, ringe: 12, ecken: 96 }));
      return [[N, { tex: B.textur(salamiBild(), true), tint: [0.92, 0.84, 0.84], spec: 0.1, glanz: 30, wrap: 0.3, sss: [0.3, 0.04, 0.04] }]];
    },
    ofenkaese() {
      const N = neuesNetz(), M = neuesNetz();
      // ein ganzer Laib, oben aufgeschnitten; der flüssige Käse rinnt über den Rand
      scheibe(N, { rx: 0.8, rz: 0.8, ox: 0.02, oz: 0, h: 0.12, dreh: 0.3, dicke: 0.11, welle: 0.4, s: 2, lage: 0, steif: 40, falten: 0, faltTiefe: 0 });
      scheibe(M, { rx: 1.0, rz: 0.97, ox: -0.03, oz: 0.02, h: 0.15, dreh: 1.2, dicke: 0.03, welle: 3.2, s: 5, lage: 1, steif: 1.1, falten: 7, faltTiefe: 0.035 });
      return [[N, { tex: textur('ofenkaese', ofenkaeseBild, false), tint: [1, 1, 1], spec: 0.08, glanz: 18, wrap: 0.4, sss: [0.12, 0.1, 0.05] }],
        [M, { tex: textur('schmelz', schmelzBild), tint: [1, 0.9, 0.62], spec: 0.6, glanz: 70, wrap: 0.35, sss: [0.3, 0.2, 0.02] }]];
    },
    gurkerlsemmel() {
      const z = rng(911), N = neuesNetz();
      // Gurkerl in drei Lagen, kreuz und quer, rundherum schauen sie heraus
      for (let lage = 0; lage < 3; lage++) {
        for (let k = 0; k < 6; k++) {
          const w = k * 1.047 + lage * 0.55 + (z() - 0.5) * 0.4, weit = 0.5 + z() * 0.32;
          scheibe(N, { rx: 0.56, rz: 0.16 + z() * 0.02, ox: Math.cos(w) * weit, oz: Math.sin(w) * weit, h: 0.035 + lage * 0.05, dreh: -w + 0.3 * (z() - 0.5), dicke: 0.026, welle: 0.15, s: k * 2.1 + lage, lage, steif: 9, faltTiefe: 0.006, uv: z(), ringe: 10, ecken: 96 });
        }
      }
      return [[N, GURKERL]];
    },
    kaese() {
      const N = neuesNetz();
      scheibe(N, { rx: 0.86, rz: 0.86, ox: 0.03, oz: 0.02, h: 0.016, dreh: 0.2, dicke: 0.018, welle: 0.1, s: 1, lage: 0, steif: 1.6, falten: 0, faltTiefe: 0, ecke: 6 });
      scheibe(N, { rx: 0.86, rz: 0.86, ox: -0.04, oz: -0.03, h: 0.04, dreh: 0.98, dicke: 0.018, welle: 0.1, s: 3, lage: 1, steif: 1.6, falten: 0, faltTiefe: 0, ecke: 6, uv: 0.41 });
      return [[N, { tex: B.textur(kaeseBild(), true), tint: [0.94, 0.9, 0.82], spec: 0.07, glanz: 24, wrap: 0.4, sss: [0.2, 0.16, 0.03] }]];
    },
    schnitzel() {
      const N = neuesNetz();
      scheibe(N, { rx: 1.2, rz: 1.04, ox: 0.06, oz: 0.02, h: 0.07, dreh: 0.4, dicke: 0.055, welle: 2.2, s: 2, lage: 0, steif: 1.4, falten: 6, faltTiefe: 0.03 });
      return [[N, { tex: B.textur(schnitzelBild(), false), tint: [0.92, 0.84, 0.74], spec: 0.03, glanz: 14, wrap: 0.3, detail: texKrume, poren: 0.6 }]];
    },
  };
  // Semmeln: Kruste je nach Belag (Schokolade, Sternenhimmel, verkohlt, Spiegelkugel, Gold)
  const SEMMELN = {
    mozart: () => ({ ...KRUSTE, tint: [0.2, 0.11, 0.07], spec: 0.35, glanz: 44, samt: 0.05, poren: 0.1 }),
    weltraum: () => ({ tex: textur('nacht', () => galaxieBild(false)), tint: [0.9, 0.9, 1], spec: 0.25, glanz: 40, wrap: 0.3, samt: 0.2, leucht: 0.3, detail: texKrume, poren: 0.25 }),
    hoelle: () => ({ ...KRUSTE, tint: [0.06, 0.042, 0.036], spec: 0.01, samt: 0.3, poren: 0.8 }),
    disco: () => ({ tex: textur('disco', discoBild), tint: [0.95, 0.96, 1.05], spec: 0.7, glanz: 70, wrap: 0.2, gold: true }),
    gold: () => ({ ...KRUSTE, tint: [1.0, 0.72, 0.26], spec: 0.35, glanz: 30, gold: true, poren: 0.2 }),
    kristall: () => ({ tex: textur('kristallsemmel', kristallBild), tint: [0.62, 0.86, 1.1], spec: 0.8, glanz: 90, wrap: 0.2, gold: true }),
    kernoel: () => ({ ...KRUSTE, tint: [0.42, 0.46, 0.2], spec: 0.25, glanz: 36 }),
    eis: () => ({ ...KRUSTE, tint: [0.86, 0.95, 1.1], spec: 0.5, glanz: 70, poren: 0.15 }),
    matrix: () => ({ ...KRUSTE, tint: [0.035, 0.06, 0.04], spec: 0.05, samt: 0.3, poren: 0.6 }),
    marmor: () => ({ tex: textur('marmorsemmel', marmorBild), tint: [1, 1, 1], spec: 0.6, glanz: 70, wrap: 0.2, gold: true }),
    plasma: () => ({ ...KRUSTE, tint: [0.35, 0.2, 0.5], spec: 0.4, glanz: 50, leucht: 0.1 }),
    ereignis: () => ({ ...KRUSTE, tint: [0.03, 0.03, 0.04], spec: 0.3, glanz: 50, poren: 0.1 }),
    opal: () => ({ tex: textur('opalsemmel', opalBild), tint: [1, 1, 1], spec: 0.8, glanz: 90, wrap: 0.2, gold: true }),
    urknall: () => ({ tex: textur('nacht', () => galaxieBild(false)), tint: [1, 0.9, 1], spec: 0.25, glanz: 40, wrap: 0.3, samt: 0.2, leucht: 0.35, detail: texKrume, poren: 0.25 }),
    unendlich: () => ({ ...KRUSTE, tint: [1.0, 0.72, 0.26], spec: 0.45, glanz: 40, gold: true, poren: 0.15 }),
  };
  // Eigene Beläge aus Bildern von Spielern (Wurst, Gurkerl, Semmel); was fehlt, bleibt wie bei der Extrawurst
  function eigenerBelag(id, b) {
    if (BELAEGE[id]) return;
    const tw = b.wurst ? B.textur(b.wurst, true) : null, tg = b.gurkerl ? B.textur(b.gurkerl, false) : null, ts = b.semmel ? B.textur(b.semmel, false) : null;
    BELAEGE[id] = () => wurstStapel(tw ? { ...WURST, tex: tw, tint: [1, 1, 1], sss: [0.08, 0.05, 0.04] } : WURST, tg ? { ...GURKERL, tex: tg, tint: [1, 1, 1], sss: [0.05, 0.05, 0.03] } : GURKERL);
    if (ts) SEMMELN[id] = () => ({ ...KRUSTE, tex: ts, tint: [0.95, 0.95, 0.95], poren: 0.2 });
  }
  let belagTeile = [], belagJetzt = '';
  function belagSetzen(name) {
    if (!BELAEGE[name]) name = 'extrawurst';
    if (name === belagJetzt) return false;
    belagJetzt = name;
    for (const t of belagTeile) B.entfernen(t);
    belagTeile = BELAEGE[name]().map(([N, m]) => B.teil(N, m));
    tOben.mat = tUnten.mat = SEMMELN[name] ? SEMMELN[name]() : KRUSTE;
    if (VP) zeichnen(performance.now());
  }

  const tOben = B.teil(oben, KRUSTE);
  B.teil(schnittOben, KRUME);
  const tUnten = B.teil(unten, KRUSTE);
  B.teil(schnittUnten, KRUME);

  /* --- Kamera und Bewegung --- */
  const auge = [0, 1.75, 4.15];
  const V = blick(auge, [0, -0.02, 0]);
  let VP = null, w0 = 0, h0 = 0;
  function groesse() {
    const r = knopf.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (w === w0 && h === h0 && VP) return false;
    w0 = w; h0 = h;
    puffer(canvas, w, h, 9e5);
    VP = mal(perspektive(29.5 * Math.PI / 180, w / Math.max(1, h), 2.4, 7), V);
    zeichnen(performance.now());
  }

  let winkel = 0.6, drall = 0, druck = 0, druckV = 0, neigX = 0, neigZ = 0, zielX = 0, zielZ = 0;
  let zuletzt = performance.now(), zuletztGemalt = 0, laeuft = false, sichtbar = true;

  knopf.addEventListener('pointermove', (e) => {
    const r = knopf.getBoundingClientRect();
    zielX = ((e.clientY - r.top) / r.height - 0.5) * 0.3;
    zielZ = -((e.clientX - r.left) / r.width - 0.5) * 0.3;
    wecken();
  });
  knopf.addEventListener('pointerleave', () => { zielX = 0; zielZ = 0; wecken(); });

  window.Semmel3D = { druck() { druckV -= 7; drall += 1.3; wecken(); }, belag: belagSetzen, eigen: eigenerBelag };
  // schon vorher geladen (das Spiel war schneller als die 3D-Semmel)
  if (window.SemmelEigen) eigenerBelag(window.SemmelEigen.id, window.SemmelEigen.bilder);
  belagSetzen(window.SemmelBelag);

  function bewegen(jetzt) {
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    const grund = ruhig.matches ? 0 : 0.35;
    winkel += (grund + drall) * dt;
    drall *= Math.pow(0.12, dt);
    druckV += (-druck * 260 - druckV * 16) * dt;
    druck += druckV * dt;
    neigX += (zielX - neigX) * Math.min(1, dt * 6);
    neigZ += (zielZ - neigZ) * Math.min(1, dt * 6);
  }
  function zeichnen(jetzt) {
    if (!VP) return false;
    const t = jetzt / 1000;
    const kipp = ruhig.matches ? 0 : 0.15 * Math.sin(t * 0.45);
    const sq = Math.max(-0.12, Math.min(0.12, druck));
    const R = drehung(winkel, 0.08 + kipp + neigX, neigZ + (ruhig.matches ? 0 : 0.045 * Math.sin(t * 0.31)));
    const M = modell(R, [1 - sq * 0.45, 1 + sq, 1 - sq * 0.45], [0, ruhig.matches ? 0 : 0.03 * Math.sin(t * 0.9), 0]);
    B.zeichnen(M, VP, auge);
  }
  const bewegt = () => Math.abs(druckV) > 0.02 || Math.abs(druck) > 0.002 || drall > 0.02 || Math.abs(zielX - neigX) > 0.002 || Math.abs(zielZ - neigZ) > 0.002;
  function frame(jetzt) {
    if (!sichtbar || document.hidden) { laeuft = false; return false; }
    const aktiv = bewegt();
    // ohne Bewegung und mit reduzierter Bewegung: schlafen bis zum nächsten Klick
    if (ruhig.matches && !aktiv) { bewegen(jetzt); zeichnen(jetzt); laeuft = false; return false; }
    requestAnimationFrame(frame);
    // in Ruhe dreht sie sich langsam: 20 Bilder pro Sekunde reichen und schonen den Akku
    if (!aktiv && jetzt - zuletztGemalt < 50) return false;
    zuletztGemalt = jetzt;
    bewegen(jetzt);
    zeichnen(jetzt);
  }
  function wecken() {
    if (laeuft || !sichtbar || document.hidden) return false;
    laeuft = true;
    zuletzt = performance.now();
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', wecken);
  new IntersectionObserver((e) => { sichtbar = e[e.length - 1].isIntersecting; wecken(); }).observe(knopf);
  new ResizeObserver(groesse).observe(knopf);
  canvas.addEventListener('webglcontextlost', () => { knopf.classList.remove('drei-d'); canvas.remove(); sichtbar = false; bildZeigen(); });

  knopf.prepend(canvas);
  knopf.classList.add('drei-d');
  groesse();
  wecken();
  return true;
}
semmelStarten().then((ok) => { if (!ok) bildZeigen(); }, bildZeigen);

/* ================= Goldenes Gurkerl ================= */

let hautBild = null;
function gurkerlNetz() {
  const N = neuesNetz();
  const z = rng(5 + Math.floor(Math.random() * 1000));
  const L = 1.2, R = 0.38;
  const warzen = Array.from({ length: 80 }, () => [(z() * 2 - 1) * L * 0.85, z() * Math.PI * 2, 0.025 + z() * 0.035]);
  gitter(N, 64, 48, true, (a, b) => {
    const th = b * Math.PI * 2;
    const x = (a * 2 - 1) * L;
    // abgerundete Enden, ein Ende etwas dicker
    const ende = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(a * 2 - 1), 2.6)));
    let r = R * ende * (1 + 0.1 * (a - 0.5)) * (1 + 0.04 * Math.sin(th * 2 + 1) + 0.025 * Math.sin(th * 7));
    for (const [wx, wt, g] of warzen) {
      const dt = Math.atan2(Math.sin(th - wt), Math.cos(th - wt)) * R;
      const dd = (x - wx) ** 2 + dt * dt;
      if (dd < 0.03) r += g * Math.exp(-dd / 0.003) * ende;
    }
    // leicht gebogen
    const bogen = 0.22 * (1 - Math.pow(a * 2 - 1, 2));
    return [x, Math.cos(th) * r + bogen, Math.sin(th) * r, a, b, 0.75 + 0.25 * Math.cos(th - 1)];
  }, (x, y, zz) => [0, y - 0.1, zz]);
  return N;
}

// Ein einziger 3D-Zugang für alle Goldenen Gurkerl: Browser erlauben nur wenige gleichzeitig,
// und ständig neue anzulegen und wegzuwerfen kann sie auf manchen Handys ganz abdrehen.
let gold = null;
function goldBuehne() {
  if (gold && !gold.B.gl.isContextLost()) return gold;
  const canvas = document.createElement('canvas');
  let B;
  try { B = bühne(canvas); } catch (e) { return null; }
  if (!B) return null;
  hautBild = hautBild || gurkerlHautBild();
  gold = { canvas, B, tex: B.textur(hautBild, true), teil: null, besitzer: 0 };
  return gold;
}

window.Gurkerl3D = {
  erzeuge(knopfGold) {
    const g = goldBuehne();
    if (!g) return null;
    const { canvas, B } = g;
    // jedes Gurkerl sieht ein bisschen anders aus
    if (g.teil) B.entfernen(g.teil);
    g.teil = B.teil(gurkerlNetz(), { tex: g.tex, tint: [1.0, 0.67, 0.2], spec: 0.3, glanz: 20, wrap: 0.3, gold: true });
    const ich = ++g.besitzer;
    knopfGold.prepend(canvas);
    knopfGold.classList.add('drei-d');
    const auge = [0, 0, 3.7];
    const V = blick(auge, [0, 0, 0]);
    let lebt = true, w0 = 0, h0 = 0, VP = null, zuletztGemalt = 0;
    const loop = (t) => {
      if (!lebt || g.besitzer !== ich) return;
      requestAnimationFrame(loop);
      if (document.hidden || t - zuletztGemalt < 32) return;
      const b = knopfGold.getBoundingClientRect();
      const neu = b.width !== w0 || b.height !== h0 || !VP;
      // bei reduzierter Bewegung steht das Gurkerl still und wird nur einmal gezeichnet
      if (ruhig.matches && !neu) return;
      zuletztGemalt = t;
      if (neu) {
        w0 = b.width; h0 = b.height;
        puffer(canvas, w0, h0, 2.5e5);
        VP = mal(perspektive(30 * Math.PI / 180, w0 / Math.max(1, h0), 0.1, 30), V);
      }
      const z = ruhig.matches ? 1800 : t;
      // rollt um die eigene Achse und schaukelt ein bisschen, bleibt aber immer quer im Bild
      const R = drehung(0.35 * Math.sin(z / 1300), z / 800, -0.3 + 0.12 * Math.sin(z / 700));
      B.zeichnen(modell(R, [1, 1, 1], [0, 0, 0]), VP, auge);
    };
    requestAnimationFrame(loop);
    // wegräumen: nur anhalten, den 3D-Zugang behalten wir für das nächste Gurkerl
    return () => { lebt = false; if (g.besitzer === ich && canvas.parentNode === knopfGold) canvas.remove(); };
  },
};
})();
