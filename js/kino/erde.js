// ---------- Kino: die Erde ----------
// Von dem Augenblick, in dem die Erde voraus auftaucht, ueber ihre Drehung nach Europa und den
// Anflug durch die Wolken bis zu den Lichtern einer Gegend bei Nacht, die am Ende unscharf werden.
//
// Gerechnet wird je Bildpunkt ein Strahl gegen eine Kugel. Auf der Kugel liegen die Aufnahmen
// der NASA aus assets/erde/ (gemeinfrei, bei uns gespeichert, kein fremder Server): Tag,
// Lichter der Nacht, Wolken; fuer den Anflug feinere Ausschnitte von Europa und vom Oberrhein.
// Dazu kommt, was eine Aufnahme aus dem All ausmacht:
//   - die duenne Lufthuelle: blauer Schleier zum Rand hin, heller Saum, an der Lichtgrenze
//     roetlich, darueber noch ein Rest Blau, auf der Nachtseite nichts
//   - Wolken mit Licht und Schatten: dichte Decken glatt, an ihren Raendern Ballen und Luecken;
//     an der Lichtgrenze faengt ihr Weiss das warme Licht des Abends
//   - der Glanz der Sonne auf dem Meer
//   - Staedte, die erst leuchten, wenn die Sonne weg ist -- aus der Naehe ein Netz aus Strassen
//     und einzelnen Lichtpunkten, feiner als die Aufnahme selbst
// Es gibt ein einziges Licht, die Sonne der Reise (K.bahn.SONNE); beim Anflug wandert sie hinter
// die Erde, so wird es ueber Europa Abend und dann Nacht.
//
// Die Bilder werden erst geholt, wenn die Reise ein Stueck im Gang ist; bis sie da sind, steht
// eine dunkle Kugel mit Lufthuelle im Bild, dann blenden die Karten ein. Der Mond gehoert zur
// Szene der Planeten.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.szene) return;
  const stueck = K.stueck, misch = K.misch;
  const GRAD = Math.PI / 180;
  // Wo die Erdbilder liegen: neben js/, auch von en/ aus gesehen
  const BILDER = (() => {
    try { return new URL("../../assets/erde/", document.currentScript.src).href; } catch (e) { return "assets/erde/"; }
  })();
  // Ab diesem Fortschritt des Flugs werden die Bilder geholt: die Erde kommt bei 60 % ins Bild,
  // dazwischen liegen etwa neun Bildschirme Scrollweg
  const LADEN_AB = 0.3;
  // Der Zoom ist zum groessten Teil eine Annaeherung (die Kamera fliegt weiter auf die Erde zu, die
  // Kugel woelbt sich, ihr Rand zeigt immer weniger von ihr) und zum kleinen Teil ein engeres
  // Objektiv. Die reine Annaeherung saehe am echtesten aus, aber dann ginge die Sonne nur knapp
  // neben dem Bild hinter dem Erdrand unter; mit diesem Anteil bleibt sie bei jedem
  // Seitenverhaeltnis mindestens ein Fuenftel der langen Bildkante vom Bild entfernt (nachgerechnet
  // fuer Quer-, Hoch- und Breitformate).
  const ANFLUG = 0.82;
  // Ueber dem naechtlichen Land sinkt die Kamera noch etwas tiefer, als der Zoom der Reise allein es
  // vorgibt: so fuellt die Gegend um das Ziel das letzte scharfe Bild (der Oberrhein von Basel bis
  // Karlsruhe, gut 400 km breit), und die feinste Karte liegt dann im ganzen Bild. Noch tiefer
  // waere zu nah: die Aufnahme loest nur etwa einen Kilometer auf; bei mehr als vier Bildpunkten je
  // Messpunkt lebte das Bild allein von erfundenen Einzelheiten.
  const TIEFER = 0.5, TIEFER_VON = 2.2, TIEFER_BIS = 4.4;
  // Der Abend: beim Anflug wandert die Sonne um die Hochachse des Bildes hinter die Erde. Ueber
  // Europa steht sie anfangs knapp 19 Grad hoch; nach 20 Grad Drehung geht sie dort unter, nach 40
  // ist es Nacht. Die Drehung waechst mit dem Quadrat des Wegs: erst langsam (das Licht wird ueber
  // den Wolken warm und flach -- bei 2,2 geht die Sonne unter), dann zuegig weiter, bis auch am
  // Bildrand im Westen kein Tageslicht mehr steht (ab etwa 3,1). Mehr Drehung braucht es nicht.
  const ABEND_VON = 1.2, ABEND_BIS = 3.3, ABEND_WEIT = 1.54;
  // Vor dem Schnitt in die Halle stellt der Ablauf das Bild unscharf (von, bis, Halbmesser als
  // Anteil der kurzen Bildkante; die Zahlen stehen in js/kino/bahn.js). Die Lichter muessen das
  // vorher wissen, damit aus ihnen saubere Lichtscheiben werden.
  const UNSCHARF_VON = K.bahn.Z.UNSCHARF_VON, UNSCHARF_BIS = K.bahn.Z.UNSCHARF_BIS, UNSCHARF_WEIT = K.bahn.Z.UNSCHARF_WEIT;
  // (Wolkenschichten, durch die die Kamera faellt, gibt es hier nicht: solange Wolken im Bild sind,
  // ist die Kamera noch Tausende Kilometer hoch -- jeder Schleier davor saehe aus wie Rauch auf dem
  // Objektiv. Die Tiefe kommt von den Schatten der Wolken auf dem Boden und vom flachen Licht.)

  let gl = null, lauf = 0;
  let programme = {};       // Name -> Programm, das der Kern nebenher uebersetzt (K.programmSpaeter)
  let rauschen = null, netz = null, gewebe = null, leer = null, fbo = null;
  let halb = null;          // Zwischenbild in halber Groesse (fuer die Strecke, auf der das Bild unscharf gestellt ist)
  let auftraege = [];       // Bilder, die angekommen sind und noch zur Grafikkarte muessen (je Bild der Schleife eines)
  // Zahlenfelder, die je Bild neu gefuellt werden (einmal angelegt, damit beim Rollen nichts entsteht, was der Speicher wieder aufraeumen muss)
  const DREH = new Float32Array(9);
  const ZIEL_W = new Float32Array(3), OST = new Float32Array(3), NORD = new Float32Array(3);
  // Die Karten in drei Saetzen; da = 0..1 eingeblendet
  const karten = { welt: { da: 0 }, europa: { da: 0 }, ziel: { da: 0 } };
  let angestossen = false;
  let dabei = 0;            // 0..1: die Erde blendet ein, falls sie erst fertig wird, wenn sie schon im Bild stehen muesste

  // ---- Shader: Rauschen backen ----
  // Ein Muster, das sich nahtlos wiederholt (einmal gerechnet, dann nur noch abgelesen):
  // R = Quellwolken, G und B = ihr Gefaelle nach rechts und oben (daraus wird das Licht auf den
  // Wolken gerechnet, ohne die Textur ein zweites Mal zu lesen), A = grosse weiche Formen.
  // Gebacken wird in zwei Schritten -- erst das Muster, dann aus dem fertigen Muster das Gefaelle --,
  // und die Schleifen zaehlen bis zu einer Zahl, die erst beim Zeichnen feststeht (u_eins, u_lagen):
  // sonst rollt der Uebersetzer der Grafikkarte jede Schleife aus und braucht dafuer Sekunden.
  const GLSL_ZELLEN = `
uniform int u_eins;      // immer 1 (siehe oben)
// Rest beim Teilen ganzer Zahlen (als Kommazahlen). mod() rechnet auf manchen Grafikkarten bei
// i == per knapp daneben und liefert per statt 0: dann passt der rechte Rand der Kachel nicht an
// den linken, und im Bild steht eine gerade Naht. Die halbe Zahl vor dem Teilen macht es sicher.
vec2 rest(vec2 i, float per) { return i - per * floor((i + 0.5) / per); }
// Abstand zum naechsten und zum zweitnaechsten Streupunkt (xy) und ein Zufallswert des naechsten (z);
// das Muster wiederholt sich nach per Zellen
vec3 zellen(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, z = 0.0;
  for (int y = -u_eins; y <= u_eins; y++) for (int x = -u_eins; x <= u_eins; x++) {
    vec2 n = vec2(float(x), float(y));
    vec2 c = rest(i + n, per);
    float d = length(n + hash22(c + 5.3) - f);
    if (d < d1) { d2 = d1; d1 = d; z = hash12(c + 91.7); } else if (d < d2) d2 = d;
  }
  return vec3(d1, d2, z);
}
`;
  const FS_RAUSCHEN = K.GLSL.kopf + K.GLSL.rauschen + GLSL_ZELLEN + `
in vec2 v_uv; out vec4 o;
uniform int u_lagen;     // immer 5
vec2 eckeG(vec2 i, float per) { return hash22(rest(i, per) + 31.7) * 2.0 - 1.0; }
// Gradientenrauschen, das sich nach per Zellen wiederholt, etwa -1..1
float gradP(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(eckeG(i, per), f), b = dot(eckeG(i + vec2(1.0, 0.0), per), f - vec2(1.0, 0.0));
  float c = dot(eckeG(i + vec2(0.0, 1.0), per), f - vec2(0.0, 1.0)), d = dot(eckeG(i + vec2(1.0, 1.0), per), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.5;
}
float fbmP(vec2 p, float per, int n) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < n; i++) { s += a * gradP(p * per + float(i) * 7.3, per); per *= 2.0; a *= 0.5; }
  return s;
}
void main() {
  vec2 p = v_uv;
  // Quellwolken: weiches Rauschen, von Zellen aufgeblasen (rundliche Ballen), fein angefressen
  float weich = clamp(fbmP(p, 4.0, u_lagen) * 0.55 + 0.5, 0.0, 1.0);
  float zl = 0.0, fein = 0.0, per = 6.0, a = 0.625;
  for (int i = 0; i < u_lagen; i++) {
    float z = 1.0 - zellen(p * per + float(i) * 3.1, per).x;
    if (i < 3) zl += a * z; else fein += (i == 3 ? 0.6 : 0.4) * z;
    per *= 2.0; a *= i == 0 ? 0.4 : 0.5;
  }
  float ballen = zl + weich * (1.0 - zl);
  float quell = clamp((ballen - 0.5) * 2.0 - (1.0 - fein) * 0.16 + 0.05, 0.0, 1.0);
  float gross = fbmP(p + 0.19, 3.0, u_lagen - 1) * 0.5 + 0.5;
  o = vec4(quell, 0.0, 0.0, gross);
}`;
  // zweiter Schritt: das Gefaelle aus dem fertigen Muster
  const FS_GEFAELLE = K.GLSL.kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform float u_texel;
void main() {
  vec4 m = texture(u_bild, v_uv);
  float gx = (texture(u_bild, v_uv + vec2(u_texel, 0.0)).r - texture(u_bild, v_uv - vec2(u_texel, 0.0)).r) / (2.0 * u_texel);
  float gy = (texture(u_bild, v_uv + vec2(0.0, u_texel)).r - texture(u_bild, v_uv - vec2(0.0, u_texel)).r) / (2.0 * u_texel);
  o = vec4(m.r, 0.5 + gx / 80.0, 0.5 + gy / 80.0, m.a);
}`;

  // Was beide Muster der Lichter brauchen: weiches Rauschen, das sich nach per Zellen wiederholt, der
  // naechste Streupunkt und lange gewundene Linien
  const GLSL_WEGE = `
in vec2 v_uv; out vec4 o;
float wertP(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  #define W(o) hash12(rest(i + o, per) + 17.3)
  float r = mix(mix(W(vec2(0.0, 0.0)), W(vec2(1.0, 0.0)), u.x), mix(W(vec2(0.0, 1.0)), W(vec2(1.0, 1.0)), u.x), u.y);
  #undef W
  return r;
}
// der naechste Streupunkt: der Weg dorthin (xy) und sein Zufallswert (z)
vec3 naechster(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, z = 0.0;
  vec2 v1 = vec2(0.0);
  for (int y = -u_eins; y <= u_eins; y++) for (int x = -u_eins; x <= u_eins; x++) {
    vec2 n = vec2(float(x), float(y));
    vec2 c = rest(i + n, per);
    vec2 v = n + hash22(c + 5.3) - f;
    float d = length(v);
    if (d < d1) { d1 = d; v1 = v; z = hash12(c + 91.7); }
  }
  return vec3(v1, z);
}
// eine lange gewundene Linie: dort, wo ein weiches Rauschen seinen Mittelwert kreuzt
float linie(float wert) { return 1.0 - smoothstep(0.35, 1.15, abs(wert) / max(fwidth(wert), 1e-6)); }
`;

  // ---- Shader: das Gefuege der Lichter backen ----
  // Was die Nachtaufnahme nur als weichen Schein zeigt, ist in Wahrheit ein Gefuege aus Orten und
  // Strassen. Dieses Muster (nahtlos wiederholbar) gibt dem Schein seine Zeichnung, sobald man nah
  // genug ist: R = Strassenzuege -- von jedem Ort gehen einige aus und verlieren sich, dazu wenige
  // lange, gewundene Fernstrassen; alle unterbrochen wie Perlenketten. G = die Kerne der Orte.
  // B = Viertel (wo dichter gebaut ist). A = Koernung: einzelne kleine Lichter.
  // Kein Wabennetz aus geschlossenen Maschen: das saehe aus wie gesprungener Lack.
  // Aus der Ferne mittelt sich das Muster von selbst heraus.
  const FS_NETZ = K.GLSL.kopf + K.GLSL.rauschen + GLSL_ZELLEN + GLSL_WEGE + `
void main() {
  float texel = dFdx(v_uv.x);
  // verbogen, im Grossen und im Kleinen: keine Strasse ist schnurgerade
  vec2 p = v_uv + (vec2(wertP(v_uv * 5.0, 5.0), wertP(v_uv * 5.0 + 2.5, 5.0)) - 0.5) * 0.05
                + (vec2(wertP(v_uv * 17.0, 17.0), wertP(v_uv * 17.0 + 6.5, 17.0)) - 0.5) * 0.012;
  float perlen = 0.3 + 0.7 * smoothstep(0.3, 0.7, wertP(p * 110.0, 110.0));
  // Orte in zwei Groessen (x = Zellen je Kachel, y = Versatz, z = Gewicht): der Kern, und die
  // Strassen, die von ihm ausgehen -- je groesser der Ort, desto weiter reichen sie
  vec3 arten[2] = vec3[2](vec3(5.0, 0.0, 1.0), vec3(13.0, 0.37, 0.6));
  float strassen = 0.0, kerne = 0.0;
  for (int i = 0; i < 2 * u_eins; i++) {
    vec3 a = arten[i];
    vec3 z = naechster((p + a.y) * a.x, a.x);
    float r = length(z.xy);
    float gr = 0.3 + 0.7 * z.z;
    kerne += exp(-r * r / (0.02 * gr * gr)) * (0.2 + 0.8 * z.z * z.z) * a.z;
    float anzahl = 3.0 + floor(z.z * 4.99);
    float winkel = atan(z.y, z.x) / 6.2831853 + z.z * 7.0;
    float neben = abs(fract(winkel * anzahl) - 0.5) * 2.0 * (3.14159265 / anzahl) * r;   // Abstand zur naechsten Strasse, in Zellen
    float breite = 1.2 * a.x * texel;
    strassen = max(strassen, (1.0 - smoothstep(breite * 0.4, breite * 1.5, neben)) * exp(-r * 2.0 / gr) * a.z);
  }
  // Fernstrassen: zwei Scharen, die sich kreuzen
  float fern = max(linie(wertP(p * 4.0 + 0.7, 4.0) * 0.65 + wertP(p * 9.0 + 3.1, 9.0) * 0.35 - 0.5),
                   linie(wertP(p * 6.0 + 5.3, 6.0) * 0.6 + wertP(p * 11.0 + 1.7, 11.0) * 0.4 - 0.5));
  float viertel = smoothstep(0.3, 0.7, wertP(p * 7.0 + 0.4, 7.0) * 0.6 + wertP(p * 16.0, 16.0) * 0.4);
  // Koernung: kleine Lichter, wenige helle unter vielen schwachen (jedes gut drei Texel gross)
  float raster = floor(0.27 / texel);
  vec3 zk = zellen(v_uv * raster, raster);
  float korn = (1.0 - smoothstep(0.0, 0.55, zk.x)) * zk.z * zk.z * zk.z;
  o = vec4(max(strassen, 0.7 * fern) * perlen, clamp(kerne, 0.0, 1.0), viertel, korn);
}`;

  // ---- Shader: das Strassennetz backen ----
  // Fuer das letzte Stueck des Anflugs, wenn ein Bildpunkt nur noch wenige hundert Meter misst: dann
  // zeigt eine Nachtaufnahme keine weichen Flecken mehr, sondern Strassenzuege und einzelne Lampen.
  // R = die Hauptstrassen der Orte, G = Landstrassen: beides duenne, lange, gewundene Linien, die sich
  // kreuzen -- als Perlenketten (Lampen, keine Leuchtroehren). Kein Raster aus kurzen Stuecken: das
  // saehe aus der Hoehe aus wie Schriftzeichen. B = ein Zufallswert je Viertel (welche Lampen dort
  // haengen). A = Koernung: dicht gesaete kleine Lichter, wenige helle unter vielen schwachen.
  // Nahtlos wiederholbar; wo davon etwas zu sehen ist, entscheidet die Karte der Lichter.
  const FS_GEWEBE = K.GLSL.kopf + K.GLSL.rauschen + GLSL_ZELLEN + GLSL_WEGE + `
void main() {
  float texel = dFdx(v_uv.x);
  vec2 p = v_uv;
  // (drei Scharen sanft geschwungener Linien -- eng gewundene saehen aus wie Kringel)
  float orts = max(max(linie(wertP(p * 5.0 + 0.3, 5.0) * 0.7 + wertP(p * 13.0 + 4.1, 13.0) * 0.3 - 0.5),
                       linie(wertP(p * 7.0 + 7.7, 7.0) * 0.7 + wertP(p * 17.0 + 2.9, 17.0) * 0.3 - 0.5)),
                   linie(wertP(p * 6.0 + 3.9, 6.0) * 0.7 + wertP(p * 15.0 + 8.3, 15.0) * 0.3 - 0.5));
  float fern = max(linie(wertP(p * 3.0 + 0.7, 3.0) * 0.65 + wertP(p * 7.0 + 3.1, 7.0) * 0.35 - 0.5),
                   linie(wertP(p * 5.0 + 5.3, 5.0) * 0.6 + wertP(p * 9.0 + 1.7, 9.0) * 0.4 - 0.5));
  float perlen = 0.35 + 0.65 * smoothstep(0.25, 0.75, wertP(p * 170.0, 170.0));
  float viertel = naechster(p * 26.0, 26.0).z;
  // Koernung: in jeder Zelle (gut zwei Texel) ein Licht, die meisten schwach
  float raster = floor(0.45 / texel);
  vec3 zk = zellen(p * raster, raster);
  float korn = (1.0 - smoothstep(0.0, 0.5, zk.x)) * zk.z * zk.z * zk.z;
  o = vec4(orts * perlen, fern * perlen, viertel, korn);
}`;

  // ---- Shader: Karten umrechnen (einmal je Bild, gleich nach dem Laden) ----
  // Die Nachtbilder zeigen gelbe Lichter auf dunkelblauem Grund. Gebraucht wird beides getrennt:
  // R = das Licht (ohne den blauen Grund), G = der Grund (Land, Schnee; Meer ist schwarz).
  // Das Licht steht quadriert darin: so mitteln die verkleinerten Stufen der Karte eher die
  // Helligkeit als den Bildwert, und eine Stadt, die aus der Ferne kleiner ist als ein Bildpunkt,
  // verschwindet nicht. Zwei Kanaele statt vier sparen ausserdem die Haelfte des Speichers.
  // Fuer die Karten des Anflugs (u_fein = 1) zaehlen auch Gruen und Blau: Rot allein ist in den
  // Aufnahmen schon am Stadtrand voll ausgesteuert, erst die anderen Farben sagen, wo der Kern
  // liegt -- sonst wuerde aus jeder grossen Stadt eine gleichmaessig helle Flaeche.
  const FS_NACHT = K.GLSL.kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild;
uniform float u_fein;
void main() {
  vec3 c = texture(u_bild, v_uv).rgb;
  float grob = clamp((c.r - 0.5 * c.b) * 1.5, 0.0, 1.0);
  float warm = smoothstep(0.0, 0.15, c.r - 0.75 * c.b);
  float fein = warm * clamp((0.45 * c.r + 0.40 * c.g + 0.15 * c.b - 0.03) / 0.97, 0.0, 1.0);
  float licht = mix(grob, fein, u_fein);
  float grund = clamp((c.b - 0.62 * c.r - 0.10) * 3.0, 0.0, 1.0);
  o = vec4(licht * licht, grund, 0.0, 1.0);
}`;
  // Die Wolkenkarte braucht nur einen Kanal. Zu den Polen hin ruecken ihre Spalten auf der Kugel
  // zusammen, jede Wolke wird zum schmalen Keil, und um den Pol stuende ein Stern aus Strahlen.
  // Darum wird jede Zeile in der Breite geglaettet -- um so viel, wie sie auf der Kugel gestaucht
  // ist, jenseits von 68 Grad Breite deutlich mehr --, zum Pol hin auf ihr Mittel und zuletzt auf
  // eine gleichmaessige Decke.
  const FS_WOLKEN = K.GLSL.kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild;
void main() {
  float stauchung = 1.0 / max(cos((0.5 - v_uv.y) * 3.14159265), 0.004);
  float halb = min(0.5, ((stauchung - 1.0) * 0.6 + max(stauchung - 2.7, 0.0) * 6.0) / float(textureSize(u_bild, 0).x));
  float w = 0.0, gew = 0.0;
  for (int i = -16; i <= 16; i++) {
    float x = float(i) / 16.0, g = 1.0 - x * x;
    w += g * texture(u_bild, vec2(v_uv.x + x * halb, v_uv.y)).r;
    gew += g;
  }
  w /= gew;
  float pol = smoothstep(0.075, 0.02, min(v_uv.y, 1.0 - v_uv.y));
  if (pol > 0.0) {
    float m = 0.0;
    for (int i = 0; i < 32; i++) m += texture(u_bild, vec2((float(i) + 0.5) / 32.0, v_uv.y)).r;
    w = mix(w, m / 32.0, pol);
    // die letzten Grade: eine gleichmaessige Decke -- sonst stuenden um den Pol Ringe wie eine Zielscheibe
    w = mix(w, 0.5, smoothstep(0.06, 0.03, min(v_uv.y, 1.0 - v_uv.y)));
  }
  o = vec4(w, 0.0, 0.0, 1.0);
}`;

  // ---- Shader: die Erde ----
  const FS_ERDE = K.GLSL.kopf + K.GLSL.rauschen + K.GLSL.farbe + `
in vec2 v_uv; out vec4 o;
uniform vec2 u_mitte;        // Mitte der Erde im Zwischenbild (Bildpunkte, y von unten)
uniform float u_brenn;       // Brennweite in Bildpunkten des Zwischenbilds
uniform float u_D;           // Abstand der Kamera vom Erdmittelpunkt in Erdradien
uniform float u_rand;        // Radius des Erdrands im Bild (Bildpunkte)
uniform float u_sicht;       // Helligkeit der ganzen Erde (Ein- und Ausblenden)
uniform float u_deckung;     // wie weit sie verdeckt, was hinter ihr steht
uniform mat3 u_dreh;         // Blick -> Erde (Spalten: Osten, Norden, Lot auf die Bildmitte)
uniform vec3 u_sonne;        // Richtung zur Sonne im Blick (x rechts, y oben, z zum Betrachter)
uniform vec3 u_sonneW;       // dieselbe in Erdkoordinaten
uniform sampler2D u_tag, u_nacht, u_wolken, u_tagEu, u_nachtEu, u_nachtZiel, u_rausch, u_netz, u_gewebe;
uniform vec4 u_eu, u_zielBox;   // Ausschnitte: Laenge, Breite der Ecke, Spannen (Grad)
uniform vec3 u_gr;           // Breite der Weltkarte, der Europakarte, der Zielkarte in Texeln
uniform float u_euMix, u_zielMix, u_da;
uniform float u_drift;       // die Wolken ziehen (Anteil einer Umdrehung)
uniform float u_wolkenMix;   // die Wolken der Karte (1 = da)
uniform float u_dunst;       // wie dicht die Luft wirkt (1 = aus der Ferne)
uniform float u_nah;         // 0 = Fernsicht, 1 = Anflug: die Wolken stehen dann als Koerper im flachen Licht
uniform float u_klar;        // wie weit der Himmel ueber dem Ziel aufgeklart ist
uniform float u_mond;        // wie weit die Nachtseite im Licht von Mond und Himmel zu ahnen ist
uniform float u_funken;      // wie weit einzelne Lichtpunkte zu sehen sind
uniform float u_unscharf;    // Halbmesser der Unschaerfe, die gleich ueber das Bild gelegt wird (Bildpunkte)
uniform vec2 u_saum;         // Lufthuelle am Rand: Skalenhoehe ihres Scheins (Erdradien), Aufhellung zum Weiss (0..1)
uniform vec3 u_zielW, u_ost, u_nord;   // das Ziel auf der Erde, dort Osten und Norden
uniform vec2 u_sonneP;       // Richtung zur Sonne in der Karte um das Ziel
// Grenzen von Schleifen als Zahlen, die erst beim Zeichnen feststehen: so rollt der Uebersetzer der
// Grafikkarte die Schleifen nicht aus (das kostete beim Einrichten ueber eine Sekunde)
uniform int u_funkenStufen;  // Anzahl der Raster der Funken
uniform float u_teil;        // 1 = in voller Groesse gerechnet, 0.5 = in halber (siehe zeichne)
uniform float u_grobKachel;  // 1 = die gebackenen Muster sind nur halb so fein (Handy), sonst 0

const float PI = 3.14159265;
const float BOGEN = 57.29577951;
// Die Luft: Blau wird am staerksten gestreut (Rayleigh), der Dunst alle Farben gleich
const vec3 RAYLEIGH = vec3(0.18, 0.42, 1.0);
const float TAU_R = 0.15;
const float TAU_M = 0.012;
const vec3 OZON = vec3(0.004, 0.012, 0.001);
// Was vom Sonnenlicht auf seinem Weg durch die Luft verloren geht, gemessen an der Sonne im Zenit
// (dort ist ihr Licht weiss). Doppelt so stark angesetzt wie fuer reine Luft: Dunst und Staub
// roeten die tiefe Sonne zusaetzlich -- daher kommt das Gold des Abends.
const vec3 ROETUNG = (RAYLEIGH * TAU_R + TAU_M + OZON) * 2.0;
// Skalenhoehe der Luft in Erdradien. Echt waeren es 0,0013; so duenn bliebe im kleinen Bild
// nichts uebrig -- mit 0,004 faellt der Saum innerhalb von zwei Hundertsteln des Radius ab
const float HOEHE = 0.004;
const vec3 HIMMEL = vec3(0.54, 0.76, 1.0) * 0.62;
// dicht ueber dem Horizont ist die Luft heller und blasser (Dunst): der Fuss des Saums
const vec3 HIMMEL_RAND = vec3(0.80, 0.89, 1.0) * 0.72;
const float WOLKENHOEHE = 0.004;   // Hoehe der Wolken ueber dem Boden in Erdradien (ueberhoeht, damit ihre Schatten zu sehen sind)
const vec3 LICHT_TIEF = vec3(1.0, 0.46, 0.14);    // Natriumlampen, schwach
const vec3 LICHT_GOLD = vec3(1.0, 0.60, 0.25);
const vec3 LICHT_HELL = vec3(1.0, 0.74, 0.44);
const vec3 LICHT_WEISS = vec3(1.0, 0.87, 0.66);   // Kerne, die ueberstrahlen
const float FEIN = 5.0;      // so oft wiederholt sich das Rauschen der Wolken je Erdradius (grobe Lage; die feine 4,3-mal so oft)

const float NETZ1 = 16.0, NETZ2 = 41.0;   // das Gefuege der Lichter in zwei Groessen (eine Kachel sind rund 400 und 155 km)
const float GEWEBE1 = 44.0, GEWEBE2 = 29.0;   // das Strassennetz aus der Naehe, ebenso (rund 145 und 220 km)
// Lampen: Natriumdampf (tiefes Orange), warmes und neutrales Weiss, wenige kuehle
const vec3 LAMPE_NA = vec3(1.0, 0.50, 0.15), LAMPE_WARM = vec3(1.0, 0.70, 0.38), LAMPE_NEUTRAL = vec3(1.0, 0.87, 0.68), LAMPE_KUEHL = vec3(0.78, 0.89, 1.0);
// Ueber dem Ziel klart der Himmel auf (Ort in der Karte um das Ziel, etwas suedwestlich davon: dort
// kommt die Kamera herunter) -- sonst stuende zuletzt eine unscharfe Wolke der Karte ueber den Lichtern
const vec2 KLAR = vec2(-0.03, -0.035);

// Weg durch die Luft in Vielfachen des senkrechten Wegs: im Blick (am Rand 29) und zur Sonne (am Horizont 38)
float luftmasse(float mu) { return 1.0 / (max(mu, 0.0) + 0.034); }
float luftSonne(float ms) { return 1.0 / (max(ms, 0.0) + 0.026); }

// Das Licht der Sonne an einem Ort: ms = Kosinus des Sonnenstands zum Lot, h = Hoehe ueber dem
// Boden (Erdradien). Tief stehende Sonne scheint durch viel Luft: roeter und schwaecher. Unter
// dem Horizont liegt der Boden im Schatten der Erde, die Luft darueber noch eine Weile nicht.
vec3 sonnenlicht(float ms, float h) {
  float dichte = exp(-h / HOEHE);
  float weg = ms >= 0.0 ? luftSonne(ms) : 2.0 * luftSonne(0.0) * exp(min(ms * ms / (2.0 * HOEHE), 6.0)) - luftSonne(-ms);
  vec3 t = exp(-ROETUNG * (weg - 1.0) * dichte);
  // der Strahl, der den Boden gerade streift: darunter ist Schatten
  float frei = smoothstep(-0.0007, 0.0007, h + sign(ms) * 0.5 * ms * ms);
  return t * frei;
}
// Das Licht, das die Luft ueber einem Ort zur Kamera streut: vier Schichten uebereinander, jede
// mit ihrem eigenen Sonnenlicht -- so bleibt die hohe Luft noch blau, wenn der Boden schon im
// Schatten liegt. tau = Schwaechung entlang des Blicks; durch = was vom Boden noch durchkommt.
// (Dasselbe wie sonnenlicht() je Schicht, nur zusammengefasst: es wird fuer jeden Bildpunkt gerechnet.)
vec3 luftschein(float ms, vec3 tau, out vec3 durch) {
  // Anteile der Luft je Schicht, von oben: 0,123  0,264  0,318  0,295
  if (ms < -0.22) { durch = exp(-tau); return vec3(0.0); }   // tiefe Nacht: auch die hohe Luft liegt im Erdschatten
  vec3 d4 = exp(-tau * 0.123), d3 = exp(-tau * 0.264), d2 = exp(-tau * 0.318), d1 = exp(-tau * 0.295);
  vec3 d43 = d4 * d3, d432 = d43 * d2;
  durch = d432 * d1;
  float weg = ms >= 0.0 ? luftSonne(ms) : 2.0 * luftSonne(0.0) * exp(min(ms * ms / (2.0 * HOEHE), 6.0)) - luftSonne(-ms);
  // (die Luft selbst wird von der tiefen Sonne weniger geroetet als der Boden: was man von oben
  // sieht, ist vor allem die hohe, klare Luft -- sonst laege ueber der Lichtgrenze ein brauner Schleier)
  vec3 k = ROETUNG * (0.6 * (weg - 1.0));
  float schatten = sign(ms) * 0.5 * ms * ms;
  // Hoehen der Schichten: 3  1,4  0,6  0,15 Skalenhoehen (Dichte dort: 0,0498  0,2466  0,5488  0,8607)
  vec3 s = (1.0 - d4) * exp(-k * 0.0498) * smoothstep(-0.0007, 0.0007, 3.0 * HOEHE + schatten);
  s += (1.0 - d3) * d4 * exp(-k * 0.2466) * smoothstep(-0.0007, 0.0007, 1.4 * HOEHE + schatten);
  s += (1.0 - d2) * d43 * exp(-k * 0.5488) * smoothstep(-0.0007, 0.0007, 0.6 * HOEHE + schatten);
  s += (1.0 - d1) * d432 * exp(-k * 0.8607) * smoothstep(-0.0007, 0.0007, 0.15 * HOEHE + schatten);
  return s;
}
// weicher Rand eines Kartenausschnitts (breit: die feinere Karte soll nicht mit einer Kante enden)
float kante(vec2 uv) {
  vec2 k = smoothstep(0.0, 0.14, uv) * smoothstep(0.0, 0.14, 1.0 - uv);
  return k.x * k.y;
}
float mipStufe(vec2 dx, vec2 dy) { return 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-12)); }
// wie dicht eine Wolke ist (Deckkraft = 1 - exp(-Dicke)): duenne Schleier bleiben durchsichtig
float wolkenDicke(float w) { float x = max(w - 0.08, 0.0) / 0.92; return pow(x, 1.7) * 5.0; }
// Die Wolken an einem Ort. Aus der Ferne: die Karte der NASA, wie sie ist. Aus der Naehe ist sie zu
// grob (ein Bildpunkt der Karte sind 39 km) und saehe aus wie Watte, unscharf ueber scharfem Land.
// Dann sagt die Karte nur noch, WIE VIEL Wolke an einem Ort steht; die Form kommt aus gebackenem
// Rauschen: was ueber einer Schwelle liegt, ist Wolke -- mit festem Rand, in Ballen und Zeilen,
// dazwischen Luecken. Die Schwelle ist so gelegt, dass im Mittel so viel Himmel bedeckt bleibt wie
// aus der Ferne. Liefert die Dicke (x) und wie sehr die Flanke zur Sonne zeigt (y).
// uvw = Ort in der Wolkenkarte, q = Ort in der Karte um das Ziel, lod = wie stark die Karte
// vergroessert ist (negativ = vergroessert), vers = Schritt zur Sonne
vec2 wolkenFeld(vec2 uvw, vec2 dx, vec2 dy, vec2 q, vec2 dqx, vec2 dqy, float lod, vec2 vers, vec2 sonneP, bool grob) {
  // (vergroessert wird die Karte eine knappe Stufe groeber abgelesen: sonst zeichnen sich ihre
  // Bildpunkte als eckige Umrisse in den Raendern der Wolken ab)
  float groeber = clamp(-lod, 0.0, 1.0) * 0.9;
  float f = groeber > 0.0 ? textureLod(u_wolken, uvw, groeber).r : textureGrad(u_wolken, uvw, dx, dy).r;
  // die Flanke der grossen Formen (eine zweite Ablesung der Karte ein Stueck zur Sonne hin); an den
  // Polen nicht: dort laufen die Richtungen der Karte zusammen, und es bliebe ein dunkler Kniff
  float hang = 0.0;
  if (grob) {
    float f2 = groeber > 0.0 ? textureLod(u_wolken, uvw + vers, groeber).r : textureGrad(u_wolken, uvw + vers, dx, dy).r;
    hang = (f - f2) * 1.1 * smoothstep(0.49, 0.45, abs(uvw.y - 0.5));
  }
  float dicke = wolkenDicke(f);
  // (ueber den Polen nur schwach: dort ist die Karte geglaettet, und aus der gleichmaessigen Decke
  // wuerde ein Wabenmuster)
  float fein = smoothstep(0.8, -1.2, lod) * mix(0.3, 1.0, smoothstep(0.47, 0.38, abs(uvw.y - 0.5)));
  if (fein > 0.0) {
    // Zwei Lagen in verschiedener Groesse. Die feine wird von der groben verschoben (ihre Ballen
    // werden gezerrt, keiner gleicht dem anderen) und zaehlt erst, wenn ihre Ballen im Bild gross
    // genug sind -- sonst stuenden ueberall Tupfen von wenigen Bildpunkten. Wo grosse und wo kleine
    // Formen stehen, wechselt von Gegend zu Gegend (r1.a): ein einziges Korn saehe aus wie Putz.
    vec4 r1 = textureGrad(u_rausch, q * FEIN, dqx * FEIN, dqy * FEIN);
    vec4 r2 = textureGrad(u_rausch, q.yx * (FEIN * 4.3) + 0.37 + (r1.gb - 0.5) * 0.8, dqy.yx * (FEIN * 4.3), dqx.yx * (FEIN * 4.3));
    float klein = smoothstep(5.0, 14.0, 0.0078 / max(length(dqx), length(dqy))) * (0.25 + 0.75 * smoothstep(0.62, 0.38, r1.a));
    float n = mix(r1.r, r1.r * 0.45 + r2.r * 0.55, klein);
    float decke = 1.0 - exp(-dicke);
    float schwelle = 0.86 - 0.66 * decke;
    // (der Rand weich: dort ist die Wolke duenn und laesst den Boden durchscheinen; und wo die Karte
    // kaum Wolken zeigt, wird keine erfunden)
    float ballen = smoothstep(schwelle - 0.12, schwelle + 0.16, n) * smoothstep(0.03, 0.2, decke);
    // Eine dichte Decke ist von oben glatt: dort keine Ballen, nur eine langsam wechselnde Dicke.
    // Ballen und Luecken stehen an den Raendern der Wolkenfelder und wo die Bewoelkung duenn ist;
    // darunter bleibt ein Rest des weichen Schleiers der Karte (hohe duenne Wolken ohne feste Raender).
    float dicht = smoothstep(0.5, 0.82, decke);
    float zellig = ballen * (0.12 + 2.6 * f + 7.0 * max(n - schwelle, 0.0)) + 0.3 * dicke;
    dicke = mix(dicke, mix(zellig, dicke * (0.8 + 0.6 * r1.a), dicht), fein);
    // die Flanken: vor allem die grossen Ballen; auf der dichten Decke nur ein Hauch (aus dieser
    // Hoehe ist eine Wolke fast flach; erst die tiefe Sonne zeigt ihr Relief)
    float rel = -dot((r1.gb - 0.5) * 0.9 + (r2.bg - 0.5) * (0.7 * klein), sonneP) * 1.8;
    hang = mix(hang, 0.5 * hang + rel * (1.0 - 0.8 * dicht) + (r1.a - 0.5) * 0.3 * dicht, fein);
  }
  return vec2(dicke, hang);
}

// Farbe einer Wolke im Licht: ms = Sonnenstand am Ort, hang = wie sehr ihre Flanke zur Sonne zeigt
vec3 wolkenLicht(float ms, float hang) {
  // Die Farbe des Lichts auf den Wolken: am Tag weiss, zur Lichtgrenze hin ueber Gold und Pfirsich
  // nach Rosa. Gerechnet (Licht mal Schwaechung in der Luft) kaeme am Ende ein dunkles Rostrot
  // heraus -- ein Braun, das Aufnahmen aus dem All nicht zeigen: dort bleiben die Wolken an der
  // Lichtgrenze hell und werden nur waermer, denn sie ragen ueber den Dunst und halten der flachen
  // Sonne ihre Flanken hin. Darum steht hier die Farbfolge selbst, bei gehaltener Helligkeit.
  float gold = smoothstep(0.36, 0.08, ms), rosa = smoothstep(0.08, -0.04, ms);
  vec3 ton = mix(mix(vec3(1.0, 0.985, 0.96), vec3(1.0, 0.73, 0.44), gold), vec3(1.0, 0.50, 0.40), rosa);
  float lam = 1.10 * pow(max(ms + 0.02, 0.0), 0.65);
  // ... bis die Sonne zwei, drei Grad unter dem Horizont steht; dann faellt das Licht rasch ab
  float licht = max(lam, mix(0.30, 0.52, u_nah) * smoothstep(-0.085, 0.03, ms));
  // Danach bleibt das Blaugrau der Daemmerung (die hohe Luft leuchtet noch), dann nichts mehr
  vec3 himmel = vec3(0.16, 0.23, 0.38) * 0.30 * smoothstep(-0.14, 0.3, ms)
    + vec3(0.10, 0.14, 0.24) * 0.14 * smoothstep(-0.2, -0.07, ms) * (1.0 - smoothstep(-0.04, 0.06, ms));
  // Das Relief zeigt sich im flachen Licht; unter hoher Sonne ist eine Wolke von oben fast flach,
  // und ihre Kaemme duerfen nicht funkeln
  float tief = 1.0 - smoothstep(0.12, 0.45, ms);
  float relief = clamp(1.0 + hang, mix(0.4, mix(0.55, 0.26, tief), u_nah), mix(1.35, mix(1.12, 1.55, tief), u_nah));
  // bei Nacht bleibt ein Hauch: Mond und Himmel -- sonst waere die Nachtseite ein Loch im Bild
  return 0.86 * (ton * licht * relief + himmel) + vec3(0.0066, 0.0090, 0.0150) * u_mond;
}

// Funken: einzelne Lichtpunkte an festen Orten der Karte. Mehrere Raster uebereinander, jedes halb
// so weit wie das vorige: die groben bleiben beim Naeherkommen lange stehen, feinere kommen dazu -- so
// hat das Bild in jeder Naehe scharfe Punkte, auch wo die Aufnahme laengst unscharf waere.
// Wird das Objektiv unscharf gestellt (fleck > 0, Halbmesser in Bildpunkten), wachsen die Punkte
// der groben Raster zu weichen Lichtflecken; die der feinen (zu eng dafuer) verlieren sich. Die
// Unschaerfe des Kerns macht aus den Flecken dann Lichtscheiben -- aus Punkten machte sie nur
// das Muster, mit dem sie das Bild abtastet.
// Farbe einer Lampe: waerme 0 = Natriumdampf, 0.5 = warmes Weiss, 1 = neutrales Weiss, darueber kuehl
vec3 lampenton(float waerme) {
  vec3 warm = mix(mix(LAMPE_NA, LAMPE_WARM, smoothstep(0.0, 0.5, waerme)), LAMPE_NEUTRAL, smoothstep(0.5, 1.0, waerme));
  return mix(warm, LAMPE_KUEHL, smoothstep(1.0, 1.25, waerme));
}
// Ein Funke: zelle = seine Zelle im Raster j, ort = der Bildpunkt in Zellen, pxZ = Bildpunkte je Zelle,
// waerme = Lampenfarbe der Gegend, kraft = Helligkeit dieses Rasters
vec3 funke(vec2 zelle, vec2 ort, float j, float pxZ, float dichte, float fleck, float alsFleck, float waerme, float kraft, float steil) {
  vec3 h = hash33(vec3(zelle, j * 7.0 + 3.0));
  if (h.z > dichte) return vec3(0.0);        // dichte = Anteil der besetzten Zellen
  float da = min((dichte - h.z) * 25.0, 1.0); // ... am Rand weich, damit kein Funke aufspringt
  float d = length((zelle + h.xy - ort) * pxZ);
  // Viele schwache, wenige sehr helle (bis zum Zwanzigfachen): die tragen das Licht der Stadt und
  // strahlen ueber. Die hellsten sind die, die schon bei wenig Licht da sind.
  // (max: manche Grafikkarten teilen ungenau, und aus einer Winzigkeit unter null machte pow() einen ungueltigen Wert)
  float hell = 0.45 * kraft * exp(3.1 * pow(max(1.0 - h.z / max(dichte, 1e-3), 0.0), steil));
  // jede Lampe hat ihre Farbe: die meisten wie ihr Viertel, manche anders, wenige kuehl
  float art = fract(h.x * 57.0 + h.y * 131.0);
  vec3 ton = art > 0.94 ? LAMPE_KUEHL : lampenton(clamp(waerme + (art - 0.45) * 0.7, 0.0, 1.0));
  float dr = d / max(fleck, 1.0);
  // ein heller Punkt ist auf der Aufnahme auch etwas groesser
  float punkt = exp(-d * d / (1.1 + 0.2 * hell));
  return ton * (hell * da) * mix(punkt, 0.5 * exp(-dr * dr * dr * dr) / (1.0 + 0.05 * fleck), alsFleck);
}
// pxJe = Bildpunkte je Einheit der Karte; kerne = 1: die groben Raster leuchten staerker als die
// feinen -- wenige helle Lichter, die jeden Ort tragen, unter vielen schwachen
vec3 funken(vec2 P, float pxJe, float dichte, float fleck, float waerme, float kerne) {
  const float ZELLE = 6.0;         // Zellengroesse des feinsten Rasters in Bildpunkten
  const float GROBSTES = 7.0;
  float stufe = log2(pxJe / ZELLE);
  float j1 = floor(stufe), bruch = fract(stufe), ein = smoothstep(0.0, 1.0, bruch);
  float alsFleck = smoothstep(1.0, 2.5, fleck);
  // Raster, die fuer die Flecken zu eng sind, tragen nichts bei: gleich beim ersten beginnen, das weit genug ist
  float k0 = max(0.0, floor(log2(max(1.19 * fleck, 1e-3) / (ZELLE * exp2(bruch)))) + 1.0);
  float letztes = float(u_funkenStufen - 1);
  vec3 summe = vec3(0.0);
  for (int n = 0; n < u_funkenStufen; n++) {
    float k = k0 + float(n);
    float j = j1 - k;
    if (k > letztes || j < GROBSTES) break;
    float zellen = exp2(j);
    float pxZ = pxJe / zellen;
    // das feinste Raster kommt beim Naeherkommen hervor, das groebste verliert sich dafuer
    float gew = (k == 0.0 ? ein : 1.0) * clamp(letztes + 1.0 - k - bruch, 0.0, 1.0);
    // ein Fleck muss in zwei Drittel einer Zelle passen; Raster, die dafuer zu eng sind, verlieren sich
    if (alsFleck > 0.0) gew *= mix(1.0, smoothstep(0.82, 1.0, 0.69 * pxZ / fleck), alsFleck);
    if (gew <= 0.0) continue;
    vec2 q = P * zellen;
    // (stetig im Zoom: jedes Licht wird heller, waehrend es vom feinen zum groben Raster wird)
    float kraft = 1.0 + kerne * (k + bruch - 1.5) * 0.45;
    float steil = 5.0 - 1.5 * kerne;   // aus der Naehe mehr helle Lichter unter den schwachen
    // Punkte und kleine Flecken: die vier naechsten Zellen genuegen. Grosse Flecken: neun Zellen ringsum.
    int breit = 3.0 * fleck > pxZ ? 3 : 2;
    vec2 basis = breit == 3 ? floor(q) - 1.0 : floor(q - 0.5);
    for (int y = 0; y < breit; y++) for (int x = 0; x < breit; x++) summe += gew * funke(basis + vec2(float(x), float(y)), q, j, pxZ, dichte, fleck, alsFleck, waerme, kraft, steil);
  }
  return summe;
}

void main() {
  vec2 pix = gl_FragCoord.xy - u_mitte;
  vec3 dir = normalize(vec3(pix / u_brenn, -1.0));
  float b2 = u_D * u_D * dot(dir.xy, dir.xy);   // Quadrat des kleinsten Abstands des Strahls vom Mittelpunkt
  float b = sqrt(b2);
  float mu = sqrt(max(1.0 - b2, 0.0));          // Kosinus zwischen Blick und Lot am getroffenen Ort
  float tca = -u_D * dir.z;
  vec3 n = vec3(0.0, 0.0, u_D) + (tca - mu) * dir;
  if (b > 1.0) n /= b;
  vec3 v = -dir;
  // Abdeckung der Kugel in diesem Bildpunkt (weicher Rand)
  float deckung = clamp(u_rand - length(pix) + 0.5, 0.0, 1.0);

  // Ort auf der Erde und wie schnell er sich von Bildpunkt zu Bildpunkt aendert (fuer die
  // Schaerfe der Karten; aus dem Ort selbst gerechnet, damit es an der Datumsgrenze keine Naht gibt)
  vec3 w = u_dreh * n;
  // (u_teil: wird in halber Groesse gerechnet, zaehlt trotzdem der Schritt eines vollen Bildpunkts --
  // so bleiben Schaerfe der Karten und Groesse der Lichter dieselben)
  vec3 wx = dFdx(w) * u_teil, wy = dFdy(w) * u_teil;
  float q2 = max(dot(w.xy, w.xy), 1e-5);
  float cosB = sqrt(q2);
  vec2 gLon = vec2(w.x * wx.y - w.y * wx.x, w.x * wy.y - w.y * wy.x) / q2;
  vec2 gLat = vec2(wx.z, wy.z) / cosB;
  float lon = atan(w.y, w.x), lat = asin(clamp(w.z, -1.0, 1.0));
  vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
  vec2 dux = vec2(gLon.x / (2.0 * PI), -gLat.x / PI), duy = vec2(gLon.y / (2.0 * PI), -gLat.y / PI);
  // Karte um das Ziel (winkeltreu, vom Gegenpunkt aus gesehen): fuer Rauschen und Funken
  vec2 P = vec2(dot(w, u_ost), dot(w, u_nord)) * 2.0 / max(1.0 + dot(w, u_zielW), 0.02);
  vec2 dPx = dFdx(P) * u_teil, dPy = dFdy(P) * u_teil;
  vec2 sonneP = normalize(u_sonneP + 1e-5);

  vec3 farbe = vec3(0.0);
  float alpha = 0.0;
  float ms = dot(n, u_sonne);
  float cosT = dot(u_sonne, dir);                       // Streuwinkel: 1 = Blick zur Sonne
  float phaseR = 0.75 * (1.0 + cosT * cosT);
  vec3 ausl = (RAYLEIGH * TAU_R + TAU_M) * u_dunst;

  if (deckung > 0.0) {
    // ---- Karten ----
    float lonG = lon * BOGEN, latG = lat * BOGEN;
    vec2 euv = vec2((lonG - u_eu.x) / u_eu.z, 1.0 - (latG - u_eu.y) / u_eu.w);
    vec2 deux = vec2(gLon.x * BOGEN / u_eu.z, -gLat.x * BOGEN / u_eu.w), deuy = vec2(gLon.y * BOGEN / u_eu.z, -gLat.y * BOGEN / u_eu.w);
    float euDrin = kante(euv) * u_euMix;
    vec2 zuv = vec2((lonG - u_zielBox.x) / u_zielBox.z, 1.0 - (latG - u_zielBox.y) / u_zielBox.w);
    vec2 dzux = vec2(gLon.x * BOGEN / u_zielBox.z, -gLat.x * BOGEN / u_zielBox.w), dzuy = vec2(gLon.y * BOGEN / u_zielBox.z, -gLat.y * BOGEN / u_zielBox.w);
    float zielDrin = kante(zuv) * u_zielMix;
    // Am Pol laeuft die oberste Zeile der Karten sternfoermig zusammen: die letzten Grade auf das
    // Mittel ueber alle Laengen ueberblenden
    float pol = smoothstep(0.988, 0.998, abs(w.z));

    float nachtAnteil = 1.0 - smoothstep(-0.09, 0.01, ms);
    float tagAnteil = smoothstep(-0.22, -0.12, ms);

    // ---- Wolken: wo sie stehen ----
    // Versatz zur Sonne hin: dort steht die Wolke, die hier ihren Schatten wirft
    vec3 tS = u_sonneW - w * dot(w, u_sonneW);
    vec2 zurSonne = vec2(dot(tS, vec3(-w.y, w.x, 0.0)) / q2, dot(tS, vec3(-w.z * w.x, -w.z * w.y, q2)) / cosB);
    float weit = WOLKENHOEHE / max(ms, 0.07) + 0.0012;
    vec2 vers = vec2(zurSonne.x / (2.0 * PI), -zurSonne.y / PI) * weit;
    // wie stark die Wolkenkarte hier vergroessert ist (sie ist halb so breit wie die Weltkarte)
    float lodW = log2(u_gr.x * 0.5 / (2.0 * PI) * max(length(dPx), length(dPy)));
    vec2 uvW = vec2(uv.x - u_drift, uv.y);
    vec2 feld = vec2(0.0);
    float wolkeS = 0.0;
    if (u_wolkenMix > 0.0) {
      feld = wolkenFeld(uvW, dux, duy, P, dPx, dPy, lodW, vers, sonneP, true);
      // ueber dem Ziel klart es auf
      float klar = u_klar * exp(-dot(P - KLAR, P - KLAR) / 0.004);
      feld.x *= 1.0 - klar;
      // der Schatten auf dem Boden: die Wolken ein Stueck weiter zur Sonne hin
      wolkeS = wolkenFeld(uvW + vers, dux, duy, P + sonneP * weit, dPx, dPy, lodW, vec2(0.0), sonneP, false).x * (1.0 - klar);
      wolkeS = (1.0 - exp(-wolkeS)) * u_da * u_wolkenMix;
    }


    // ---- Boden ----
    vec3 boden = vec3(0.0);
    if (tagAnteil > 0.0) {
      vec3 tag = vec3(0.0);
      if (euDrin < 1.0) {
        tag = textureGrad(u_tag, uv, dux, duy).rgb;
        if (pol > 0.0) {
          vec3 m = vec3(0.0);
          for (int i = 0; i < 8; i++) m += textureLod(u_tag, vec2((float(i) + 0.5) / 8.0, uv.y), 4.0).rgb;
          tag = mix(tag, m / 8.0, pol);
        }
      }
      if (euDrin > 0.0) tag = mix(tag, textureGrad(u_tagEu, euv, deux, deuy).rgb * 1.2, euDrin);
      // Wasser erkennt man an der Farbe. Der Uebergang ist weich: sonst stuende der Glanz der Sonne
      // wie ausgestanzt in jedem Binnenmeer
      float wasser = 1.0 - smoothstep(0.0, 0.035, max(tag.r, tag.g) - 0.45 * tag.b);
      // etwas dunkler und blasser als die Karte: so sieht die Erde auf Fotos aus
      float grau = helligkeit(tag);
      vec3 alb = mix(vec3(grau), tag, 0.86) * 0.90;
      alb += wasser * vec3(0.004, 0.011, 0.028);
      alb = mix(vec3(0.012, 0.016, 0.026), alb, u_da);
      vec3 sonneB = sonnenlicht(ms, 0.0) * 1.10;
      vec3 himmelB = vec3(0.10, 0.17, 0.32) * 0.35 * smoothstep(-0.14, 0.3, ms);
      float schatten = 1.0 - 0.62 * wolkeS;
      boden = alb * (sonneB * max(ms, 0.0) * schatten + himmelB);
      // Glanz der Sonne auf dem Wasser: breit und weich (raue See)
      vec3 hv = normalize(u_sonne + v);
      float nh = max(dot(n, hv), 0.0);
      const float RAUH2 = 0.055;
      float dd = nh * nh * (RAUH2 - 1.0) + 1.0;
      float verteilung = RAUH2 / (PI * dd * dd);
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(hv, v), 0.0), 5.0);
      float glanz = fres * verteilung / (4.0 * max(mu, 0.12)) * 2.2 * wasser * step(0.0, ms);
      if (glanz > 0.0005) {
        // der Wind raut die See nicht ueberall gleich auf: der Glanz ist fleckig, keine glatte Flaeche
        glanz *= 0.45 + 1.1 * textureGrad(u_rausch, P * 2.3 + 0.13, dPx * 2.3, dPy * 2.3).a;
        boden += sonneB * glanz * schatten * u_da;
      }
    }
    if (nachtAnteil > 0.0) {
      // Wird das Bild gleich unscharf gestellt, muessen feine helle Stellen vorher weich sein: die
      // Unschaerfe tastet nur wenige Stellen ab und machte aus jedem scharfen Punkt ein Punktmuster
      float weich = 1.0 + 0.3 * u_unscharf;
      // Flach gesehen (am Erdrand) liest die Grafikkarte die Karten in der einen Richtung scharf und
      // in der anderen gemittelt: aus jeder Stadt wuerde ein duenner Strich. Dort lieber rundum gemittelt.
      float flach = smoothstep(0.45, 0.2, mu);
      // wie fein das Bild hier ist: 0 = ein Bildpunkt sind hoechstens 2,7 km (Anflug), 1 = ueber 7 km (Fernsicht)
      float feinheit = log2(max(length(dPx), length(dPy)) * 2360.0);
      float fern = smoothstep(0.0, 1.5, feinheit);
      // ... und ganz aus der Naehe (unter einem Kilometer je Bildpunkt, ganz ab 450 m): 1. Dort werden
      // die Lichter nicht mehr aus der Karte abgemalt, sondern einzeln gesetzt (siehe unten).
      // (mit den groeberen Mustern des Handys schon bei doppelt so grossen Bildpunkten: dort sind sie dann scharf)
      float nahe = smoothstep(-1.2 + u_grobKachel, -2.5 + u_grobKachel, feinheit);
      // Wird das Bild unscharf gestellt (die Lichtpunkte werden zu Lichtflecken, siehe funken), gilt
      // nach und nach wieder das weiche Bild der Karte: Linien und Koerner ergaeben unter der Unschaerfe
      // nur einen hellen Brei, und die Lichtscheiben vor dem Schnitt sollen bleiben, wie sie abgestimmt
      // sind. Die Punkte wechseln gleich, wenn sie zu Flecken werden (nahP); das uebrige Licht langsam,
      // waehrend die Unschaerfe waechst (nahS) -- so sieht niemand zwei Bilder ineinander uebergehen.
      float alsFleck = smoothstep(1.0, 2.5, 0.75 * u_unscharf);
      float nahS = nahe * (1.0 - smoothstep(2.0, 12.0, 0.75 * u_unscharf)), nahP = nahe * (1.0 - alsFleck);
      // qu = Licht der Karte (quadriert abgelegt), grob = dasselbe ueber die Umgebung gemittelt
      // (wie gross die Stadt ist), grund = Land und Schnee
      float qu = 0.0, grob = 0.0, grund = 0.0;
      float platt = 1.0;   // wie weit eine ausgesteuerte Stelle der Karte als Ganzes ueberstrahlen darf
      if (euDrin < 1.0) {
        float lod = mipStufe(dux * u_gr.x, duy * u_gr.x);
        grob = textureLod(u_nacht, uv, max(lod, 0.5)).r * (1.0 - pol);
        qu = mix(textureGrad(u_nacht, uv, dux * weich, duy * weich).r * (1.0 - pol), grob, flach);
        // Stark vergroessert (ausserhalb Europas gibt es nur diese grobe Karte) waere eine Grossstadt
        // eine glatte, satte Flaeche: dort gedeckelt und in einzelne Lichter aufgeloest
        float vergr = max(smoothstep(0.2, -1.3, lod), u_nah) * (1.0 - euDrin);
        if (vergr > 0.0) qu = mix(qu, min(qu, 0.3) * (0.25 + 7.0 * textureGrad(u_netz, P * 2.6, dPx * 2.6, dPy * 2.6).a), vergr);
        // das Land bei Nacht, im Licht von Mond und Himmel: aus der Tagkarte, weit gemittelt
        if (u_mond > 0.0) {
          vec3 tg = textureGrad(u_tag, uv, dux * 3.0, duy * 3.0).rgb;
          grund = smoothstep(0.0, 0.035, max(tg.r, tg.g) - 0.45 * tg.b) * (0.09 + 0.42 * helligkeit(tg)) * (1.0 - pol);
        }
      }
      if (euDrin > 0.0 && zielDrin < 1.0) {
        float lodE = mipStufe(deux * u_gr.y, deuy * u_gr.y);
        float a = textureGrad(u_nachtEu, euv, deux * weich, deuy * weich).r;
        // (ist die Europakarte stark vergroessert -- am Rand des Bildes, neben der feineren Karte des
        // Ziels --, waere eine ausgesteuerte Grossstadt eine grosse weisse Flaeche: dort gedaempft)
        platt = mix(1.0, clamp(1.0 + 0.6 * (lodE + 0.5), 0.15, 1.0), euDrin * (1.0 - zielDrin));
        // (und ueber vierfach vergroessert -- auf dem hohen Schirm des Handys reicht das Bild bis in
        // die Poebene -- insgesamt zurueckgenommen: was die Karte dort zeigt, ist nur noch ein Schein;
        // ganz aus der Naehe nicht mehr: dort gibt die Karte nur noch vor, wo Lichter stehen)
        a *= mix(mix(0.6, 1.0, clamp(1.0 + 0.6 * (lodE + 1.5), 0.0, 1.0)), 1.0, nahS);
        if (flach > 0.0) a = mix(a, textureLod(u_nachtEu, euv, lodE).r, flach);
        vec2 gr = textureLod(u_nachtEu, euv, max(lodE, 3.2)).rg;
        qu = mix(qu, a, euDrin); grob = mix(grob, gr.r, euDrin); grund = mix(grund, gr.g, euDrin);
      }
      if (zielDrin > 0.0) {
        float lodZ = mipStufe(dzux * u_gr.z, dzuy * u_gr.z);
        // Die Karte des Ziels ist aus groben Messpunkten hochgerechnet (Kacheln von gut vier Texeln):
        // scharf abgelesen stuende aus der Naehe ein Mosaik aus Quadraten im Bild. Darum nie feiner
        // als diese Kacheln, und aus vier Ablesungen ringsum gemittelt: so wird aus jedem Messpunkt
        // ein runder, weicher Lichtfleck, wie ihn eine Aufnahme zeigt (eine Ablesung allein ergaebe
        // nach der steilen Kurve der Lichter wieder Quadrate). Was feiner ist -- einzelne Lichter --,
        // kommt aus dem Gefuege und den Funken dazu.
        float lodK = log2(u_gr.z) - 9.0;
        float lodA = max(lodZ + log2(weich), lodK);
        vec2 hz = vec2(0.55 * exp2(lodA) / u_gr.z) * smoothstep(lodK + 1.5, lodK, lodZ);
        // Die Messpunkte liegen in einem Raster; aus der Naehe saehe man es als Reihen gleich grosser
        // Flecken. Darum wird der Ort der Ablesung verschoben, von Stelle zu Stelle anders: meist um
        // einen halben Messpunkt, hoechstens um gut einen (ein Dorf liegt dann einen halben bis
        // ganzen Kilometer daneben, mehr nicht).
        // (zweimal, grob und fein: das Grobe verrueckt die Flecken, das Feine nimmt ihnen die Ecken)
        vec2 zv = zuv + ((textureGrad(u_rausch, P * 60.0, dPx * 60.0, dPy * 60.0).gb - 0.5) * 0.004
          + (textureGrad(u_rausch, P.yx * 140.0 + 0.3, dPy.yx * 140.0, dPx.yx * 140.0).gb - 0.5) * 0.0025) * smoothstep(lodK + 1.0, lodK - 0.5, lodZ);
        float a = 0.25 * (textureLod(u_nachtZiel, zv + hz, lodA).r + textureLod(u_nachtZiel, zv - hz, lodA).r
          + textureLod(u_nachtZiel, zv + vec2(hz.x, -hz.y), lodA).r + textureLod(u_nachtZiel, zv + vec2(-hz.x, hz.y), lodA).r);
        qu = mix(qu, a, zielDrin);
        grob = mix(grob, textureLod(u_nachtZiel, zuv, max(lodZ, 6.0)).r, zielDrin);
        // (das Land weit gemittelt: fein abgelesen stuende das Raster der Messpunkte als Punktmuster im Dunkeln)
        grund = mix(grund, textureLod(u_nachtZiel, zuv, max(lodZ, 5.0)).g, zielDrin);
      }
      float sig = sqrt(qu);
      float kern = smoothstep(0.08, 0.75, grob);
      vec3 licht = vec3(0.0);
      float gefuege = 1.0;
      // Aus der Naehe sagt die Karte nur noch, WO Lichter stehen und wie viele: ort = hier wohnen
      // Menschen, stadt = die Mitte einer Stadt. Die Karte ist fuer das Auge aufgehellt, zwei Fuenftel
      // ihrer Flaeche glimmen; was unter der Schwelle liegt, ist in Wahrheit dunkles Land -- Wald, Berge.
      float ort = smoothstep(0.30, 0.72, sig), stadt = smoothstep(0.66, 0.96, sig);
      // (wo nur die grobe Karte Europas vorliegt -- am Bildrand hoher Schirme --, zeigt sie ganze
      // Landstriche ausgesteuert: dort gibt es Orte, aber keine Stadtmitte von hundert Kilometern)
      float nurEu = euDrin * (1.0 - zielDrin);
      stadt *= 1.0 - 0.75 * nurEu;
      ort *= 1.0 - 0.45 * nurEu;
      float waerme = 0.5, wege = 0.0;   // Lampenfarbe der Gegend; wie nah eine Strasse ist
      if (sig > 0.015) {
        // Aus der Ferne ist das Mittel der Karte schon die Helligkeit: ein zarter Schein in Orange,
        // grosse Staedte (viel Licht ringsum) etwas heller.
        // (steht die Erde gross im Bild, kraeftiger: dann traegt die Nachtseite das halbe Bild)
        float hell = qu * (0.5 + 1.6 * kern * sig) * 0.4 * (1.0 + 1.4 * u_nah);
        vec3 ton = mix(LICHT_TIEF, LICHT_HELL, smoothstep(0.4, 2.8, hell));
        // nicht ueberall dieselben Lampen: manche Gegenden leuchten weisser
        float gegend = fern < 1.0 ? textureGrad(u_rausch, P * 11.0 + 0.4, dPx * 11.0, dPy * 11.0).a : 0.5;
        if (fern < 1.0 && nahS < 1.0) {
          // Naeher gilt die Kurve einer Nachtaufnahme. Die Karte ist fuer das Auge aufgehellt
          // und zeigt Schein und Kern fast gleich hell; in Wahrheit liegen Groessenordnungen
          // dazwischen: der Schein am Stadtrand glimmt nur, die Kerne brennen aus und strahlen ueber.
          float steil = smoothstep(0.84, 1.0, sig);
          float nah = 0.0125 * (exp(4.6 * sig) - 1.0) + 6.0 * platt * steil * steil * (0.3 + 0.7 * kern);
          // Darueber das Gefuege: Strassenzuege, Ortskerne, einzelne Lichter (zwei Lagen in
          // verschiedener Groesse, damit sich nichts sichtbar wiederholt). Es verteilt das Licht nur
          // um -- geteilt durch sein eigenes Mittel (die kleinste Stufe der Kachel) --, heller wird
          // die Gegend dadurch nicht: aus einer gleichmaessig hellen Flaeche wird ein Geflecht.
          vec4 n1 = textureGrad(u_netz, P * NETZ1, dPx * (NETZ1 * weich), dPy * (NETZ1 * weich));
          vec4 n2 = textureGrad(u_netz, P.yx * NETZ2 + 0.31, dPy.yx * (NETZ2 * weich), dPx.yx * (NETZ2 * weich));
          vec4 nm = textureLod(u_netz, vec2(0.5), 12.0);
          gefuege = (0.3 + 1.2 * (n1.r + n2.r) + 1.8 * (n1.g + n2.g) + 1.0 * n2.a) / (0.3 + 2.4 * nm.r + 3.6 * nm.g + 1.0 * nm.a);
          // (ganz aus der Naehe zeichnet es nur noch halb so stark)
          nah *= mix(1.0, gefuege, 1.0 - 0.5 * nahe);
          // schwaches Licht im tiefen Orange der Strassenlampen, helleres golden, die Kerne fast weiss
          vec3 tonNah = mix(mix(LICHT_TIEF, LICHT_GOLD, smoothstep(0.02, 0.5, nah)), LICHT_WEISS, smoothstep(0.5, 5.0, nah));
          tonNah = mix(tonNah, vec3(1.0, 0.82, 0.58), 0.4 * smoothstep(0.50, 0.60, gegend));
          hell = mix(nah, hell, fern);
          ton = mix(tonNah, ton, fern);
        }
        // dazu der Dunst ueber grossen Staedten: ein schwacher, weiter Schein
        licht = ton * hell + LICHT_TIEF * (0.04 * grob * (1.0 - fern));
        if (nahS > 0.0) {
          // Ganz aus der Naehe taugt die Karte nicht mehr als Bild: sie loest gut einen Kilometer auf,
          // vergroessert stuende ein Feld aus weichen Flecken da. Eine Nachtaufnahme aus dieser Hoehe
          // zeigt etwas anderes -- Strassenzuege, einzelne Lampen, dazwischen schwarzes Land. Darum
          // wird das Licht hier gesetzt statt abgemalt: ein Netz aus Strassen (gebacken), das nur dort
          // leuchtet, wo die Karte einen Ort zeigt, und in den Stadtmitten hell genug ist, um
          // ueberzustrahlen; dazu die einzelnen Lichtpunkte (unten). Zwischen den Orten bleiben
          // duenne Faeden: Landstrassen, nur in besiedelter Gegend.
          vec4 g1 = textureGrad(u_gewebe, P * GEWEBE1, dPx * (GEWEBE1 * weich), dPy * (GEWEBE1 * weich));
          vec4 g2 = textureGrad(u_gewebe, P.yx * GEWEBE2 + 0.31, dPy.yx * (GEWEBE2 * weich), dPx.yx * (GEWEBE2 * weich));
          float fernstr = max(g1.g, g2.g);
          wege = max(g1.r, fernstr) * nahS;
          // jedes Viertel hat seine Lampen (g1.b), jede Gegend ihre Vorliebe; die Mitten sind weisser
          waerme = mix(waerme, clamp(0.02 + 0.62 * g1.b + 0.9 * (gegend - 0.5) + 0.25 * stadt + 0.5 * smoothstep(0.9, 1.0, g1.b), 0.0, 1.25), nahS);
          float netzL = g1.r * (0.12 * ort + 2.6 * stadt) + fernstr * (0.2 * ort + 2.6 * stadt + 0.09 * kern * smoothstep(0.03, 0.25, sig));
          // die vielen Lampen, die keine Strasse bilden: feine Koernung, in den Mitten dicht und hell
          float koernung = (g1.a + 0.6 * g2.a) * (2.2 * ort * ort + 18.0 * stadt);
          float schein = 0.04 * ort * ort + 0.5 * stadt * stadt;
          licht = mix(licht, lampenton(waerme) * (netzL + koernung + schein) + LICHT_TIEF * (0.015 * grob), nahS);
        }
      }
      // Einzelne Lichtpunkte, wo genug Licht ist -- dichter entlang der Strassen und in den Kernen.
      // Sind sie unscharf gestellt (Lichtflecken), zaehlt dafuer das Licht der Umgebung statt das des
      // Bildpunkts: sonst schnitte die Karte jeden Fleck entlang ihrer Umrisse an, und die Unschaerfe
      // machte aus den Schnittkanten Punktmuster.
      float sigF = mix(sig, sqrt(grob), alsFleck);
      float ortF = smoothstep(0.30, 0.72, sigF);
      // Dichte und Staerke: aus der Ferne, wie die Karte es zeigt; aus der Naehe nur, wo ein Ort ist --
      // dichter entlang der Strassen, in den Stadtmitten kraeftiger, und duenn gesaet an den Landstrassen
      float dichte = mix(smoothstep(0.08, 0.9, sigF) * 0.55 * clamp(mix(0.3 + 0.7 * gefuege, 1.0, alsFleck), 0.25, 1.0),
        min(ortF * (0.3 + 0.7 * ortF) * mix(0.6 + 0.8 * wege, 1.0, alsFleck), 1.0) + 0.1 * wege * kern, nahP);
      if (u_funken > 0.0 && dichte > 0.002) {
        float pxJe = 1.0 / max(max(length(dPx), length(dPy)), 1e-9);
        float kraft = mix((0.35 + 0.65 * sigF) * (1.0 + 0.6 * kern), (0.6 + 1.3 * ortF) * (1.0 + 4.5 * stadt * stadt), nahP);
        vec3 fu = funken(P, pxJe, dichte, 0.75 * u_unscharf, waerme, nahP) * kraft * u_funken;
        // (einzelne Lichter bis etwa 15, nicht darueber: sonst frisst ihr Hof die Nachbarn)
        licht += fu * (24.0 / (24.0 + max(fu.r, fu.g)));
      }
      // solange die Karten fehlen (nur wer die Seite tief im Anflug neu laedt, sieht das): dunkles Land statt Schwarz
      boden += vec3(0.010, 0.013, 0.022) * (1.0 - u_da) * nachtAnteil * u_mond;
      boden += licht * nachtAnteil * (1.0 - 0.6 * (1.0 - exp(-feld.x)) * u_wolkenMix) * u_da;
      // das Land bei Nacht: gerade zu ahnen, damit Land, Meer und Schnee sich unterscheiden (aus der
      // Naehe noch dunkler: das Land zwischen den Orten soll schwarz sein)
      // (schon an der Lichtgrenze voll da: sonst laege zwischen Tag und Nacht ein Streifen, der dunkler ist als die Nacht)
      boden += vec3(0.030, 0.045, 0.085) * grund * smoothstep(0.01, -0.02, ms) * u_mond * (1.0 - 0.55 * nahe);
    }
    farbe = boden;

    // ---- Wolken zeichnen ----
    if (u_wolkenMix > 0.0) {
      farbe = mix(farbe, wolkenLicht(ms, feld.y / max(ms, mix(0.3, 0.14, u_nah))), (1.0 - exp(-feld.x)) * u_da * u_wolkenMix);
    }

    // ---- die Luft ueber allem: schwaecht, was darunter liegt, und streut eigenes Licht ----
    vec3 durch;
    float masse = luftmasse(mu);
    vec3 schein = luftschein(ms, ausl * masse, durch);
    // Solange die Karten fehlen, steht eine dunkle Kugel da: nur ihr Rand leuchtet, nicht die ganze Scheibe
    schein *= mix(mix(0.2, 1.0, smoothstep(6.0, 22.0, masse)), 1.0, u_da);
    // zum Rand hin wird der Schleier blasser: dort blickt man durch den Dunst dicht ueber dem Boden
    vec3 himmel = mix(HIMMEL, HIMMEL_RAND, u_saum.y * smoothstep(4.0, 20.0, masse));
    farbe = farbe * durch + himmel * phaseR * schein;
    // Nachthimmelsleuchten: die hohe Luft leuchtet schwach aus sich selbst, gruenlich. Zu sehen ist
    // es nur am Rand der Nachtseite, wo der Blick lang durch diese Schicht geht -- eine hauchduenne
    // Linie, an der man erkennt, wo die dunkle Erde aufhoert. Erst wenn die Erde gross im Bild steht.
    farbe += vec3(0.40, 0.72, 0.56) * (0.02 * u_mond * (1.0 - smoothstep(-0.25, 0.0, ms)) * smoothstep(13.0, 28.0, masse));
    alpha = 1.0;
  }
  if (deckung < 1.0) {
    // ---- der Saum ueber dem Rand: Luft, durch die der Strahl streift ----
    float h = max(b - 1.0, 0.0);
    float bb = max(b, 1.0);
    // (aus der Naehe ist der Saum duenner als aus der Ferne, sonst wuechse er zu einem breiten blauen Band)
    vec3 tau = ausl * 1.5 * luftmasse(0.0) * exp(-h / u_saum.x);
    // zwei Orte auf dem Strahl, vor und hinter der engsten Stelle: einer kann schon im Schatten liegen
    float halb = sqrt(bb * HOEHE);
    vec3 fuss = n * bb;
    vec3 nah = fuss - dir * halb, fern = fuss + dir * halb;
    float ln = length(nah), lf = length(fern);
    vec3 halbTau = 1.0 - exp(-0.5 * tau);
    vec3 schein = halbTau * sonnenlicht(dot(nah, u_sonne) / ln, ln - 1.0) + exp(-0.5 * tau) * halbTau * sonnenlicht(dot(fern, u_sonne) / lf, lf - 1.0);
    // am Fuss blass, erst darueber das reine Blau
    vec3 saum = mix(HIMMEL, HIMMEL_RAND, u_saum.y * exp(-h / (0.7 * u_saum.x))) * phaseR * schein;
    // Dunst dicht ueber dem Boden streut stark nach vorn: der helle Bogen, wenn die Sonne hinter dem Rand steht
    const float G = 0.76;
    float phaseM = (1.0 - G * G) / pow(1.0 + G * G - 2.0 * G * cosT, 1.5) * 0.25;
    float dunstTau = TAU_M * 1.5 * luftmasse(0.0) * exp(-h / (0.5 * u_saum.x));
    saum += vec3(1.0, 0.93, 0.85) * phaseM * (1.0 - exp(-dunstTau)) * sonnenlicht(dot(fuss, u_sonne) / bb, h + 0.3 * HOEHE);
    saum += vec3(0.40, 0.72, 0.56) * (0.02 * u_mond * (1.0 - smoothstep(-0.25, 0.0, dot(fuss, u_sonne) / bb)) * exp(-h / (1.2 * u_saum.x)));
    float aS = 1.0 - exp(-tau.g);
    farbe = mix(saum, farbe, deckung);
    alpha = mix(aS, alpha, deckung);
  }
  // Die Helligkeit blendet ein und aus, die Scheibe selbst kaum: auch eine dunkle Erde verdeckt die
  // Sterne hinter sich (sonst schienen sie beim Einblenden durch die Nachtseite)
  o = vec4(farbe * u_sicht, alpha * u_deckung);
}`;

  // Spalten der Drehung: Blick-x = Osten, Blick-y = Norden, Blick-z = Lot auf die Mitte
  function drehMatrix(laenge0, breite0) {
    const cl = Math.cos(laenge0 * GRAD), sl = Math.sin(laenge0 * GRAD), cb = Math.cos(breite0 * GRAD), sb = Math.sin(breite0 * GRAD);
    DREH[0] = -sl; DREH[1] = cl; DREH[2] = 0;
    DREH[3] = -sb * cl; DREH[4] = -sb * sl; DREH[5] = cb;
    DREH[6] = cb * cl; DREH[7] = cb * sl; DREH[8] = sb;
    return DREH;
  }

  // Mitte des Blicks. Aus der Ferne dreht sich die Erde langsam nach Osten weiter (die Mitte wandert
  // nach Westen) -- stetig und immer in dieselbe Richtung, wie ein Planet sich dreht; mit der Zeit
  // laeuft die Bewegung aus, damit die Erde nach langem Verweilen nicht den Pazifik zeigt.
  const laengeFern = (t) => -24 - 12 * (1 - Math.exp(-t / 80));
  const laengeBei = (dreh, t) => misch(laengeFern(t), K.bahn.ZIEL_LAENGE, dreh);
  const breiteBei = (dreh) => misch(14, K.bahn.ZIEL_BREITE, dreh);


  // ---- Programme ----
  // Das Uebersetzen der Shader dauert auf manchen Rechnern ueber eine Sekunde. Der Kern laesst es
  // nebenher laufen, wo der Browser das kann (K.programmSpaeter): hier wird nur nachgefragt, ob ein
  // Programm fertig ist, und die Seite stockt nicht. Angestossen werden alle beim Einrichten --
  // lange bevor die Erde ins Bild kommt.
  // Das fertige Programm; null, solange es noch uebersetzt wird (mit `warten` wird gewartet)
  function programm(name, warten) {
    const p = programme[name];
    return p.fertig(warten) ? p : null;
  }
  // Die beiden gebackenen Muster (Rauschen der Wolken, Netz der Lichter): einmal gerechnet, sobald
  // ihre Programme uebersetzt sind; je Aufruf hoechstens eines, damit kein Bild lange dauert.
  // Liefert true, wenn beide da sind.
  function mustern(warten) {
    if (rauschen && netz && gewebe) return true;
    const gr = K.stufe === 1 ? 256 : 512;      // auf dem Handy halb so gross
    const kachel = { hdr: false, filter: "mip", wickeln: gl.REPEAT };
    // (gebacken wird mitten im Bild: danach wieder in das Zwischenbild der Szene zeichnen)
    const stufenBilden = (z) => { gl.bindTexture(gl.TEXTURE_2D, z.tex); gl.generateMipmap(gl.TEXTURE_2D); K.zeichneIn(K.bild); };
    if (!rauschen) {
      const pR = programm("rauschen", warten), pG = pR && programm("gefaelle", warten);
      if (!pG) return false;
      const roh = K.ziel(gr, gr, { hdr: false, wickeln: gl.REPEAT });
      K.mischart("aus");
      K.zeichneIn(roh);
      pR.nimm();
      gl.uniform1i(pR.u.u_eins, 1);
      gl.uniform1i(pR.u.u_lagen, 5);
      K.voll();
      rauschen = K.ziel(gr, gr, kachel);
      K.zeichneIn(rauschen);
      pG.nimm();
      K.binde(pG.u.u_bild, roh, 0);
      gl.uniform1f(pG.u.u_texel, 1 / gr);
      K.voll();
      stufenBilden(rauschen);
      gl.deleteTexture(roh.tex);
      gl.deleteFramebuffer(roh.fbo);
      if (!warten) return false;
    }
    if (!netz) {
      const pN = programm("netz", warten);
      if (!pN) return false;
      netz = K.ziel(gr, gr, kachel);
      K.mischart("aus");
      K.zeichneIn(netz);
      pN.nimm();
      gl.uniform1i(pN.u.u_eins, 1);
      K.voll();
      stufenBilden(netz);
      if (!warten) return false;
    }
    const pW = programm("gewebe", warten);
    if (!pW) return false;
    gewebe = K.ziel(gr, gr, kachel);
    K.mischart("aus");
    K.zeichneIn(gewebe);
    pW.nimm();
    gl.uniform1i(pW.u.u_eins, 1);
    K.voll();
    stufenBilden(gewebe);
    return true;
  }

  // Ein Bild hochladen und mit einem der Programme oben in eine sparsame Karte umrechnen
  // (format: gl.R8 oder gl.RG8), dann die verkleinerten Stufen bilden. schraeg = auch bei flachem
  // Blick (am Erdrand) scharf ablesen; das kostet Zeit und lohnt nur bei Karten mit feinen Einzelheiten
  // fein = bei Nachtbildern: die feinere Umrechnung fuer den Anflug (siehe FS_NACHT)
  function karte(bild, name, format, wickeln, schraeg, fein) {
    const pr = programm(name, true);
    const roh = K.textur(bild, { filter: "linear", wickeln: [wickeln, gl.CLAMP_TO_EDGE] });
    const b = roh.b, h = roh.h;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(b, h))) + 1, format, b, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wickeln);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an && schraeg) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, b, h);
    K.mischart("aus");
    pr.nimm();
    K.binde(pr.u.u_bild, roh, 0);
    if (pr.u.u_fein) gl.uniform1f(pr.u.u_fein, fein);
    K.voll();
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteTexture(roh.tex);
    return { tex, b, h };
  }
  // Ein Bild holen und entpacken. Wo der Browser es kann, wird es nebenher entpackt
  // (createImageBitmap); sonst erst beim Hochladen, und die Seite stockt dabei einen Augenblick.
  function bildHolen(adresse) {
    const schlicht = () => new Promise((ja, nein) => {
      const b = new Image();
      b.decoding = "async";
      b.onload = () => ja(b);
      b.onerror = () => nein(new Error("Bild fehlt: " + adresse));
      b.src = adresse;
    });
    if (!window.createImageBitmap || !window.fetch) return schlicht();
    return fetch(adresse)
      .then((a) => (a.ok ? a.blob() : Promise.reject(new Error("Bild fehlt: " + adresse))))
      .then((blob) => createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }))
      .catch(schlicht);
  }
  // Die Bilder holen: erst die Welt (sie wird zuerst gebraucht), dann Europa, dann das Ziel.
  // Zur Grafikkarte geht je Bild der Schleife nur eines (auftraege): Hochladen und Umrechnen
  // dauern je einige Millisekunden, alle auf einmal waeren ein sichtbarer Ruck.
  // Fehlt ein Bild, bleibt die Erde an der Stelle dunkel bzw. bei der groeberen Karte.
  function laden(klein) {
    angestossen = true;
    const mein = lauf, k = klein ? "-k" : "";
    const gilt = () => mein === lauf && !K.verloren;
    // teile: [Dateiname, Platz im Satz, bauen(bild) -> Textur]
    const satz = (name, teile) => Promise.all(teile.map((t) => bildHolen(BILDER + t[0] + k + ".jpg")))
      .then((bilder) => new Promise((weiter) => {
        teile.forEach((t, i) => auftraege.push(() => {
          if (gilt()) karten[name][t[1]] = t[2](bilder[i]);
          if (bilder[i].close) bilder[i].close();
        }));
        auftraege.push(() => { if (gilt()) karten[name].fertig = true; weiter(); });
      }))
      .catch(() => {});
    const tag = (wickeln) => (b) => K.textur(b, { srgb: true, filter: "mip", wickeln: [wickeln, gl.CLAMP_TO_EDGE] });
    satz("welt", [["welt-tag", "tag", tag(gl.REPEAT)],
      ["welt-nacht", "nacht", (b) => karte(b, "nacht", gl.R8, gl.REPEAT, true, 0)],
      ["wolken", "wolken", (b) => karte(b, "wolken", gl.R8, gl.REPEAT, false, 0)]])
      .then(() => satz("europa", [["europa-tag", "tag", tag(gl.CLAMP_TO_EDGE)],
        ["europa-nacht", "nacht", (b) => karte(b, "nacht", gl.RG8, gl.CLAMP_TO_EDGE, true, 1)]]))
      .then(() => satz("ziel", [["ziel-nacht", "nacht", (b) => karte(b, "nacht", gl.RG8, gl.CLAMP_TO_EDGE, true, 1)]]));
  }

  K.szene({
    name: "erde",
    einrichten() {
      gl = K.gl;
      // Wird neu eingerichtet (nach einem verlorenen Grafikkontext), gilt nichts Altes mehr: Bilder,
      // die noch unterwegs sind, werden verworfen (lauf), die Karten neu geholt
      lauf++;
      angestossen = false;
      dabei = 0;
      auftraege = [];
      for (const n in karten) {
        for (const t of ["tag", "nacht", "wolken"]) if (karten[n][t]) gl.deleteTexture(karten[n][t].tex);
        karten[n] = { da: 0 };
      }
      for (const z of [rauschen, netz, gewebe]) if (z) { gl.deleteTexture(z.tex); gl.deleteFramebuffer(z.fbo); }
      rauschen = netz = gewebe = null;
      if (halb) { gl.deleteTexture(halb.tex); gl.deleteFramebuffer(halb.fbo); }
      halb = null;
      if (leer) gl.deleteTexture(leer.tex);
      if (fbo) gl.deleteFramebuffer(fbo);
      // (alte Programme werden nicht geloescht: sie sind klein, und die Nachfrage bei einem
      // geloeschten Programm fuellt in manchen Browsern die Konsole mit Warnungen)
      programme = {};
      for (const [name, fs] of [["erde", FS_ERDE], ["rauschen", FS_RAUSCHEN], ["gefaelle", FS_GEFAELLE],
        ["netz", FS_NETZ], ["gewebe", FS_GEWEBE], ["nacht", FS_NACHT], ["wolken", FS_WOLKEN]]) {
        programme[name] = K.programmSpaeter("erde-" + name, K.GLSL.vollVS, fs);
      }
      fbo = gl.createFramebuffer();
      // eine schwarze Textur fuer Karten, die noch nicht da sind
      leer = K.textur(null, { breite: 1, hoehe: 1, daten: new Uint8Array([0, 0, 0, 255]) });
      // das Ziel auf der Erde und dort Osten und Norden
      const zl = K.bahn.ZIEL_LAENGE * GRAD, zb = K.bahn.ZIEL_BREITE * GRAD;
      ZIEL_W.set([Math.cos(zb) * Math.cos(zl), Math.cos(zb) * Math.sin(zl), Math.sin(zb)]);
      OST.set([-Math.sin(zl), Math.cos(zl), 0]);
      NORD.set([-Math.sin(zb) * Math.cos(zl), -Math.sin(zb) * Math.sin(zl), Math.cos(zb)]);

    },
    groesse() {
      if (!K.bild) return;
      if (!halb) halb = K.ziel(1, 1, { filter: "linear" });
      K.zielGroesse(halb, Math.ceil(K.bild.b / 2), Math.ceil(K.bild.h / 2));
    },
    zeichne(s) {
      if (!angestossen && s.q > LADEN_AB) laden(K.stufe === 1 || s.klein);
      // Steht das Bild (keine Schleife, die es spaeter noch einmal versucht), wird auf die Programme gewartet
      const warten = !K.laeuft();
      const fertig = mustern(warten), p = fertig && programm("erde", warten);
      // angekommene Bilder zur Grafikkarte bringen: eines je Bild (steht das Bild: alle)
      if (fertig && auftraege.length) {
        do { try { auftraege.shift()(); } catch (f) { /* ohne diese Karte weiter */ } } while (warten && auftraege.length);
        K.zeichneIn(K.bild);
      }
      const e = s.erde;
      if (!(e.sicht > 0.001)) { if (p) dabei = 1; return; }
      if (!p) return;
      dabei = warten ? 1 : Math.min(1, dabei + s.dt * 2.5);
      const L = s.L, t = s.still ? 0 : s.t;
      // Am Ende blendet der Ablauf das ganze Bild in die Halle ueber (s.halle); e.sicht nimmt die Erde
      // ueber dieselbe Strecke noch einmal zurueck. Beides zusammen liesse die Lichter doppelt so
      // schnell verschwinden, und das Bild wuerde mitten im Uebergang dunkel -- darum hier wieder
      // herausgerechnet: die unscharfen Lichter der Stadt stehen, bis die der Schraenke da sind.
      const sicht = Math.min(1, e.sicht / Math.max(1 - s.halle, 0.001)) * dabei;
      // die Karten blenden ein, sobald sie da sind
      for (const n in karten) { const k = karten[n]; if (k.fertig && k.da < 1) k.da = s.still ? 1 : Math.min(1, k.da + s.dt * 1.6); }

      // ---- die Kamera vor der Erde ----
      const voll = K.bild.b / K.B;                     // Bildpunkte des Zwischenbilds je CSS-Bildpunkt
      // Ist das Bild schon deutlich unscharf gestellt (vor dem Schnitt in die Halle), wird die Erde in
      // halber Groesse gerechnet und danach vergroessert: die Unschaerfe verwischt den Unterschied,
      // und gerade auf dieser Strecke sind die Lichtflecken am teuersten.
      const unscharf = stueck(L, UNSCHARF_VON, UNSCHARF_BIS) * Math.min(s.B, s.H) * UNSCHARF_WEIT * voll;
      const halbiert = unscharf > 5 && !!halb;
      if (halbiert) K.zielGroesse(halb, Math.ceil(K.bild.b / 2), Math.ceil(K.bild.h / 2));
      const zb = halbiert ? halb.b : K.bild.b, zh = halbiert ? halb.h : K.bild.h;
      const ma = zb / K.B;                             // Bildpunkte des Bildes, in das gezeichnet wird, je CSS-Bildpunkt
      const Rfern = e.R * Math.exp(-L);                // Radius ohne Zoom, wie die Bahn ihn zeigt
      const Dfern = Math.max(1.5, s.f / Rfern);        // Abstand in Erdradien
      const hoehe = (Dfern - 1) * Math.exp(-ANFLUG * L - TIEFER * stueck(L, TIEFER_VON, TIEFER_BIS));
      const D = 1 + hoehe;
      const brenn = s.f * Math.exp((1 - ANFLUG) * L);
      const rand = brenn / Math.sqrt(D * D - 1);       // Radius des Erdrands in CSS-Bildpunkten
      // nur das Rechteck um die Erde rechnen
      const saum = rand * 0.06 + 3;
      const x0 = Math.max(0, Math.floor((e.x - rand - saum) * ma)), x1 = Math.min(zb, Math.ceil((e.x + rand + saum) * ma));
      const y0 = Math.max(0, Math.floor((s.H - e.y - rand - saum) * ma)), y1 = Math.min(zh, Math.ceil((s.H - e.y + rand + saum) * ma));
      if (x1 <= x0 || y1 <= y0) return;

      // ---- Blick und Sonne ----
      const laenge0 = laengeBei(e.dreh, t), breite0 = breiteBei(e.dreh);
      const M = drehMatrix(laenge0, breite0);
      // Sonne im Blick; beim Anflug wandert sie um die Hochachse hinter die Erde: Abend, dann Nacht.
      // Sie geht auf der Seite unter, auf der sie steht (der Drehsinn folgt dem Licht der Reise).
      const so = K.bahn.inSicht(s.k, K.bahn.SONNE);
      const xa = K.clamp((L - ABEND_VON) / (ABEND_BIS - ABEND_VON), 0, 1);
      const abend = ABEND_WEIT * xa * xa * (so[0] < 0 ? -1 : 1);
      const ca = Math.cos(abend), sa = Math.sin(abend);
      const sx = so[0] * ca + so[2] * sa, sy = so[1], sz = -so[0] * sa + so[2] * ca;
      const wx = M[0] * sx + M[3] * sy + M[6] * sz, wy = M[1] * sx + M[4] * sy + M[7] * sz, wz = M[2] * sx + M[5] * sy + M[8] * sz;


      // ---- Nachbearbeitung: ueber der hellen Tagseite weniger Lichthof, ueber den Lichtern der Nacht mehr ----
      const gross = stueck(rand / Math.min(s.B, s.H), 0.15, 0.5) * sicht;
      const nacht = stueck(L, 2.3, 3.0);
      K.post.bloom = misch(K.post.bloom, misch(0.4, 0.7, nacht), gross);

      if (halbiert) {
        K.zeichneIn(halb);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      const u = p.nimm().u;
      gl.uniform1f(u.u_teil, halbiert ? 0.5 : 1);
      gl.uniform1f(u.u_grobKachel, K.stufe === 1 ? 1 : 0);
      gl.uniform2f(u.u_mitte, e.x * ma, (s.H - e.y) * ma);
      gl.uniform1f(u.u_brenn, brenn * ma);
      gl.uniform1f(u.u_D, D);
      gl.uniform1f(u.u_rand, rand * ma);
      gl.uniform1f(u.u_sicht, sicht);
      gl.uniform1f(u.u_deckung, stueck(sicht, 0, 0.15));
      gl.uniformMatrix3fv(u.u_dreh, false, M);
      gl.uniform3f(u.u_sonne, sx, sy, sz);
      gl.uniform3f(u.u_sonneW, wx, wy, wz);
      gl.uniform4fv(u.u_eu, K.bahn.EUROPA);
      gl.uniform4fv(u.u_zielBox, K.bahn.ZIEL_BOX);
      const W = karten.welt, E = karten.europa, Z = karten.ziel;
      gl.uniform3f(u.u_gr, W.tag ? W.tag.b : 2048, E.tag ? E.tag.b : 2048, Z.nacht ? Z.nacht.b : 2048);
      gl.uniform1f(u.u_euMix, stueck(L, 0.8, 1.8) * E.da);
      gl.uniform1f(u.u_zielMix, stueck(L, 3.0, 3.8) * Z.da);
      gl.uniform1f(u.u_da, W.da);
      gl.uniform1f(u.u_drift, t * 0.00002);
      gl.uniform1f(u.u_wolkenMix, 1 - stueck(L, 2.5, 3.1));
      gl.uniform1f(u.u_dunst, 1 + 0.7 * Math.sin(Math.PI * stueck(L, 0.5, 1.9)));
      gl.uniform1f(u.u_nah, stueck(L, 1.0, 1.8));
      gl.uniform1f(u.u_klar, stueck(L, 1.7, 2.4));
      gl.uniform1f(u.u_mond, stueck(L, 1.5, 2.4));
      gl.uniform1f(u.u_funken, stueck(L, 2.6, 3.6));
      gl.uniform1f(u.u_unscharf, unscharf);
      // Der Saum der Lufthuelle ist aus der Ferne ueberhoeht, damit er im kleinen Bild zu sehen ist.
      // Waechst die Erde ueber das Bild hinaus, bliebe davon ein breites blaues Band: dann wird er
      // duenner (hoechstens gut anderthalb Bildpunkte Skalenhoehe) und an seinem Fuss blasser.
      gl.uniform2f(u.u_saum, K.clamp(1.6 / rand, 0.0013, 0.004), stueck(rand / Math.min(s.B, s.H), 0.45, 0.9));
      gl.uniform1i(u.u_funkenStufen, K.stufe === 1 ? 4 : 5);
      gl.uniform3fv(u.u_zielW, ZIEL_W);
      gl.uniform3fv(u.u_ost, OST);
      gl.uniform3fv(u.u_nord, NORD);
      gl.uniform2f(u.u_sonneP, wx * OST[0] + wy * OST[1] + wz * OST[2], wx * NORD[0] + wy * NORD[1] + wz * NORD[2]);
      K.binde(u.u_tag, W.tag || leer, 0);
      K.binde(u.u_nacht, W.nacht || leer, 1);
      K.binde(u.u_wolken, W.wolken || leer, 2);
      K.binde(u.u_tagEu, E.tag || leer, 3);
      K.binde(u.u_nachtEu, E.nacht || leer, 4);
      K.binde(u.u_nachtZiel, Z.nacht || leer, 5);
      K.binde(u.u_rausch, rauschen, 6);
      K.binde(u.u_netz, netz, 7);
      K.binde(u.u_gewebe, gewebe, 8);
      K.mischart("vorm");
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      K.voll();
      gl.disable(gl.SCISSOR_TEST);
      K.mischart("aus");
      if (halbiert) K.kopiere(halb, K.bild, "vorm", 1);
    },
  });
})();
