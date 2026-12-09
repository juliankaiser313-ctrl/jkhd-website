// ---------- Kino: der Raum ----------
// Alles, was zwischen dem Vorspann und der Erde am Himmel steht:
//   1. die Milchstrasse von aussen -- eine Spiralgalaxie wie auf einer lange belichteten Aufnahme
//      (einmal in eine Textur gerechnet: Arme mit Sternentstehung, Staubbahnen, warmer Kern), die
//      waechst, bis die Kamera in ihre Scheibe eintaucht. Sie liegt als schraege Scheibe im Raum und
//      wird mit echter Perspektive gezeigt: die nahe Seite waechst schneller als die ferne, ihre
//      Sterne ziehen an der Kamera vorbei -- so fuehlt sich das Wachsen wie ein Eintauchen an.
//      Im Vorspann ist sie noch im Entstehen: weiter und offener, sie zieht sich zusammen und
//      wickelt ihre Arme auf (Bild und Sterne nach derselben Regel).
//   2. der Himmel von innen: das Band der Milchstrasse als einmal gerechnetes Rundbild (sein glatter
//      Schein), dazu seine einzeln aufgeloesten Sterne als Korn in der Feinheit des Bildschirms
//   3. Sterne im Raum (nahe ziehen vorbei, ferne stehen), mit echter Verteilung der Helligkeit
//   4. Nebel entlang der Bahn und dunkle Staubwolken
//   5. Staubkoerner dicht an der Kamera, die bei schneller Fahrt zu Strichen werden
// Lage, Groesse und Zeitplan stammen aus js/universum.js (der gezeichneten Fassung der Reise).
// Die Galaxie ist hier EINMAL festgelegt (K.raum.galaxie): der Vorspann (js/kino/vorspann.js)
// laesst die Punkte des Heros genau in ihre Sterne fliegen, und diese Datei zeichnet danach
// dieselben Sterne weiter -- die Uebergabe ist deshalb nicht zu sehen.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.szene || K.raum) return;
  const V = K.v3, clamp = K.clamp, stueck = K.stueck, misch = K.misch;
  let gl = null;

  // ---- Die Galaxie: Festlegungen (auch fuer den Vorspann) ----
  // Der Punkt auf einem Arm (in Einheiten des Halbmessers), auf den das Bild zuwaechst und aus
  // dem der erste Planet wird -- derselbe wie in js/universum.js
  const PUNKT = [0.083, -0.281];
  // Die Scheibe ist gegen den Blick geneigt: quer zur Laengsachse erscheint sie auf 0,48 gestaucht
  const CI = 0.48, SI = Math.sqrt(1 - CI * CI);
  // Der Massstab gilt in der Tiefe des Punktes. Die Mitte der Galaxie liegt naeher an der Kamera
  // und erscheint deshalb groesser; mit diesem Faktor hat sie zu Beginn genau die vorgesehene Groesse.
  const KAPPA = 1 / (1 + 0.21 * SI * -PUNKT[1]);
  const WACHSEN = 7.5;                      // die Galaxie waechst mit exp(7,5 q)
  const BILD_MASS = 2.0;                    // die Textur haelt Helligkeit bis 2 (8 Bit, gestaucht abgelegt)
  const KERN_R = 0.055;                     // Halblicht-Radius des Kerns (Einheiten der Galaxie)
  const STERN_FLUSS = [0.0055, 1.6];         // Fluss der Sterne der Galaxie: der schwaechste, der hoechste (steil verteilt dazwischen)
  // Die Arme sind logarithmische Spiralen r = ARM_A0 * exp(ARM_STEIG * Winkel); der Anfang ist so
  // gewaehlt, dass ein Arm genau durch den Punkt laeuft
  const ARM_STEIG = 0.32;
  const ARM_A0 = Math.hypot(PUNKT[0], PUNKT[1]) * Math.exp(-ARM_STEIG * (Math.atan2(PUNKT[1], PUNKT[0]) + 2 * Math.PI));
  // Im Vorspann ENTSTEHT die Galaxie: solange er laeuft, ist sie noch nicht fertig. Jeder Stern hat
  // bis zum Ende noch ein Stueck Drehung vor sich, innen mehr als aussen (eine Scheibe dreht sich
  // innen schneller) -- die Arme stehen deshalb anfangs offen und ziehen sich vor den Augen zu; dazu
  // ist das Ganze anfangs gut zweieinhalbmal so weit und zieht sich zusammen. Am Ende des Vorspanns
  // ist beides null, und die Bewegung laeuft dorthin weich aus.
  // Drehung, die noch fehlt = Stand * WICKEL_DREH / (Abstand zur Mitte + WICKEL_KERN);
  // Weite = 1 + WICKEL_WEIT[0] * Stand + WICKEL_WEIT[1] * Stand^3
  const WICKEL_AB = 0.12, WICKEL_DREH = 1.2, WICKEL_KERN = 0.15, WICKEL_WEIT = [0.35, 1.25];
  const wickelStand = (v) => 1 - stueck(v, WICKEL_AB, 1);
  const wickelWeite = (t) => 1 + WICKEL_WEIT[0] * t + WICKEL_WEIT[1] * t * t * t;

  // Wo die Galaxie im Bild liegt: Zielpunkt (CSS-Bildpunkte, y nach unten), Massstab dort,
  // Abstand der Kamera vom Punkt (in Einheiten der Galaxie) und die Drehung im Bild
  function lage(s, L) {
    L = L || {};
    const q = s.q, f = s.f, B = s.B, H = s.H;
    const gr = f * 0.21 * KAPPA * Math.exp(WACHSEN * q);
    const D = f / gr;
    const dreh = 0.55 + 0.15 * q, cd = Math.cos(dreh), sd = Math.sin(dreh);
    // erst steht die Mitte der Galaxie in der Bildmitte; dann wandert das Bild so, dass der Punkt
    // auf dem ersten Planeten liegt
    const hin = stueck(q, 0.05, 0.22);
    let ax = B / 2, ay = H * 0.46;
    if (hin < 1) {
      const t = 1 + (SI * PUNKT[1]) / D;                 // Tiefe der Mitte gegen den Punkt
      const ox = (-PUNKT[0] * gr) / t, oy = (-PUNKT[1] * CI * gr) / t;
      ax = B / 2 + Math.sin(q * 3) * B * 0.03 - (ox * cd - oy * sd);
      ay = H * 0.46 - (ox * sd + oy * cd);
    }
    if (hin > 0) {
      const pl = K.bahn.projiziere(s.k, K.bahn.planetOrt(K.bahn.PLANETEN[0], s.klein), f, B, H);
      if (pl) { ax = misch(ax, pl.x, hin); ay = misch(ay, pl.y, hin); }
    }
    L.ax = ax; L.ay = ay; L.gr = gr; L.D = D; L.cd = cd; L.sd = sd; L.q = q; L.f = f; L.B = B; L.H = H;
    L.wachstum = Math.exp(WACHSEN * q);
    L.wickel = wickelStand(s.v);
    L.weite = wickelWeite(L.wickel);
    return L;
  }
  // Ort in der Galaxie (x, y in der Scheibe, h darueber) -> Bildpunkt; t = Tiefe (1 = beim Punkt)
  function insBild(L, gx, gy, h, aus) {
    aus = aus || {};
    const dx = gx - PUNKT[0], dy = gy - PUNKT[1];
    const t = 1 + (-SI * dy + CI * h) / L.D;
    const ox = (dx * L.gr) / t, oy = ((CI * dy + SI * h) * L.gr) / t;
    aus.x = L.ax + ox * L.cd - oy * L.sd; aus.y = L.ay + ox * L.sd + oy * L.cd; aus.t = t;
    return aus;
  }
  // dieselbe Rechnung fuer die Shader (Eckpunkte): beide Dateien setzen diesen Baustein ein
  const GLSL_GALAXIE = `
uniform vec4 u_galLage;    // Zielpunkt im Bild (CSS, y nach unten), Massstab, Abstand der Kamera
uniform vec4 u_galDreh;    // cos und sin der Drehung im Bild, Fluss je Stern, Wachstum seit Beginn
uniform vec4 u_galWickel;  // wie weit die Galaxie noch aufzuwickeln ist (1 = Anfang, 0 = fertig), ihre Weite dabei
const float GAL_CI = ${CI.toFixed(5)}, GAL_SI = ${SI.toFixed(5)};
const vec2 GAL_PUNKT = vec2(${PUNKT[0].toFixed(4)}, ${PUNKT[1].toFixed(4)});
// Ort in der Galaxie -> xy: Bildpunkt (CSS, y nach unten), z: Tiefe (1 = beim Punkt, 0 = bei der Kamera)
vec3 galaxieBild(vec3 g) {
  vec2 d = g.xy - GAL_PUNKT;
  float t = 1.0 + (-GAL_SI * d.y + GAL_CI * g.z) / u_galLage.w;
  vec2 o = vec2(d.x, GAL_CI * d.y + GAL_SI * g.z) * (u_galLage.z / max(t, 0.004));
  return vec3(u_galLage.xy + vec2(o.x * u_galDreh.x - o.y * u_galDreh.y, o.x * u_galDreh.y + o.y * u_galDreh.x), t);
}
// Ort eines Sterns, solange die Galaxie noch entsteht (anteil 0 = fertiger Ort, 1 = voll mitgenommen)
float galaxieWeite(float t) { return 1.0 + ${WICKEL_WEIT[0].toFixed(2)} * t + ${WICKEL_WEIT[1].toFixed(2)} * t * t * t; }
vec3 galaxieWickel(vec3 g, float anteil) {
  float t = u_galWickel.x * anteil;
  float w = t * ${WICKEL_DREH.toFixed(2)} / (length(g.xy) + ${WICKEL_KERN.toFixed(2)});
  float c = cos(w), s = sin(w);
  return vec3(c * g.x - s * g.y, s * g.x + c * g.y, g.z) * galaxieWeite(t);
}
// umgekehrt: welche Stelle der fertigen Galaxie jetzt an diesem Ort der Scheibe liegt
vec2 galaxieEntwickelt(vec2 g) {
  vec2 f = g / u_galWickel.y;
  float w = -u_galWickel.x * ${WICKEL_DREH.toFixed(2)} / (length(f) + ${WICKEL_KERN.toFixed(2)});
  float c = cos(w), s = sin(w);
  return vec2(c * f.x - s * f.y, s * f.x + c * f.y);
}
// Fluss eines Sterns der Galaxie im Bild: waechst, wenn die Kamera naeher kommt, aber gedaempft
// (mit dem vollen Quadrat wuerde das Eintauchen zum Gestoeber), und vergeht dicht vor der Kamera
float galaxieFluss(float fluss, float tiefe) {
  float nah = u_galDreh.w / max(tiefe, 0.02);
  return fluss * u_galDreh.z * pow(nah, 0.85) * smoothstep(0.015, 0.11, tiefe * u_galLage.w);
}
`;
  // Ein Stern als weicher Lichtfleck (fuer alle Punkte dieser Datei und des Vorspanns):
  // fluss = Helligkeit mal Flaeche in CSS-Bildpunkten. Der Fleck ist nie schmaler als gut ein
  // Bildpunkt des Zwischenbilds (sonst flimmern Sterne, wenn sie von Bildpunkt zu Bildpunkt
  // wandern); ueber dem hoechsten Spitzenwert waechst der Fleck statt der Helligkeit -- die
  // Lichtmenge bleibt dieselbe.
  const GLSL_FLECK_VS = `
// liefert x: Punktgroesse im Zwischenbild, y: Spitzenwert, z: Abfall je Bildpunkt^2
vec3 sternFleck(float fluss, float dpr, float hoechstens) {
  float sig = max(0.62, dpr * sqrt(fluss / (6.2832 * hoechstens)));
  return vec3(ceil(sig * 6.0) + 1.0, fluss * dpr * dpr / (6.2832 * sig * sig), 0.5 / (sig * sig));
}
// Farbe eines Sterns: die eines gluehenden Koerpers, zum Weiss hin gemildert (wie auf Aufnahmen)
vec3 sternFarbe(float kelvin) { return mix(vec3(1.0), glut(kelvin), 0.8); }
`;
  const GLSL_FLECK_FS = `
// runder Fleck im Punktquadrat (gr = Kantenlaenge, k = Abfall); am Rand genau null, also kein Quadrat
float fleck(vec2 pc, float gr, float k) {
  vec2 d = (pc - 0.5) * gr;
  return max(0.0, exp(-dot(d, d) * k) - 0.0111) * 1.0112;
}
`;

  // ---- Der Himmel: Festlegungen ----
  // Die Kamera giert nur (hoechstens etwa 20 Grad) und nickt nie: vom Himmel ist immer nur die
  // Gegend um die Flugrichtung (-z) zu sehen. Das Rundbild deckt deshalb nur diese Gegend ab
  // (stereografisch um -z: ohne Verzerrung der Formen), dafuer dreimal so fein wie ein Bild
  // des ganzen Himmels bei gleichem Speicher.
  const HIMMEL_WEITE = [0.64, 0.5];          // halbe Spannweite der Abbildung (tan des halben Winkels)
  const KORN_KANTE = 512, KORN_MASS = 16.0;  // das Kornbild des Bandes: Kantenlaenge, hoechster Wert (als Wurzel in 8 Bit abgelegt)
  // Das Band ist die Scheibe, in die die Kamera eintaucht, von innen gesehen: es liegt deshalb wie
  // ihre lange Achse im Bild (von links oben nach rechts unten, wie die Galaxie beim Eintauchen), und
  // seine helle Mitte steht auf der Seite, nach der ihr Kern das Bild verlassen hat. (Liefe das
  // Band als andere Diagonale, kreuzten sich beim Eintauchen zwei Milchstrassen.)
  // Die Winkel gelten im RAUM. Die Kamera nimmt ihn seitenverkehrt auf (js/kino/bahn.js: kamera): was
  // im Raum nach +x hin steigt, faellt im Bild nach rechts hin ab. Die Galaxie von aussen wird dagegen
  // im Bild selbst gelegt (lage()) und ist nicht gespiegelt.
  const BAND_NEIGUNG = 0.6;
  const BAND_MITTE = 0.36;                   // die Mitte der Milchstrasse: so weit (Bogenmass) neben der Flugrichtung, im Bild links oben
  const GAL_N = [-Math.sin(BAND_NEIGUNG), Math.cos(BAND_NEIGUNG), 0];          // Pol des Bandes
  const GAL_T = [Math.cos(BAND_NEIGUNG), Math.sin(BAND_NEIGUNG), 0];           // im Band, quer zur Flugrichtung
  const GAL_C = V.norm(V.plus(V.mal([0, 0, -1], Math.cos(BAND_MITTE)), V.mal(GAL_T, Math.sin(BAND_MITTE))));   // Richtung der Mitte
  const GAL_E = V.kreuz(GAL_N, GAL_C);                                          // im Band, 90 Grad neben der Mitte
  const v3glsl = (a) => "vec3(" + a.map((x) => x.toFixed(6)).join(", ") + ")";
  const GLSL_HIMMEL = `
const vec2 HIMMEL_WEITE = vec2(${HIMMEL_WEITE[0].toFixed(3)}, ${HIMMEL_WEITE[1].toFixed(3)});
// Richtung in der Welt -> Stelle im Rundbild (0..1)
vec2 himmelUv(vec3 d) { return d.xy / max(1.0 - d.z, 0.05) / (2.0 * HIMMEL_WEITE) + 0.5; }
`;

  // ---- Zwischenbilder mit eigener Ablage ----
  // 8 Bit je Farbe in sRGB-Stufung (fein im Dunkeln) statt 16 Bit: halber Speicher. Die Grafikkarte
  // linearisiert beim Lesen selbst.
  function eigenesZiel(b, h, opt) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const stufen = opt.mip ? Math.floor(Math.log2(Math.max(b, h))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, stufen, opt.linear ? gl.RGBA8 : gl.SRGB8_ALPHA8, b, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, opt.wickeln || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, opt.wickeln || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // schraeg gesehene Flaechen (die Scheibe der Galaxie) bleiben scharf
    if (opt.schraeg && schraeg.ext) gl.texParameterf(gl.TEXTURE_2D, schraeg.ext.TEXTURE_MAX_ANISOTROPY_EXT, schraeg.hoechstens);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // nicht gebunden lassen: sonst laese ein Backschritt aus dem Bild, in das er gerade schreibt
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { fbo, tex, b, h, mip: !!opt.mip };
  }
  function mipErzeugen(z) { if (z.mip) { gl.bindTexture(gl.TEXTURE_2D, z.tex); gl.generateMipmap(gl.TEXTURE_2D); } }
  // einen Ausschnitt eines Zwischenbilds mit einem Programm fuellen
  function backe(z, x, y, b, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, z.fbo);
    gl.viewport(x, y, b, h);
    K.mischart("aus");
    K.voll();
  }

  // ======================================================================================
  // Shader, die einmal backen
  // ======================================================================================
  // Geschichtetes Rauschen im Shader zu rechnen ist zu teuer -- nicht beim Zeichnen, sondern beim
  // Uebersetzen: der Grafiktreiber braucht fuer einen Shader mit vielen Rauschschichten Sekunden.
  // Deshalb entstehen zuerst zwei Rauschfelder als Texturen (Schicht fuer Schicht addiert, mit einem
  // winzigen Shader), und alle weiteren Bilder holen ihre Wolken, Faeden und Verbiegungen daraus.
  const kopf = K.GLSL.kopf, rauschen = K.GLSL.rauschen, farbe = K.GLSL.farbe;

  // Eine Schicht eines Rauschfelds: vier unabhaengige Felder (Kanaele), nahtlos wiederholbar.
  // Gradientenrauschen (weich, ohne Kaestchen). Zwei Felder entstehen daraus: ein glattes
  // (Wolken, Verbiegungen; Werte um 0,5 mit Streuung 0,2) und eines, bei dem jede Schicht an
  // ihren Nulldurchgaengen Grate bildet (u_grat = 1): die Summe sind Faeden in allen Groessen,
  // wie in Staub und Gasnebeln.
  const FS_SCHICHT = kopf + rauschen + `
in vec2 v_uv; out vec4 o;
uniform vec4 u_per; uniform vec4 u_staerke; uniform float u_saat; uniform float u_grat;
vec2 richtung(vec2 i, float per, float saat) {
  float w = hash12(mod(i, per) + saat) * 6.2831853;
  return vec2(cos(w), sin(w));
}
float welle(vec2 p, float per, float saat) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(richtung(i, per, saat), f), b = dot(richtung(i + vec2(1.0, 0.0), per, saat), f - vec2(1.0, 0.0));
  float c = dot(richtung(i + vec2(0.0, 1.0), per, saat), f - vec2(0.0, 1.0)), d = dot(richtung(i + vec2(1.0, 1.0), per, saat), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
void main() {
  vec4 n = vec4(welle(v_uv * u_per.x, u_per.x, u_saat), welle(v_uv * u_per.y, u_per.y, u_saat + 37.0),
                welle(v_uv * u_per.z, u_per.z, u_saat + 71.0), welle(v_uv * u_per.w, u_per.w, u_saat + 113.0));
  vec4 grat = 1.0 - min(abs(n) * 2.6, 1.0);
  o = mix(0.5 + 1.55 * n, grat * grat, u_grat) * u_staerke;
}`;

  // Die Galaxie von oben (u_karte 0): das weiche Licht einer langen Belichtung. In rgb das Licht
  // der Scheibe nach dem eigenen Staub (durch BILD_MASS geteilt), in a die Dichte des Staubs.
  // Der Kern steht nicht in diesem Bild (er ist eine Kugel und wird beim Zeichnen dazugerechnet),
  // ebenso wenig die einzelnen Sterne und Lichtknoten: die werden danach als Punkte hineingetupft.
  // Mit u_karte 1 dieselbe Galaxie als Karte: r = Wurzel der Sterndichte, g = Anteil junger
  // (blauer) Sterne, b = wo Wasserstoffwolken leuchten, a = was der Staub durchlaesst.
  // Aus dieser Karte werden die Orte aller Sterne gewuerfelt.
  //
  // Was eine Aufnahme von einer Zeichnung unterscheidet: Unter allem liegt eine glatte Scheibe,
  // deren Licht nach aussen stetig abnimmt -- die Arme sind darin nur eine maessige Aufhellung,
  // kein Gebilde mit Umriss. Alles Feine (junge Sterne, Staub) ist entlang der Spirale lang
  // gezogen, weil die Scheibe sich innen schneller dreht als aussen: das Rauschen wird deshalb in
  // den Koordinaten der Spirale gelesen (spirale()), in mehreren Steilheiten -- so reissen die Arme
  // ab, gabeln sich und tragen Sporne. Der Staub liegt in Stuecken an der Innenkante der Arme,
  // wechselnd breit, und schluckt nur einen Teil des Lichts (ein Teil der Sterne steht davor).
  const FS_GALAXIE = kopf + farbe + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_feld; uniform sampler2D u_falten; uniform float u_karte;
uniform float u_texel;      // Bildpunkte eines Rauschfelds je Bildpunkt dieses Bildes (bei einer Wiederholung je Einheit)
const float A0 = ${ARM_A0.toFixed(5)}, STEIG = ${ARM_STEIG.toFixed(3)};   // die Arme: r = A0 * exp(STEIG * Winkel); ein Arm laeuft durch den Punkt
const float RUND = 6.2831853;
float qd(float x) { return x * x; }
// Rauschen in den Koordinaten einer Spirale der Steilheit steig: quer zu ihr fein, entlang lang gezogen.
// quer und laengs sind ganze Zahlen (sonst gaebe es eine Naht, wo der Winkel umspringt); zur Mitte
// hin, wo das Muster feiner wuerde als das Bild, wird eine weichere Stufe des Felds gelesen.
// weich: um so viele Stufen weicher lesen (Staub hat keine haarfeinen Risse)
vec4 spirale(sampler2D feld, float th, float lr, float r, float steig, float quer, float laengs, vec2 versatz, float weich) {
  vec2 uv = vec2((th - lr / steig) * quer, (th + steig * lr) * laengs) / RUND + versatz;
  float fein = max(quer * sqrt(1.0 + 1.0 / (steig * steig)), laengs * sqrt(1.0 + steig * steig)) / (RUND * r);
  return textureLod(feld, uv, log2(max(1.0, u_texel * fein)) + weich);
}
void main() {
  vec2 g = v_uv * 2.0 - 1.0;
  float r0 = length(g) + 1e-5, th = atan(g.y, g.x);
  vec4 grob = textureLod(u_feld, g * 0.27 + vec2(0.13, 0.71), 0.0);
  vec4 mittel = textureLod(u_feld, g * 0.66 + vec2(0.57, 0.22), 0.0);
  // die Scheibe ist weder kreisrund noch ganz mittig: nach einer Seite reicht sie weiter
  float r = r0 * (1.0 + 0.08 * cos(th - 2.2) + 0.05 * cos(2.0 * th + 0.6) + 0.2 * (grob.b - 0.5) * smoothstep(0.12, 0.6, r0));
  float lr = log(r);
  // Phase der Spirale; das Rauschen verbiegt die Arme, nach aussen hin mehr
  float psi = th - log(r / A0) / STEIG + (grob.r - 0.5) * 2.4 * smoothstep(0.1, 0.6, r) + (mittel.b - 0.5) * 0.7;
  float ph = psi / 3.14159265, k = floor(ph + 0.5);
  float x = (ph - k) * 2.0;                       // quer zum Arm: 0 = Kamm, +1 = zur Mitte hin, -1 = nach aussen
  vec4 lang = spirale(u_feld, th, lr, r, STEIG, 2.0, 1.0, vec2(0.37, 0.11), 0.0);     // lange Zuege entlang der Arme
  vec4 stueck = spirale(u_feld, th, lr, r, 0.45, 5.0, 2.0, vec2(0.71, 0.53), 0.0);    // kuerzere Stuecke, etwas steiler
  vec4 feder = spirale(u_feld, th, lr, r, 0.7, 8.0, 4.0, vec2(0.19, 0.83), 0.0);      // Federn und Sporne, noch steiler und feiner
  vec4 korn = textureLod(u_feld, g * 4.3 + vec2(0.83, 0.05), 0.0);               // Ballen ohne Richtung: Sternwolken und Haufen
  float aussen = smoothstep(0.045, 0.13, r);
  // der Rand der Scheibe: die Arme laufen in Stuecken aus, nach jeder Seite verschieden weit (kein Kreis)
  float auslauf = 1.0 - smoothstep(0.4, 0.86, r + 0.34 * (grob.g - 0.5) + 0.14 * (mittel.g - 0.5));
  // der Arm quer: innen schaerfer begrenzt, nach aussen weich auslaufend. Zwischen zwei Armen zaehlen beide
  // (der eigene und der Nachbar), sonst gaebe es in der Mitte dazwischen eine Kante. Der zweite Arm ist schwaecher.
  float eigen = 1.0 - 0.25 * mod(k, 2.0), nachbar = 1.75 - eigen;
  float arm = x > 0.0 ? eigen * exp(-qd(x / 0.3)) + nachbar * exp(-qd((x - 2.0) / 0.6))
                      : eigen * exp(-qd(x / 0.6)) + nachbar * exp(-qd((x + 2.0) / 0.3));
  float breit = eigen * exp(-qd(x / 0.75)) + nachbar * (exp(-qd((x - 2.0) / 0.75)) + exp(-qd((x + 2.0) / 0.75)));
  // entlang seines Laufs wird ein Arm staerker und schwaecher, reisst ab und setzt neu an; in sich ist er
  // aus Faeden gemacht (kein Rand: die Staerke geht stetig gegen null)
  float lauf = smoothstep(0.3, 0.72, 0.55 * lang.r + 0.45 * mittel.g);
  float zeichnung = 0.45 * stueck.g + 0.3 * feder.b + 0.25 * feder.a;            // um 0,5
  float jung = arm * (0.25 + 0.95 * lauf) * (0.5 + 1.0 * smoothstep(0.25, 0.8, zeichnung)) * (0.55 + 0.9 * smoothstep(0.3, 0.7, korn.b));
  // Flocken: kurze, steiler stehende Stuecke junger Sterne zwischen den Armen und an ihrer Aussenseite
  float flocke = smoothstep(0.52, 0.78, 0.55 * feder.g + 0.45 * stueck.a) * smoothstep(0.42, 0.66, 0.6 * mittel.r + 0.4 * stueck.r);
  jung = (jung + 0.5 * flocke * (0.4 + 0.6 * smoothstep(0.2, -0.5, x))) * aussen * auslauf;
  // die alte Scheibe (warm, glatt, mit dem feinen Korn ungezaehlter Sterne), der Balken in der Mitte
  // (ganz aussen laeuft auch sie unregelmaessig aus: das Bild hat nirgends eine Kante)
  float scheibe = exp(-r / 0.2) * (0.88 + 0.24 * feder.r) * (1.0 + 0.32 * breit * aussen * (0.4 + 0.6 * lauf))
                * (1.0 - smoothstep(0.42, 0.95, r + 0.3 * (grob.a - 0.5) + 0.1 * (mittel.g - 0.5)));
  float balken = exp(-qd(g.x / 0.1) - qd(g.y / 0.04));
  // Staub in den Koordinaten der Spirale: lange Faeden und steilere Federn
  vec4 falte = spirale(u_falten, th, lr, r, STEIG, 4.0, 1.0, vec2(0.2, 0.6), 1.3);
  vec4 falteFein = spirale(u_falten, th, lr, r, 0.55, 9.0, 3.0, vec2(0.7, 0.3), 1.0);
  float faden = smoothstep(0.3, 0.8, 0.55 * falte.b + 0.45 * falteFein.r), federn = smoothstep(0.45, 0.85, 0.5 * falteFein.g + 0.5 * falte.a);
  float staubRaum = smoothstep(0.08, 0.2, r) * (1.0 - smoothstep(0.36, 0.72, r));
  // Die Bahn an der Innenkante ist keine durchgezogene Linie (die laese sich als gezeichnet, und nah
  // am Kern als geschlossener Ring): sie besteht aus Stuecken -- ein gutes Dutzend je Umlauf --, ihre
  // Lage schwankt, ihre Breite wechselt um das Vier- bis Fuenffache, und jedes Stueck hat einen
  // dichteren Kern in einem breiteren schwachen Schleier (nicht haarfein und nicht schwarz: das laese
  // sich als Bleistiftstrich).
  vec4 fleck = spirale(u_feld, th, lr, r, STEIG, 2.0, 4.0, vec2(0.41, 0.27), 0.0);
  float lage = 0.34 + 0.4 * (lang.g - 0.5), weite = 0.045 + 0.2 * smoothstep(0.3, 0.75, fleck.g);
  float luecken = smoothstep(0.4, 0.6, 0.55 * lang.a + 0.45 * stueck.b) * (0.25 + 0.75 * lauf) * smoothstep(0.4, 0.62, fleck.r);
  float bahn = (0.4 * exp(-qd((x - lage) / weite)) + 0.65 * exp(-qd((x - lage) / (0.5 * weite))) * (0.3 + 0.7 * faden)) * luecken;
  float tau = staubRaum * (bahn * (0.6 + 1.8 * faden) + 0.4 * federn * smoothstep(0.4, 0.62, 0.6 * mittel.a + 0.4 * stueck.r) * exp(-qd((x - 0.2) / 0.45)));
  // nah am Kern stehen die meisten Sterne vor dem Staub: dort schluckt er hoechstens knapp die Haelfte
  float grenze = mix(0.48, 3.0, smoothstep(0.14, 0.34, r));
  tau = grenze * (1.0 - exp(-tau / grenze));
  // Blau wird staerker geschluckt (Staub roetet); ein Teil der alten Sterne steht vor dem Staub
  vec3 schluck = exp(-tau * 1.25 * vec3(0.76, 1.0, 1.34));
  float rand = 1.0 - smoothstep(0.8, 1.0, r0);
  float alt = 0.3 * scheibe + 0.2 * balken;
  float neu = exp(-r / 0.36) * (0.03 * auslauf + 0.2 * jung) * (0.72 + 0.56 * korn.a);
  if (u_karte > 0.5) {
    float hii = exp(-qd((x - 0.12) / 0.3)) * aussen * lauf * smoothstep(0.35, 0.7, zeichnung) * smoothstep(0.1, 0.2, r);
    o = vec4(sqrt(clamp((alt + neu * 1.5) * rand * 1.5, 0.0, 1.0)), neu * 1.5 / max(alt + neu * 1.5, 1e-4), hii, exp(-tau * 1.1));
    return;
  }
  vec3 warm = mix(vec3(1.0), glut(4600.0), 0.62), kalt = mix(vec3(1.0), glut(11000.0), 0.8);
  vec3 c = warm * alt * (0.32 + 0.68 * schluck) + kalt * neu * (0.12 + 0.88 * schluck);
  c += vec3(0.9, 0.95, 1.08) * 0.005 * exp(-r / 0.22) * auslauf;   // der schwache Hof
  o = vec4(c * rand / ${BILD_MASS.toFixed(1)}, 1.0 - exp(-tau));
}`;
  // Sterne, Lichtknoten und Wasserstoffwolken als weiche Punkte in das Bild der Galaxie
  const VS_TUPFER = kopf + `
layout(location = 0) in vec4 a_ort;     // x, y in der Galaxie, Breite (Bildpunkte der Textur), Spitzenwert
layout(location = 1) in vec4 a_farbe;
out vec3 v_farbe; out vec2 v_fleck;
void main() {
  gl_Position = vec4(a_ort.xy, 0.0, 1.0);
  gl_PointSize = ceil(a_ort.z * 6.0) + 1.0;
  v_farbe = a_farbe.rgb * (a_ort.w / ${BILD_MASS.toFixed(1)});
  v_fleck = vec2(gl_PointSize, 0.5 / (a_ort.z * a_ort.z));
}`;

  // Der Himmel von innen: das Band mit der Mitte der Milchstrasse, Sternwolken, dunkle Risse,
  // ein paar ferne Galaxien als kleine Wische. rgb = Licht (dreifach, damit die 8 Bit reichen),
  // a = wie viel der Staub durchlaesst (damit dimmt der Sternkatalog seine fernen Sterne).
  const FS_HIMMEL = kopf + farbe + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_feld; uniform sampler2D u_falten;
uniform vec4 u_fern[9];     // ferne Galaxien: Ort im Bild, Groesse, Drehung
uniform vec4 u_fernArt[9];  // Abplattung, Helligkeit, Farbe (0 warm, 1 kalt), frei
const vec2 WEITE = vec2(${HIMMEL_WEITE[0].toFixed(3)}, ${HIMMEL_WEITE[1].toFixed(3)});
float qd(float x) { return x * x; }
const vec3 POL = ${v3glsl(GAL_N)}, MITTE = ${v3glsl(GAL_C)}, QUER = ${v3glsl(GAL_E)};
void main() {
  vec2 s = (v_uv - 0.5) * 2.0 * WEITE;
  float s2 = dot(s, s);
  vec3 d = vec3(2.0 * s, -(1.0 - s2)) / (1.0 + s2);
  float b = asin(clamp(dot(d, POL), -1.0, 1.0)), l = atan(dot(d, QUER), dot(d, MITTE));
  vec2 lb = vec2(l, b);
  // Rauschen in den Koordinaten des Bandes, entlang des Bandes gestreckt; jede Stufe verzieht die naechste
  vec4 grob = textureLod(u_feld, lb * vec2(0.1, 0.2) + vec2(0.21, 0.63), 0.0);
  vec2 zug = grob.rg - 0.5;
  vec4 wolk = textureLod(u_feld, lb * vec2(0.3, 0.75) + zug * 0.12 + vec2(0.45, 0.3), 0.0);
  vec4 staub = textureLod(u_feld, lb * vec2(0.3, 0.95) + zug * 0.2 + vec2(0.77, 0.15), 0.0);
  vec2 zug2 = staub.rg - 0.5;
  vec4 fein = textureLod(u_feld, lb * vec2(1.0, 2.2) + zug2 * 0.25 + vec2(0.4, 0.9), 0.0);
  vec4 feiner = textureLod(u_feld, lb * vec2(2.2, 4.4) + zug2 * 0.3 + vec2(0.07, 0.52), 0.0);
  // das Band: eine duenne helle Schicht aus Sternwolken und eine breitere schwache; zur Mitte hin heller und breiter
  float zurMitte = 0.25 + 0.75 * exp(-pow(abs(l) / 1.0, 1.6));
  float bb = b + 0.07 * (grob.b - 0.5);                           // das Band liegt nicht schnurgerade
  float duenn = exp(-abs(bb) / (0.035 + 0.03 * zurMitte)), dick = exp(-abs(bb) / 0.13);
  float wolken = smoothstep(0.3, 0.72, wolk.r) * (0.55 + 0.9 * feiner.g);
  float band = (0.05 * duenn * (0.3 + 1.2 * wolken) + 0.009 * dick * (0.6 + 0.8 * wolk.g)) * zurMitte;
  // die Mitte: eine flache warme Wolke
  float mitte = 0.075 * exp(-pow(qd(l / 0.27) + qd(b / 0.17), 0.55) * 1.5) * (0.7 + 0.6 * feiner.g);
  // der Staub liegt duenner als die Sterne: zerrissene Bahnen mitten im Band, Faeden, die sich
  // gabeln, und einzelne Wolken daneben -- zwischen ihnen bleiben helle Sternwolken stehen
  vec4 falte = textureLod(u_falten, lb * vec2(0.6, 1.4) + zug * 0.18 + vec2(0.3, 0.8), 0.0);
  vec4 falteFein = textureLod(u_falten, lb * vec2(1.6, 3.0) + zug2 * 0.2 + vec2(0.6, 0.1), 0.0);
  float faeden = smoothstep(0.32, 0.8, 0.55 * falte.r + 0.45 * falteFein.g);
  float bahn = smoothstep(0.4, 0.62, staub.b + 0.3 * (falte.b - 0.4)) * exp(-qd((bb - 0.012 + 0.05 * (staub.a - 0.5)) / 0.045));
  float schwaden = smoothstep(0.45, 0.7, fein.g + 0.3 * (falteFein.r - 0.4)) * smoothstep(0.4, 0.62, staub.g) * exp(-qd(bb / 0.12));
  float tau = (bahn * (1.2 + 1.8 * faeden) + schwaden * (0.5 + 1.5 * faeden)) * (0.5 + 0.5 * zurMitte);
  vec3 durch = exp(-tau * vec3(0.88, 1.0, 1.16));
  // Das Rundbild haelt nur den glatten Schein des Bandes. Seine einzeln aufgeloesten schwachen Sterne
  // kommen beim Zeichnen dazu, in der Feinheit des Bildschirms (FS_HIMMEL_BILD): im Rundbild waeren
  // sie so gross wie dessen Bildpunkte -- vergroessert weiche Flecken --, und ein Stern je Bildpunkt
  // laege als gleichmaessiger Kies ueber dem Band.
  vec3 c = (mix(glut(7600.0), glut(6200.0), zurMitte) * band + glut(5300.0) * mitte) * 0.92 * durch;
  // ferne Galaxien: kleine schraege Wische abseits des Bandes
  for (int i = 0; i < 9; i++) {
    vec2 e = mat2(cos(u_fern[i].w), sin(u_fern[i].w), -sin(u_fern[i].w), cos(u_fern[i].w)) * (s - u_fern[i].xy);
    float rr = length(vec2(e.x, e.y / u_fernArt[i].x)) / u_fern[i].z;
    c += mix(vec3(1.25, 0.95, 0.72), vec3(0.9, 1.0, 1.25), u_fernArt[i].z) * u_fernArt[i].y * exp(-pow(rr, 0.8) * 1.6);
  }
  c *= 1.0 - smoothstep(0.9, 1.0, max(abs(s.x) / WEITE.x, abs(s.y) / WEITE.y));   // der Rand wird nie gesehen
  o = vec4(c * 3.0, exp(-tau * 1.2));
}`;

  // Nebel: sechs Wolken in einem Bild (drei mal zwei Felder). r und g sind zwei Lichtanteile mit
  // eigener Gestalt (z. B. Wasserstoff in Faeden aussen, Sauerstoff weich innen), b der dunkle Staub.
  // Die Farben kommen beim Zeichnen dazu. Jede Wolke endet vor dem Rand ihres Feldes. Licht tragen
  // nur die Faeden (mit Loechern dazwischen): ein weicher Grundschein unter allem laese sich im Bild
  // als farbiger Fleck ohne Rand.
  const FS_NEBEL = kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_feld; uniform sampler2D u_falten; uniform vec4 u_saat; uniform float u_art;
float qd(float x) { return x * x; }
void main() {
  vec2 p = v_uv * 2.0 - 1.0;
  float r = length(p);
  mat2 dreh = mat2(cos(u_saat.z), sin(u_saat.z), -sin(u_saat.z), cos(u_saat.z));
  vec2 q = dreh * p * u_saat.w + u_saat.xy;                    // die Wolke ist ein kleines Stueck der Rauschfelder
  // die grossen Formen aus einer weichen Stufe des glatten Felds, leicht verzogen
  vec2 zug = textureLod(u_feld, q * 0.9 + 0.37, 1.0).rg - 0.5;
  vec4 w1 = textureLod(u_feld, q + zug * 0.12 + 0.13, 1.0);
  vec4 w2 = textureLod(u_feld, mat2(0.8, 0.6, -0.6, 0.8) * q * 2.4 + zug * 0.16 + 0.61, 0.0);
  // die Zeichnung: Faeden in allen Groessen
  vec4 f1 = textureLod(u_falten, q * 1.1 + zug * 0.2 + 0.29, 0.0);
  vec4 f2 = textureLod(u_falten, mat2(0.6, -0.8, 0.8, 0.6) * q * 2.7 + zug * 0.28 + 0.83, 0.0);
  // die Huelle: unregelmaessig statt rund, sicher null am Rand des Feldes
  float form = r + 1.2 * (w1.b - 0.5) + 0.3 * (w2.a - 0.5);
  float huelle = (1.0 - smoothstep(0.15, 0.95, form)) * (1.0 - smoothstep(0.75, 0.97, r));
  float dichte = 0.65 * w1.r + 0.35 * w2.g;                    // um 0,5
  float wolke = smoothstep(0.36, 0.78, dichte);
  float faden = smoothstep(0.42, 0.86, 0.6 * f1.r + 0.4 * f2.g);   // helle Faeden, duenn, mit Loechern dazwischen
  float staubFaden = smoothstep(0.35, 0.8, 0.55 * f1.g + 0.45 * f2.b);
  float a = 0.0, b = 0.0, st = 0.0;
  if (u_art < 0.5) {            // Emissionsnebel: Schleier und Faeden aussen, weiches Leuchten in der Hoehle innen
    float hoehle = smoothstep(0.0, 0.55, length(p - vec2(0.1, -0.06)) + 0.8 * (w1.g - 0.5));
    a = 1.3 * wolke * faden * faden * (0.25 + 0.75 * hoehle);
    b = (1.0 - hoehle) * (0.2 + 0.4 * w2.g) * faden;
    st = staubFaden * smoothstep(0.45, 0.66, w1.g) * 0.9;
  } else if (u_art < 1.5) {     // Reflexionsnebel: blaue Schleier um einen hellen Fleck, von Staub durchzogen
    a = 1.15 * wolke * faden * faden;
    b = exp(-qd(length(p - vec2(-0.08, 0.1)) / 0.3)) * (0.2 + 0.6 * w2.g) * faden * faden;
    st = (staubFaden + 0.6 * smoothstep(0.52, 0.75, w2.b)) * smoothstep(0.42, 0.62, dichte);
  } else if (u_art < 2.5) {     // Rest einer Sternexplosion: duenne Faeden auf einer unregelmaessigen Schale, in Boegen
    float schale = exp(-qd((r + 0.9 * (w1.b - 0.5) - 0.5) / 0.17)), bogen = smoothstep(0.4, 0.62, w1.g);
    a = smoothstep(0.45, 0.9, 0.5 * f1.b + 0.5 * f2.r) * schale * (0.2 + 0.8 * bogen) * 1.3;
    b = smoothstep(0.45, 0.9, 0.5 * f1.a + 0.5 * f2.a) * schale * (1.0 - 0.8 * bogen) * 1.3 + 0.04 * schale;
    huelle = 1.0 - smoothstep(0.78, 0.97, r);
  } else if (u_art < 3.5) {     // Dunkelwolke: Staub in Ballen und Faeden, mit schwach beleuchtetem Saum
    float dicht = smoothstep(0.44, 0.66, dichte + 0.1 * (f1.g - 0.4) - 0.1 * r);
    st = dicht * (0.7 + 0.6 * staubFaden) + 0.4 * staubFaden * wolke;
    a = dicht * (1.0 - dicht) * 1.6 * (0.4 + 0.6 * faden);
    b = 0.12 * wolke * faden;
  } else if (u_art < 4.5) {     // Schleier: lang gezogene blasse Wische
    vec2 ql = dreh * vec2(p.x * 0.3, p.y * 1.2) * u_saat.w * 1.7 + u_saat.yx;
    vec4 l1 = textureLod(u_feld, ql + zug * 0.1, 1.0);
    vec4 l2 = textureLod(u_falten, ql * 1.4 + zug * 0.15 + 0.33, 0.0);
    a = smoothstep(0.4, 0.75, l1.r) * (0.25 + 0.9 * smoothstep(0.3, 0.8, l2.r)) * (0.4 + 0.6 * wolke);
    b = 0.3 * smoothstep(0.45, 0.75, l1.b) * smoothstep(0.3, 0.8, l2.g);
    st = smoothstep(0.4, 0.8, l2.b) * smoothstep(0.45, 0.65, l1.g) * 0.7;
  } else {                      // Emissionsnebel, von Staubsaeulen und -faeden durchzogen
    a = 1.2 * wolke * faden * faden;
    b = 0.5 * smoothstep(0.5, 0.8, dichte) * (1.0 - smoothstep(0.1, 0.6, r)) * faden;
    st = (0.8 * smoothstep(0.5, 0.7, w2.b) + staubFaden) * smoothstep(0.4, 0.6, dichte);
  }
  o = vec4(clamp(vec3(a, b, st) * huelle, 0.0, 1.0), 1.0);
}`;

  // ======================================================================================
  // Shader, die je Bild zeichnen
  // ======================================================================================

  // Das Licht der Galaxie: je Bildpunkt der Strahl auf die schraege Scheibe, dort das gebackene
  // Bild; dazu der Kern als Kugel. Nahe Stellen der Scheibe vergehen (dort loest sich das Licht
  // in die einzelnen Sterne auf), flach gesehene werden heller (mehr Scheibe im Blick).
  const FS_GALAXIE_BILD = kopf + GLSL_GALAXIE + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_galaxie; uniform sampler2D u_feld; uniform sampler2D u_falten;
uniform vec4 u_bild;       // Breite, Hoehe (CSS), Brennweite, Bildpunkte je CSS-Bildpunkt
uniform vec4 u_staerke;    // Scheibe, Kern, Anteil der feinen Zeichnung, Kantenlaenge der Textur
const float A0 = ${ARM_A0.toFixed(5)}, STEIG = ${ARM_STEIG.toFixed(3)};
float qd(float x) { return x * x; }
void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_bild.xy - u_galLage.xy;
  vec2 ov = vec2(p.x * u_galDreh.x + p.y * u_galDreh.y, -p.x * u_galDreh.y + p.y * u_galDreh.x) / u_galLage.z;
  float D = u_galLage.w;
  float nenner = GAL_CI + ov.y * GAL_SI / D;
  float vorn = step(0.004, nenner);                 // sonst blickt der Strahl ueber die Scheibe hinweg
  float w = GAL_CI / max(nenner, 0.004);            // Tiefe des Treffers (1 = beim Punkt)
  vec2 g = galaxieEntwickelt(GAL_PUNKT + vec2(ov.x * w, ov.y * w / GAL_CI));
  // Ist das Bild vergroessert, wird es weicher gelesen: sonst wuerden seine einzelnen Sterne und
  // Knoten zu Kloetzchen. Die scharfen Sterne kommen dann von den Punkten darueber.
  vec2 uv = g * 0.5 + 0.5, dx = dFdx(uv), dy = dFdy(uv);
  float gross = pow(clamp(1.0 / max(max(length(dx), length(dy)) * u_staerke.w, 1e-3), 1.0, 16.0), 0.85);
  vec4 t = textureGrad(u_galaxie, uv, dx * gross, dy * gross);
  // (zwei Stufen weicher gelesen: die feinsten Schichten des Rauschens laegen bei dieser Vergroesserung
  // als gleichmaessiges Korn ueber der Scheibe, wie Schmirgelpapier)
  vec3 fein = texture(u_feld, g * 2.3, 1.5).rgb;
  float sehne = length(vec3(p / u_bild.z, 1.0));
  float schraeg = min(GAL_CI * sehne / max(nenner, 0.05), 2.2);
  float nah = smoothstep(0.1, 0.75, w * D * sehne);
  float innen = step(dot(g, g), 1.0) * vorn;
  // Zeichnung, die erst mit der Vergroesserung kommt (das gebackene Bild allein verschwimmt dann):
  // Wolken im Licht und im Staub, und -- in den Koordinaten der Spirale gelesen, also ein wenig entlang
  // der Arme gezogen -- Ballen junger Sterne und Faeden im Staub, jeweils nur so fein, wie das Bild sie
  // traegt. (Nur ein wenig gezogen und erst bei starker Vergroesserung: lange feine Zuege rings um den
  // Kern laesen sich als gebuerstete Flaeche.)
  float rg = length(g) + 1e-4, thg = atan(g.y, g.x), lrg = log(rg);
  vec2 su = vec2((thg - lrg / ${ARM_STEIG.toFixed(2)}) * 6.0, (thg + ${ARM_STEIG.toFixed(2)} * lrg) * 14.0) / 6.2831853;
  float jePunkt = 512.0 * 6.0 * ${Math.sqrt(1 + 1 / (ARM_STEIG * ARM_STEIG)).toFixed(3)} / (6.2831853 * rg) / (u_galLage.z * u_bild.w / max(w, 0.05));
  float stufeS = log2(max(1.0, jePunkt));
  vec4 zug = textureLod(u_feld, su + vec2(0.31, 0.77), stufeS);
  vec4 zugFaden = textureLod(u_falten, su * 2.0 + vec2(0.13, 0.58), stufeS + 2.0);   // (weich gelesen: haarfeine Grate laegen als Risse wie in trockenem Lehm ueber der Scheibe)
  float zf = u_staerke.z, zs = smoothstep(3.0, 9.0, u_galDreh.w), zn = smoothstep(2.2, 5.5, u_galDreh.w);
  // Aus der Naehe muessen die ARME das Licht tragen: eine Flaeche gleichen Lichts zwischen ihnen laege
  // als beiger Schleier im Bild. Wo die Arme liegen, wird hier gerechnet wie beim Backen (dieselben
  // Verbiegungen aus demselben Rauschfeld). Mit der Vergroesserung wird die Scheibe zwischen den Armen
  // dunkel; an der Innenkante der Arme tritt Staub hervor, in Stuecke und Federn zerrissen (er
  // schluckt ein Drittel bis die Haelfte: genug fuer Tiefe, zu wenig fuer schwarze Loecher); und die
  // Arme selbst bekommen Sternwolken in zwei Groessen statt eines gleichmaessigen Schimmers (Wolken
  // hellen auf; dunkler als ihr Grund wird ein Arm durch sie nicht -- Loecher macht nur der Staub).
  vec4 grobA = textureLod(u_feld, g * 0.27 + vec2(0.13, 0.71), 0.0), mittelA = textureLod(u_feld, g * 0.66 + vec2(0.57, 0.22), 0.0);
  float rA = rg * (1.0 + 0.08 * cos(thg - 2.2) + 0.05 * cos(2.0 * thg + 0.6) + 0.2 * (grobA.b - 0.5) * smoothstep(0.12, 0.6, rg));
  float ph = (thg - log(rA / A0) / STEIG + (grobA.r - 0.5) * 2.4 * smoothstep(0.1, 0.6, rA) + (mittelA.b - 0.5) * 0.7) / 3.14159265;
  float xa = (ph - floor(ph + 0.5)) * 2.0;          // quer zum Arm: 0 = Kamm, +1 = zur Mitte hin, -1 = nach aussen
  float arm = exp(-qd(xa / 0.62)), ausserKern = smoothstep(0.05, 0.15, rg);
  float bahn = exp(-qd((xa - 0.36 - 0.3 * (zug.g - 0.5)) / 0.17));
  // (die Bahn in Stuecken von der Groesse einer Sternwolke, etwa die Haelfte fehlt, und nah am Kern
  // fast keine: durchgezogen laege sie als geschlossener Ring um den Kern, aus feinerem Rauschen
  // wuerde sie zu Tuepfeln)
  float stueckig = smoothstep(0.44, 0.64, 0.6 * mittelA.a + 0.4 * grobA.a);
  float tauNah = zn * smoothstep(0.1, 0.26, rg) * (1.0 - smoothstep(0.4, 0.75, rg))
               * (bahn * 1.3 * stueckig + 0.3 * smoothstep(0.45, 0.7, zug.r) * exp(-qd((xa - 0.25) / 0.4)));
  float staubFein = t.a * (zf * 1.1 * smoothstep(0.35, 0.7, fein.g) + zs * 1.2 * smoothstep(0.4, 0.8, zugFaden.r)) + tauNah;
  float lichtFein = 1.0 + zf * 0.7 * (fein.r - 0.5) + zs * (1.1 * (zug.b - 0.5) + 0.8 * (zug.a - 0.5)) + zn * arm * (3.0 * max(fein.b - 0.45, 0.0) - 0.2);
  float zwischen = mix(1.0, 0.3 + 0.7 * arm, zn * ausserKern);
  vec3 c = t.rgb * ${BILD_MASS.toFixed(1)} * max(lichtFein, 0.15) * zwischen * exp(-staubFein * vec3(0.8, 1.0, 1.3)) * schraeg * nah * innen * u_staerke.x;
  // der Kern: eine abgeplattete Kugel um die Mitte, heller Punkt und weiter Schein
  vec2 dm = -GAL_PUNKT;
  float tk = 1.0 + (-GAL_SI * dm.y) / D;
  if (tk > 0.02) {
    vec2 ok = vec2(dm.x, GAL_CI * dm.y) / tk;
    vec2 dk = (ov - ok) * tk;
    // Kommt die Kamera dem Kern nah, vergeht er -- und wird dabei weiter und flacher: ein Schein, in
    // den man hineinfliegt, loest sich auf (bliebe seine Form, saehe man eine Kugel schrumpfen und erloeschen)
    float nahKern = smoothstep(0.12, 0.6, tk * D), weit = mix(2.6, 1.0, smoothstep(0.0, 0.6, nahKern));
    float rho = length(vec2(dk.x, dk.y / 0.74)) / (${KERN_R.toFixed(3)} * u_galWickel.y * weit);
    // (der weite Schein vergeht zuerst: sonst laege er, wenn der Kern zur Seite wegsinkt, als brauner Schleier ueber dem Schwarz)
    float kern = 0.11 * exp(-3.67 * (sqrt(rho) - 1.0)) + 0.035 * exp(-rho * 0.9) * nahKern;
    // Staub der Scheibe vor dem Kern: auf der nahen Seite deckt er mehr
    float deckt = innen * t.a * mix(0.12, 0.42, smoothstep(0.03, -0.03, (w - tk)));
    c += vec3(1.2, 0.97, 0.75) * kern * (1.0 - 0.8 * deckt) * nahKern / weit * u_staerke.y;
  }
  o = vec4(c, 1.0);
}`;

  // Die Sterne der Galaxie (dieselben, in die der Vorspann die Punkte des Heros fliegen laesst)
  const VS_GALAXIE_STERNE = kopf + farbe + GLSL_GALAXIE + GLSL_FLECK_VS + `
layout(location = 0) in vec4 a_ort;     // x, y in der Scheibe, Hoehe, Fluss
layout(location = 1) in vec4 a_art;     // Temperatur, Zufall, Art (3 = der Punkt, der zum Planeten wird), frei
uniform vec4 u_bild; uniform vec2 u_sicht;   // Sicht der Galaxie, Sicht des Punktes
uniform sampler2D u_feld;
out vec3 v_farbe; out vec2 v_fleck;
void main() {
  vec3 b = galaxieBild(galaxieWickel(a_ort.xyz, 1.0));
  // Die dicht stehenden Sterne des Kerns werden beim Naeherkommen kaum heller: er bleibt ein Schimmer
  // (sonst wuerde er zu einem Haufen einzelner Punkte).
  float kern = step(0.5, a_art.z) * step(a_art.z, 1.5);
  float stern = galaxieFluss(a_ort.w, b.z) * pow(u_galDreh.w, -0.5 * kern) * u_sicht.x;
  // Aus der Naehe stehen die Sterne der Scheibe nicht gleichmaessig gestreut (das laege wie Salz ueber
  // allem): die alten, kuehlen der Scheibe treten zurueck, die jungen der Arme ballen sich zu Wolken --
  // denselben, die auch das weiche Licht der Arme traegt (FS_GALAXIE_BILD).
  float zn = smoothstep(2.2, 5.5, u_galDreh.w) * (1.0 - step(0.5, a_art.z));
  float wolke = textureLod(u_feld, a_ort.xy * 2.3, 1.5).b;
  stern *= mix(1.0, mix(0.4 + 2.4 * smoothstep(0.38, 0.66, wolke), 0.3, step(a_art.x, 6600.0)), zn);
  // Der Punkt, der zum Planeten wird, waechst nur anfangs mit und bleibt stehen, bis der Planet ihn abloest.
  float punkt = a_ort.w * u_galDreh.z * min(u_galDreh.w, 3.0) * u_sicht.y;
  float fluss = mix(stern, punkt, step(2.5, a_art.z));
  vec3 f = sternFleck(fluss, u_bild.w, 6.0);
  bool sichtbar = b.z > 0.01 && f.y > 0.003;
  gl_Position = sichtbar ? vec4(b.x / u_bild.x * 2.0 - 1.0, 1.0 - b.y / u_bild.y * 2.0, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = sichtbar ? f.x : 0.0;
  v_farbe = sternFarbe(a_art.x) * f.y;
  v_fleck = f.xz;
}`;
  const FS_PUNKT = kopf + GLSL_FLECK_FS + `
in vec3 v_farbe; in vec2 v_fleck; out vec4 o;
void main() { o = vec4(v_farbe * fleck(gl_PointCoord, v_fleck.x, v_fleck.y), 1.0); }`;

  // Die Sterne im Raum und am Himmel
  const VS_STERNE = kopf + farbe + GLSL_FLECK_VS + GLSL_HIMMEL + `
layout(location = 0) in vec4 a_ort;     // Ort in der Welt (w = 1) oder Richtung am Himmel (w = 0)
layout(location = 1) in vec4 a_art;     // Leuchtkraft bzw. Fluss, Temperatur, Zufall, frei
uniform vec3 u_kamera; uniform mat3 u_achsen; uniform vec4 u_bild;
uniform vec4 u_sicht;                   // nahe Sterne, ferne Sterne, Zeit, Fluss-Faktor
uniform sampler2D u_himmel;
out vec3 v_farbe; out vec3 v_fleck;
const float BEZUG = 1900.0;             // in diesem Abstand hat ein Stern der Leuchtkraft 1 den Fluss 1
void main() {
  vec3 rel = a_ort.xyz - u_kamera * a_ort.w;
  vec3 c = rel * u_achsen;              // rechts, oben, voraus
  float fluss = a_art.x * u_sicht.w, sicht, vornMin;
  if (a_ort.w > 0.5) {
    float d2 = dot(rel, rel);
    fluss *= BEZUG * BEZUG / max(d2, 1.0);
    // nah vor der Kamera weich weg (sonst riesige Flecken), fern im Dunst
    sicht = u_sicht.x * smoothstep(50.0, 420.0, c.z) * (1.0 - smoothstep(9000.0, 21000.0, sqrt(d2)));
    vornMin = 50.0;
  } else {
    // am Himmel: der Staub des Bandes schwaecht die Sterne dahinter
    sicht = u_sicht.y * textureLod(u_himmel, himmelUv(a_ort.xyz), 0.0).a;
    vornMin = 0.2;
  }
  fluss = min(fluss, 90.0) * sicht;
  // nur die hellsten funkeln, und nur wenig
  float hell = smoothstep(2.5, 9.0, fluss);
  fluss *= 1.0 + 0.1 * hell * sin(u_sicht.z * (1.3 + 2.2 * a_art.z) + a_art.z * 50.0);
  vec3 f = sternFleck(fluss, u_bild.w, 7.0);
  float hof = smoothstep(2.0, 6.0, f.y);                    // die hellsten bekommen einen weiten schwachen Schein
  bool sichtbar = c.z > vornMin && f.y > 0.004;
  gl_Position = sichtbar ? vec4(c.xy / c.z * u_bild.z / (0.5 * u_bild.xy), 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = sichtbar ? f.x * (hof > 0.0 ? 3.0 : 1.0) : 0.0;
  v_farbe = sternFarbe(a_art.y) * f.y;
  v_fleck = vec3(f.x * (hof > 0.0 ? 3.0 : 1.0), f.z, hof);
}`;
  const FS_STERNE = kopf + GLSL_FLECK_FS + `
in vec3 v_farbe; in vec3 v_fleck; out vec4 o;
void main() {
  float g = fleck(gl_PointCoord, v_fleck.x, v_fleck.y);
  g += v_fleck.z * 0.02 * fleck(gl_PointCoord, v_fleck.x, v_fleck.y / 9.0);
  o = vec4(v_farbe * g, 1.0);
}`;

  // Der Himmel von innen: ein Blick ins Rundbild, mit feiner Zeichnung aus dem Rauschfeld
  const FS_HIMMEL_BILD = kopf + GLSL_HIMMEL + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_himmel; uniform sampler2D u_feld; uniform sampler2D u_falten;
uniform mat3 u_achsen; uniform vec4 u_bild; uniform float u_staerke;
uniform sampler2D u_korn; uniform vec2 u_kornMass;   // Bildpunkte des Kornbilds je Einheit der Abbildung, Staerke
void main() {
  vec3 d = normalize(u_achsen * vec3((v_uv - 0.5) * u_bild.xy, u_bild.z));
  vec2 uv = himmelUv(d);
  vec4 t = texture(u_himmel, uv);
  vec4 f = texture(u_feld, uv * vec2(6.0, 4.7));
  vec3 c = t.rgb * (0.72 + 0.56 * f.g + 0.3 * (f.a - 0.5)) * 0.84;
  // Das Korn des Bandes: seine einzeln aufgeloesten schwachen Sterne, fest am Himmel, etwa so fein wie
  // die Bildpunkte des Bildschirms (auf jedem Geraet). Wenige sind zu sehen, die allermeisten bleiben
  // unter der Schwelle des Auges -- das Licht traegt der glatte Schein. Zweimal gelesen, gegeneinander
  // gedreht und verschieden gross: so wiederholt sich das Muster nirgends sichtbar.
  vec2 ku = d.xy / max(1.0 - d.z, 0.05) * u_kornMass.x;
  float k1 = texture(u_korn, ku).r, k2 = texture(u_korn, mat2(0.8, 0.6, -0.6, 0.8) * ku * 0.77 + 0.37).r;
  c *= 1.0 + u_kornMass.y * (k1 * k1 + k2 * k2) * ${KORN_MASS.toFixed(1)};
  // Wo Staub liegt, bekommt er hier seine feine Zeichnung (Faeden und Risse, schaerfer als das gebackene
  // Bild sie halten kann): eine dunkle Bahn ohne Gefuege liest sich als Fleck
  // (stark verzogen und eine Stufe weicher gelesen, und nur wo der Staub dicht ist: sonst zoegen sich
  // die Grate des Rauschens als gerade Haarlinien durch das Band, wie Kratzer auf dem Film)
  vec4 fa = texture(u_falten, uv * vec2(7.0, 5.5) + (f.rg - 0.5) * 0.15, 1.0);
  float staub = 1.0 - t.a, faden = smoothstep(0.2, 0.75, 0.6 * fa.r + 0.4 * fa.b);
  c *= mix(vec3(1.0), vec3(1.2, 1.17, 1.12) - vec3(0.74, 0.8, 0.88) * faden, smoothstep(0.25, 0.7, staub));
  o = vec4(c * (u_staerke / 3.0), 1.0);
}`;

  // Nebel: Flaechen, die zur Kamera schauen. Licht wird addiert, Staub deckt ab (eine Mischart:
  // Farbe schon mit der Deckkraft verrechnet).
  const VS_NEBEL = kopf + `
layout(location = 0) in vec4 a_ort;     // Ort in der Welt, Radius
layout(location = 1) in vec4 a_art;     // Helligkeit, Feld im Nebelbild, Drehung, Drehtempo
layout(location = 2) in vec4 a_farbeA;  // Farbe des ersten Lichtanteils, Staerke des Staubs
layout(location = 3) in vec4 a_farbeB;  // Farbe des zweiten, 1 = Wolke am Eintritt in die Galaxie
uniform vec3 u_kamera; uniform mat3 u_achsen; uniform vec4 u_bild;
uniform vec4 u_sicht;                   // im Flug, am Eintritt, Zeit, laengste Bildkante (CSS)
out vec2 v_uv; out vec3 v_fa; out vec3 v_fb; out float v_staub;
void main() {
  vec2 ecke = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec3 rel = a_ort.xyz - u_kamera;
  vec3 c = rel * u_achsen;
  float rad = a_ort.w, weit = length(rel);
  float rs = rad * u_bild.z / max(c.z, 1.0);              // Radius im Bild (CSS)
  // aus dem Dunst kommen; vergehen, wenn die Kamera hineinfliegt; nie das ganze Bild faerben
  // (die Wolken am Eintritt in die Galaxie bleiben als Hauch, wenn die Kamera durch sie fliegt)
  float ab = weit / rad;
  float sicht = mix(u_sicht.x, u_sicht.y, a_farbeB.a)
              * (1.0 - smoothstep(3.2, 5.6, ab))
              * mix(smoothstep(1.0, 1.9, ab), 0.3 + 0.7 * smoothstep(1.0, 1.9, ab), a_farbeB.a) * smoothstep(0.1, 0.7, c.z / rad)
              / (1.0 + pow(rs / (0.3 * u_sicht.w), 3.0));
  float dreh = a_art.z + u_sicht.z * a_art.w;
  vec2 e = mat2(cos(dreh), sin(dreh), -sin(dreh), cos(dreh)) * ecke;
  vec2 ort = c.xy / max(c.z, 1.0) * u_bild.z + e * rs;
  gl_Position = sicht > 0.002 ? vec4(ort / (0.5 * u_bild.xy), 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
  float feld = a_art.y;
  v_uv = (vec2(mod(feld, 3.0), floor(feld / 3.0)) + ecke * 0.5 + 0.5) / vec2(3.0, 2.0);
  v_fa = a_farbeA.rgb * a_art.x * sicht;
  v_fb = a_farbeB.rgb * a_art.x * sicht;
  v_staub = a_farbeA.a * sicht;
}`;
  const FS_NEBEL_BILD = kopf + `
in vec2 v_uv; in vec3 v_fa; in vec3 v_fb; in float v_staub; out vec4 o;
uniform sampler2D u_nebel;
void main() {
  vec3 t = texture(u_nebel, v_uv).rgb;
  float deckt = clamp(t.b * v_staub, 0.0, 0.92);
  o = vec4((v_fa * t.r + v_fb * t.g) * (1.0 - 0.7 * deckt), deckt);
}`;
  // die halb so gross gerechneten Nebel ins Bild: ihr Licht dazu, ihr Staub deckt ab
  const FS_NEBEL_INS_BILD = kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild0;
void main() { o = texture(u_bild0, v_uv); }`;

  // Staubkoerner dicht an der Bahn: Punkte; bewegt sich die Kamera schnell, werden sie zu
  // kurzen weichen Strichen entlang ihrer Bewegung im Bild (bei gleicher Lichtmenge)
  const VS_KORN = kopf + `
layout(location = 0) in vec4 a_ort;     // Ort in der Welt, Zufall
uniform vec3 u_kamera; uniform vec3 u_kameraVor; uniform mat3 u_achsen; uniform vec4 u_bild; uniform vec4 u_sicht;
out vec2 v_ort; out vec2 v_mass; out float v_hell;
void main() {
  vec2 ecke = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec3 c1 = (a_ort.xyz - u_kamera) * u_achsen, c0 = (a_ort.xyz - u_kameraVor) * u_achsen;
  float sicht = u_sicht.x * smoothstep(14.0, 150.0, c1.z) * (1.0 - smoothstep(500.0, 1500.0, c1.z));
  if (sicht < 0.004 || c0.z < 8.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  vec2 s1 = c1.xy / c1.z * u_bild.z, s0 = c0.xy / c0.z * u_bild.z;
  vec2 weg = s1 - s0;
  float lang = min(length(weg), u_sicht.y);
  vec2 t = lang > 0.01 ? normalize(weg) : vec2(1.0, 0.0);
  // halbe Breite (CSS): nie schmaler als gut ein Bildpunkt des Zwischenbilds (sonst flimmert das Korn
  // beim Wandern), dafuer entsprechend schwaecher
  float soll = (0.55 + 0.5 * a_ort.w) * clamp(260.0 / c1.z, 0.75, 2.2), breit = max(soll, 0.9 / u_bild.w);
  float rand = breit * 2.6;
  vec2 ort = s1 - t * lang * 0.5 + t * ecke.x * (lang * 0.5 + rand) + vec2(-t.y, t.x) * ecke.y * rand;
  gl_Position = vec4(ort / (0.5 * u_bild.xy), 0.0, 1.0);
  v_ort = vec2(ecke.x * (lang * 0.5 + rand), ecke.y * rand);
  v_mass = vec2(lang * 0.5, breit);
  // Steht die Kamera, ist kein Korn zu sehen: ein stehender weicher Fleck zwischen scharfen Sternen
  // laese sich als Staub auf dem Objektiv. Erst die Fahrt macht sie sichtbar, als Striche.
  v_hell = sicht * smoothstep(0.25, 2.5, lang) * (0.07 + 0.3 * a_ort.w * a_ort.w) * (soll * soll / (breit * breit)) * breit / (breit + 0.35 * lang);
}`;
  const FS_KORN = kopf + `
in vec2 v_ort; in vec2 v_mass; in float v_hell; out vec4 o;
void main() {
  vec2 d = vec2(max(abs(v_ort.x) - v_mass.x, 0.0), v_ort.y) / v_mass.y;
  o = vec4(vec3(0.82, 0.88, 1.0) * v_hell * exp(-dot(d, d) * 1.1), 1.0);
}`;

  // ======================================================================================
  // Kataloge (feste Saat: jedes Mal derselbe Himmel)
  // ======================================================================================

  // Farbe eines gluehenden Koerpers wie glut() in den Shadern (js/kino/kern.js), hier fuer Farben,
  // die schon beim Einrichten feststehen
  function glut(kelvin) {
    const t = kelvin / 100;
    const r = t <= 66 ? 1 : clamp(1.292936 * Math.pow(t - 60, -0.1332047), 0, 1);
    const g = t <= 66 ? clamp(0.390082 * Math.log(t) - 0.631841, 0, 1) : clamp(1.129891 * Math.pow(t - 60, -0.0755148), 0, 1);
    const b = t >= 66 ? 1 : t <= 19 ? 0 : clamp(0.543207 * Math.log(t - 10) - 1.196254, 0, 1);
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    const c = [lin(r), lin(g), lin(b)], h = Math.max(0.05, 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
    return [c[0] / h, c[1] / h, c[2] / h];
  }
  // Die Kataloge entstehen in Stuecken: jede dieser Funktionen haelt nach ein paar tausend Eintraegen
  // inne (yield) und macht beim naechsten Aufruf weiter -- so haelt keine den Browser spuerbar auf.
  // Das Ergebnis haengt nicht davon ab, wo sie innehalten (die Folge der Zufallszahlen bleibt dieselbe).

  // Wuerfeln nach Gewicht: je Zelle der Karte die aufsummierten Gewichte, fuer alle vier Fragen in
  // einem Durchgang -- wo Sterne stehen (alle), wo junge, wo Wasserstoffwolken, und wo die einzeln
  // sichtbaren Sterne der Scheibe (dort zaehlt das junge Licht mehr als im weichen Bild: die
  // einzelnen Sterne einer Galaxie sind vor allem ihre jungen, hellen, sie zeichnen die Arme nach).
  function* tabellenBauen(karte, kg) {
    const n = kg * kg, alle = new Float64Array(n), junge = new Float64Array(n), wolken = new Float64Array(n), scheibe = new Float64Array(n);
    let sa = 0, sj = 0, sw = 0, ss = 0;
    for (let i = 0; i < n; i++) {
      const w = karte[i * 4] / 255, dichte = w * w, jung = karte[i * 4 + 1] / 255;
      alle[i] = sa += dichte;
      junge[i] = sj += Math.pow(dichte * jung, 1.5);
      wolken[i] = sw += (dichte * karte[i * 4 + 2]) / 255;
      scheibe[i] = ss += dichte * (0.12 + 3 * jung * jung);
      if ((i & 32767) === 32767) yield;
    }
    return { alle, junge, wolken, scheibe };
  }
  // liefert zu einer Zufallszahl (0..1) die Zelle der Karte
  function wuerfle(summe, u) {
    const ziel = u * summe[summe.length - 1];
    let a = 0, b = summe.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (summe[m] < ziel) a = m + 1; else b = m; }
    return a;
  }

  // Die Sterne der Galaxie aus ihrer Karte: Orte in der Scheibe nach der Sterndichte gewuerfelt,
  // dazu der Kern (eine Kugel) und ein duenner Hof. Die hellsten stehen vorn in der Liste: die
  // Punkte des Heros bekommen im Vorspann die ersten, werden also die deutlichen Sterne.
  // Je Stern acht Zahlen: x, y, Hoehe, Fluss, Temperatur, Zufall, Art, frei
  function* galaxieSterne(karte, kg, anzahl, tabellen) {
    const z = K.zufall(4711), gauss = () => z() + z() + z() - 1.5;
    const scheibe = (u) => wuerfle(tabellen.scheibe, u);
    const d = new Float32Array(anzahl * 8);
    for (let n = 0; n < anzahl; n++) {
      if ((n & 4095) === 4095) yield;
      const o = n * 8;
      // Helligkeit steil verteilt: wenige helle, sehr viele schwache
      const rang = (n + z()) / anzahl;
      let fluss = Math.min(STERN_FLUSS[1], STERN_FLUSS[0] * Math.pow(rang, -0.75));
      let gx, gy, h, temp, art = 0;
      const wahl = z();
      if (n === 0) {
        gx = PUNKT[0]; gy = PUNKT[1]; h = 0; temp = 5200; art = 3; fluss = 2.6;
      } else if (wahl < 0.15) {                            // der Kern: zur Mitte hin sehr dicht, warm
        const rr = 0.01 + 0.24 * Math.pow(z(), 2.1), w = z() * 2 * Math.PI, ct = z() * 2 - 1, st = Math.sqrt(1 - ct * ct);
        gx = rr * st * Math.cos(w); gy = rr * st * Math.sin(w); h = rr * ct * 0.72;
        temp = 3700 + 1500 * z(); art = 1; fluss *= 0.5;
      } else if (wahl < 0.2) {                             // der Hof: wenige, weit verstreut
        const rr = 0.2 + 0.75 * Math.pow(z(), 0.8), w = z() * 2 * Math.PI, ct = z() * 2 - 1, st = Math.sqrt(1 - ct * ct);
        gx = rr * st * Math.cos(w); gy = rr * st * Math.sin(w); h = rr * ct * 0.6;
        temp = 4000 + 2500 * z(); art = 2; fluss *= 0.6;
      } else {                                             // die Scheibe: nach der Karte
        const zelle = scheibe(z());
        gx = (((zelle % kg) + z()) / kg) * 2 - 1; gy = ((((zelle / kg) | 0) + z()) / kg) * 2 - 1;
        h = gauss() * 0.009 * (0.6 + 1.6 * Math.hypot(gx, gy));
        temp = z() < (karte[zelle * 4 + 1] / 255) * 0.85 ? 7200 + 9000 * z() * z() : 3600 + 2600 * z();
      }
      d[o] = gx; d[o + 1] = gy; d[o + 2] = h; d[o + 3] = fluss; d[o + 4] = temp; d[o + 5] = z(); d[o + 6] = art; d[o + 7] = 0;
    }
    return d;
  }

  // Was in das Bild der Galaxie getupft wird: sehr viele schwache Sterne (das Korn einer langen
  // Belichtung -- dicht, wo viel Licht ist, nicht gleichmaessig), Lichtknoten junger Sterne auf den
  // Armen und rosa Wasserstoffwolken an deren Innenkante. Hinter Staub sind sie schwaecher.
  // Je Tupfer acht Zahlen: x, y, Breite (Bildpunkte der Textur), Spitzenwert, Farbe, frei
  function* tupferBauen(karte, kg, gg, gross, tabellen) {
    const z = K.zufall(1234), mass = gg / 1536;
    const alle = (u) => wuerfle(tabellen.alle, u), junge = (u) => wuerfle(tabellen.junge, u), wolken = (u) => wuerfle(tabellen.wolken, u);
    const nKorn = gross ? 110000 : 36000, nGruppen = gross ? 420 : 260, jeGruppe = 6, nWolken = 90;
    const d = new Float32Array((nKorn + nGruppen * jeGruppe + nWolken) * 8);
    let n = 0;
    // ein Tupfer in der Zelle der Karte, um (dx, dy) versetzt
    const setze = (zelle, dx, dy, breit, spitze, f) => {
      const o = n++ * 8;
      d[o] = (((zelle % kg) + z()) / kg) * 2 - 1 + dx; d[o + 1] = ((((zelle / kg) | 0) + z()) / kg) * 2 - 1 + dy;
      d[o + 2] = breit; d[o + 3] = (spitze * karte[zelle * 4 + 3]) / 255;
      d[o + 4] = f[0]; d[o + 5] = f[1]; d[o + 6] = f[2]; d[o + 7] = 0;
    };
    const gauss = () => z() + z() + z() - 1.5;
    const weiss = (f, anteil) => f.map((c) => 1 + (c - 1) * anteil);
    const ALT = weiss(glut(4300), 0.65), JUNG = weiss(glut(9500), 0.8), HEISS = glut(14000), ROSA = [2.1, 0.55, 0.85];
    const breit = (px) => Math.max(0.5, px * mass);   // nie schmaler als ein halber Bildpunkt der Textur
    for (let i = 0; i < nKorn; i++) {
      if ((i & 8191) === 8191) yield;
      const zelle = alle(z());
      setze(zelle, 0, 0, 0.55, Math.min(0.5, 0.01 * Math.pow(1 - 0.9995 * z(), -0.6)), z() < karte[zelle * 4 + 1] / 255 ? JUNG : ALT);
    }
    // junge Sterne stehen in Gruppen beieinander: wenige helle Knoten, um jeden ein paar schwache
    for (let i = 0; i < nGruppen; i++) {
      const zelle = junge(z()), weite = 0.002 + 0.008 * z(), hell = Math.pow(z(), 3);
      for (let j = 0; j < jeGruppe; j++) {
        setze(zelle, gauss() * weite, gauss() * weite, breit(0.55 + 1.0 * Math.pow(z(), 3)), (0.04 + 0.9 * Math.pow(z(), 5)) * (0.3 + hell), z() < 0.5 ? JUNG : HEISS);
      }
    }
    for (let i = 0; i < nWolken; i++) setze(wolken(z()), 0, 0, breit(0.6 + 0.8 * z()), 0.07 + 0.25 * z() * z(), ROSA);
    return d;
  }

  // Das Kornbild des Bandes (nahtlos wiederholbar): einzelne Sterne als weiche Punkte von gut einem
  // Bildpunkt, steil verteilt -- die meisten weit unter dem Schein des Bandes, wenige Prozent deutlich
  // darueber. Ein Wert je Bildpunkt (die Wurzel, damit 8 Bit fuer den Umfang reichen).
  function* kornBauen(n) {
    const z = K.zufall(9973), g = new Float32Array(n * n), anzahl = Math.round(n * n * 0.05);
    for (let i = 0; i < anzahl; i++) {
      if ((i & 2047) === 2047) yield;
      const x = z() * n, y = z() * n, fluss = Math.min(30, 0.3 * Math.pow(1 - 0.9999 * z(), -0.8));
      const xi = Math.floor(x), yi = Math.floor(y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ex = xi + dx + 0.5 - x, ey = yi + dy + 0.5 - y;
          g[((yi + dy + n) % n) * n + ((xi + dx + n) % n)] += (fluss * Math.exp(-(ex * ex + ey * ey) / 0.6)) / 1.885;
        }
      }
    }
    yield;
    const bytes = new Uint8Array(n * n);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.min(255, Math.round(Math.sqrt(g[i] / KORN_MASS) * 255));
    return bytes;
  }

  // Ferne Galaxien fuer das Bild des Himmels: kleine Wische abseits des Bandes (Ort in der Abbildung,
  // Groesse, Drehung; Abplattung, Helligkeit, Farbe)
  function ferneGalaxien() {
    const z = K.zufall(808), ort = new Float32Array(36), art = new Float32Array(36);
    for (let i = 0; i < 9; i++) {
      let x, y, b;
      do {
        x = (z() * 2 - 1) * HIMMEL_WEITE[0] * 0.9; y = (z() * 2 - 1) * HIMMEL_WEITE[1] * 0.9;
        const s2 = x * x + y * y;
        b = Math.asin(V.dot([(2 * x) / (1 + s2), (2 * y) / (1 + s2), -(1 - s2) / (1 + s2)], GAL_N));
      } while (Math.abs(b) < 0.3);
      ort.set([x, y, 0.004 + 0.007 * z() * z(), z() * Math.PI], i * 4);
      art.set([0.25 + 0.6 * z(), 0.012 + 0.03 * z(), z(), 0], i * 4);
    }
    return { ort, art };
  }

  // Weiches Rauschen im Raum (fuer die Verteilung der fernen Sterne: Wolken und Leeren)
  function rauschFeld3(saat) {
    const z = K.zufall(saat), N = 16, w = new Float32Array(N * N * N);
    for (let i = 0; i < w.length; i++) w[i] = z();
    const g = (x, y, zz) => w[((x & 15) * N + (y & 15)) * N + (zz & 15)];
    return (x, y, zz) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(zz);
      let fx = x - xi, fy = y - yi, fz = zz - zi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
      const a = misch(misch(g(xi, yi, zi), g(xi + 1, yi, zi), fx), misch(g(xi, yi + 1, zi), g(xi + 1, yi + 1, zi), fx), fy);
      const b = misch(misch(g(xi, yi, zi + 1), g(xi + 1, yi, zi + 1), fx), misch(g(xi, yi + 1, zi + 1), g(xi + 1, yi + 1, zi + 1), fx), fy);
      return misch(a, b, fz);
    };
  }
  // Temperaturen wie am echten Himmel: die meisten gelb bis weiss, wenige rote, wenige blaue Riesen
  function sternTemperatur(z) {
    const w = z();
    if (w < 0.12) return 2900 + 800 * z();
    if (w < 0.8) return 3900 + 3500 * (z() + z()) * 0.5;
    if (w < 0.97) return 7300 + 3800 * z() * z();
    return 11000 + 15000 * z() * z();
  }
  // Der Sternkatalog: nahe Sterne im ganzen Flugraum und noch weit hinter der Erde (sie ziehen
  // vorbei, ihre Helligkeit folgt dem Abstand), dazu ferne am Himmel (sie stehen), dichter im Band
  // der Milchstrasse, in Wolken und Haufen. Je Stern acht Zahlen: Ort oder Richtung, w, Leuchtkraft
  // oder Fluss, Temperatur, Zufall, frei
  function* sterneBauen(anzahl) {
    const z = K.zufall(60221), d = new Float32Array(anzahl * 8);
    const nah = Math.round(anzahl * 0.6), haufen = Math.round(anzahl * 0.012);
    const feld = rauschFeld3(77);
    let n = 0;
    const setze = (x, y, zz, w, hell, temp) => {
      const o = n++ * 8;
      d[o] = x; d[o + 1] = y; d[o + 2] = zz; d[o + 3] = w; d[o + 4] = hell; d[o + 5] = temp; d[o + 6] = z(); d[o + 7] = 0;
    };
    for (let i = 0; i < nah; i++) {
      if ((i & 4095) === 4095) yield;
      // wenige Riesen: Leuchtkraft 1 bis gut 30
      setze((z() - 0.5) * 15000, (z() - 0.5) * 10000, 1500 - z() * (K.bahn.LAENGE + 13500), 1, Math.min(70, Math.pow(1 - 0.9985 * z(), -0.8)), sternTemperatur(z));
    }
    // ferne Sterne: nur in der Gegend des Himmels, die je zu sehen ist
    const AZ = 1.2, SE = Math.sin(1.0);
    const richtung = () => {
      const az = (z() * 2 - 1) * AZ, se = (z() * 2 - 1) * SE, ce = Math.sqrt(1 - se * se);
      return [ce * Math.sin(az), se, -ce * Math.cos(az)];
    };
    const fern = anzahl - nah - haufen;
    for (let i = 0; i < fern; i++) {
      if ((i & 511) === 511) yield;
      let r, gewicht, b, l;
      do {
        r = richtung();
        b = Math.asin(V.dot(r, GAL_N)); l = Math.atan2(V.dot(r, GAL_E), V.dot(r, GAL_C));
        const wolken = feld(r[0] * 5 + 3, r[1] * 5 + 7, r[2] * 5 + 1) * 0.6 + feld(r[0] * 13, r[1] * 13 + 2, r[2] * 13 + 5) * 0.4;
        gewicht = (0.1 + 0.9 * Math.exp(-Math.pow(Math.abs(b) / 0.17, 1.3)) * (0.3 + 0.7 * Math.exp(-Math.pow(Math.abs(l) / 1.0, 1.5)))) * (0.25 + 1.5 * wolken * wolken);
      } while (z() > gewicht);
      const imBand = Math.exp(-Math.pow(b / 0.2, 2));
      setze(r[0], r[1], r[2], 0, Math.min(22, 0.011 * Math.pow(1 - 0.99985 * z(), -0.9)) * (1 - 0.35 * imBand), sternTemperatur(z));
    }
    // ein paar offene Sternhaufen: junge, blaeuliche Sterne locker beieinander, wenige davon hell
    const jeHaufen = Math.max(1, Math.floor(haufen / 5));
    while (n < anzahl) {
      let m;
      do { m = richtung(); } while (Math.abs(Math.asin(V.dot(m, GAL_N))) > 0.45);
      const weite = 0.014 + 0.03 * z();
      for (let j = 0; j < jeHaufen && n < anzahl; j++) {
        const g = () => (z() + z() + z() - 1.5) * weite;
        const r = V.norm([m[0] + g(), m[1] + g(), m[2] + g()]);
        setze(r[0], r[1], r[2], 0, 0.015 + 1.1 * Math.pow(z(), 7), 7000 + 9000 * z());
      }
    }
    return d;
  }

  // Die Nebel: Orte und Groessen wie in js/universum.js (32 entlang der Bahn, abwechselnd links und
  // rechts; vier dichte am Eintritt in die Galaxie, durch die die Kamera fliegt; einer hinter jedem
  // Planeten; zwei vor der Erde). Farben nach dem, was dort leuchtet: Wasserstoff rosarot,
  // Sauerstoff blaugruen, Sternlicht an Staub blau -- alles blass. Staub selbst leuchtet nicht: eine
  // Dunkelwolke ist nur dort zu sehen, wo sie verdeckt, was hinter ihr liegt (braunes oder graues
  // Licht liest sich im Bild als Schmutz), dazu ein Hauch gestreutes Sternlicht an ihrem Saum.
  const ROT = [1.0, 0.4, 0.44], GRUEN = [0.22, 0.66, 0.64], BLAU = [0.42, 0.56, 1.0], HELLBLAU = [0.62, 0.74, 1.0], SAUM = [0.5, 0.6, 0.9];
  // Art -> Feld im Nebelbild, die zwei Farben, Staub, Helligkeit
  const NEBEL_ARTEN = [
    { feld: 0, a: ROT, b: GRUEN, staub: 0.7, hell: 0.06 },        // Emissionsnebel
    { feld: 1, a: BLAU, b: HELLBLAU, staub: 0.9, hell: 0.028 },   // Reflexionsnebel (blass: ein blauer Fleck neben einem scharfen Planeten liest sich als Schliere)
    { feld: 2, a: GRUEN, b: ROT, staub: 0.0, hell: 0.04 },        // Rest einer Sternexplosion
    { feld: 3, a: SAUM, b: SAUM, staub: 1.0, hell: 0.012 },       // Dunkelwolke
    { feld: 4, a: HELLBLAU, b: BLAU, staub: 0.6, hell: 0.022 },   // Schleier: duennes gestreutes Sternlicht
    { feld: 5, a: ROT, b: HELLBLAU, staub: 1.0, hell: 0.055 },    // Emissionsnebel mit Staubsaeulen
  ];
  // die Folge entlang der Bahn: ueberwiegend Staub und Schleier, das Farbige selten
  const NEBEL_FOLGE = [4, 3, 4, 1, 3, 4, 0, 3, 4, 3, 1, 4, 3, 4, 5, 3, 4, 3, 1, 4, 3, 2, 4, 3, 4, 0, 3, 4, 1, 3, 4, 3];
  function nebelBauen(klein) {
    const z = K.zufall(31337), B = K.bahn, liste = [];
    const wolke = (u, p, r, artNr, eintritt, mal) => {
      const art = NEBEL_ARTEN[artNr], ton = 0.85 + 0.3 * z();
      liste.push({
        u, werte: [p[0], p[1], p[2], r, art.hell * (0.7 + 0.6 * z()) * (mal || 1), art.feld, z() * Math.PI * 2, (z() - 0.5) * 0.016,
          art.a[0] * ton, art.a[1], art.a[2] / ton, art.staub, art.b[0], art.b[1] * ton, art.b[2], eintritt ? 1 : 0],
      });
    };
    for (let i = 0; i < 32; i++) {
      const u = 0.1 + i * 0.026 + (z() - 0.5) * 0.02, seite = i % 2 ? 1 : -1;
      wolke(u, B.neben(u, seite * Math.cos(z() * 1.2), (z() - 0.5) * 1.2, 350 + z() * 450, 0), 800 + z() * 600, NEBEL_FOLGE[i], false);
    }
    for (let i = 0; i < 2; i++) {
      const u = 0.905 + i * 0.02;
      wolke(u, B.neben(u, i ? 1 : -1, (z() - 0.5) * 1.2, 1000 + z() * 500, 0), 900 + z() * 500, i ? 1 : 4, false);
    }
    for (let i = 0; i < 4; i++) {
      const u = 0.04 + i * 0.03;
      wolke(u, B.neben(u, Math.cos(i * 1.9), Math.sin(i * 1.9) * 0.6, 180 + z() * 220, 0), 700 + z() * 400, [4, 3, 1, 4][i], true, 0.5);
    }
    // hinter jedem Planeten (von der anfliegenden Kamera aus) und etwas daneben: so steht er vor
    // einem schwachen Schein und nie hinter einer Wolke
    // (wo die Planeten stehen, sagt ihre eigene Szene, wenn es sie gibt: sie darf sie verlegen)
    const orte = K.planeten && K.planeten.orte ? K.planeten.orte(klein) : null;
    B.PLANETEN.forEach((pl, i) => {
      const w = z() * Math.PI * 2, m = (orte && orte[pl.name]) || B.planetOrt(pl, klein), rf = B.rahmen(pl.u), d = pl.r * (1.6 + z() * 0.8);
      const p = [0, 1, 2].map((k) => m[k] + (rf.rechts[k] * Math.cos(w) + rf.oben[k] * Math.sin(w)) * d + rf.vorn[k] * pl.r * 1.6);
      wolke(pl.u + 0.012, p, pl.r * (1.8 + z() * 0.8), [3, 0, 5, 2][i], false, 0.8);
    });
    // von hinten nach vorn (die Kamera fliegt die Bahn entlang): so deckt naher Staub fernes Licht
    liste.sort((a, b) => b.u - a.u);
    const d = new Float32Array(liste.length * 16);
    liste.forEach((n, i) => d.set(n.werte, i * 16));
    return d;
  }

  // Staubkoerner in einem Schlauch um die Bahn
  function koernerBauen(anzahl) {
    const z = K.zufall(555), d = new Float32Array(anzahl * 4);
    for (let i = 0; i < anzahl; i++) {
      const w = z() * 6.2832, p = K.bahn.neben(z(), Math.cos(w), Math.sin(w), 30 + z() * 290, 0);
      d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = z();
    }
    return d;
  }

  // ======================================================================================
  // Einrichten -- in kleinen Schritten
  // ======================================================================================
  // Nichts hier darf die Seite spuerbar aufhalten (solange stuende das Scrollen, kein Knopf reagierte).
  // Deshalb ist das Einrichten eine Folge kleiner Schritte, die nebenher laufen: wenn der Browser Luft
  // hat, und mit einem kleinen Anteil in jedem Bild, das gezeichnet wird.
  //   - Shader uebersetzt die Grafikkarte nebenher (KHR_parallel_shader_compile); ein Schritt fragt
  //     nur nach, ob das Programm fertig ist, und wartet nie darauf.
  //   - Die Karte der Galaxie wird ohne Warten zurueckgelesen (in einen Puffer; ein Schritt fragt
  //     nach, ob er gefuellt ist).
  //   - Die Kataloge werden in Stuecken gewuerfelt (siehe oben).
  // Gezeichnet wird, was fertig ist. Kommt jemand an eine Stelle, bevor ihr Teil fertig ist, blendet
  // der Teil ein, sobald er da ist (einblenden()) -- nichts springt ins Bild.
  const P = {};            // Programme
  const T = {};            // Texturen und Zwischenbilder
  const G = {};            // Eckpunkt-Daten
  const WARTEN = 2;        // Antwort eines Schritts: die Grafikkarte ist noch nicht so weit, spaeter wieder fragen
  let lauf = 0;            // zaehlt die Einrichtungen: nach einem verlorenen Kontext beginnt die Arbeit neu
  let arbeit = [];         // die Schritte, die noch ausstehen
  let nebelKlein = null;   // fuer welche Bildbreite die Nebel stehen (hinter den Planeten: siehe bahn.js)
  let himmelVor = null;    // zieht die Schritte fuer den Himmel von innen vor (siehe einrichten)
  const schraeg = { ext: null, hoechstens: 1 };   // die Erweiterung fuer schraeg gesehene Texturen (siehe einrichten)
  const vorher = { da: false, pos: [0, 0, 0], t: 0 };   // Kamera und Zeit des letzten Bildes (fuer die Striche der Staubkoerner)
  const spaet = {};        // Teile, die gebraucht wurden, bevor sie fertig waren: sie blenden ein
  const szene = { name: "raum" };
  const galaxie = { PUNKT, GLSL: GLSL_GALAXIE, GLSL_FLECK_VS, GLSL_FLECK_FS, lage, insBild, anzahl: 0, sterne: null, uniformen: null, fluss: null };

  // Fluss je Stern der Galaxie im Bild: so, dass die Galaxie auf jedem Schirm gleich hell wirkt
  // (das Licht aller Sterne verteilt sich auf ihre Flaeche im Bild)
  galaxie.fluss = (L) => Math.pow((L.f * 0.21) / 200, 2) * (46000 / Math.max(1, galaxie.anzahl));
  // die Lage der Galaxie an ein Programm geben (das den Baustein GLSL_GALAXIE enthaelt)
  galaxie.uniformen = (p, L) => {
    gl.uniform4f(p.u.u_galLage, L.ax, L.ay, L.gr, L.D);
    gl.uniform4f(p.u.u_galDreh, L.cd, L.sd, galaxie.fluss(L), L.wachstum);
    gl.uniform4f(p.u.u_galWickel, L.wickel, L.weite, 0, 0);
  };

  // Ein Programm beginnen: die Grafikkarte uebersetzt es nebenher (K.programmSpaeter im Kern).
  // Benutzbar ist es erst, wenn programmDa() es bestaetigt hat (dann ist .da gesetzt). Geloescht wird
  // keines, auch nicht die, die nur einmal backen: sie sind klein, und ein geloeschtes Programm
  // abzufragen fuellt in manchen Browsern die Konsole mit Warnungen.
  const programmBeginnen = (name, vs, fs) => K.programmSpaeter(name, vs, fs);
  // Ist das Programm fertig? Fragt nur nach (kann der Browser nicht nebenher uebersetzen, wartet er
  // hier, bis es uebersetzt ist -- dann eben ein Programm je Schritt). Bei einem Fehler im Shader
  // wirft es. Ist der Kontext verloren, gibt es keine Antwort: danach wird ohnehin neu eingerichtet.
  const programmDa = (p) => p.da || (!gl.isContextLost() && p.fertig());
  const vollBeginnen = (name, fs) => programmBeginnen(name, K.GLSL.vollVS, fs);
  const fertig = (p) => !!(p && p.da);

  // Die naechsten Schritte tun, hoechstens etwa `ms` Millisekunden lang (jeder einzelne ist kurz)
  function schub(ms) {
    if (!arbeit.length || !gl || gl.isContextLost()) return;
    const ende = performance.now() + ms;
    try {
      do {
        const r = arbeit[0]();
        if (r === WARTEN) break;
        if (r) arbeit.shift();
      } while (arbeit.length && performance.now() < ende);
    } catch (e) {
      // wie ein Fehler beim Einrichten: die Szene faellt aus, der Kern meldet es weiter
      arbeit = [];
      szene.bereit = false;
      szene.kaputt = true;
      K.melden("Szene raum", e);
    }
    gl.bindVertexArray(null);
    K.mischart("aus");
  }
  // ... wenn der Browser Luft hat (und spaetestens nach einer halben Sekunde, falls er nie Luft hat)
  function arbeitPlanen() {
    const meiner = lauf;
    const planen = () => { if (window.requestIdleCallback) window.requestIdleCallback(nebenher, { timeout: 500 }); else setTimeout(nebenher, 60); };
    const nebenher = (frist) => {
      if (meiner !== lauf || !arbeit.length) return;
      schub(frist && frist.timeRemaining ? clamp(frist.timeRemaining() - 2, 4, 12) : 8);
      if (arbeit.length) planen();
    };
    planen();
  }
  // Ein Schritt aus einer Funktion, die in Stuecken arbeitet (function*)
  const inStuecken = (erzeuger) => { let folge = null; return () => { if (!folge) folge = erzeuger(); return folge.next().done; }; };
  // Ein Schritt, der nur nachfragt, ob ein Programm fertig ist
  const warteAuf = (holen) => () => (programmDa(holen()) ? true : WARTEN);
  // Sichtbarkeit eines Teils: 1, wenn er rechtzeitig fertig war; sonst blendet er in gut einer halben
  // Sekunde ein (nach der Zeit, nicht nach Bildern: sonst dauerte es auf einem langsamen Geraet laenger)
  let bildDauer = 0.016;
  function einblenden(name, da) {
    if (!da) { spaet[name] = 0; return 0; }
    if (spaet[name] === undefined) return 1;
    spaet[name] += bildDauer / 0.6;
    if (spaet[name] >= 1) { delete spaet[name]; return 1; }
    return K.glatt(spaet[name]);
  }

  // Ein Bild ohne Warten zuruecklesen: erst in einen Puffer der Grafikkarte, spaeter von dort holen
  function lesenBeginnen(b, h) {
    const puffer = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puffer);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, b * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const marke = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return { puffer, marke, anzahl: b * h * 4 };
  }
  // liefert die Bildpunkte, oder null, solange die Grafikkarte noch nicht so weit ist
  function lesenHolen(l) {
    const st = gl.clientWaitSync(l.marke, 0, 0);
    if (st === gl.TIMEOUT_EXPIRED) return null;
    if (st === gl.WAIT_FAILED) throw new Error("Zuruecklesen der Karte gescheitert");
    const bytes = new Uint8Array(l.anzahl);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, l.puffer);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteSync(l.marke);
    gl.deleteBuffer(l.puffer);
    return bytes;
  }

  // Ein Rauschfeld: Schicht fuer Schicht addiert, jede doppelt so fein und gut halb so stark.
  // Die vier Kanaele beginnen verschieden grob (4, 4, 8, 16 Wellen je Kante); keine Schicht wird
  // feiner als zwei Bildpunkte. grat = 1: das Feld mit den Faeden.
  function feldBacken(p, fg, grat) {
    const feld = K.ziel(fg, fg, { filter: "mip", wickeln: gl.REPEAT });
    p.nimm();
    K.zeichneIn(feld, [0, 0, 0, 0]);
    K.mischart("licht");
    const ABFALL = grat ? 0.52 : 0.58, anfang = [4, 4, 8, 16];
    const schichten = anfang.map((a) => Math.floor(Math.log2(fg / 2 / a)) + 1);
    const summe = schichten.map((n) => (1 - Math.pow(ABFALL, n)) / (1 - ABFALL));
    gl.uniform1f(p.u.u_grat, grat);
    for (let k = 0; k < Math.max(...schichten); k++) {
      const m = Math.pow(2, k), a = Math.pow(ABFALL, k);
      gl.uniform4f(p.u.u_per, anfang[0] * m, anfang[1] * m, anfang[2] * m, anfang[3] * m);
      gl.uniform4fv(p.u.u_staerke, schichten.map((n, i) => (k < n ? a / summe[i] : 0)));
      gl.uniform1f(p.u.u_saat, 11 + k * 23 + grat * 500);
      K.voll();
    }
    K.mischart("aus");
    gl.bindTexture(gl.TEXTURE_2D, feld.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    return feld;
  }

  // Fuer welche Stufe gebaut wird (2 = Rechner, 1 = Handy). Beim allerersten Einrichten liegt die
  // Leinwand noch nicht im Layout (der Abschnitt wird erst danach aktiv): der Kern kennt ihre Breite
  // dann noch nicht und hielte jeden Schirm fuer ein Handy. Fuer diesen Fall gilt hier dieselbe Regel
  // wie im Kern, mit der Breite des Fensters.
  function stufe() {
    if (K.entw && K.entw.stufe) return K.entw.stufe;
    if (K.B > 1) return K.stufe;
    return window.innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 1 : 2;
  }

  const FELDER8 = [{ ort: 0, groesse: 4, versatz: 0 }, { ort: 1, groesse: 4, versatz: 4 }];
  function einrichten() {
    gl = K.gl;
    lauf++;
    vorher.da = false;
    const gross = stufe() >= 2;
    for (const n of Object.keys(P)) P[n] = null;
    for (const n of Object.keys(T)) T[n] = null;
    for (const n of Object.keys(G)) G[n] = null;
    for (const n of Object.keys(spaet)) delete spaet[n];
    nebelKlein = null;
    // Die Erweiterung fuer schraeg gesehene Texturen gleich hier anfordern, solange die Grafikkarte noch
    // nichts zu tun hat: eine solche Anfrage wartet auf alles, was vor ihr in Auftrag gegeben wurde --
    // mitten im Backen hielte sie die Seite auf. (Vierfach genuegt fuer die Neigung der Scheibe; achtfach
    // kostete beim Eintauchen, wenn sie das Bild fuellt, spuerbar mehr.)
    schraeg.ext = gl.getExtension("EXT_texture_filter_anisotropic");
    schraeg.hoechstens = schraeg.ext ? Math.min(4, gl.getParameter(schraeg.ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
    // solange der Himmel fehlt: ein Bildpunkt Schwarz, der alles durchlaesst
    T.leer = K.textur(null, { breite: 1, hoehe: 1, daten: new Uint8Array([0, 0, 0, 255]) });
    galaxie.anzahl = gross ? 46000 : 18000;
    galaxie.sterne = null;

    // Die Schritte, in der Reihenfolge, in der die Reise die Teile braucht: die Galaxie (ihre Sterne
    // braucht schon der Vorspann), die Sterne des Himmels, Staubkoerner und Nebel, zuletzt der Himmel
    // von innen. Die Shader fuer die jeweils naechsten Schritte werden einen Schritt vorher begonnen.
    const kg = 512, gg = galaxieKante(gross), hb = gross ? 2048 : 1024, hh = gross ? 1536 : 768, nf = gross ? 512 : 320;
    const pSchicht = vollBeginnen("raum-schicht", FS_SCHICHT), pBacken = vollBeginnen("raum-galaxie-backen", FS_GALAXIE);
    let pTupfer = null, pHimmel = null, pNebel = null, karte = null, lesen = null, bytes = null, tabellen = null, tupfer = null, bild = null;
    arbeit = [
      // --- die beiden Rauschfelder ---
      () => {
        if (!programmDa(pSchicht)) return WARTEN;
        T.feld = feldBacken(pSchicht, 512, 0);
        pTupfer = programmBeginnen("raum-tupfer", VS_TUPFER, FS_PUNKT);
        return true;
      },
      () => { T.falten = feldBacken(pSchicht, 512, 1); return true; },
      // --- die Galaxie: erst die Karte (aus ihr werden alle Sterne gewuerfelt) ... ---
      () => {
        if (!programmDa(pBacken)) return WARTEN;
        karte = eigenesZiel(kg, kg, { linear: true });
        pBacken.nimm();
        K.binde(pBacken.u.u_feld, T.feld, 0);
        K.binde(pBacken.u.u_falten, T.falten, 1);
        gl.uniform1f(pBacken.u.u_karte, 1);
        gl.uniform1f(pBacken.u.u_texel, (T.feld.b * 2) / kg);
        backe(karte, 0, 0, kg, kg);
        lesen = lesenBeginnen(kg, kg);
        P.galaxie = vollBeginnen("raum-galaxie", FS_GALAXIE_BILD);
        P.galaxieSterne = programmBeginnen("raum-galaxie-sterne", VS_GALAXIE_STERNE, FS_PUNKT);
        return true;
      },
      // --- ... dann das weiche Licht ... ---
      () => {
        bild = eigenesZiel(gg, gg, { mip: true, schraeg: true });
        pBacken.nimm();
        K.binde(pBacken.u.u_feld, T.feld, 0);
        K.binde(pBacken.u.u_falten, T.falten, 1);
        gl.uniform1f(pBacken.u.u_karte, 0);
        gl.uniform1f(pBacken.u.u_texel, (T.feld.b * 2) / gg);
        backe(bild, 0, 0, gg, gg);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return true;
      },
      () => {
        bytes = lesenHolen(lesen);
        if (!bytes) return WARTEN;
        gl.deleteFramebuffer(karte.fbo); gl.deleteTexture(karte.tex);
        return true;
      },
      inStuecken(function* () { tabellen = yield* tabellenBauen(bytes, kg); }),
      // --- ... dann Sterne, Knoten und Wolken als Punkte hinein ---
      inStuecken(function* () { tupfer = yield* tupferBauen(bytes, kg, gg, gross, tabellen); }),
      () => {
        if (!programmDa(pTupfer)) return WARTEN;
        const geo = K.geometrie(tupfer, 8, FELDER8);
        gl.bindFramebuffer(gl.FRAMEBUFFER, bild.fbo);
        gl.viewport(0, 0, gg, gg);
        pTupfer.nimm();
        K.mischart("licht");
        gl.colorMask(true, true, true, false);      // der Alphakanal haelt den Staub: die Punkte lassen ihn stehen
        gl.bindVertexArray(geo.vao);
        gl.drawArrays(gl.POINTS, 0, geo.anzahl);
        gl.bindVertexArray(null);
        gl.colorMask(true, true, true, true);
        K.mischart("aus");
        mipErzeugen(bild);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteBuffer(geo.puffer); gl.deleteVertexArray(geo.vao);
        tupfer = null;
        T.galaxie = bild;
        return true;
      },
      warteAuf(() => P.galaxie),
      // --- die Sterne der Galaxie (der Vorspann wartet auf sie) ---
      inStuecken(function* () { galaxie.sterne = yield* galaxieSterne(bytes, kg, galaxie.anzahl, tabellen); }),
      () => {
        G.galaxieSterne = K.geometrie(galaxie.sterne, 8, FELDER8);
        bytes = tabellen = null;
        P.sterne = programmBeginnen("raum-sterne", VS_STERNE, FS_STERNE);
        P.korn = programmBeginnen("raum-korn", VS_KORN, FS_KORN);
        return true;
      },
      warteAuf(() => P.galaxieSterne),
      // --- die Sterne des Himmels ---
      inStuecken(function* () { G.sterne = K.geometrie(yield* sterneBauen(gross ? 44000 : 20000), 8, FELDER8); }),
      warteAuf(() => P.sterne),
      // --- Staubkoerner, Nebel ---
      () => {
        G.koerner = K.geometrie(koernerBauen(gross ? 2600 : 1300), 4, [{ ort: 0, groesse: 4, versatz: 0 }], 1);
        pNebel = vollBeginnen("raum-nebel-backen", FS_NEBEL);
        P.nebel = programmBeginnen("raum-nebel", VS_NEBEL, FS_NEBEL_BILD);
        P.nebelInsBild = vollBeginnen("raum-nebel-ins-bild", FS_NEBEL_INS_BILD);
        return true;
      },
      warteAuf(() => P.korn),
      () => {
        if (!programmDa(pNebel)) return WARTEN;
        const nebel = eigenesZiel(nf * 3, nf * 2, { mip: true });
        pNebel.nimm();
        K.binde(pNebel.u.u_feld, T.feld, 0);
        K.binde(pNebel.u.u_falten, T.falten, 1);
        for (let i = 0; i < 6; i++) {
          gl.uniform4f(pNebel.u.u_saat, (0.17 + 0.31 * i) % 1, (0.53 + 0.23 * i) % 1, i * 1.3, 0.12 + 0.01 * i);
          gl.uniform1f(pNebel.u.u_art, i);
          backe(nebel, (i % 3) * nf, Math.floor(i / 3) * nf, nf, nf);
        }
        mipErzeugen(nebel);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        T.nebel = nebel;
        himmelBeginnen();
        return true;
      },
      warteAuf(() => P.nebel),
      warteAuf(() => P.nebelInsBild),
    ];
    // --- der Himmel von innen (bis man dort ist, vergeht Scrollweg) ---
    const himmelBeginnen = () => {
      if (pHimmel) return;
      pHimmel = vollBeginnen("raum-himmel-backen", FS_HIMMEL);
      P.himmel = vollBeginnen("raum-himmel", FS_HIMMEL_BILD);
    };
    const himmelSchritte = [
      inStuecken(function* () {
        himmelBeginnen();
        T.korn = K.textur(null, { breite: KORN_KANTE, hoehe: KORN_KANTE, daten: yield* kornBauen(KORN_KANTE), format: "r8", filter: "mip", wickeln: gl.REPEAT });
      }),
      () => {
        if (!programmDa(pHimmel)) return WARTEN;
        const himmel = eigenesZiel(hb, hh, {}), fern = ferneGalaxien();
        pHimmel.nimm();
        K.binde(pHimmel.u.u_feld, T.feld, 0);
        K.binde(pHimmel.u.u_falten, T.falten, 1);
        gl.uniform4fv(pHimmel.u.u_fern, fern.ort);
        gl.uniform4fv(pHimmel.u.u_fernArt, fern.art);
        backe(himmel, 0, 0, hb, hh);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        T.himmel = himmel;
        return true;
      },
      warteAuf(() => P.himmel),
    ];
    const faltenSchritt = arbeit[1];
    arbeit.push(...himmelSchritte);
    // Wer mitten im Flug einsteigt (die Seite oeffnet an einer gemerkten Stelle), saehe sonst sekundenlang
    // Sterne ohne Milchstrasse: dann kommt der Himmel gleich nach den Rauschfeldern an die Reihe.
    himmelVor = () => {
      himmelVor = null;
      const i = arbeit.indexOf(himmelSchritte[0]);
      if (i < 0) return;
      arbeit.splice(i, himmelSchritte.length);
      arbeit.splice(arbeit.indexOf(faltenSchritt) + 1, 0, ...himmelSchritte);
    };
    arbeitPlanen();
  }
  // Kantenlaenge des Bildes der Galaxie: nach der Groesse der Leinwand, nicht nur nach der Stufe --
  // auch ein schwacher Rechner hat einen grossen Schirm, auf dem ein kleines Bild verschwimmt
  function galaxieKante(gross) {
    if (gross) return 1536;
    return Math.max(window.innerWidth, window.innerHeight) >= 1000 ? 1024 : 768;
  }

  // Die Nebel werden halb so gross gerechnet (sie sind weich; grosse Wolken kosten sonst viel
  // Fuellarbeit) und dann in einem Zug ins Bild gesetzt
  function groesse() {
    if (!gl) return;
    const b = Math.max(2, Math.round(K.bild.b / 2)), h = Math.max(2, Math.round(K.bild.h / 2));
    if (!T.halb) T.halb = K.ziel(b, h);
    K.zielGroesse(T.halb, b, h);
  }

  // ======================================================================================
  // Ein Bild
  // ======================================================================================
  function zeichne(s) {
    const q = s.q, B = s.B, H = s.H, f = s.f, dpr = K.bild.b / K.B;
    const achsen = K.bahn.achsen(s.k), kam = s.k.pos;
    const innen = s.innen, himmelSicht = s.himmel;
    // was noch einzurichten ist, kommt mit jedem Bild ein Stueck voran (und nebenher, siehe arbeitPlanen)
    bildDauer = clamp(s.dt || 0.016, 0.004, 0.1);
    if (himmelVor && s.v >= 1 && q > 0.26) himmelVor();
    if (arbeit.length) { schub(6); K.zeichneIn(K.bild); }
    if (!T.halb) groesse();

    // --- Belichtung und Lichthoefe: beim Flug ueber den Kern der Galaxie strahlt es etwas mehr ---
    const ueberKern = stueck(q, 0.1, 0.24) * (1 - stueck(q, 0.3, 0.42));
    K.post.bloom = misch(K.post.bloom, 0.8, ueberKern * 0.25);
    K.post.belichtung *= 1 - 0.12 * ueberKern;

    // --- 1. der Himmel von innen ---
    // (der Himmel von innen kommt erst, wenn der nahe Arm der Galaxie das Bild fuellt: bis dahin tragen
    // dessen Sterne das Bild, und aus ihrem Strom wird das Band)
    // (im schmalen Bild frueher: dort hat der Strom der Armsterne das Bild schon verlassen, ehe das Band
    // kaeme, und mitten im Eintauchen staende ein leeres Bild)
    const band = (s.klein ? stueck(q, 0.2, 0.36) : stueck(q, 0.26, 0.42)) * himmelSicht;
    const bandSicht = band > 0.002 ? band * einblenden("himmel", !!T.himmel && !!T.korn && fertig(P.himmel)) : 0;
    if (bandSicht > 0.002) {
      K.mischart("aus");
      const p = P.himmel.nimm();
      K.binde(p.u.u_himmel, T.himmel, 0);
      K.binde(p.u.u_feld, T.feld, 1);
      K.binde(p.u.u_falten, T.falten, 2);
      K.binde(p.u.u_korn, T.korn, 3);
      gl.uniformMatrix3fv(p.u.u_achsen, false, achsen);
      gl.uniform4f(p.u.u_bild, B, H, f, dpr);
      gl.uniform1f(p.u.u_staerke, bandSicht);
      // ein Bildpunkt des Kornbilds deckt in der Bildmitte 1,25 Bildpunkte des Zwischenbilds (leicht
      // vergroessert: so wandert das Korn beim Gieren weich und flimmert nicht)
      gl.uniform2f(p.u.u_kornMass, (2 * f * dpr) / 1.25 / KORN_KANTE, 1.0);
      K.voll();
    }

    // --- 2. die Galaxie von aussen ---
    const galaxieSicht = s.auftauchen * (1 - stueck(q, 0.3, 0.46));
    const L = lage(s, lageJetzt);
    lichtZeichnen(s, L);
    // ihre Sterne: im Vorspann zeichnet sie der Vorspann selbst (als fliegende Punkte)
    const punktSicht = s.auftauchen * (1 - stueck(q, 0.4, 0.52));
    const imVorspann = s.v < 1 && K.vorspann && K.vorspann.bereit;
    const sterneDa = !imVorspann && (galaxieSicht > 0.002 || punktSicht > 0.002) ? einblenden("galaxieSterne", !!G.galaxieSterne && fertig(P.galaxieSterne)) : 0;
    if (sterneDa > 0) {
      K.mischart("licht");
      const p = P.galaxieSterne.nimm();
      galaxie.uniformen(p, L);
      K.binde(p.u.u_feld, T.feld, 0);
      gl.uniform4f(p.u.u_bild, B, H, f, dpr);
      gl.uniform2f(p.u.u_sicht, galaxieSicht * sterneDa, punktSicht * sterneDa);
      gl.bindVertexArray(G.galaxieSterne.vao);
      gl.drawArrays(gl.POINTS, 0, galaxieSicht > 0.002 ? G.galaxieSterne.anzahl : 1);
    }

    // --- 3. die Sterne ---
    const himmelDa = himmelSicht > 0.002 ? himmelSicht * einblenden("sterne", !!G.sterne && fertig(P.sterne)) : 0;
    if (himmelDa > 0.002) {
      K.mischart("licht");
      const p = P.sterne.nimm();
      K.binde(p.u.u_himmel, T.himmel || T.leer, 0);
      gl.uniform3f(p.u.u_kamera, kam[0], kam[1], kam[2]);
      gl.uniformMatrix3fv(p.u.u_achsen, false, achsen);
      gl.uniform4f(p.u.u_bild, B, H, f, dpr);
      // ausserhalb der Galaxie stehen nur wenige Sterne im Bild; drinnen fuellt sich der Himmel.
      // Auf grossen Schirmen sind die Sterne etwas heller, sonst wirkt das Feld dort duenner als auf dem Handy
      gl.uniform4f(p.u.u_sicht, himmelDa * (0.3 + 0.7 * innen), himmelDa * (0.22 + 0.78 * innen), s.still ? 0 : s.t, clamp(f / 800, 0.5, 2.2));
      gl.bindVertexArray(G.sterne.vao);
      gl.drawArrays(gl.POINTS, 0, G.sterne.anzahl);
    }

    // --- 4. die Nebel ---
    const eintritt = himmelSicht * stueck(q, 0.03, 0.1) * (1 - stueck(q, 0.3, 0.4));
    const imFlug = himmelSicht * innen;
    const nebelDa = eintritt > 0.002 || imFlug > 0.002 ? einblenden("nebel", !!T.nebel && fertig(P.nebel) && fertig(P.nebelInsBild)) : 0;
    if (nebelDa > 0) {
      if (nebelKlein !== s.klein) {
        nebelKlein = s.klein;
        const d = nebelBauen(s.klein);
        if (G.nebel) { gl.bindBuffer(gl.ARRAY_BUFFER, G.nebel.puffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
        else G.nebel = K.geometrie(d, 16, [{ ort: 0, groesse: 4, versatz: 0 }, { ort: 1, groesse: 4, versatz: 4 }, { ort: 2, groesse: 4, versatz: 8 }, { ort: 3, groesse: 4, versatz: 12 }], 1);
      }
      K.zeichneIn(T.halb, [0, 0, 0, 0]);
      K.mischart("vorm");
      const p = P.nebel.nimm();
      K.binde(p.u.u_nebel, T.nebel, 0);
      gl.uniform3f(p.u.u_kamera, kam[0], kam[1], kam[2]);
      gl.uniformMatrix3fv(p.u.u_achsen, false, achsen);
      gl.uniform4f(p.u.u_bild, B, H, f, dpr);
      gl.uniform4f(p.u.u_sicht, imFlug * nebelDa, eintritt * nebelDa, s.t, Math.max(B, H));
      gl.bindVertexArray(G.nebel.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.nebel.anzahl);
      K.zeichneIn(K.bild);
      K.mischart("vorm");
      const pi = P.nebelInsBild.nimm();
      K.binde(pi.u.u_bild0, T.halb, 0);
      K.voll();
    }

    // --- 5. Staubkoerner dicht an der Kamera ---
    const kornSicht = himmelSicht * Math.max(innen, eintritt);
    if (kornSicht > 0.002 && G.koerner && fertig(P.korn)) {
      // Weg der Kamera in einem Fuenfzigstel Sekunde (wie eine Belichtungszeit)
      let k = 0;
      if (vorher.da && !s.still && s.t > vorher.t && s.t - vorher.t < 0.2) k = 0.02 / (s.t - vorher.t);
      K.mischart("licht");
      const p = P.korn.nimm();
      gl.uniform3f(p.u.u_kamera, kam[0], kam[1], kam[2]);
      gl.uniform3f(p.u.u_kameraVor, kam[0] - (kam[0] - vorher.pos[0]) * k, kam[1] - (kam[1] - vorher.pos[1]) * k, kam[2] - (kam[2] - vorher.pos[2]) * k);
      gl.uniformMatrix3fv(p.u.u_achsen, false, achsen);
      gl.uniform4f(p.u.u_bild, B, H, f, dpr);
      gl.uniform4f(p.u.u_sicht, kornSicht, Math.min(B, H) * 0.12, 0, 0);
      gl.bindVertexArray(G.koerner.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.koerner.anzahl);
    }
    vorher.pos = kam; vorher.t = s.t; vorher.da = true;
    gl.bindVertexArray(null);
    K.mischart("aus");
  }

  // Das weiche Licht der Galaxie (ihr Bild und ihr Kern) ins gerade gebundene Zwischenbild. Im Vorspann
  // geht es frueh auf, lange bevor der Raum auftaucht -- die Scheibe und, sobald in der Bildmitte
  // nichts mehr vom Hero steht, der Kern: die Mitte ist die hellste Stelle, und die Arme, die sich
  // aufwickeln, sind aus Licht und nicht nur aus Punkten. Der Vorspann ruft dies selbst, solange der
  // Raum noch nicht gezeichnet wird.
  const lageJetzt = {}, eckeJetzt = {}, rechteck = [0, 0, 0, 0];
  function lichtSicht(s) {
    const weg = 1 - stueck(s.q, 0.3, 0.46);
    if (s.v >= 1) { sichtJetzt.scheibe = s.auftauchen * weg; sichtJetzt.kern = s.auftauchen * weg; return sichtJetzt; }
    const frueh = 0.65 * stueck(s.v, 0.22, 0.5);
    sichtJetzt.scheibe = (frueh + (1 - frueh) * s.auftauchen) * weg;
    // Der Kern geht auf, sobald in der Bildmitte nichts mehr vom Hero steht (der Vorspann sagt, ab wann:
    // kernAb). Ginge er frueher auf, strahlte er als Lichtfleck hinter dem noch stehenden Zeichen hervor.
    const ab = (K.vorspann && K.vorspann.kernAb) || 0.16;
    sichtJetzt.kern = stueck(s.v, ab, ab + 0.16) * weg;
    return sichtJetzt;
  }
  const sichtJetzt = { scheibe: 0, kern: 0 };
  function lichtZeichnen(s, L) {
    const sicht = lichtSicht(s);
    if (sicht.scheibe <= 0.002 && sicht.kern <= 0.002) return;
    const da = einblenden("galaxie", !!T.galaxie && fertig(P.galaxie));
    if (da <= 0) return;
    K.mischart("licht");
    const p = P.galaxie.nimm();
    galaxie.uniformen(p, L);
    K.binde(p.u.u_galaxie, T.galaxie, 0);
    K.binde(p.u.u_feld, T.feld, 1);
    K.binde(p.u.u_falten, T.falten, 2);
    gl.uniform4f(p.u.u_bild, s.B, s.H, s.f, K.bild.b / K.B);
    // das flaechige Licht duennt aus, wenn die Galaxie ueber das Bild hinauswaechst: es loest sich in Sterne auf
    // (und vergeht deutlich frueher als die Sterne: aus der Naehe ist eine gemalte Flaeche keine Galaxie
    // mehr, sie laege als flacher Schleier ueber dem Bild)
    const duenn = Math.pow(L.wachstum, -0.6) * (1 - stueck(s.q, 0.18, 0.32));
    gl.uniform4f(p.u.u_staerke, sicht.scheibe * da * duenn * 1.25, sicht.kern * da * Math.pow(L.wachstum, -0.25), stueck(L.wachstum, 1.6, 6), T.galaxie.b);
    // nur dort rechnen, wo die Galaxie im Bild liegt
    const r = ausschnitt(L);
    if (r) { gl.enable(gl.SCISSOR_TEST); gl.scissor(r[0], r[1], r[2], r[3]); }
    K.voll();
    if (r) gl.disable(gl.SCISSOR_TEST);
    K.mischart("aus");
  }
  galaxie.lichtZeichnen = (s, L) => { bildDauer = clamp(s.dt || 0.016, 0.004, 0.1); lichtZeichnen(s, L || lage(s, lageJetzt)); };
  // (fuer den Vorspann, der mit denselben Mitteln nebenher uebersetzt und mit jedem Bild die Arbeit voranbringt)
  galaxie.programmBeginnen = programmBeginnen;
  galaxie.programmDa = programmDa;
  galaxie.schub = schub;
  galaxie.offen = () => arbeit.length;   // so viele Schritte des Einrichtens stehen noch aus

  // Der Ausschnitt des Zwischenbilds, in dem die Galaxie liegt (in dessen Bildpunkten, y von unten);
  // null, wenn sie das Bild fuellt oder teils hinter der Kamera liegt
  function ausschnitt(L) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const weit = L.weite, p = eckeJetzt;   // im Vorspann ist die Galaxie noch weiter
    for (let i = 0; i < 24; i++) {
      const w = (i / 24) * Math.PI * 2;
      insBild(L, Math.cos(w) * weit, Math.sin(w) * weit, 0, p);
      if (p.t < 0.15) return null;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    // der Schein des Kerns reicht ueber die flach gesehene Scheibe hinaus
    insBild(L, 0, 0, 0, p);
    const kr = (L.gr / p.t) * KERN_R * 9 * weit * (L.D < 0.9 ? 2.6 : 1);   // (nah an der Kamera wird der Schein weiter: siehe FS_GALAXIE_BILD)
    x0 = Math.min(x0, p.x - kr); x1 = Math.max(x1, p.x + kr); y0 = Math.min(y0, p.y - kr); y1 = Math.max(y1, p.y + kr);
    if (x0 <= 0 && y0 <= 0 && x1 >= L.B && y1 >= L.H) return null;
    const k = K.bild.b / K.B;
    x0 = Math.max(0, Math.floor(x0 * k) - 2); x1 = Math.min(K.bild.b, Math.ceil(x1 * k) + 2);
    y0 = Math.max(0, Math.floor(y0 * k) - 2); y1 = Math.min(K.bild.h, Math.ceil(y1 * k) + 2);
    rechteck[0] = x0; rechteck[1] = K.bild.h - y1; rechteck[2] = Math.max(1, x1 - x0); rechteck[3] = Math.max(1, y1 - y0);
    if (x1 <= x0 || y1 <= y0) { rechteck[0] = rechteck[1] = 0; rechteck[2] = rechteck[3] = 1; }
    return rechteck;
  }

  szene.einrichten = einrichten;
  szene.groesse = groesse;
  szene.zeichne = zeichne;
  szene.galaxie = galaxie;
  szene.texturen = T;
  K.szene(szene);

})();
