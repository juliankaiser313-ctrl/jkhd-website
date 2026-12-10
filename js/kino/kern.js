// ---------- Startseite, Reise durchs All ("Kino"): der Kern ----------
// Die Reise der Startseite als gerechnetes Bild in WebGL 2 -- dieselbe Geschichte wie
// js/universum.js (Hero wird zur Milchstrasse, Flug an Planeten vorbei zur Erde, Europa bei
// Nacht, Rechenzentrum, Rechner, Formeln, Zeichen, Spruch), aber mit echtem Licht: das Bild
// wird in einem Zwischenbild mit hohem Helligkeitsumfang gerechnet, bekommt Lichthoefe
// (Bloom), eine Filmkurve, etwas Korn und eine Randabdunklung, und erst dann geht es auf die
// Leinwand. Keine Bibliothek, keine fremden Server; nichts wird gespeichert.
//
// Diese Datei ist der Kern: Zahlen-Hilfen, WebGL-Hilfen, Bausteine fuer Shader, die
// Nachbearbeitung und der Takt (Scrollfortschritt, Schleife, Aufloesung nach Leistung).
// Die Szenen liegen in eigenen Dateien (js/kino/*.js) und melden sich hier an; den Ablauf
// legt js/kino/ablauf.js fest. Kann der Browser kein WebGL 2 oder scheitert etwas beim
// Einrichten, uebernimmt js/universum.js (die gezeichnete Fassung) -- siehe js/universum-start.js.
(function () {
  "use strict";
  const K = (window.JKHDKino = window.JKHDKino || {});
  if (K.kern) return;
  K.kern = true;

  // ---- Zahlen ----
  K.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  K.misch = (a, b, t) => a + (b - a) * t;
  K.glatt = (t) => t * t * (3 - 2 * t);
  K.glatter = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  // 0 vor `von`, 1 nach `bis`, dazwischen weich
  K.stueck = (p, von, bis) => K.glatt(K.clamp((p - von) / (bis - von), 0, 1));
  // 0 ausserhalb, 1 zwischen ein2 und aus1, weiche Flanken
  K.fenster = (p, ein1, ein2, aus1, aus2) => K.stueck(p, ein1, ein2) * (1 - K.stueck(p, aus1, aus2));
  // Zufall mit fester Saat (wie in js/universum.js): jedes Mal dasselbe Bild
  K.zufall = function (saat) {
    let a = saat >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Vektoren als [x, y, z]
  const V = (K.v3 = {
    plus: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    minus: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mal: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    laenge: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    misch: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  });

  // Matrizen 4x4 als Float32Array, Spalten zuerst (wie WebGL sie erwartet)
  K.m4 = {
    eins() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
    mal(a, b) {
      const o = new Float32Array(16);
      for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) {
        o[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3];
      }
      return o;
    },
    // Blickfeld senkrecht in Bogenmass, Seitenverhaeltnis Breite/Hoehe
    perspektive(feld, seite, nah, fern) {
      const f = 1 / Math.tan(feld / 2), m = new Float32Array(16);
      m[0] = f / seite; m[5] = f; m[10] = (fern + nah) / (nah - fern); m[11] = -1; m[14] = (2 * fern * nah) / (nah - fern);
      return m;
    },
    // Sicht-Matrix: Kamera bei `auge`, schaut nach `ziel`
    blick(auge, ziel, oben) {
      const z = V.norm(V.minus(auge, ziel)), x = V.norm(V.kreuz(oben || [0, 1, 0], z)), y = V.kreuz(z, x);
      const m = new Float32Array(16);
      m[0] = x[0]; m[1] = y[0]; m[2] = z[0]; m[4] = x[1]; m[5] = y[1]; m[6] = z[1]; m[8] = x[2]; m[9] = y[2]; m[10] = z[2];
      m[12] = -V.dot(x, auge); m[13] = -V.dot(y, auge); m[14] = -V.dot(z, auge); m[15] = 1;
      return m;
    },
  };

  // ---- Bausteine fuer Shader (GLSL ES 3.00) ----
  // Jeder Fragment-Shader beginnt mit K.GLSL.kopf; die uebrigen Stuecke nach Bedarf dazusetzen.
  K.GLSL = {};
  K.GLSL.kopf = "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n";
  // Ein Dreieck ueber das ganze Bild, ohne Puffer; v_uv laeuft von 0 bis 1
  K.GLSL.vollVS = K.GLSL.kopf + `
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
  // Streuwerte ohne Sinus (gleich auf jeder Grafikkarte) und Rauschen
  K.GLSL.rauschen = `
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec3 hash33(vec3 p3) { p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }
// Wertrauschen, 0..1
float rausch(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float rausch(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
             mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), u.x), u.y), u.z);
}
// Gradientenrauschen (weicher, ohne Kaestchen), etwa -1..1
float grad(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(hash33(i + o) * 2.0 - 1.0, f - o)
  float r = mix(mix(mix(G(vec3(0.0, 0.0, 0.0)), G(vec3(1.0, 0.0, 0.0)), u.x), mix(G(vec3(0.0, 1.0, 0.0)), G(vec3(1.0, 1.0, 0.0)), u.x), u.y),
                mix(mix(G(vec3(0.0, 0.0, 1.0)), G(vec3(1.0, 0.0, 1.0)), u.x), mix(G(vec3(0.0, 1.0, 1.0)), G(vec3(1.0, 1.0, 1.0)), u.x), u.y), u.z);
  #undef G
  return r * 1.6;
}
// Geschichtetes Rauschen: jede Schicht doppelt so fein, halb so stark, leicht gedreht
const mat3 FBM_DREH = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float fbm(vec3 p, int schichten) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < schichten; i++) { s += a * rausch(p); p = FBM_DREH * p * 2.02 + 7.1; a *= 0.5; }
  return s;
}
float fbm(vec2 p, int schichten) {
  float s = 0.0, a = 0.5;
  const mat2 d = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < schichten; i++) { s += a * rausch(p); p = d * p * 2.03 + 11.7; a *= 0.5; }
  return s;
}
// wie fbm, aus Gradientenrauschen, etwa -1..1
float fbmG(vec3 p, int schichten) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < schichten; i++) { s += a * grad(p); p = FBM_DREH * p * 2.02 + 3.3; a *= 0.5; }
  return s;
}
`;
  K.GLSL.farbe = `
// Filmkurve (ACES, Naeherung von Narkowicz): hohe Helligkeit laeuft weich ins Weiss
vec3 filmkurve(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 linearZuSrgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 srgbZuLinear(vec3 c) { return mix(c / 12.92, pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
float helligkeit(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Farbe eines gluehenden Koerpers bei T Kelvin (1000..40000), auf Helligkeit 1 gebracht:
// 3000 K orange, 5800 K fast weiss (Sonne), 10000 K blaeulich -- fuer Sterne
vec3 glut(float T) {
  float t = T / 100.0;
  float r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.1332047), 0.0, 1.0);
  float g = t <= 66.0 ? clamp(0.390082 * log(t) - 0.631841, 0.0, 1.0) : clamp(1.129891 * pow(t - 60.0, -0.0755148), 0.0, 1.0);
  float b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : clamp(0.543207 * log(t - 10.0) - 1.196254, 0.0, 1.0));
  vec3 c = srgbZuLinear(vec3(r, g, b));
  return c / max(helligkeit(c), 0.05);
}
`;

  // ---- Fehler: gesammelt; der erste beendet das Kino (js/universum-start.js laedt dann die gezeichnete Fassung, js/universum.js) ----
  K.fehler = [];
  K.melden = function (wo, e) {
    const text = wo + ": " + (e && e.message ? e.message : e);
    K.fehler.push(text);
    if (window.console) console.error("[Kino] " + text);
    if (K.beiFehler) K.beiFehler(text);
  };

  // ---- WebGL-Hilfen ----
  let gl = null;
  function shader(art, quelle, name) {
    const s = gl.createShader(art);
    gl.shaderSource(s, quelle);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const text = fehlerText(gl.getShaderInfoLog(s), quelle);
      gl.deleteShader(s);
      throw new Error("Shader " + name + " (" + (art === gl.VERTEX_SHADER ? "Eckpunkte" : "Bildpunkte") + "): " + text);
    }
    return s;
  }
  // Meldung des Uebersetzers, dazu die Zeile aus der Meldung mit dem Quelltext daneben
  function fehlerText(log, quelle) {
    log = log || "";
    if (!log) return "";
    const m = /ERROR:\s*\d+:(\d+)/.exec(log);
    const zeilen = (quelle || "").split("\n");
    let umfeld = "";
    if (m) {
      const z = parseInt(m[1], 10);
      for (let i = Math.max(1, z - 2); i <= Math.min(zeilen.length, z + 2); i++) umfeld += "\n" + (i === z ? ">> " : "   ") + i + ": " + zeilen[i - 1];
    }
    return log + umfeld;
  }
  // Ein Programm aus zwei vollstaendigen Quelltexten (mit K.GLSL.kopf am Anfang).
  // Ergebnis: { prog, u: {name: Ort}, a: {name: Ort}, nimm() }
  K.programm = function (name, vs, fs) {
    const prog = gl.createProgram();
    const a = shader(gl.VERTEX_SHADER, vs, name), b = shader(gl.FRAGMENT_SHADER, fs, name);
    gl.attachShader(prog, a);
    gl.attachShader(prog, b);
    kernLinkt = true;
    gl.linkProgram(prog);
    kernLinkt = false;
    gl.deleteShader(a);
    gl.deleteShader(b);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("Programm " + name + ": " + gl.getProgramInfoLog(prog));
    const u = {}, at = {};
    orte(prog, u, at);
    return { name, prog, u, a: at, nimm() { gl.useProgram(prog); return this; } };
  };
  // Wo die Eingaben eines fertigen Programms liegen: u = uniforms, at = Eckpunkt-Felder
  function orte(prog, u, at) {
    const nu = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) {
      const info = gl.getActiveUniform(prog, i);
      const n = info.name.replace(/\[0\]$/, "");
      u[n] = gl.getUniformLocation(prog, n);
    }
    const na = gl.getProgramParameter(prog, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const info = gl.getActiveAttrib(prog, i); at[info.name] = gl.getAttribLocation(prog, info.name); }
  }
  // ---- Programme, die nebenher uebersetzt werden ----
  // K.programmSpaeter(name, vs, fs) bestellt ein Programm: Ergebnis wie bei K.programm, aber benutzbar
  // erst, wenn fertig() wahr liefert -- bis dahin stehen in u und a keine Orte. fertig(true) wartet
  // (so lange haelt die Seite an). Scheitert das Uebersetzen, wirft fertig() mit der Meldung des
  // Uebersetzers. Uebersetzt wird sofort und nebeneinander; ABGEFRAGT wird ein Programm aber erst,
  // wenn gerade NICHTS mehr uebersetzt wird: die Abfrage eines fertigen Programms wartet sonst auf
  // die anderen mit, und die Seite stuende so lange. Das gilt auch fuer Programme, die eine Szene
  // selbst bestellt (der Kern sieht jedes gl.linkProgram); Szenen mit eigener Abfrage fragen vorher
  // K.uebersetztNichts(). Programme werden nie geloescht: das Abfragen eines geloeschten Programms
  // fuellt in manchen Browsern die Konsole.
  let nebenher = null;     // die Erweiterung zum Uebersetzen nebenher, wenn der Browser sie hat
  let laufend = [];        // vom Kern begonnen, noch nicht abgeschlossen
  let fremde = [];         // Programme, die Szenen selbst gelinkt haben und die noch uebersetzt werden
  let kernLinkt = false, taktUhr = 0;
  const uebersetzt = (prog) => !nebenher || !!gl.getProgramParameter(prog, nebenher.COMPLETION_STATUS_KHR);
  // Wird gerade nichts mehr uebersetzt? (nur dann darf abgefragt werden)
  function ruhe() {
    if (fremde.length) fremde = fremde.filter((p) => gl.isProgram(p) && !uebersetzt(p));
    if (fremde.length) return false;
    for (const P of laufend) if (!uebersetzt(P.prog)) return false;
    return true;
  }
  K.uebersetztNichts = () => !gl || ruhe();
  // Hat der Kern nichts mehr in Arbeit? (der Ablauf laesst die naechste Szene erst dann bestellen)
  K.schlangeLeer = () => laufend.length === 0 && (!gl || ruhe());
  function beginnen(P) {
    P.sa = gl.createShader(gl.VERTEX_SHADER);
    P.sb = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(P.sa, P.vs); gl.compileShader(P.sa);
    gl.shaderSource(P.sb, P.fs); gl.compileShader(P.sb);
    gl.attachShader(P.prog, P.sa);
    gl.attachShader(P.prog, P.sb);
    kernLinkt = true;
    gl.linkProgram(P.prog);
    kernLinkt = false;
  }
  function abschliessen(P) {
    laufend = laufend.filter((x) => x !== P);
    if (!gl.getProgramParameter(P.prog, gl.LINK_STATUS)) {
      const log = [fehlerText(gl.getShaderInfoLog(P.sa), P.vs), fehlerText(gl.getShaderInfoLog(P.sb), P.fs), gl.getProgramInfoLog(P.prog)].filter(Boolean).join(" | ");
      throw new Error("Programm " + P.name + ": " + log);
    }
    orte(P.prog, P.u, P.a);
    gl.deleteShader(P.sa);
    gl.deleteShader(P.sb);
    P.sa = P.sb = null; P.vs = P.fs = "";
    P.da = true;
  }
  // Auch wenn gerade niemand fragt: sobald nichts mehr uebersetzt wird, je Schritt ein Programm
  // abschliessen. (Ohne die Erweiterung wartet das Abschliessen -- je Schritt auf EIN Programm.)
  function takt() {
    taktUhr = 0;
    if (!gl || gl.isContextLost() || !laufend.length) return;
    if (ruhe()) {
      const P = laufend[0];
      try { abschliessen(P); } catch (e) { P.fehler = e; }
    }
    if (laufend.length) taktUhr = setTimeout(takt, 16);
  }
  K.programmSpaeter = function (name, vs, fs) {
    const P = { name, prog: gl.createProgram(), u: {}, a: {}, da: false, fehler: null, vs, fs, sa: null, sb: null, nimm() { gl.useProgram(this.prog); return this; } };
    P.fertig = function (warten) {
      if (P.da) return true;
      if (P.fehler) { const e = P.fehler; P.fehler = null; throw e; }
      if (warten || !nebenher || (uebersetzt(P.prog) && ruhe())) { abschliessen(P); return true; }
      return false;
    };
    beginnen(P);
    laufend.push(P);
    if (!taktUhr) taktUhr = setTimeout(takt, 16);
    return P;
  };
  // Programm, das nur aus einem Bildpunkt-Shader besteht (ueber das ganze Bild)
  K.vollProgramm = function (name, fs) { return K.programm(name, K.GLSL.vollVS, fs); };
  // Das ganze Bild mit dem gerade gewaehlten Programm fuellen
  K.voll = function () {
    gl.bindVertexArray(K.leerVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Textur aus Bild, Leinwand oder Rohdaten.
  // opt: { wickeln: gl.REPEAT|CLAMP_TO_EDGE|[s, t], filter: "linear"|"nah"|"mip", srgb: bool, umdrehen: bool,
  //        breite, hoehe, daten (Uint8Array RGBA oder Float32Array mit format:"rgba16f"|"r8"|"rgba8") }
  K.textur = function (quelle, opt) {
    opt = opt || {};
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    const ws = Array.isArray(opt.wickeln) ? opt.wickeln : [opt.wickeln || gl.CLAMP_TO_EDGE, opt.wickeln || gl.CLAMP_TO_EDGE];
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ws[0]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, ws[1]);
    const mip = opt.filter === "mip";
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.filter === "nah" ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, opt.filter === "nah" ? gl.NEAREST : gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, opt.umdrehen ? 1 : 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const innen = opt.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8;
    let b = 0, h = 0;
    if (quelle) {
      gl.texImage2D(gl.TEXTURE_2D, 0, innen, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
      b = quelle.naturalWidth || quelle.videoWidth || quelle.width;
      h = quelle.naturalHeight || quelle.videoHeight || quelle.height;
    } else {
      b = opt.breite; h = opt.hoehe;
      if (opt.format === "rgba16f") gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, b, h, 0, gl.RGBA, gl.FLOAT, opt.daten || null);
      else if (opt.format === "r8") { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, b, h, 0, gl.RED, gl.UNSIGNED_BYTE, opt.daten || null); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, innen, b, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, opt.daten || null);
    }
    if (mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      if (K.schraeg) gl.texParameterf(gl.TEXTURE_2D, K.schraeg.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, K.schraegHoechstens));
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    return { tex: t, b, h, srgb: !!opt.srgb, mip, umdrehen: !!opt.umdrehen };
  };
  // Inhalt einer Textur aus einer Leinwand erneuern (z. B. der Monitor, der rechnet)
  K.texturErneuern = function (T, quelle) {
    gl.bindTexture(gl.TEXTURE_2D, T.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, T.umdrehen ? 1 : 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, T.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
    if (T.mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  };
  // Bild laden (gleiche Herkunft), Versprechen auf eine Textur
  K.bildTextur = function (adresse, opt) {
    return new Promise((ja, nein) => {
      const b = new Image();
      b.decoding = "async";
      b.onload = () => { try { ja(K.textur(b, opt)); } catch (e) { nein(e); } };
      b.onerror = () => nein(new Error("Bild fehlt: " + adresse));
      b.src = adresse;
    });
  };
  // Zwischenbild, in das gezeichnet wird. opt: { hdr: bool (Vorgabe ja), filter: "linear"|"nah"|"mip", wickeln, tiefe: bool }
  // Ergebnis: { fbo, tex, b, h, hdr }
  K.ziel = function (b, h, opt) {
    opt = opt || {};
    const hdr = opt.hdr !== false && K.kannHdr;
    const z = { fbo: gl.createFramebuffer(), tex: gl.createTexture(), b: 0, h: 0, hdr, opt, tiefe: null };
    gl.bindTexture(gl.TEXTURE_2D, z.tex);
    const w = opt.wickeln || gl.CLAMP_TO_EDGE;
    const ws = Array.isArray(w) ? w : [w, w];
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ws[0]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, ws[1]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.filter === "nah" ? gl.NEAREST : opt.filter === "mip" ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, opt.filter === "nah" ? gl.NEAREST : gl.LINEAR);
    if (opt.tiefe) z.tiefe = gl.createRenderbuffer();
    K.zielGroesse(z, b, h);
    return z;
  };
  K.zielGroesse = function (z, b, h) {
    b = Math.max(1, Math.round(b)); h = Math.max(1, Math.round(h));
    if (z.b === b && z.h === h) return z;
    z.b = b; z.h = h;
    gl.bindTexture(gl.TEXTURE_2D, z.tex);
    if (z.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, b, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, z.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.tex, 0);
    if (z.tiefe) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, z.tiefe);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, b, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z.tiefe);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return z;
  };
  // In ein Zwischenbild zeichnen (null = Leinwand); stellt Ausschnitt und Zustand ein
  K.zeichneIn = function (z, leeren) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, z ? z.fbo : null);
    gl.viewport(0, 0, z ? z.b : gl.drawingBufferWidth, z ? z.h : gl.drawingBufferHeight);
    if (leeren) {
      gl.clearColor(leeren[0] || 0, leeren[1] || 0, leeren[2] || 0, leeren.length > 3 ? leeren[3] : 1);
      gl.clear(gl.COLOR_BUFFER_BIT | (z && z.tiefe ? gl.DEPTH_BUFFER_BIT : 0));
    }
  };
  // Mischarten: "aus" (deckend), "licht" (addieren), "ueber" (Deckkraft), "vorm" (Deckkraft, Farbe schon mit Alpha malgenommen)
  K.mischart = function (art) {
    if (art === "aus" || !art) { gl.disable(gl.BLEND); return; }
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    if (art === "licht") gl.blendFunc(gl.ONE, gl.ONE);
    else if (art === "lichtAlpha") gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    else if (art === "vorm") gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  // Textur an eine Einheit binden und dem Programm sagen, wo sie liegt
  K.binde = function (ort, T, einheit) {
    gl.activeTexture(gl.TEXTURE0 + einheit);
    gl.bindTexture(gl.TEXTURE_2D, T && T.tex ? T.tex : T);
    if (ort) gl.uniform1i(ort, einheit);
  };
  // Eckpunkt-Daten: Puffer + Belegung in einem VAO.
  // felder: [{ ort, groesse, versatz }] in Zahlen je Eckpunkt (Float32), schritt = Zahlen je Eckpunkt
  K.geometrie = function (daten, schritt, felder, teiler) {
    const vao = gl.createVertexArray(), puffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
    gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
    for (const f of felder) {
      if (f.ort === undefined || f.ort < 0) continue;
      gl.enableVertexAttribArray(f.ort);
      gl.vertexAttribPointer(f.ort, f.groesse, gl.FLOAT, false, schritt * 4, f.versatz * 4);
      if (teiler) gl.vertexAttribDivisor(f.ort, teiler);
    }
    gl.bindVertexArray(null);
    return { vao, puffer, anzahl: daten.length / schritt };
  };

  // ---- Nachbearbeitung ----
  // Werte, die Szenen je Bild setzen duerfen (der Ablauf mischt sie beim Uebergang):
  K.post = {
    belichtung: 1.0,   // Helligkeit vor der Filmkurve
    bloom: 0.55,       // Staerke der Lichthoefe
    schwelle: 0.9,     // ab dieser Helligkeit strahlt etwas (weicher Einsatz)
    vignette: 0.28,    // Randabdunklung 0..1
    korn: 0.035,       // Filmkorn 0..0.1
    farbsaum: 0.0,     // Farbsaum am Rand (0..1), sehr sparsam
    unschaerfe: 0.0,   // Scheibchen-Unschaerfe in Bildpunkten der CSS-Groesse (0 = scharf); helle Punkte werden zu Lichtscheiben
    schwarz: 0.0,      // Abblende ins Schwarz 0..1 (nach allem)
    grund: [0, 0, 0],  // Farbe des Grunds (sRGB 0..1), z. B. das Papier des Heros
    grundAnteil: 0.0,  // 1 = nur Grund, 0 = nur Bild (Uebergang vom Hero ins All)
    saettigung: 1.0,
  };
  const POST_VORGABE = Object.assign({}, K.post, { grund: [0, 0, 0] });
  K.postZurueck = function () { Object.assign(K.post, POST_VORGABE, { grund: [0, 0, 0] }); };

  const P = {};   // Programme und Zwischenbilder der Nachbearbeitung
  // Die Programme der Nachbearbeitung werden nebenher uebersetzt wie die der Szenen: bis sie fertig
  // sind, zeichnet das Kino nichts (der Hero der Seite steht so lange unveraendert davor). Kann der
  // Browser nebenher uebersetzen, haelt ihr Uebersetzen die Seite so nach dem Laden nicht an.
  const POST_NAMEN = ["runter", "hoch", "vorfilter", "scheibe", "mische", "kopie", "fertig"];
  let postDa = false;
  function postBereit() {
    if (postDa) return true;
    for (const n of POST_NAMEN) if (!P[n] || !P[n].fertig()) return false;
    postDa = true;
    return true;
  }
  function postBauen() {
    const kopf = K.GLSL.kopf;
    const nebenbei = (name, fs) => K.programmSpaeter(name, K.GLSL.vollVS, fs);
    postDa = false;
    // Verkleinern mit 13 Stichproben (Jimenez); beim ersten Schritt gewichtet, damit einzelne
    // sehr helle Bildpunkte (Sterne) nicht flackern, und mit weichem Einsatz der Schwelle
    P.runter = nebenbei("bloom-runter", kopf + K.GLSL.farbe + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform vec2 u_px; uniform float u_erst; uniform float u_schwelle;
vec3 nimm(vec2 d) { return texture(u_bild, v_uv + d * u_px).rgb; }
float gew(vec3 c) { return 1.0 / (1.0 + helligkeit(c)); }
void main() {
  vec3 a = nimm(vec2(-2.0, 2.0)), b = nimm(vec2(0.0, 2.0)), c = nimm(vec2(2.0, 2.0));
  vec3 d = nimm(vec2(-2.0, 0.0)), e = nimm(vec2(0.0, 0.0)), f = nimm(vec2(2.0, 0.0));
  vec3 g = nimm(vec2(-2.0, -2.0)), h = nimm(vec2(0.0, -2.0)), i = nimm(vec2(2.0, -2.0));
  vec3 j = nimm(vec2(-1.0, 1.0)), k = nimm(vec2(1.0, 1.0)), l = nimm(vec2(-1.0, -1.0)), m = nimm(vec2(1.0, -1.0));
  vec3 r;
  if (u_erst > 0.5) {
    vec3 g0 = (j + k + l + m) * 0.25, g1 = (a + b + d + e) * 0.25, g2 = (b + c + e + f) * 0.25, g3 = (d + e + g + h) * 0.25, g4 = (e + f + h + i) * 0.25;
    float w0 = gew(g0) * 0.5, w1 = gew(g1) * 0.125, w2 = gew(g2) * 0.125, w3 = gew(g3) * 0.125, w4 = gew(g4) * 0.125;
    r = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
    float hl = helligkeit(r);
    float knie = u_schwelle * 0.5;
    float weich = clamp(hl - u_schwelle + knie, 0.0, 2.0 * knie);
    weich = weich * weich / (4.0 * knie + 1e-4);
    r *= max(weich, hl - u_schwelle) / max(hl, 1e-4);
  } else {
    r = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  o = vec4(max(r, vec3(0.0)), 1.0);
}`);
    // Vergroessern mit Zeltfilter, wird auf die naechstgroessere Stufe addiert
    P.hoch = nebenbei("bloom-hoch", kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform vec2 u_px;
void main() {
  vec3 s = texture(u_bild, v_uv).rgb * 4.0;
  s += (texture(u_bild, v_uv + vec2(-1.0, 0.0) * u_px).rgb + texture(u_bild, v_uv + vec2(1.0, 0.0) * u_px).rgb + texture(u_bild, v_uv + vec2(0.0, -1.0) * u_px).rgb + texture(u_bild, v_uv + vec2(0.0, 1.0) * u_px).rgb) * 2.0;
  s += texture(u_bild, v_uv + vec2(-1.0, -1.0) * u_px).rgb + texture(u_bild, v_uv + vec2(1.0, -1.0) * u_px).rgb + texture(u_bild, v_uv + vec2(-1.0, 1.0) * u_px).rgb + texture(u_bild, v_uv + vec2(1.0, 1.0) * u_px).rgb;
  o = vec4(s / 16.0, 1.0);
}`);
    // Scheibchen-Unschaerfe in zwei Schritten -- so werden Lichtpunkte zu Lichtscheiben wie durch
    // ein Objektiv, das nicht scharf gestellt ist.
    // 1. Vorfilter: das Bild in halber Groesse, jede Stelle mit ihrem Gewicht malgenommen (helle
    //    Stellen zaehlen mehr), das Gewicht daneben abgelegt. Davon wird eine Kette immer kleinerer
    //    Fassungen gebildet.
    // 2. Scheibe: Stichproben auf einer Spirale aus der Fassung, deren Bildpunkte so gross sind wie
    //    der Abstand der Stichproben. Ohne das fiele ein Lichtpunkt, der kleiner ist als dieser
    //    Abstand, zwischen den Stichproben durch, und statt einer Scheibe staende ein Raster aus
    //    Punkten im Bild.
    P.vorfilter = nebenbei("unschaerfe-vor", kopf + K.GLSL.farbe + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform vec2 u_px; uniform float u_gewichten;
vec4 gew(vec2 d) {
  vec3 c = texture(u_bild, v_uv + d * u_px).rgb;
  float g = 1.0 + u_gewichten * 6.0 * clamp(helligkeit(c) - 0.6, 0.0, 6.0);
  return vec4(c * g, g);
}
void main() { o = (gew(vec2(-0.5, -0.5)) + gew(vec2(0.5, -0.5)) + gew(vec2(-0.5, 0.5)) + gew(vec2(0.5, 0.5))) * 0.25; }`);
    P.scheibe = nebenbei("unschaerfe", kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform vec2 u_px; uniform float u_radius; uniform float u_stufe;
const int N = 64;
void main() {
  vec4 summe = vec4(0.0);
  const float GOLD = 2.39996323;
  for (int i = 0; i < N; i++) {
    float r = sqrt((float(i) + 0.5) / float(N)) * u_radius;
    float w = float(i) * GOLD;
    summe += textureLod(u_bild, v_uv + vec2(cos(w), sin(w)) * r * u_px, u_stufe);
  }
  o = vec4(summe.rgb / max(summe.a, 1e-4), 1.0);
}`);
    // Zwei Bilder mischen (Uebergang zwischen zwei Szenen)
    P.mische = nebenbei("mische", kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_a; uniform sampler2D u_b; uniform float u_t;
void main() { o = vec4(mix(texture(u_a, v_uv).rgb, texture(u_b, v_uv).rgb, u_t), 1.0); }`);
    // Einfach kopieren (auch zum Hochrechnen kleiner gerechneter Szenen)
    P.kopie = nebenbei("kopie", kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform float u_mal;
void main() { o = vec4(texture(u_bild, v_uv).rgb * u_mal, 1.0); }`);
    // Das fertige Bild: Lichthoefe dazu, Filmkurve, Randabdunklung, Korn, Grund, Abblende
    P.fertig = nebenbei("fertig", kopf + K.GLSL.farbe + K.GLSL.rauschen + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform sampler2D u_bloom; uniform sampler2D u_weich;
uniform vec2 u_gr; uniform float u_zeit; uniform float u_weichAnteil;
uniform vec2 u_quelleGr; uniform float u_fein;
// Ein kleiner gerechnetes Bild schaerfer hochrechnen als mit dem einfachen Mitteln der vier Nachbarn
// (Catmull-Rom ueber 4 x 4 Bildpunkte, in neun Stichproben). Das Ergebnis bleibt zwischen den vier
// naechsten Bildpunkten: sonst bekaeme jeder helle Punkt einen dunklen Hof.
vec3 fein(vec2 uv) {
  vec2 p = uv * u_quelleGr, m = floor(p - 0.5) + 0.5, f = p - m;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (m - 1.0) / u_quelleGr, t3 = (m + 2.0) / u_quelleGr, t12 = (m + w2 / w12) / u_quelleGr;
  vec3 r = texture(u_bild, vec2(t0.x, t0.y)).rgb * (w0.x * w0.y) + texture(u_bild, vec2(t12.x, t0.y)).rgb * (w12.x * w0.y) + texture(u_bild, vec2(t3.x, t0.y)).rgb * (w3.x * w0.y)
         + texture(u_bild, vec2(t0.x, t12.y)).rgb * (w0.x * w12.y) + texture(u_bild, vec2(t12.x, t12.y)).rgb * (w12.x * w12.y) + texture(u_bild, vec2(t3.x, t12.y)).rgb * (w3.x * w12.y)
         + texture(u_bild, vec2(t0.x, t3.y)).rgb * (w0.x * w3.y) + texture(u_bild, vec2(t12.x, t3.y)).rgb * (w12.x * w3.y) + texture(u_bild, vec2(t3.x, t3.y)).rgb * (w3.x * w3.y);
  vec3 a = texture(u_bild, m / u_quelleGr).rgb, b = texture(u_bild, (m + vec2(1.0, 0.0)) / u_quelleGr).rgb;
  vec3 c = texture(u_bild, (m + vec2(0.0, 1.0)) / u_quelleGr).rgb, d = texture(u_bild, (m + 1.0) / u_quelleGr).rgb;
  return clamp(r, min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));
}
uniform float u_belichtung, u_bloomStaerke, u_vignette, u_korn, u_farbsaum, u_schwarz, u_grundAnteil, u_saettigung;
uniform vec3 u_grund;
void main() {
  vec2 m = v_uv - 0.5;
  vec3 c;
  if (u_farbsaum > 0.0005) {
    vec2 d = m * dot(m, m) * u_farbsaum * 0.06;
    c = vec3(texture(u_bild, v_uv + d).r, texture(u_bild, v_uv).g, texture(u_bild, v_uv - d).b);
  } else if (u_fein > 0.5) {
    c = fein(v_uv);
  } else {
    c = texture(u_bild, v_uv).rgb;
  }
  // unscharf gestellt: das weiche Bild blendet ueber das scharfe
  if (u_weichAnteil > 0.001) c = mix(c, texture(u_weich, v_uv).rgb, u_weichAnteil);
  c += texture(u_bloom, v_uv).rgb * u_bloomStaerke;
  c *= u_belichtung;
  // Randabdunklung im Licht, vor der Filmkurve (wie ein Objektiv)
  float seite = u_gr.x / u_gr.y;
  float rr = dot(m * vec2(min(seite, 1.6) / 1.6, 1.0), m * vec2(min(seite, 1.6) / 1.6, 1.0));
  c *= mix(1.0, 1.0 - smoothstep(0.05, 0.62, rr), u_vignette);
  c = filmkurve(c);
  float grau = helligkeit(c);
  c = mix(vec3(grau), c, u_saettigung);
  c = linearZuSrgb(c);
  // Korn: je Bildpunkt und Bild neu, in den Mitteltoenen am staerksten
  vec2 px = floor(v_uv * u_gr);
  float k = hash13(vec3(px, floor(u_zeit * 24.0))) - 0.5;
  float mitte = 1.0 - abs(grau * 2.0 - 1.0);
  c += k * u_korn * (0.35 + 0.65 * mitte);
  // der Grund (z. B. das Papier des Heros), in den das Bild uebergeht
  c = mix(c, u_grund, u_grundAnteil);
  c *= 1.0 - u_schwarz;
  // feines Rauschen gegen Streifen in dunklen Verlaeufen (weniger als eine Stufe von 255)
  c += (hash12(px + 0.5) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`);
    P.stufen = [];
    P.halb = null;
    P.vor = null;
  }
  // Zwischenbilder der Lichthoefe passend zur Bildgroesse
  function postGroesse() {
    const b = K.bild.b, h = K.bild.h;
    let sb = Math.round(b / 2), sh = Math.round(h / 2);
    const n = [];
    for (let i = 0; i < 6 && sb >= 8 && sh >= 8; i++) {
      n.push([sb, sh]);
      sb = Math.round(sb / 2); sh = Math.round(sh / 2);
    }
    for (let i = 0; i < n.length; i++) {
      if (!P.stufen[i]) P.stufen[i] = { ab: K.ziel(n[i][0], n[i][1]), auf: K.ziel(n[i][0], n[i][1]) };
      K.zielGroesse(P.stufen[i].ab, n[i][0], n[i][1]);
      K.zielGroesse(P.stufen[i].auf, n[i][0], n[i][1]);
    }
    P.anzahl = n.length;
    if (!P.halb) P.halb = K.ziel(Math.round(b / 2), Math.round(h / 2));
    K.zielGroesse(P.halb, Math.round(b / 2), Math.round(h / 2));
    // der Vorfilter der Unschaerfe: mit Kette kleinerer Fassungen; ohne den hohen Helligkeitsumfang
    // (8 Bit) traegt er kein Gewicht, sonst liefe es ueber
    if (!P.vor) P.vor = K.ziel(Math.round(b / 2), Math.round(h / 2), { filter: "mip" });
    K.zielGroesse(P.vor, Math.round(b / 2), Math.round(h / 2));
  }
  // Aus dem Szenenbild `quelle` das fertige Bild auf die Leinwand
  K.entwickeln = function (quelle, zeit) {
    if (!postDa) return;
    const post = K.post;
    K.mischart("aus");
    let bild = quelle, weich = 0;
    // 1. Unschaerfe (nur wenn verlangt): in halber Groesse rechnen, bei kleinem Radius nur anteilig einblenden
    const radius = post.unschaerfe * (quelle.b / K.B);   // in Bildpunkten des Szenenbilds
    if (radius > 0.3) {
      weich = K.clamp(radius / 3, 0, 1);
      K.zeichneIn(P.vor);
      const vf = P.vorfilter.nimm();
      K.binde(vf.u.u_bild, quelle, 0);
      gl.uniform2f(vf.u.u_px, 1 / quelle.b, 1 / quelle.h);
      gl.uniform1f(vf.u.u_gewichten, P.vor.hdr ? 1 : 0);
      K.voll();
      K.zeichneIn(P.halb);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, P.vor.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      P.scheibe.nimm();
      K.binde(P.scheibe.u.u_bild, P.vor, 0);
      gl.uniform2f(P.scheibe.u.u_px, 1 / quelle.b, 1 / quelle.h);
      gl.uniform1f(P.scheibe.u.u_radius, radius);
      // 64 Stichproben liegen im Mittel 0,22 Radien auseinander (in Bildpunkten der Quelle); die
      // Fassung dazu hat Bildpunkte von gut der halben Groesse (der Vorfilter ist schon halb so gross)
      gl.uniform1f(P.scheibe.u.u_stufe, Math.max(0, Math.log2(Math.max(1e-3, 0.083 * radius))));
      K.voll();
      if (weich >= 1) bild = P.halb;
    }
    // 2. Lichthoefe: Kette nach unten, dann wieder hinauf
    const n = P.anzahl;
    if (post.bloom > 0.001 && n > 0) {
      P.runter.nimm();
      for (let i = 0; i < n; i++) {
        const von = i === 0 ? bild : P.stufen[i - 1].ab;
        K.zeichneIn(P.stufen[i].ab);
        K.binde(P.runter.u.u_bild, von, 0);
        gl.uniform2f(P.runter.u.u_px, 1 / von.b, 1 / von.h);
        gl.uniform1f(P.runter.u.u_erst, i === 0 ? 1 : 0);
        gl.uniform1f(P.runter.u.u_schwelle, post.schwelle);
        K.voll();
      }
      P.hoch.nimm();
      for (let i = n - 1; i >= 0; i--) {
        K.zeichneIn(P.stufen[i].auf, [0, 0, 0, 1]);
        K.mischart("aus");
        // diese Stufe selbst ...
        P.kopie.nimm();
        K.binde(P.kopie.u.u_bild, P.stufen[i].ab, 0);
        gl.uniform1f(P.kopie.u.u_mal, 1);
        K.voll();
        // ... plus die naechstkleinere, weich vergroessert
        if (i < n - 1) {
          K.mischart("licht");
          P.hoch.nimm();
          K.binde(P.hoch.u.u_bild, P.stufen[i + 1].auf, 0);
          gl.uniform2f(P.hoch.u.u_px, 1 / P.stufen[i + 1].auf.b, 1 / P.stufen[i + 1].auf.h);
          K.voll();
          K.mischart("aus");
        }
      }
    }
    // 3. das fertige Bild
    K.zeichneIn(null);
    const f = P.fertig.nimm();
    K.binde(f.u.u_bild, quelle, 0);
    K.binde(f.u.u_bloom, n > 0 ? P.stufen[0].auf : bild, 1);
    K.binde(f.u.u_weich, P.halb, 2);
    gl.uniform1f(f.u.u_weichAnteil, weich);
    gl.uniform2f(f.u.u_gr, gl.drawingBufferWidth, gl.drawingBufferHeight);
    // (ein kleiner gerechnetes Szenenbild -- die Fahrt durch die Halle -- wird schaerfer hochgerechnet)
    gl.uniform2f(f.u.u_quelleGr, quelle.b, quelle.h);
    gl.uniform1f(f.u.u_fein, quelle.b < gl.drawingBufferWidth * 0.9 && weich < 1 ? 1 : 0);
    gl.uniform1f(f.u.u_zeit, zeit);
    gl.uniform1f(f.u.u_belichtung, post.belichtung);
    gl.uniform1f(f.u.u_bloomStaerke, post.bloom > 0.001 && n > 0 ? post.bloom / n : 0);
    gl.uniform1f(f.u.u_vignette, post.vignette);
    gl.uniform1f(f.u.u_korn, post.korn);
    gl.uniform1f(f.u.u_farbsaum, post.farbsaum);
    gl.uniform1f(f.u.u_schwarz, post.schwarz);
    gl.uniform1f(f.u.u_grundAnteil, post.grundAnteil);
    gl.uniform1f(f.u.u_saettigung, post.saettigung);
    gl.uniform3f(f.u.u_grund, post.grund[0], post.grund[1], post.grund[2]);
    K.voll();
  };
  // Zwei Szenenbilder in ein drittes mischen
  K.mischeBilder = function (a, b, t, nach) {
    if (!postDa && !postBereit()) return;
    K.zeichneIn(nach);
    K.mischart("aus");
    P.mische.nimm();
    K.binde(P.mische.u.u_a, a, 0);
    K.binde(P.mische.u.u_b, b, 1);
    gl.uniform1f(P.mische.u.u_t, t);
    K.voll();
  };
  // Ein (kleiner gerechnetes) Bild in ein anderes kopieren; art = Mischart, mal = Helligkeit
  K.kopiere = function (von, nach, art, mal) {
    if (!postDa && !postBereit()) return;
    K.zeichneIn(nach);
    K.mischart(art || "aus");
    P.kopie.nimm();
    K.binde(P.kopie.u.u_bild, von, 0);
    gl.uniform1f(P.kopie.u.u_mal, mal === undefined ? 1 : mal);
    K.voll();
    K.mischart("aus");
  };

  // ---- Die Buehne: Leinwand, Groesse, Aufloesung nach Leistung ----
  K.B = 0; K.H = 0;          // Groesse der Leinwand in CSS-Bildpunkten
  K.skala = 1;               // Anteil der Aufloesung (sinkt, wenn es ruckelt)
  K.stufe = 2;               // 2 = Rechner, 1 = Handy/schwach: Szenen sparen danach
  K.bild = null;             // das Zwischenbild der Szene (voller Helligkeitsumfang)
  K.bild2 = null;            // ein zweites fuer Uebergaenge
  K.klein = null;            // ein kleineres fuer teure Szenen (Strahlen je Bildpunkt)
  K.kleinAnteil = 0.62;      // Kantenlaenge von K.klein gegenueber K.bild
  function groesse() {
    const r = K.leinwand.getBoundingClientRect();
    K.B = Math.max(1, Math.round(r.width));
    K.H = Math.max(1, Math.round(r.height));
    K.stufe = K.B < 700 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 1 : 2;
    if (K.entw && K.entw.stufe) K.stufe = K.entw.stufe;
    let dpr = Math.min(window.devicePixelRatio || 1, K.stufe === 1 ? 1.5 : 1.75);
    // nicht ueber eine feste Zahl von Bildpunkten: die Fuellrate ist der Engpass
    const hoechstens = (K.stufe === 1 ? 1.15e6 : 2.3e6) * K.skala * K.skala;
    if (K.B * K.H * dpr * dpr > hoechstens) dpr = Math.sqrt(hoechstens / (K.B * K.H));
    dpr = Math.max(0.5, dpr);
    // (keine Kante ueber dem, was die Grafikkarte als Textur anlegen kann)
    const kante = Math.max(K.B, K.H) * dpr;
    if (K.hoechsteKante && kante > K.hoechsteKante) dpr *= K.hoechsteKante / kante;
    const b = Math.max(2, Math.round(K.B * dpr)), h = Math.max(2, Math.round(K.H * dpr));
    K.dpr = dpr;
    if (K.leinwand.width !== b || K.leinwand.height !== h) { K.leinwand.width = b; K.leinwand.height = h; }
    if (!K.bild) { K.bild = K.ziel(b, h); K.bild2 = K.ziel(b, h); K.klein = K.ziel(b * K.kleinAnteil, h * K.kleinAnteil); }
    K.zielGroesse(K.bild, b, h);
    K.zielGroesse(K.bild2, b, h);
    K.zielGroesse(K.klein, b * K.kleinAnteil, h * K.kleinAnteil);
    postGroesse();
    K.leinwand.dataset.qualitaet = K.skala.toFixed(2);
    for (const s of K.szenen) if (s.bereit && s.groesse) s.groesse();
  }
  K.groesseAnpassen = groesse;

  // ---- Szenen ----
  // Eine Szene meldet sich mit K.szene({ name, einrichten(), zeichne(z), groesse()? }) an.
  // einrichten() baut Programme, Puffer, Texturen (wird vor dem ersten Gebrauch gerufen, wenn der
  // Browser Luft hat); zeichne(z) zeichnet in das gerade gebundene Zwischenbild.
  K.szenen = [];
  K.szene = function (s) {
    s.bereit = false;
    K.szenen.push(s);
    K[s.name] = s;
    return s;
  };
  K.bereite = function (s) {
    if (s.bereit || s.kaputt) return s.bereit;
    try { s.einrichten(); s.bereit = true; if (s.groesse) s.groesse(); }
    catch (e) { s.kaputt = true; K.melden("Szene " + s.name, e); }
    return s.bereit;
  };

  // ---- Takt ----
  // K.ablauf(z) wird je Bild gerufen (js/kino/ablauf.js); z = { p, t, dt, B, H, still }
  let laeuft = false, letzte = 0, zeit = 0, bildNr = 0, p = 0;
  let taktSumme = 0, taktAnzahl = 0, taktSeit = 0, langsam = 0, geprueft = 0, schirmTakt = 16.7, eichung = [];
  K.zeit = () => zeit;
  K.fortschritt = () => p;
  function schleife(jetzt) {
    if (!laeuft) return;
    const roh = jetzt - letzte;
    const dt = Math.min(0.05, roh / 1000 || 0.016);
    letzte = jetzt;
    const zielP = K.zielFortschritt ? K.zielFortschritt() : 0;
    const rate = K.folgeRate ? K.folgeRate(p) : 6;
    p += (zielP - p) * (1 - Math.exp(-dt * rate));
    if (Math.abs(zielP - p) < 0.00005) p = zielP;
    const ruhig = Math.abs(zielP - p) < 0.00001;
    zeit += dt;
    bildNr++;
    // Ruht das Scrollen, genuegt jedes zweite Bild -- ausser der Ablauf bewegt das Bild gerade selbst
    // nach der Uhr und braucht jedes (K.jedesBild, js/kino/ablauf.js)
    const jedes = !ruhig || (!!K.jedesBild && K.jedesBild());
    if (jedes || bildNr % 2 === 0) bildZeichnen(p, zeit, jedes ? dt : dt * 2, false);
    // Leistung: der Abstand der Bilder gegen den Takt des Schirms. Die ersten ruhigen Bilder
    // eichen den Takt (60, 120 oder 30 Hz); liegt der Abstand beim Rollen zwei Sekunden lang
    // deutlich darueber, sinkt die Aufloesung um eine Stufe.
    if (eichung.length < 40 && roh > 2 && roh < 100) {
      eichung.push(roh);
      if (eichung.length === 40) { const s = eichung.slice().sort((a, b) => a - b); schirmTakt = K.clamp(s[8], 6.9, 34); }
    }
    if (!ruhig && roh < 250) { taktSumme += roh; taktAnzahl++; }
    if (jetzt - taktSeit > 1000) {
      const mittel = taktAnzahl > 20 ? taktSumme / taktAnzahl : 0;
      K.leinwand.dataset.bildabstand = mittel ? mittel.toFixed(1) : "";
      langsam = mittel > Math.max(schirmTakt * 1.55, 24) ? langsam + 1 : 0;
      if (langsam >= 2 && jetzt - geprueft > 2500 && K.skala > 0.56 && !(K.entw && K.entw.fest)) {
        K.skala = Math.max(0.55, K.skala - 0.15);
        geprueft = jetzt; langsam = 0;
        groesse();
      }
      taktSumme = 0; taktAnzahl = 0; taktSeit = jetzt;
    }
    requestAnimationFrame(schleife);
  }
  function bildZeichnen(pp, t, dt, still) {
    if (!K.ablauf || K.aus) return;
    try {
      // solange die Nachbearbeitung noch uebersetzt wird: kein Bild (das stehende Bild kommt nach)
      if (!postBereit()) { if (still) setTimeout(() => K.neuZeichnen(), 80); return; }
      K.ablauf({ p: pp, t, dt, B: K.B, H: K.H, still });
    } catch (e) {
      K.aus = true;
      K.melden("Bild", e);
    }
  }
  K.zeichneJetzt = function (still) { bildZeichnen(K.zielFortschritt ? (still ? p : K.zielFortschritt()) : 0, zeit, 0.016, !!still); };
  // Fuer Szenen: das stehende Bild (bei reduzierter Bewegung) neu zeichnen, weil etwas fertig geworden
  // ist -- eine Schrift, ein Programm, ein Bild. Mehrere Rufe im selben Augenblick ergeben ein Bild.
  let neuGeplant = false;
  K.neuZeichnen = function () {
    if (!K.still || K.aus || neuGeplant) return;
    neuGeplant = true;
    requestAnimationFrame(() => { neuGeplant = false; if (K.still && !K.aus) K.zeichneJetzt(true); });
  };
  K.starten = function () {
    if (laeuft || K.aus || K.still) return;
    laeuft = true;
    letzte = performance.now();
    geprueft = letzte;
    p = K.zielFortschritt ? K.zielFortschritt() : 0;
    requestAnimationFrame(schleife);
  };
  K.anhalten = function () { laeuft = false; };
  K.laeuft = () => laeuft;
  // fester Stand fuer Standbilder: festes p und feste Zeit
  K.setze = function (pp, t) { p = pp; if (t !== undefined) zeit = t; };

  // ---- Einrichten ----
  // Was an der Zeichenflaeche haengt und nach einem verlorenen Kontext neu geholt werden muss:
  // die Erweiterungen (ohne sie sind die Zwischenbilder mit hohem Helligkeitsumfang unbrauchbar und
  // alles bliebe schwarz), das leere VAO fuer K.voll() und der Grundzustand
  function grundzustand() {
    K.kannHdr = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    gl.getExtension("OES_texture_float_linear");
    // (einmal hier geholt: die erste Nachfrage nach einer Erweiterung wartet auf die Grafikkarte)
    K.schraeg = gl.getExtension("EXT_texture_filter_anisotropic");
    K.schraegHoechstens = K.schraeg ? gl.getParameter(K.schraeg.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 0;
    nebenher = gl.getExtension("KHR_parallel_shader_compile");
    K.hoechsteKante = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    laufend = []; fremde = [];
    K.leerVao = gl.createVertexArray();
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
  }
  // leinwand: <canvas>; liefert false, wenn WebGL 2 nicht geht
  K.einrichten = function (leinwand) {
    K.leinwand = leinwand;
    try {
      gl = leinwand.getContext("webgl2", {
        alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
        preserveDrawingBuffer: !!(K.entw && K.entw.foto), powerPreference: "high-performance",
      });
    } catch (e) { gl = null; }
    if (!gl) return false;
    K.gl = gl;
    // der Kern sieht jedes Linken, auch das der Szenen (siehe "Programme, die nebenher uebersetzt werden")
    const linken = gl.linkProgram.bind(gl);
    gl.linkProgram = function (prog) { linken(prog); if (!kernLinkt && nebenher) fremde.push(prog); };
    // Zwischenbilder mit hohem Helligkeitsumfang (16 Bit je Farbe), wenn die Karte es kann
    grundzustand();
    try {
      postBauen();
      groesse();
    } catch (e) {
      K.melden("Kern", e);
      return false;
    }
    leinwand.addEventListener("webglcontextlost", (e) => { e.preventDefault(); K.anhalten(); K.verloren = true; });
    leinwand.addEventListener("webglcontextrestored", () => {
      // alles neu bauen: Programme, Zwischenbilder, Szenen
      K.verloren = false;
      K.bild = K.bild2 = K.klein = null; P.stufen = []; P.halb = null; P.vor = null;
      for (const s of K.szenen) { s.bereit = false; s.kaputt = false; }
      try { grundzustand(); postBauen(); groesse(); if (K.nachVerlust) K.nachVerlust(); } catch (e) { K.melden("Wiederherstellen", e); }
    });
    return true;
  };
})();
