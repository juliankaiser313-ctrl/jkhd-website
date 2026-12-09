// ---------- Kino: die vier Planeten und der Mond ----------
// Vier Planeten stehen fest im Raum neben der Flugbahn (js/kino/bahn.js), dazu der Mond vor der
// Erde. Jeder ist eine gerechnete Kugel: je Bildpunkt wird der Sehstrahl mit der Kugel
// geschnitten, die Oberflaeche kommt aus einer Karte, das Licht von der einen Sonne
// (K.bahn.SONNE). Weil Achse und Sonne im Raum feststehen und nur die Kamera wandert, aendern
// sich beim Vorbeiflug Lichtgestalt (voll, halb, Sichel), Neigung und Ringoeffnung von selbst --
// das ist es, was eine Kugel von einer Scheibe unterscheidet.
//
// Die Karten entstehen einmal, hier, aus Rauschen (keine Bilder, feste Saat):
//   fels   Wuestenwelt: Staub in Ocker und Rost, dunkle Basaltgebiete mit scharfen Raendern,
//          Krater, eine Schlucht, eine kleine helle Polkappe
//   eis    Eisriese: tiefes Blau, kaum Baender, wenige helle Schleierwolken, ein dunkler Fleck
//   gas    Gasriese: helle Zonen und braune Guertel verschiedener Breite, an den Raendern
//          verwirbelt, Girlanden am Aequator, Ovale, ein grosser Sturm
//   ring   Ringplanet: blasses Gelb mit schwachen Baendern, abgeplattet; die Ringe sind eine
//          Scheibe in der Aequatorebene mit einem Profil der Dichte (C-Ring duenn, B-Ring dicht,
//          Cassini-Teilung, A-Ring mit Encke-Luecke, F-Ring). Kugel und Ringe rechnet EIN Programm
//          je Bildpunkt: wer vorn liegt, der Schatten der Kugel auf den Ringen, der Schatten der
//          Ringe auf der Kugel, und ob man die beschienene Seite der Ringe sieht oder die andere
//          (dann leuchten die duennen Teile im durchfallenden Licht, der dichte B-Ring ist dunkel)
//   mond   helle Hochlaender, dunkle Meere, Strahlenkrater; ohne Luft, harte Lichtgrenze, an der
//          die Krater als Relief hervortreten
// Kein Koerper taucht ploetzlich auf, und keiner blendet durchscheinend ein. Der erste Planet
// ist der Punkt der Galaxie, auf den das Bild zulaeuft: ein Stern, der erst heller wird und dann
// zur Kugel waechst. Eisriese und Ringplanet kommen ebenso als Sterne. Der Gasriese steht von
// Anfang an in wahrer Groesse da -- verborgen hinter dem ersten Planeten, bis der zur Seite
// zieht und ihn freigibt. Der Mond ist von Anfang an ein kleines scharfes Scheibchen neben der
// Erde. Wer das Bild einmal ganz verlassen hat, kommt nicht wieder.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.kern || K.planeten) return;
  const V = K.v3, clamp = K.clamp, misch = K.misch, stueck = K.stueck;
  const GRAD = Math.PI / 180;

  // ---- Die Koerper: wie sie aussehen und wie sie beleuchtet werden ----
  // karte      Groesse der Karte am Rechner (am Handy die Haelfte je Kante); gebacken wird sie in
  //            so vielen Streifen (teure Karten in mehr)
  // hell       Helligkeit der beschienenen Flaeche (so, dass nichts ausbrennt)
  // seelig     Anteil des Gesetzes von Lommel-Seeliger: Staub und Fels werden zum Rand hin
  //            nicht dunkler (der volle Mond ist bis zum Rand gleich hell); 0 = Wolkendecke
  // rand       zusaetzliche Verdunklung zum Rand (dichte Lufthuellen)
  // weich      Breite der Lichtgrenze: mit Luft weich, ohne hart
  // warm       wie stark das Licht an der Lichtgrenze roetlich wird (langer Weg durch Luft)
  // luft       Farbe und Staerke des duennen Leuchtens am Tagrand, luftHoehe = wie weit es
  //            ueber den Rand hinausreicht (in Radien)
  // relief     wie stark die Hoehen der Karte das Licht kippen (nur fels und mond)
  // platt      Verhaeltnis Polradius zu Aequatorradius
  // neigung    Winkel der Achse zur Senkrechten (sonst der aus bahn.js), kipp = wohin sie sich
  //            neigt: 0 Grad = dem Betrachter beim Auftritt entgegen, 90 = zur Seite (im Raum rechts der
  //            Bahn; die Kamera nimmt seitenverkehrt auf, im Bild ist das links)
  // phase      Drehung in Grad (fest, damit das Bild jedes Mal dasselbe ist; die Zeit dreht nur
  //            langsam weiter, siehe koerperZeichnen)
  // punkt      Farbe als ferner Lichtpunkt: der Ton der beschienenen Flaeche, etwas blasser -- so
  //            wechselt die Farbe nicht, wenn aus dem Punkt die Scheibe wird
  const ARTEN = {
    fels: { karte: 2048, streifen: 16, hell: 0.95, seelig: 0.55, rand: 0.0, weich: 0.03, warm: 0.6, luft: [0.92, 0.52, 0.38], luftStaerke: 0.075, luftHoehe: 0.010, relief: 0.014, platt: 1, kipp: 20, phase: 20, punkt: [1.30, 0.66, 0.38] },
    eis: { karte: 2048, streifen: 6, hell: 1.0, seelig: 0, rand: 0.30, weich: 0.06, warm: 0.25, luft: [0.42, 0.76, 1.0], luftStaerke: 0.2, luftHoehe: 0.012, relief: 0, platt: 0.975, kipp: 40, phase: 0, punkt: [0.62, 0.78, 1.0] },
    gas: { karte: 2048, streifen: 12, hell: 0.95, seelig: 0, rand: 0.45, weich: 0.045, warm: 0.45, luft: [1.0, 0.88, 0.70], luftStaerke: 0.07, luftHoehe: 0.008, relief: 0, platt: 0.94, kipp: 40, phase: 330, punkt: [1.0, 0.92, 0.80] },
    ring: { karte: 1024, streifen: 3, hell: 0.98, seelig: 0, rand: 0.35, weich: 0.045, warm: 0.45, luft: [1.0, 0.90, 0.72], luftStaerke: 0.06, luftHoehe: 0.008, relief: 0, platt: 0.9, neigung: 38, kipp: -45, phase: 0, punkt: [1.0, 0.93, 0.80] },
    mond: { karte: 1024, streifen: 6, hell: 0.62, seelig: 1, rand: 0.0, weich: 0.004, warm: 0, luft: [0, 0, 0], luftStaerke: 0, luftHoehe: 0.004, relief: 0.022, platt: 1, kipp: 30, phase: 340, punkt: [1, 1, 1] },
  };
  // Wann ein Planet erscheint (Flugfortschritt q): erst wird er als Lichtpunkt unter den Sternen
  // heller (ein bis voll), DANACH waechst sein Radius vom Punkt auf die wahre Groesse (von bis
  // bis). Beides nacheinander, nie zugleich: waechst er, waehrend er noch einblendet, steht eine
  // durchscheinende Kugel im Bild. Das Wachsen dauert lang und laeuft in gleichen Verhaeltnissen
  // (in jedem Stueck Weg um denselben Faktor): so kommt er naeher, statt sich aufzublasen, und
  // aus dem Stern wird ganz allmaehlich ein Scheibchen. Gestaffelt, damit sie nacheinander
  // auftreten; der erste folgt dem Zeitplan der Galaxie, die auf ihn zulaeuft, die uebrigen
  // duerfen erst erscheinen, wenn die Kamera in der Milchstrasse ist (q ab 0,44).
  // Der Gasriese braucht das alles nicht (siehe verborgen() weiter unten); seine Zeile gilt nur,
  // falls er sich wider Erwarten nicht hinter dem ersten Planeten verbergen laesst.
  const AUFTRITT = {
    fels: { ein: 0.26, voll: 0.36, von: 0.36, bis: 0.56 },   // (bis: dann verdeckt er den Gasriesen, siehe verborgen())
    eis: { ein: 0.44, voll: 0.48, von: 0.46, bis: 0.6 },
    gas: { ein: 0.585, voll: 0.625, von: 0.625, bis: 0.74 },
    ring: { ein: 0.45, voll: 0.5, von: 0.5, bis: 0.68 },
  };
  // Wo ein Planet anders steht als in bahn.js vermerkt: u = wo an der Bahn, rechts/hoch = Abstand
  // von ihr in Einheiten der Bahn (rechts im RAUM; im Bild erscheint das links, siehe kamera() in
  // bahn.js; handy = auf dem schmalen Schirm). Die Kamera giert auf ihrer
  // Bahn hin und her; an diesen Orten steht ein grosser Koerper ganz im Bild, und keiner kommt in
  // Stuecken am Bildrand wieder.
  //   ring   frueher und naeher: die Kamera giert gerade zu ihm hin, wenn er gross ist -- Kugel
  //          und Ringe stehen ganz im Bild (ein Drittel der Bildhoehe), dann giert sie zurueck
  //          und er zieht in einem Stueck am linken Bildrand hinaus. Auf dem Handy ist das Bild
  //          schmal und hoch: dort liegt er UNTER der Bahn, die Ringe quer ueber die ganze Breite,
  //          von oben gesehen weit geoeffnet, und er sinkt nach unten aus dem Bild.
  //   eis    frueher: er zieht links vorbei, waehrend der erste Planet rechts vorbeizieht -- man
  //          fliegt zwischen beiden hindurch, und beide sind fort, ehe der Ringplanet gross wird.
  //          Stuende er spaeter, stuenden drei Riesen gleichmaessig verteilt im Bild wie auf einer
  //          Schautafel des Sonnensystems.
  //   gas    naeher an der Bahn und so tief, dass er vom Auftritt des ersten Planeten an genau
  //          hinter diesem steht. Giert die Kamera zu ihm hin, steht er gross und ganz im Bild (rechts).
  const VERLEGT = {
    eis: { u: 0.67, rechts: 1600, hoch: 240, handy: { u: 0.67, rechts: 880, hoch: 132 } },
    gas: { u: 0.9, rechts: -2600, hoch: -700, handy: { u: 0.92, rechts: -950, hoch: -760 } },
    ring: { u: 0.8, rechts: 1900, hoch: -300, handy: { u: 0.78, rechts: 450, hoch: -1650, neigung: 12, kipp: 70 } },
  };
  const PUNKT_R = 2.2;                    // Radius des Lichtpunkts in CSS-Bildpunkten
  // Licht in der Mitte des Lichtpunkts: der erste ist der hellste Stern im Bild (auf ihn laeuft
  // es zu), die anderen sind helle Sterne unter vielen
  const PUNKT_HELL = [8, 4.5];
  const RING_R0 = 1.2, RING_R1 = 2.36;    // was die Ring-Textur abdeckt, in Radien der Kugel

  // ---- Das Programm fuer die Kugel (drei Fassungen aus einem Quelltext) ----
  const KUGEL_VS = K.GLSL.kopf + `
uniform vec4 u_rahmen;   // Rechteck um den Koerper in Radien: links, unten, rechts, oben
uniform vec4 u_lage;     // Mitte (xy) und Radius (zw) in Koordinaten der Leinwand (-1..1)
out vec2 v_p;
void main() {
  vec2 e = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  v_p = mix(u_rahmen.xy, u_rahmen.zw, e);
  gl_Position = vec4(u_lage.xy + v_p * u_lage.zw, 0.0, 1.0);
}`;
  const KUGEL_FS = `
in vec2 v_p; out vec4 o;
uniform mat3 u_koerper;   // aus der Sicht in den Koerper (seine Achse ist y)
uniform vec3 u_auge;      // Kamera im Koerper, in Radien
uniform vec3 u_sonne;     // Richtung zur Sonne im Koerper
uniform vec3 u_stauch;    // (1, 1/Abplattung, 1): macht aus dem Ellipsoid eine Kugel
uniform float u_tan;      // Tangens des Winkels, unter dem der Radius erscheint
uniform sampler2D u_karte;
uniform vec4 u_licht;     // x Helligkeit, y Anteil Lommel-Seeliger, z Randverdunklung, w Weiche der Lichtgrenze
uniform vec4 u_luft;      // rgb Leuchten der Lufthuelle am Tagrand, a ihre Hoehe in Radien
uniform vec3 u_blick;     // x Licht (Sichtbarkeit), y Deckung, z Waerme der Lichtgrenze
uniform float u_umlauf;   // gegen das Licht: Anteil des Saums, der auch am Nachtrand leuchtet
uniform vec4 u_stern;     // rgb Licht des Lichtpunkts in seiner Mitte, a Radius des Koerpers in Bildpunkten
uniform vec4 u_klein;     // fuer den winzigen Koerper: x Deckung der Scheibe, y Zeichnung (0 = einfarbige Scheibe,
                          // 1 = Karte und Lichtgestalt), z mittleres Licht der Scheibe, w Anteil der Ringe
#ifdef RELIEF
uniform vec2 u_relief;    // x Staerke, y Schritt im Bogenmass
#endif
#ifdef RING
uniform sampler2D u_ring; // Profil der Ringe: rgb Farbe, a Dichte (1 - Durchlass senkrecht)
uniform vec4 u_ringMass;  // x innerer Rand des Profils (Radien), y 1/Spanne, z Helligkeit, w Anteil durchfallendes Licht
#endif
const float PI = 3.14159265, TAU = 6.28318531;
// max(x, 0) mit weichem Knie der Breite s: die Daemmerung an der Lichtgrenze
float weichPlus(float x, float s) { return max(x, 0.0) + s * log(1.0 + exp(-abs(x) / s)); }
#ifdef RING
// Farbe und Dichte der Ringe bei einem Radius. Ausserhalb des Profils ist nichts -- das muss
// eigens gesagt werden: stark verkleinert liefert die Textur ueberall ihren Mittelwert.
// Die verkleinerte Stufe des Profils wird hier selbst gewaehlt, nach der Breite eines Bildpunkts:
// der Streifen ist nur eine Zeile hoch, da greift die Grafikkarte von sich aus zu einer zu feinen
// Stufe, und schmale Ringe (F-Ring, Kante des A-Rings) zerfallen in Striche, die flimmern.
vec4 ringBei(float radius) {
  float x = (radius - u_ringMass.x) * u_ringMass.y, w = max(fwidth(x), 1e-5);
  vec4 r = textureLod(u_ring, vec2(x, 0.5), log2(max(w * float(textureSize(u_ring, 0).x), 1.0)) + 0.35);
  r.a *= u_klein.w * clamp(0.5 + x / w, 0.0, 1.0) * clamp(0.5 + (1.0 - x) / w, 0.0, 1.0);
  return r;
}
#endif
void main() {
  // Sehstrahl im Koerper. Gerechnet wird im gestauchten Raum, in dem der Koerper die Einheitskugel ist.
  vec3 d = u_koerper * normalize(vec3(v_p * u_tan, -1.0));
  vec3 os = u_auge * u_stauch, ds = d * u_stauch;
  float A = dot(ds, ds), Bh = dot(os, ds);
  vec3 kr = cross(os, ds);
  float k2 = dot(kr, kr) / A;
  float b = sqrt(k2);                                   // kleinster Abstand des Strahls zur Mitte
  float gb = max(length(vec2(dFdx(b), dFdy(b))), 1e-6); // ein Bildpunkt, in diesem Mass
  float t = (-Bh - sqrt(max(A * (1.0 - k2), 0.0))) / A;
  // Ort auf der Kugel; neben der Kugel der naechste Punkt des Strahls (stetig ueber den Rand,
  // damit die Ableitungen fuer die Karte am Rand nicht springen)
  vec3 q = normalize(os + t * ds);
  vec3 qx = dFdx(q), qy = dFdy(q);
  float deck = clamp(0.5 + (1.0 - b) / gb, 0.0, 1.0);   // Deckung: der Rand ist einen Bildpunkt weich
  vec3 n = normalize(q * u_stauch);

  // Karte: Laenge und Breite. Die Ableitungen kommen aus dem Ort im Raum (ohne Naht bei 180 Grad),
  // die der Laenge mit dem Kosinus der Breite gestaucht: so waehlt die Karte am Pol keine zu grobe Stufe.
  float c = max(length(q.xz), 1e-3);
  vec2 uv = vec2(atan(q.x, q.z) / TAU + 0.5, asin(clamp(q.y, -1.0, 1.0)) / PI + 0.5);
  vec2 gx = vec2((q.z * qx.x - q.x * qx.z) / (c * TAU), qx.y / (c * PI));
  vec2 gy = vec2((q.z * qy.x - q.x * qy.z) / (c * TAU), qy.y / (c * PI));
  vec4 k = textureGrad(u_karte, uv, gx, gy);
  // Ein Scheibchen von wenigen Bildpunkten traegt noch keine Zeichnung: es hat die mittlere Farbe
  // der Karte und ein mittleres Licht. Karte und Lichtgestalt kommen mit der Groesse hinzu.
  k.rgb = mix(textureLod(u_karte, vec2(0.5), 16.0).rgb, k.rgb, u_klein.y);

  vec3 nr = n;
#ifdef RELIEF
  // Hoehe steht im vierten Kanal: ihr Gefaelle nach Osten und Norden kippt die Flaeche
  float e = u_relief.y, cc = max(c, 0.08);
  float hO = textureGrad(u_karte, uv + vec2(e / (TAU * cc), 0.0), gx, gy).a;
  float hN = textureGrad(u_karte, uv + vec2(0.0, e / PI), gx, gy).a;
  vec3 ost = vec3(q.z, 0.0, -q.x) / c, nord = cross(q, ost);
  nr = normalize(n - u_relief.x * ((hO - k.a) * ost + (hN - k.a) * nord) / e);
#endif

  float mu = max(dot(n, -d), 0.0);          // wie steil wir auf die Flaeche sehen
  float mu0g = dot(n, u_sonne);             // wie hoch die Sonne ueber der glatten Flaeche steht
  float schattenRing = 1.0;
#ifdef RING
  // Ringebene y = 0. Schatten der Ringe auf der Kugel: vom Ort zur Sonne, durch die Ebene
  float mu0R = max(abs(u_sonne.y), 0.02);
  vec3 P = q / u_stauch;
  float ts = -P.y / (abs(u_sonne.y) < 1e-4 ? 1e-4 : u_sonne.y);
  vec3 pq = P + ts * u_sonne;
  float aq = ringBei(length(pq.xz)).a;
  if (ts > 0.0) schattenRing = pow(1.0 - aq, 1.0 / mu0R);
#endif
  // Licht: Wolkendecken werden zum Rand dunkler (Lambert), Staub nicht (Lommel-Seeliger)
  float s = u_licht.w;
  float l0 = weichPlus(dot(nr, u_sonne), s) * smoothstep(-0.10 - 3.0 * s, 0.02, mu0g) * schattenRing;
  float seelig = 2.0 * l0 / (l0 + mu + 1e-3) * mix(0.62, 1.0, smoothstep(0.0, 0.55, mu));
  float lambert = l0 * pow(max(mu, 1e-3), u_licht.z);
  // (die Lichtgestalt kommt frueher als die Zeichnung der Karte: schon ein Scheibchen von wenigen
  // Bildpunkten hat seine Phase, sonst tauchte die Lichtgrenze spaeter auf einmal auf)
  float licht = mix(u_klein.z, mix(lambert, seelig, u_licht.y), max(u_klein.y, smoothstep(3.0, 12.0, u_stern.a)));
  vec3 lichtFarbe = mix(vec3(1.0), mix(vec3(1.0, 0.56, 0.30), vec3(1.0), smoothstep(-0.02, 0.30, mu0g)), u_blick.z);
  vec3 farbe = k.rgb * (u_licht.x * licht) * lichtFarbe;

  // Lufthuelle: ein duenner heller Saum am Tagrand, der zur Lichtgrenze hin ausgeht, und ein
  // schwacher Hof knapp ausserhalb. Ist der Koerper klein, wird beides breiter und schwaecher
  // (gleiche Lichtmenge), damit nichts flimmert.
  // (gegen das Licht gesehen streut die Lufthuelle rundum: ein schwacher Ring auch um die
  // Nachtseite -- sonst ist sie ein schwarzes Loch in der Milchstrasse)
  vec3 luft = u_luft.rgb * max(smoothstep(-0.12, 0.30, mu0g), u_umlauf) * schattenRing;
  float saum = max(0.20, sqrt(2.0 * gb));
  farbe += luft * exp(-mu / saum) * (0.04 / (saum * saum));
  float hoehe = max(u_luft.a, 0.75 * gb);
  vec3 hof = luft * exp(-max(b - 1.0, 0.0) / hoehe) * (u_luft.a / hoehe);
  vec3 rgb = farbe * deck + hof * (1.0 - deck);
  float alpha = deck;

#ifdef RING
  // Wo trifft der Sehstrahl die Ringebene, und wie dicht ist der Ring dort?
  float tr = -u_auge.y / (abs(d.y) < 1e-5 ? 1e-5 : d.y);
  vec3 pr = u_auge + tr * d;
  vec4 rg = ringBei(length(pr.xz));
  float da = tr > 0.0 ? rg.a : 0.0;
  float muS = max(abs(d.y), 0.02);
  float tau = -log(max(1.0 - da, 1e-4));
  // was der Ring in Blickrichtung durchlaesst. (Die Sterne dahinter sind sehr hell, ein paar Prozent
  // Durchlass genuegen, und sie stehen als Punkte auf dem Ring: ab der Dichte des A-Rings laesst er
  // nichts mehr durch -- er ist eine Flaeche aus Eis, keine Folie. Nur C-Ring, Teilung und die
  // Luecken bleiben durchsichtig.)
  float durch = exp(-tau / muS) * (1.0 - smoothstep(0.6, 1.6, tau));
  // Einfache Streuung in einer Schicht: beschienene Seite (Rueckstrahlung) oder die andere
  // (durchfallendes Licht: am hellsten, wo der Ring duenn, aber nicht leer ist)
  float zurueck = mu0R / (mu0R + muS) * (1.0 - exp(-tau * (1.0 / mu0R + 1.0 / muS)));
  float dm = muS - mu0R; dm = abs(dm) < 1e-3 ? 1e-3 : dm;
  float hindurch = mu0R / dm * (exp(-tau / muS) - exp(-tau / mu0R));
  // (im dichten Ring kommt nach vielen Streuungen noch ein Rest hindurch: dunkel, aber keine Luecke)
  hindurch += 0.12 * (1.0 - exp(-tau)) * exp(-0.25 * tau);
  float streu = u_sonne.y * u_auge.y > 0.0 ? zurueck : hindurch * u_ringMass.w;
  // Schatten der Kugel auf dem Ring: geht der Weg zur Sonne durch die Kugel?
  vec3 ps = pr * u_stauch, ss = u_sonne * u_stauch;
  vec3 k3 = cross(ps, ss);
  float b2 = sqrt(dot(k3, k3) / dot(ss, ss));
  float gb2 = length(vec2(dFdx(b2), dFdy(b2)));
  float schatten = dot(ps, ss) < 0.0 ? smoothstep(-1.0, 1.0, (b2 - 1.0) / max(1.5 * gb2, 0.03)) : 1.0;
  // (im Schatten bleibt ein Rest: das Licht, das die Tagseite der Kugel auf die Ringe wirft -- so
  // liegt dort dunkles Eis und kein Loch, durch das die Sterne scheinen)
  schatten = mix(0.02, 1.0, schatten);
  vec3 ringLicht = rg.rgb * (u_ringMass.z * streu * schatten * step(0.0, tr));
  // Was liegt vorn: der Ring oder die Kugel?
  float vorn = step(tr, t) * step(0.0, tr);
  vec3 rgbHinten = rgb + ringLicht * (1.0 - alpha);
  float alphaHinten = alpha + (1.0 - durch) * (1.0 - alpha);
  vec3 rgbVorn = ringLicht + rgb * durch;
  float alphaVorn = 1.0 - (1.0 - alpha) * durch;
  rgb = mix(rgbHinten, rgbVorn, vorn);
  alpha = mix(alphaHinten, alphaVorn, vorn);
#endif

  // Als ferner Lichtpunkt: reines Licht ohne Deckung -- ein enger Kern und ein weiter, schwacher
  // Saum, an dem der Lichthof ansetzt. Waechst der Koerper, wird der Schein mit ihm breiter und
  // schwaecher und zieht sich so in den Rand der Scheibe zurueck, statt auszugehen.
  float rp = length(v_p) * u_stern.a, sg = max(1.5, 0.5 * u_stern.a);
  vec3 schein = u_stern.rgb * (exp(-rp * rp / (2.0 * sg * sg)) + 0.07 * exp(-rp / (2.3 * sg)) * (1.0 - smoothstep(7.0 * sg, 12.0 * sg, rp)));
  o = vec4((rgb * u_klein.x + schein) * u_blick.x, alpha * u_klein.x * u_blick.y);
}`;

  // ---- Bausteine fuer die Karten ----
  // Fuer die Programme der Karten gilt eine Regel, die man ihnen ansieht: jede teure Funktion
  // (Rauschen, Krater) steht an genau EINER Stelle im Code, in einer Schleife ueber eine Tabelle
  // von Einstellungen, und keine Schleife hat eine Grenze, die der Uebersetzer kennt. Der
  // Uebersetzer von Direct3D setzt sonst jede Runde und jeden Aufruf als eigenen Code ein und
  // braucht dafuer viele Sekunden (gemessen: zwoelf Aufrufe von fbmG einzeln 1,4 s, mit festen
  // Schleifen 7,9 s, als eine Schleife 0,09 s).
  const KARTE_KOPF = K.GLSL.kopf + K.GLSL.rauschen + `
in vec2 v_uv; out vec4 o;
const float PI = 3.14159265, TAU = 6.28318531;
uniform int u_eins;   // immer 1: macht Schleifengrenzen fuer den Uebersetzer unbekannt
// Ort auf der Einheitskugel zu einem Ort der Karte (Laenge quer, Breite hoch, Achse y)
vec3 kugelpunkt(vec2 uv) {
  float lon = (uv.x - 0.5) * TAU, lat = (uv.y - 0.5) * PI, c = cos(lat);
  return vec3(c * sin(lon), sin(lat), c * cos(lon));
}
vec3 richtung(float lonGrad, float latGrad) {
  float lon = radians(lonGrad), lat = radians(latGrad), c = cos(lat);
  return vec3(c * sin(lon), sin(lat), c * cos(lon));
}
// Winkel zwischen zwei Orten (ueber die Sehne: auch fuer kleine Winkel genau)
float bogen(vec3 a, vec3 b) { return 2.0 * asin(clamp(0.5 * length(a - b), 0.0, 1.0)); }
// Eine Farbe, wie man sie waehlt (0..255 wie am Bildschirm), als Lichtwert
vec3 farbe8(float r, float g, float b) {
  vec3 c = vec3(r, g, b) / 255.0;
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
`;
  // Rauschfelder aus einer Tabelle: die ersten drei verzerren den Ort, an dem die uebrigen
  // gelesen werden (so sieht nichts nach Gitter aus)
  const KARTE_FELDER = `
const int N_FELD = 12;
uniform vec4 u_feld[N_FELD];   // x Feinheit, y Versatz, z Schichten, w 1 = am verzerrten Ort lesen
uniform int u_felder;
float feld[N_FELD];
vec3 felderRechnen(vec3 p, float verzerrung) {
  vec3 pw = p;
  for (int i = 0; i < u_felder; i++) {
    vec4 e = u_feld[i];
    feld[i] = fbmG((e.w > 0.5 ? pw : p) * e.x + e.y * vec3(1.0, 1.31, 0.77), int(e.z));
    if (i == 2) pw = p + verzerrung * vec3(feld[0], feld[1], feld[2]);
  }
  return pw;
}
`;
  // Krater in mehreren Groessenstufen. Je Stufe ein Gitter im Raum, je Zelle hoechstens ein
  // Krater; gezaehlt werden die, deren Mitte nah an der Kugelflaeche liegt. Jede Stufe hat doppelt
  // so feine Zellen -- so gibt es von den kleinen viermal so viele wie von den naechstgroesseren,
  // wie in der Natur. Ergebnis: x Hoehe (Mulde unter, Wall ueber null, im Mass des Radius),
  // y frischer heller Auswurf, z Boden (0..1)
  const KARTE_KRATER = `
vec3 kraterStufen(vec3 p, float f, int stufen, vec4 haeufig, float saat) {
  vec3 erg = vec3(0.0);
  for (int s = 0; s < stufen; s++) {
    vec3 zelle = floor(p * f);
    for (int n = 0; n < 27 * u_eins; n++) {
      vec3 z = zelle + vec3(float(n % 3), float((n / 3) % 3), float(n / 9)) - 1.0;
      vec3 m = z + hash33(z + saat + float(s) * 7.31);
      vec3 h = hash33(z + saat + float(s) * 7.31 + 19.19);
      if (abs(length(m) - f) > 0.5 || h.x > haeufig[s]) continue;
      float rad = mix(0.13, 0.45, h.y * h.y) / f;
      float r = length(p - normalize(m)) / rad;
      if (r > 2.8) continue;
      float form = r < 1.0 ? mix(-1.0, 0.42, r * r * r) : 0.42 * exp(-(r - 1.0) * 3.6);
      erg.x += form * rad;
      erg.y += step(0.84, h.z) * exp(-r * r * 0.45);
      erg.z = max(erg.z, 1.0 - smoothstep(0.55, 0.95, r));
    }
    f *= 2.0;
  }
  return erg;
}
`;
  // -- fels --
  // Felder: 0-2 Verzerrung, 3 grosse Flecken, 4 Zungen, 5 Staub, 6 Zeichnung im Basalt, 7 Hoehe,
  // 8 Hochland, 9 Zacken der Schlucht, 10 Lappen der Polkappe, 11 feine Sprenkel
  const FELDER_FELS = [[1.3, 3.1, 4, 0], [1.3, 13.4, 4, 0], [1.3, 25.5, 4, 0], [1.6, 1.7, 3, 1], [4.3, 9.2, 6, 1], [2.1, 21, 5, 1],
    [7, 4, 4, 1], [2.4, 60, 5, 1], [1.2, 50, 3, 1], [22, 8, 4, 0], [5, 30, 4, 0], [17, 44, 4, 1]];
  const KARTE_FELS = KARTE_KOPF + KARTE_FELDER + KARTE_KRATER + `
void main() {
  vec3 p = kugelpunkt(v_uv);
  float lat = asin(clamp(p.y, -1.0, 1.0)), lon = atan(p.x, p.z);
  felderRechnen(p, 0.26);
  // dunkle Basaltgebiete: grosse Flecken mit Zungen, bevorzugt in einem Guertel suedlich des
  // Aequators; der Wind hat helle Staubfahnen hineingetragen
  float guertel = 0.36 * exp(-pow((lat + 0.36) / 0.42, 2.0)) + 0.26 * exp(-pow((lat - 0.82) / 0.20, 2.0));
  float gebiet = feld[3] + feld[4] * 0.42 + guertel - 0.33;
  float dunkel = smoothstep(-0.015, 0.045, gebiet);
  dunkel *= 1.0 - 0.6 * smoothstep(0.02, 0.28, feld[6] + 0.5 * feld[11]) * (1.0 - smoothstep(0.08, 0.40, gebiet));
  float tief = smoothstep(0.10, 0.45, gebiet);
  // Staub: helle, butterfarbene Hochflaechen und stumpfere, roetere Gegenden
  float st = smoothstep(-0.35, 0.40, feld[5] + 0.3 * feld[3]);
  vec3 staub = mix(farbe8(176.0, 115.0, 85.0), farbe8(244.0, 160.0, 116.0), st) * (1.0 + 0.12 * feld[11]);
  vec3 basalt = mix(farbe8(118.0, 92.0, 80.0), farbe8(92.0, 78.0, 72.0), tief) * (1.0 + 0.16 * feld[6]);
  vec3 farbe = mix(staub, basalt, dunkel * 0.94);
  float hoehe = 0.035 * feld[7] - 0.010 * dunkel;

  // ein helles, staubgefuelltes Becken im Sueden
  float becken = 1.0 - smoothstep(0.70, 1.0, bogen(p, richtung(70.0, -43.0)) / 0.30 + 0.22 * feld[4]);
  farbe = mix(farbe, farbe8(250.0, 172.0, 126.0), 0.55 * becken);
  hoehe -= 0.02 * becken;

  // Krater: wenige grosse, viele kleine, im alten Hochland dichter. In der Farbe kaum zu sehen
  // (etwas dunkler Sand am Boden, selten heller Auswurf) -- sie zeigen sich als Relief am Rand des Lichts.
  float hochland = smoothstep(-0.25, 0.35, feld[8] - 0.5 * p.y);
  vec3 kr = kraterStufen(p, 7.0, 4 * u_eins, vec4(0.04, 0.16, 0.30, 0.34) + vec4(0.06, 0.30, 0.42, 0.42) * hochland, 1.0);
  hoehe += kr.x * 0.5;
  farbe *= 1.0 - 0.10 * kr.z * (1.0 - 0.6 * dunkel);
  farbe = mix(farbe, farbe8(250.0, 176.0, 130.0), clamp(kr.y, 0.0, 1.0) * 0.14);

  // eine lange Schlucht nahe dem Aequator: dunkel, gezackt, in der Mitte am breitesten
  vec3 a1 = richtung(-94.0, -5.0), a2 = richtung(-50.0, -14.0);
  vec3 nG = normalize(cross(a1, a2));
  vec3 pp = normalize(p - nG * dot(p, nG));
  float lang = atan(dot(cross(a1, pp), nG), dot(a1, pp)) / bogen(a1, a2);
  float quer = abs(asin(clamp(dot(p, nG), -1.0, 1.0)) + 0.012 * feld[9] + 0.02 * feld[6]);
  float breite = 0.024 * (0.10 + pow(sin(clamp(lang, 0.0, 1.0) * PI), 1.5)) * clamp(1.0 + 1.1 * feld[4] + 0.6 * feld[11], 0.6, 1.7);
  float schlucht = (1.0 - smoothstep(0.65 * breite, breite, quer)) * step(0.0, lang) * step(lang, 1.0);
  farbe *= 1.0 - 0.34 * schlucht;
  hoehe -= 0.022 * schlucht;

  // vier Schildvulkane auf einer Schwelle: flache Kegel mit dunklerem Gipfel
  for (int i = 0; i < 4 * u_eins; i++) {
    vec3 v = i == 0 ? richtung(-128.0, 17.0) : i == 1 ? richtung(-110.0, 1.0) : i == 2 ? richtung(-116.0, -9.0) : richtung(-106.0, 11.0);
    float dv = bogen(p, v) / (i == 0 ? 0.085 : 0.05);
    hoehe += 0.016 * exp(-dv * dv * 2.0);
    farbe *= 1.0 - 0.18 * exp(-dv * dv * 9.0);
  }

  // die Polkappe im Norden: klein, mit gelapptem Rand; davor ein dunkler Kragen (Duenen) und ein
  // Saum aus Reif, im Eis feine Rinnen, die spiralig nach aussen laufen
  // (der Rand ausgefranst, und die Kappe in zwei Stufen: ein heller Kern auf einer etwas
  // dunkleren Terrasse -- ein einziger glatter weisser Fleck saehe aufgeklebt aus)
  float lappen = 0.045 * feld[10] + 0.02 * sin(3.0 * lon + 1.0) + 0.022 * feld[11];
  float kappe = 0.6 * smoothstep(0.0, 0.010, lat - (1.385 - lappen)) + 0.4 * smoothstep(0.0, 0.010, lat - (1.43 - 0.7 * lappen));
  float kragen = smoothstep(0.0, 0.09, lat - (1.25 - 2.0 * lappen)) * (1.0 - kappe);
  farbe *= 1.0 - 0.34 * kragen;
  float reif = smoothstep(0.0, 0.05, lat - (1.33 - lappen)) * smoothstep(-0.2, 0.3, feld[11] + feld[6]);
  farbe = mix(farbe, farbe8(226.0, 214.0, 206.0), 0.5 * reif * (1.0 - kappe));
  float rinnen = 0.5 + 0.5 * sin(2.0 * lon + (PI * 0.5 - lat) * 46.0 + 2.5 * feld[10]);
  farbe = mix(farbe, farbe8(212.0, 214.0, 222.0) * (0.80 + 0.20 * smoothstep(0.15, 0.5, rinnen)) * (0.9 + 0.1 * kappe), min(1.0, kappe * 1.6));
  hoehe += 0.010 * kappe;
  // (zehn Prozent zum Grau: unter der Filmkurve wirkte das Orange sonst wie gemalt)
  farbe = mix(vec3(dot(farbe, vec3(0.2126, 0.7152, 0.0722))), farbe, 0.88);
  // (ein Hauch Streuung gegen Stufen in der Hoehe)
  o = vec4(farbe, clamp(0.5 + hoehe * 9.0 + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0));
}`;
  // -- mond --
  // Felder: 0-2 Verzerrung (macht aus den Kreisen der Becken Umrisse), 3 Ufer, 4 Hochland, 5 Lava,
  // 6 Hoehe, 7 Farbton, 8 Luecken der Strahlen
  const FELDER_MOND = [[2.2, 2, 3, 0], [2.2, 17, 3, 0], [2.2, 31, 3, 0], [7, 7, 5, 1], [6, 5, 5, 0], [3.5, 11, 4, 1], [3, 40, 5, 0], [2.2, 70, 3, 0], [46, 3, 2, 0]];
  const KARTE_MOND = KARTE_KOPF + KARTE_FELDER + KARTE_KRATER + `
// Meere: Laenge, Breite, Radius in Grad (der erdzugewandten Seite nachempfunden; die Rueckseite fast ohne)
const int MEERE = 22;
const vec3 MEER[MEERE] = vec3[](
  vec3(-16.0, 33.0, 18.5), vec3(17.5, 28.0, 11.5), vec3(31.0, 8.5, 13.5), vec3(59.0, 17.0, 8.5), vec3(51.0, -8.0, 10.5),
  vec3(35.0, -15.0, 5.5), vec3(-17.0, -21.0, 11.0), vec3(-39.0, -24.0, 6.5), vec3(-55.0, 20.0, 17.0), vec3(-45.0, 4.0, 13.0),
  vec3(-62.0, 38.0, 10.0), vec3(-24.0, -9.0, 7.0), vec3(-31.0, 8.0, 8.0), vec3(-26.0, 56.0, 6.0), vec3(0.0, 57.0, 6.0),
  vec3(25.0, 55.0, 6.0), vec3(10.0, 14.0, 6.0), vec3(-68.0, -3.0, 7.0), vec3(147.0, 27.0, 4.5), vec3(129.0, -20.0, 2.6),
  vec3(-93.0, -19.0, 4.5), vec3(87.0, -2.0, 3.5));
// Strahlenkrater: Laenge, Breite, Reichweite der Strahlen in Grad, Staerke
const int STRAHLER = 9;
const vec4 STRAHL[STRAHLER] = vec4[](
  vec4(-11.2, -43.3, 46.0, 1.0), vec4(-20.0, 9.6, 21.0, 0.8), vec4(-38.0, 8.1, 11.0, 0.7), vec4(-47.4, 23.7, 6.0, 1.0), vec4(61.0, -8.9, 9.0, 0.5),
  vec4(47.0, 16.1, 8.0, 0.7), vec4(103.0, 36.0, 24.0, 0.8), vec4(-163.0, 22.0, 30.0, 0.8), vec4(122.0, -6.0, 16.0, 0.6));
void main() {
  vec3 p = kugelpunkt(v_uv);
  vec3 pw = normalize(felderRechnen(p, 0.2));
  // Meere: Becken mit unregelmaessigem Ufer (Buchten, ueberflutete Krater am Rand), die
  // ineinander laufen; zur Mitte hin dunkler, und jedes Meer hat seinen eigenen Ton -- runde
  // Flecken in einem Grau sehen gezeichnet aus
  float frei = 1.0, tiefe = 0.0, meerTon = 1.0;
  for (int i = 0; i < MEERE * u_eins; i++) {
    float w = bogen(pw, richtung(MEER[i].x, MEER[i].y)) / (radians(MEER[i].z) * 1.14);
    float m = 1.0 - smoothstep(0.88, 0.98, w + feld[3] * 0.42 + feld[5] * 0.22);
    frei *= 1.0 - m;
    tiefe = max(tiefe, m * (1.0 - min(w, 1.0)));
    meerTon = mix(meerTon, 0.80 + 0.40 * hash11(float(i) * 7.13 + 0.5), m);
  }
  float meer = 1.0 - frei;
  float ufer = 4.0 * meer * (1.0 - meer);
  // Krater: im Hochland dicht an dicht, in den Meeren (juenger) nur wenige. In der Farbe fast
  // unsichtbar -- sie zeigen sich als Relief am Rand des Lichts.
  float dicht = 1.0 - 0.75 * meer;
  vec3 kr = kraterStufen(p, 8.0, 4 * u_eins, vec4(0.10, 0.45, 0.62, 0.7) * dicht, 11.0);
  float hoehe = kr.x * 0.6 + 0.03 * feld[6] * (1.0 - meer) - 0.012 * meer;

  float hell = mix(0.36 * (1.0 + 0.30 * feld[4] + 0.16 * feld[6]), 0.175 * meerTon * (1.0 + 0.30 * feld[5] + 0.2 * feld[3]) * (1.0 - 0.24 * tiefe), meer);
  hell += 0.05 * ufer * (0.6 + feld[4]);   // hellere, runzlige Raender der Meere
  hell *= 1.0 - 0.05 * kr.z * (1.0 - meer);
  hell += 0.04 * clamp(kr.y, 0.0, 1.5);
  // Strahlen: helle Speichen um junge Krater, nach aussen duenner und lueckig
  for (int i = 0; i < STRAHLER * u_eins; i++) {
    vec3 c = richtung(STRAHL[i].x, STRAHL[i].y);
    float dd = bogen(p, c), L = radians(STRAHL[i].z);
    if (dd > L) continue;
    vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), c)), e2 = cross(c, e1);
    vec2 az = normalize(vec2(dot(p, e1), dot(p, e2)) + 1e-5);
    float breit = rausch(az * 3.1 + float(i) * 5.3), fein = rausch(az * 12.0 + float(i) * 9.1);
    float speiche = smoothstep(0.50, 0.85, breit) * (0.45 + 0.55 * fein) + 0.7 * pow(fein, 6.0);
    float fall = exp(-dd / (L * 0.42)) * (1.0 - smoothstep(0.7 * L, L, dd));
    float kern = exp(-pow(dd / (L * 0.06 + 0.012), 2.0));
    hell += STRAHL[i].w * (0.45 * kern + 0.34 * speiche * fall * (0.75 + 0.6 * feld[8]));
  }
  // ein Hauch Farbe: das Hochland warm, die Meere verschieden, mal blaeulich, mal braeunlich
  vec3 farbe = hell * mix(vec3(1.0, 0.985, 0.955), mix(vec3(0.96, 0.98, 1.03), vec3(1.05, 0.99, 0.93), 0.5 + 0.8 * feld[7]), meer);
  o = vec4(farbe, clamp(0.5 + hoehe * 9.0 + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0));
}`;
  // -- die Riesen (gas, ring, eis): ein Programm, die Unterschiede kommen als Tabellen --
  const KARTE_RIESE = KARTE_KOPF + `
const int N_BAND = 24, N_WIRBEL = 16, N_SCHLEIER = 8;
uniform vec4 u_band[N_BAND];          // rgb Farbe, w untere Kante (Breite im Bogenmass)
uniform vec4 u_bandArt[N_BAND];       // x Weiche der Kante, y Unruhe, z Zug (Versatz in der Laenge), w Wolkenzeichnung
uniform int u_baender;
uniform vec4 u_wirbel[N_WIRBEL];      // Laenge, Breite, Halbachsen laengs und quer (Bogenmass)
uniform vec4 u_wirbelFarbe[N_WIRBEL]; // rgb, a Deckung
uniform vec4 u_wirbelArt[N_WIRBEL];   // x Verdrehung, y dunkler Kragen, z wie stark die Baender ausweichen, w helle Mulde ringsum
uniform int u_wirbelZahl;
uniform vec4 u_stroemung;             // x Staerke, y Feinheit laengs, z Feinheit quer, w Saat
uniform vec4 u_feston;                // x Breite, auf der sie haengen, y Anzahl, z Staerke, w Laenge
uniform vec3 u_festonFarbe;
uniform vec3 u_mulde;                 // Farbe der hellen Mulde um einen grossen Wirbel
uniform vec4 u_schleier[N_SCHLEIER];  // Laenge, Breite, halbe Laenge, halbe Dicke
uniform int u_schleierZahl;
uniform vec4 u_pol;                   // rgb Farbe der Polgebiete, a ab welcher Breite
uniform vec4 u_fein;                  // x Kontrast feiner Streifen, y ihre Feinheit, z Kontrast der Wolken, w Kontrast grosser Flecken
uniform vec2 u_scher;                 // Scherung der Jets: x Versatz in der Laenge je Schritt (Bogenmass), y Feinheit in der Breite

// Gradientenrauschen mit seiner Ableitung (x Wert, yzw Ableitung nach dem Ort)
vec4 gradA(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec3 ga = hash33(i) * 2.0 - 1.0, gb = hash33(i + vec3(1.0, 0.0, 0.0)) * 2.0 - 1.0;
  vec3 gc = hash33(i + vec3(0.0, 1.0, 0.0)) * 2.0 - 1.0, gd = hash33(i + vec3(1.0, 1.0, 0.0)) * 2.0 - 1.0;
  vec3 ge = hash33(i + vec3(0.0, 0.0, 1.0)) * 2.0 - 1.0, gf = hash33(i + vec3(1.0, 0.0, 1.0)) * 2.0 - 1.0;
  vec3 gg = hash33(i + vec3(0.0, 1.0, 1.0)) * 2.0 - 1.0, gh = hash33(i + vec3(1.0, 1.0, 1.0)) * 2.0 - 1.0;
  float va = dot(ga, f), vb = dot(gb, f - vec3(1.0, 0.0, 0.0)), vc = dot(gc, f - vec3(0.0, 1.0, 0.0)), vd = dot(gd, f - vec3(1.0, 1.0, 0.0));
  float ve = dot(ge, f - vec3(0.0, 0.0, 1.0)), vf = dot(gf, f - vec3(1.0, 0.0, 1.0)), vg = dot(gg, f - vec3(0.0, 1.0, 1.0)), vh = dot(gh, f - vec3(1.0, 1.0, 1.0));
  float w = va + u.x * (vb - va) + u.y * (vc - va) + u.z * (ve - va) + u.x * u.y * (va - vb - vc + vd) + u.y * u.z * (va - vc - ve + vg)
          + u.z * u.x * (va - vb - ve + vf) + u.x * u.y * u.z * (-va + vb + vc - vd + ve - vf - vg + vh);
  vec3 dw = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.z * (ge - ga) + u.x * u.y * (ga - gb - gc + gd) + u.y * u.z * (ga - gc - ge + gg)
          + u.z * u.x * (ga - gb - ge + gf) + u.x * u.y * u.z * (-ga + gb + gc - gd + ge - gf - gg + gh)
          + du * (vec3(vb - va, vc - va, ve - va) + u.yzx * vec3(va - vb - vc + vd, va - vc - ve + vg, va - vb - ve + vf)
                  + u.zxy * vec3(va - vb - ve + vf, va - vb - vc + vd, va - vc - ve + vg) + u.yzx * u.zxy * (-va + vb + vc - vd + ve - vf - vg + vh));
  return vec4(w, dw);
}
// Ort im Rauschen: ein Zylinder um die Achse -- in der Laenge geschlossen, laengs gestreckt
vec3 gebiet(vec2 q, float fl, float fb) { return vec3(sin(q.x) * fl, cos(q.x) * fl, q.y * fb); }
// Stromfunktion (x) aus zwei Schichten Rauschen und ihre Ableitungen nach Laenge (y) und Breite (z)
vec3 strom(vec2 q, float fl, float fb, float saat) {
  vec3 x = gebiet(q, fl, fb) + saat;
  float w = 0.0, a = 1.0, f = 1.0;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 2 * u_eins; i++) {
    vec4 n = gradA(x * f + 13.1 * float(i));
    w += a * n.x; g += a * f * n.yzw;
    a *= 0.5; f *= 2.07;
  }
  return vec3(w, dot(g.xy, vec2(cos(q.x), -sin(q.x)) * fl), g.z * fb);
}
// Farbe und Art des Bands in einer Breite
void band(float lat, out vec3 farbe, out vec4 art) {
  farbe = u_band[0].rgb; art = u_bandArt[0];
  for (int i = 1; i < u_baender; i++) {
    float k = smoothstep(-u_bandArt[i].x, u_bandArt[i].x, lat - u_band[i].w);
    farbe = mix(farbe, u_band[i].rgb, k);
    art = mix(art, u_bandArt[i], k);
  }
}
void main() {
  float lon = (v_uv.x - 0.5) * TAU, lat = (v_uv.y - 0.5) * PI;
  vec3 p = kugelpunkt(v_uv);
  vec2 q = vec2(lon, lat);
  // 1. Wirbel: was um sie liegt, wird um ihre Mitte verdreht (innen stark, aussen gar nicht),
  //    und die Baender weichen ihnen aus wie Wasser einem Stein
  for (int i = 0; i < u_wirbelZahl; i++) {
    vec4 w = u_wirbel[i];
    float dl = lon - w.x; dl -= TAU * floor(dl / TAU + 0.5);
    vec2 e = vec2(dl * cos(w.y) / w.z, (lat - w.y) / w.w);
    float r2 = dot(e, e);
    if (r2 > 16.0) continue;
    float ang = u_wirbelArt[i].x * exp(-r2 * 1.1), ca = cos(ang), sa = sin(ang);
    vec2 e2 = vec2(ca * e.x - sa * e.y, sa * e.x + ca * e.y);
    float aus = u_wirbelArt[i].z * exp(-r2 * 0.45) * smoothstep(0.0, 1.0, r2);
    q += vec2((e2.x - e.x) * w.z / cos(w.y), (e2.y - e.y) * w.w - aus * w.w * e.y / max(sqrt(r2), 0.5));
  }
  // (hinter dem grossen Sturm, in seinem Guertel, ist die Stroemung auf einer langen Strecke
  // aufgewuehlt: sein Nachlauf)
  vec4 w0 = u_wirbel[0];
  float hinter = lon - w0.x; hinter -= TAU * floor(hinter / TAU + 0.5); hinter *= cos(w0.y) / w0.z;
  float nachlauf = u_wirbelArt[0].w * smoothstep(0.9, 1.9, hinter) * (1.0 - smoothstep(4.0, 9.0, hinter)) * exp(-pow((lat - w0.y - 0.4 * w0.w) / (1.5 * w0.w), 2.0));
  // 2. Stroemung: den Ort rueckwaerts durch ein Feld aus Wirbeln tragen (sechs Schritte durch
  //    grosse, vier durch kleinere, drei durch kleine). Laengs der Baender viel weiter als quer: so
  //    bekommen die Raender Wellen, Fahnen und kleine Zacken in gemischten Groessen. (Nichts feiner
  //    als zwei, drei Bildpunkte der Karte -- sonst wird aus Wolken Griess.)
  float fl = u_stroemung.y, fb = u_stroemung.z;
  vec3 farbe; vec4 art;
  for (int i = 0; i < 13 * u_eins; i++) {
    float fein = i < 6 ? 1.0 : i < 10 ? 2.3 : 5.6;
    band(q.y, farbe, art);
    vec3 s = strom(vec2(q.x + art.z, q.y), fl * fein, fb * fein, u_stroemung.w + fein * 10.0);
    // (entlang der Baender wechseln lange ruhige Strecken mit fast geraden Raendern und wenige
    // aufgewuehlte -- ueberall gleich gewellte Raender sehen gemalt aus)
    float wechsel = 0.5 + 0.5 * sin(q.x * 2.0 + q.y * 9.0 + u_stroemung.w) * sin(q.x * 3.0 - q.y * 5.0 + 1.7);
    wechsel *= wechsel;
    q -= vec2(s.z, -s.y) * (u_stroemung.x * art.y * (0.15 + 2.2 * wechsel * wechsel + 2.5 * nachlauf) * (i < 6 ? 1.0 : i < 10 ? 0.07 : 0.016));
    // Scherung: jede schmale Breite hat ihren eigenen Wind. Was die Wirbel quer verschoben haben,
    // wird so laengs zu Faeden ausgezogen -- erst das macht aus marmorierten Raendern die langen,
    // feinen Schlieren der Fotos (die Wirbel allein geben ueberall dieselben Kringel)
    float jet = rausch(vec2(q.y * u_scher.y, 3.7)) - 0.5 + 0.6 * (rausch(vec2(q.y * u_scher.y * 2.7, 9.1)) - 0.5);
    q.x += u_scher.x * jet * (i < 6 ? 1.0 : 0.6);
  }
  // 3. Farbe des Bands am so gefundenen Ort. Eine einfarbige Flaeche je Band sieht gemalt aus:
  //    darueber liegt Zeichnung in jeder Groesse bis hinab zu zwei, drei Bildpunkten der Karte,
  //    alles laengs gestreckt und am verwehten Ort gelesen (so folgt es der Stroemung):
  //    0 grosse Flecken, 1 Schlieren, 2 Flecken der Polgebiete (rund), 3 Faeden, 4 feinste
  //    Koernung, 5 wo ein Band aufgewuehlt ist und wo ruhig
  band(q.y, farbe, art);
  float pol = smoothstep(u_pol.a, u_pol.a + 0.30, abs(lat));
  vec2 qz = vec2(q.x + art.z, q.y);
  float r3[6];
  for (int i = 0; i < 6 * u_eins; i++) {
    vec3 wo = i == 0 ? gebiet(qz, 1.3, 5.0) + 3.7 : i == 1 ? gebiet(qz, fl * 0.8, fb * 3.0) + 5.0 : i == 2 ? p * 11.0 + 2.0
            : i == 3 ? gebiet(qz, fl * 4.5, fb * 6.5) + 11.0 : i == 4 ? gebiet(qz, fl * 13.0, fb * 12.0) + 23.0 : gebiet(qz, 2.3, 3.5) + 31.0;
    r3[i] = fbmG(wo, i == 2 ? 4 : i == 4 || i == 5 ? 2 : 3);
  }
  float guertel = smoothstep(0.7, 0.95, art.w);                       // 1 im dunklen Guertel, 0 in der hellen Zone
  float aktiv = max(smoothstep(-0.12, 0.30, r3[5]), nachlauf);        // aufgewuehlte Strecken wechseln mit ruhigen
  farbe *= 1.0 + u_fein.w * (1.0 - pol) * r3[0] * vec3(1.3, 1.0, 0.6);
  // (schmale Baender in vier Breiten, jedes laeuft mit der Stroemung um den ganzen Koerper; die
  // dunkleren sind zugleich die braeunlicheren)
  float streifen = 0.0, sa = 1.0, sf = u_fein.y;
  for (int i = 0; i < 4 * u_eins; i++) {
    streifen += sa * (rausch(vec2(q.y * sf, 7.3 + 5.1 * float(i))) - 0.5);
    sa *= 0.62; sf *= 2.1;
  }
  farbe *= 1.0 + u_fein.x * streifen * vec3(0.85, 1.0, 1.2);
  // feinste Faeden, zwei, drei Bildpunkte der Karte breit, die nach einer Strecke abreissen; im
  // Guertel deutlicher. Dazu wechselt der Guertel laengs seinen Ton: mal rostiger, mal grauer.
  float faden = rausch(vec2(q.y * 140.0, sin(q.x) * 1.6 + cos(q.x) * 0.7 + 3.0)) - 0.5;
  faden += 0.6 * (rausch(vec2(q.y * 330.0, sin(q.x) * 3.1 + 11.0)) - 0.5);
  farbe *= 1.0 + u_fein.x * mix(0.30, 0.65, guertel) * faden * vec3(0.9, 1.0, 1.1);
  farbe *= mix(vec3(1.0), vec3(1.07, 0.98, 0.86), u_fein.w * 4.0 * guertel * smoothstep(-0.25, 0.30, r3[0] + 0.4 * r3[5]));
  // Schlieren, Faeden, Koernung: im Guertel kraeftig, in der Zone verhalten
  float zeichnung = 0.55 * r3[1] + 0.45 * r3[3] + 0.32 * r3[4];
  farbe *= 1.0 + u_fein.z * (1.0 - pol) * art.w * mix(0.65, 1.25, aktiv) * zeichnung * vec3(0.92, 1.0, 1.1);
  // im Guertel: dunkle, braunere Barren mit klarem Rand, und wo er aufgewuehlt ist, helle Risse,
  // durch die das Weiss der Zonen zieht
  float staerke = u_fein.z * guertel * (1.0 - pol);
  farbe *= 1.0 - 0.55 * staerke * smoothstep(0.16, 0.40, -(r3[1] + 0.7 * r3[3])) * vec3(0.8, 1.0, 1.2);
  farbe = mix(farbe, u_mulde, min(1.0, 1.1 * staerke * aktiv) * smoothstep(0.20, 0.46, 0.8 * r3[1] + 0.8 * r3[3] + 0.3 * r3[4]));
  // in der Zone: zu den Kanten und in grossen Feldern gelblicher und etwas dunkler (nie ein einziger heller Ton)
  farbe *= 1.0 - u_fein.w * (1.0 - guertel) * (1.0 - pol) * smoothstep(-0.05, 0.45, r3[5] - 0.6 * r3[0]) * vec3(0.35, 0.6, 1.1);

  // 4. Girlanden: dunkle blaugraue Fahnen, die von einer Guertelkante zum Aequator haengen
  //    und dabei zurueckbleiben
  if (u_feston.z > 0.0) {
    float n = u_feston.y, x = (q.x / TAU + 0.5) * n;
    float nr = floor(x), ab = (fract(x) + 0.35 * (hash11(nr + 3.0) - 0.5)) * TAU / n;   // Abstand hinter dem Ansatz
    float lange = u_feston.w * (0.6 + 0.8 * hash11(nr + 9.0));
    float sink = radians(5.5) * (1.0 - exp(-ab / (0.35 * lange)));
    float dick = radians(0.6) * (1.0 + 2.2 * ab / lange);
    float fahne = exp(-pow((q.y - (u_feston.x - sink)) / dick, 2.0)) * smoothstep(lange, 0.25 * lange, ab) * smoothstep(-0.01, 0.02, ab);
    float ansatz = exp(-pow((q.y - u_feston.x + radians(0.6)) / radians(1.3), 2.0) - pow(ab / radians(3.5), 2.0));
    farbe = mix(farbe, u_festonFarbe, u_feston.z * clamp(fahne * (0.5 + hash11(nr + 5.0)) + ansatz, 0.0, 1.0));
  }
  // 5. die Wirbel selbst: Farbe, darin die verdrehten Baender als Spirale, aussen ein Kragen
  for (int i = 0; i < u_wirbelZahl; i++) {
    vec4 w = u_wirbel[i];
    float dl = lon - w.x; dl -= TAU * floor(dl / TAU + 0.5);
    float r = length(vec2(dl * cos(w.y) / w.z, (lat - w.y) / w.w));
    if (r > 3.0) continue;
    float hl = dot(farbe, vec3(0.2126, 0.7152, 0.0722));
    // (innen keine glatte Flaeche: die mitverdrehte Zeichnung bleibt als Spirale stehen, die Mitte ist dunkler)
    vec3 ton = u_wirbelFarbe[i].rgb * mix(1.0, hl / max(dot(u_wirbelFarbe[i].rgb, vec3(0.2126, 0.7152, 0.0722)), 0.02), 0.14);
    ton *= (1.0 + 0.9 * u_fein.z * zeichnung) * mix(0.84, 1.06, smoothstep(0.1, 0.75, r));
    if (i == 0) {
      // der grosse Sturm ist keine Flaeche: ein roter Kragen, innen hellere, spiralig gewundene
      // Wolkenarme, die Mitte ruhig
      vec2 el = vec2(dl * cos(w.y) / w.z, (lat - w.y) / w.w);
      float arm = 0.5 + 0.5 * sin(2.0 * atan(el.y, el.x) - 11.0 * r + 5.0 * zeichnung);
      ton *= 1.0 + (0.18 * arm - 0.07) * smoothstep(0.12, 0.40, r) * (1.0 - smoothstep(0.70, 0.95, r));
      ton *= 1.0 - 0.20 * exp(-pow((r - 0.80) / 0.13, 2.0));
    }
    farbe = mix(farbe, ton, u_wirbelFarbe[i].a * (1.0 - smoothstep(0.55, 1.10, r)));
    farbe *= 1.0 - u_wirbelArt[i].y * exp(-pow((r - 1.02) / 0.17, 2.0));
    // die grossen liegen in einer hellen Mulde, die sie aus dem Guertel schneiden
    farbe = mix(farbe, u_mulde, u_wirbelArt[i].w * exp(-pow((r - 1.45) / 0.30, 2.0)));
  }
  // 6. Schleierwolken: duenne helle Streifen, faserig, an den Enden ausgefranst
  for (int i = 0; i < u_schleierZahl; i++) {
    vec4 sc = u_schleier[i];
    float dl = lon - sc.x; dl -= TAU * floor(dl / TAU + 0.5); dl *= cos(sc.y);
    float x = dl / sc.z;
    float y = (lat - sc.y - sc.w * (0.8 * sin(x * 3.0 + float(i) * 2.1) + 1.6 * x * (hash11(float(i) + 0.7) - 0.5))) / sc.w;
    float faser = 0.3 + 0.7 * rausch(vec2(dl * 90.0 + float(i) * 9.0, y * 0.7));
    // ein Hauptstrang und zwei kuerzere daneben
    float strang = exp(-y * y) * smoothstep(1.0, 0.35, abs(x))
                 + 0.6 * exp(-pow(y - 3.0, 2.0) * 1.5) * smoothstep(0.7, 0.15, abs(x + 0.2))
                 + 0.45 * exp(-pow(y + 2.6, 2.0) * 1.8) * smoothstep(0.55, 0.1, abs(x - 0.3));
    farbe = mix(farbe, vec3(0.80, 0.86, 0.93), min(0.85 * strang * faser, 1.0));
  }
  // 7. Polgebiete: keine Baender mehr, fleckig, zum Pol hin kuehler
  vec3 polFarbe = u_pol.rgb * mix(vec3(1.0), vec3(0.90, 0.98, 1.10), smoothstep(u_pol.a + 0.2, 1.5, abs(lat)));
  // (grosse Flecken, kleine helle und dunkle Wirbel, feine Koernung)
  // (kleine runde Zyklone, hell mit dunklem Saum, statt dunkler Striche; die Baender laufen
  // abgeschwaecht weiter -- eine einfarbige Haube saehe aufgesetzt aus)
  float zy = smoothstep(0.20, 0.30, r3[2]), saum = smoothstep(0.10, 0.20, r3[2]) * (1.0 - zy);
  float flecken = 0.35 * r3[2] + 0.25 * r3[4] + 0.22 * zy - 0.12 * saum;
  farbe = mix(farbe, mix(farbe, polFarbe, 0.75) * (1.0 + flecken * vec3(1.1, 1.0, 0.85)), pol * 0.85);
  o = vec4(farbe, 1.0);
}`;

  // ---- Tabellen der Riesen ----
  // Farben wie am Bildschirm (0..255), gerechnet wird im Licht. Die Filmkurve des Kerns macht
  // mittlere Toene satter und helle blasser; die Farben hier sind so gewaehlt, dass das fertige
  // Bild gedeckt und fotografisch wirkt.
  const licht8 = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  // Baender von Sued nach Nord: [obere Kante in Grad, r, g, b, Weiche der unteren Kante in Grad,
  // Unruhe, Zug, Wolkenzeichnung]
  const RIESEN = {
    gas: {
      // (Guertel nur maessig dunkler als die Zonen: auf Fotos ist der Unterschied kleiner, als man ihn malt)
      baender: [
        [-58, 120, 114, 108, 3, 0.25, 0, 0.6], [-50, 147, 135, 120, 1.6, 0.5, 0.5, 0.8], [-44.5, 150, 128, 110, 1.0, 0.9, -0.6, 1.0],
        [-38, 211, 190, 166, 0.9, 0.5, 0.6, 0.6], [-32, 150, 128, 110, 0.8, 1.0, -0.7, 1.0], [-22.5, 246, 220, 187, 0.7, 0.45, 0.8, 0.5],
        [-18, 152, 124, 104, 0.6, 1.3, -1.0, 1.1], [-13.5, 172, 145, 122, 1.0, 1.3, -0.3, 1.0], [-8, 146, 118, 100, 0.9, 1.2, 0.6, 1.1],
        [-1.3, 252, 211, 164, 0.7, 0.5, 1.2, 0.5], [1, 190, 164, 136, 0.6, 0.5, 1.5, 0.6], [7, 252, 211, 164, 0.6, 0.55, 1.2, 0.5],
        [17.5, 144, 117, 99, 0.55, 1.2, -1.0, 1.2], [23.5, 246, 220, 187, 0.7, 0.45, 0.9, 0.5], [27.5, 165, 134, 112, 0.6, 0.8, -1.1, 0.9],
        [35.5, 211, 190, 166, 0.8, 0.5, 0.7, 0.6], [40, 148, 132, 118, 0.9, 0.9, -0.6, 1.0], [46, 181, 166, 149, 1.2, 0.6, 0.5, 0.8],
        [53, 138, 126, 117, 1.6, 0.6, -0.3, 0.9], [90, 118, 114, 111, 3, 0.25, 0, 0.6],
      ],
      // Wirbel: [Laenge, Breite, Halbachse laengs, quer (Grad), r, g, b, Deckung, Verdrehung, Kragen, Ausweichen, helle Mulde]
      wirbel: [
        [20, -22.5, 9.5, 5.0, 186, 136, 114, 1.0, 1.4, 0.10, 0.9, 0.55], [-58, -33.5, 4.2, 2.8, 224, 181, 153, 0.8, 2.0, 0.15, 0.6],
        [-150, -41, 1.8, 1.3, 255, 246, 215, 0.6, 1.5, 0.12, 0.4], [-118, -41.3, 1.6, 1.2, 255, 246, 215, 0.6, 1.5, 0.12, 0.4],
        [-86, -40.8, 1.9, 1.3, 255, 246, 215, 0.6, 1.5, 0.12, 0.4], [-30, -41.2, 1.6, 1.2, 255, 246, 215, 0.6, 1.5, 0.12, 0.4],
        [8, -41, 1.8, 1.3, 255, 246, 215, 0.6, 1.5, 0.12, 0.4], [44, -40.7, 1.7, 1.2, 255, 246, 215, 0.6, 1.5, 0.12, 0.4],
        [96, -41.2, 1.9, 1.4, 255, 246, 215, 0.6, 1.5, 0.12, 0.4], [140, -41, 1.6, 1.2, 255, 246, 215, 0.6, 1.5, 0.12, 0.4],
        [-100, 16.5, 3.4, 1.2, 102, 81, 70, 0.75, 0.8, 0, 0.2], [-20, 16.3, 3.0, 1.1, 102, 81, 70, 0.75, 0.8, 0, 0.2],
        [70, 16.6, 3.6, 1.2, 102, 81, 70, 0.75, 0.8, 0, 0.2], [130, 19.5, 2.2, 1.5, 255, 246, 215, 0.6, 1.5, 0.1, 0.4],
        [-60, 41, 1.8, 1.3, 240, 228, 205, 0.6, 1.5, 0.12, 0.4], [30, 41.5, 1.7, 1.2, 240, 228, 205, 0.6, 1.5, 0.12, 0.4],
      ],
      stroemung: [0.0013, 4, 14, 3], zug: 0.04,
      feston: [7, 12, 0.75, 24], festonFarbe: [98, 108, 126], mulde: [246, 220, 187],
      schleier: [],
      pol: [128, 120, 112, 62], fein: [0.26, 22, 0.55, 0.18], saett: 0.78, scher: [0.075, 34],
    },
    ring: {
      baender: [
        [-72, 160, 150, 128, 4, 0.2, 0, 0.5], [-58, 181, 159, 126, 2.5, 0.3, 0.3, 0.5], [-48, 211, 179, 135, 2, 0.35, -0.4, 0.5],
        [-40, 193, 166, 128, 1.6, 0.4, 0.4, 0.6], [-30, 229, 190, 140, 1.6, 0.35, -0.4, 0.5], [-22, 211, 179, 135, 1.4, 0.4, 0.5, 0.6],
        [-14, 255, 207, 147, 1.4, 0.35, -0.5, 0.5], [-6, 229, 190, 140, 1.2, 0.4, 0.6, 0.6], [8, 255, 224, 157, 1.2, 0.3, 1.0, 0.4],
        [16, 229, 190, 140, 1.2, 0.4, -0.6, 0.6], [26, 255, 207, 147, 1.4, 0.35, 0.5, 0.5], [36, 211, 179, 135, 1.6, 0.4, -0.4, 0.6],
        [46, 229, 190, 140, 1.6, 0.35, 0.4, 0.5], [58, 193, 166, 128, 2, 0.35, -0.3, 0.5], [72, 184, 166, 134, 2.5, 0.3, 0.2, 0.5],
        [90, 166, 156, 134, 4, 0.2, 0, 0.5],
      ],
      wirbel: [
        [40, 35, 2.6, 1.6, 255, 232, 180, 0.6, 1.2, 0.05, 0.3], [-110, -38, 2.2, 1.4, 255, 228, 176, 0.5, 1.2, 0.05, 0.3],
        [150, -47, 1.8, 1.2, 255, 226, 174, 0.5, 1.0, 0.05, 0.3],
      ],
      stroemung: [0.0014, 4, 16, 11], zug: 0.03,
      feston: [0, 0, 0, 0], festonFarbe: [0, 0, 0], mulde: [255, 224, 157],
      schleier: [],
      pol: [176, 164, 138, 68], fein: [0.06, 80, 0.06, 0.04], saett: 0.92, scher: [0.015, 30],
    },
    eis: {
      baender: [
        [-65, 44, 76, 152, 5, 0.25, 0, 0.4], [-48, 58, 98, 190, 4, 0.3, 0.3, 0.4], [-30, 46, 82, 166, 3.5, 0.3, -0.3, 0.4],
        [-12, 62, 104, 200, 3.5, 0.3, 0.3, 0.4], [10, 48, 86, 174, 3.5, 0.3, -0.3, 0.4], [30, 64, 108, 206, 3.5, 0.3, 0.3, 0.4],
        [55, 48, 86, 174, 4, 0.3, -0.2, 0.4], [90, 42, 74, 150, 5, 0.25, 0, 0.4],
      ],
      wirbel: [
        [-95, -21, 11, 6, 30, 50, 104, 0.85, 1.2, 0, 0.5], [70, -52, 4, 3, 32, 54, 110, 0.7, 1.0, 0, 0.4],
        [75, -24, 8, 4.5, 32, 52, 108, 0.8, 1.2, 0, 0.5], [-10, 18, 5, 3, 34, 56, 112, 0.6, 1.0, 0, 0.4],
      ],
      stroemung: [0.0012, 4, 12, 23], zug: 0.03,
      feston: [0, 0, 0, 0], festonFarbe: [0, 0, 0], mulde: [60, 102, 200],
      // Schleier: [Laenge, Breite, halbe Laenge, halbe Dicke] in Grad
      // (ueber den ganzen Umfang verteilt, verschieden lang und dick: von jeder Seite sieht man
      // eine Gruppe, nicht einen einzelnen Strich; zwei begleiten die dunklen Flecken)
      schleier: [[-95, -27.8, 9, 0.6], [-40, -41, 6, 0.5], [-130, 27, 17, 0.45], [-60, 34, 10, 0.7], [0, -8, 13, 0.55], [150, -31, 9, 0.5], [40, 24, 14, 0.6], [75, -30.5, 8, 0.65]],
      pol: [44, 76, 152, 70], fein: [0.10, 50, 0.08, 0.07], saett: 0.72, scher: [0.01, 20],
    },
  };

  // ---- Zustand ----
  let gl = null;
  let lauf = 0;            // zaehlt die Aufrufe von einrichten(): Vorarbeit eines frueheren Laufs hoert auf
  let parallel = null;     // Erweiterung: Programme nebenher uebersetzen
  let programme = {};      // die drei Fassungen des Kugel-Programms und die drei Programme der Karten
  let karten = {};         // je Art: { tex, zeile (so weit ist sie gebacken), fertig }
  let ringProfil = null;
  let backRahmen = null;   // Zwischenbild-Rahmen, in den die Karten gezeichnet werden
  const welten = [null, null];   // die Koerper im Raum (Rechner / Handy: dort stehen sie naeher an der Bahn)
  let abgang = null;             // { B, H, klein, ab: [...] }: ab welchem Flugfortschritt jeder Koerper vorbei ist
  const matrix = new Float32Array(9);

  // ---- Die Ringe: Dichte und Farbe ueber dem Radius ----
  // Ein Streifen Textur von RING_R0 bis RING_R1 Radien. Die Dichte folgt dem Aufbau der
  // Saturnringe: C-Ring duenn mit ein paar dichteren Stufen, B-Ring dicht bis undurchsichtig,
  // Cassini-Teilung fast leer, A-Ring mittel mit der Encke-Luecke, weit draussen der schmale F-Ring;
  // darueber feines Rauschen in mehreren Groessen (die vielen schmalen Ringe).
  function ringProfilBauen(n) {
    const z = K.zufall(52017), gitter = new Float32Array(4096);
    for (let i = 0; i < gitter.length; i++) gitter[i] = z();
    const rausch = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return misch(gitter[i & 4095], gitter[(i + 1) & 4095], u); };
    const kante = (x, bei, weite) => K.glatt(clamp((x - bei) / weite + 0.5, 0, 1));
    const stufe = (x, von, bis, weite) => kante(x, von, weite) * (1 - kante(x, bis, weite));
    const daten = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const r = RING_R0 + ((RING_R1 - RING_R0) * (i + 0.5)) / n;
      const fein = 0.55 * rausch(r * 230) + 0.3 * rausch(r * 610 + 17) + 0.15 * rausch(r * 1500 + 5);   // 0..1
      const grob = rausch(r * 46 + 9);
      // optische Tiefe (senkrecht) der einzelnen Ringe
      let tau = 0;
      const c = stufe(r, 1.239, 1.526, 0.004);
      let tauC = 0.05 + 0.07 * (r - 1.239) / 0.287 + 0.03 * fein;
      for (const [a, b] of [[1.39, 1.398], [1.42, 1.43], [1.44, 1.449], [1.47, 1.478], [1.49, 1.502]]) tauC += 0.24 * stufe(r, a, b, 0.002);
      tauC *= 1 - stufe(r, 1.4515, 1.4565, 0.0015);
      tau += c * tauC;
      const b1 = stufe(r, 1.526, 1.95, 0.003);
      const tauB = misch(0.75, 1.5, kante(r, 1.64, 0.05)) + 1.6 * stufe(r, 1.71, 1.93, 0.05) + 1.2 * stufe(r, 1.74, 1.84, 0.03);
      // (der B-Ring ist eine dichte Lage Eis: optische Tiefe 2 bis 5, durch ihn scheint kein Stern;
      // die Unterschiede zwischen seinen Ringen zeigen sich in der Helligkeit, nicht als Loecher)
      tau += b1 * (1.8 + 0.9 * tauB * (0.45 + 1.1 * fein) * (0.8 + 0.4 * grob));
      const cas = stufe(r, 1.957, 2.025, 0.003);
      tau += cas * (0.03 + 0.09 * fein * fein + 0.22 * kante(r, 2.012, 0.02));
      const a1 = stufe(r, 2.025, 2.269, 0.003);
      let tauA = 0.5 + 0.4 * (1 - kante(r, 2.06, 0.04)) + 0.12 * (fein - 0.5);
      tauA *= 1 - stufe(r, 2.2118, 2.2162, 0.0012);
      tauA *= 1 - 0.7 * stufe(r, 2.2644, 2.2656, 0.0008);
      tau += a1 * tauA * 1.3;
      // (der F-Ring schwach: hell wie der A-Ring wirkte er klein als nachgezogener Umriss)
      tau += 0.26 * Math.exp(-Math.pow((r - 2.326) / 0.0035, 2));
      // Farbe der Teilchen: B hell und warm, C und die Teilung dunkler und grauer, A etwas kuehler
      const hellB = b1 * (0.86 + 0.14 * grob), dunkel = Math.max(c, cas);
      const f = [
        misch(misch(208, 222, kante(r, 1.75, 0.2)), 126, dunkel) * (1 - 0.06 * (1 - hellB)),
        misch(misch(186, 204, kante(r, 1.75, 0.2)), 112, dunkel) * (1 - 0.06 * (1 - hellB)),
        misch(misch(148, 170, kante(r, 1.75, 0.2)), 96, dunkel) * (1 - 0.06 * (1 - hellB)),
      ];
      if (a1 > 0.5 || r > 2.28) { f[0] = 202; f[1] = 190; f[2] = 168; }
      const hell = b1 > 0.5 ? 0.8 + 0.2 * fein * (0.7 + 0.6 * grob) : 0.9 + 0.1 * fein;
      // (die Textur haelt Farbwerte wie am Bildschirm, die Karte rechnet sie beim Lesen ins Licht)
      daten[i * 4] = Math.round(clamp(f[0] * hell, 0, 255));
      daten[i * 4 + 1] = Math.round(clamp(f[1] * hell, 0, 255));
      daten[i * 4 + 2] = Math.round(clamp(f[2] * hell, 0, 255));
      daten[i * 4 + 3] = Math.round(255 * (1 - Math.exp(-tau)));
    }
    return K.textur(null, { breite: n, hoehe: 1, daten, srgb: true, filter: "mip", wickeln: gl.CLAMP_TO_EDGE });
  }

  // ---- Programme ----
  // Das Uebersetzen der Karten-Programme dauert einige Zehntelsekunden. Wo der Browser es kann
  // (KHR_parallel_shader_compile), laeuft es nebenher, und hier wird nur nachgefragt, ob es
  // fertig ist. Angestossen wird ein Programm erst, wenn es gebraucht wird, und in der Vorarbeit
  // eines nach dem anderen: alle auf einmal, gleich nach dem Laden, belasten die Grafikkarte
  // genau dann, wenn auch der Kern und der Vorspann starten -- dann stockt die Seite doch.
  function programmBeginnen(name, vs, fs) {
    const prog = gl.createProgram();
    for (const [art, quelle] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(art);
      gl.shaderSource(sh, quelle);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(prog);
    return { name, vs, fs, prog, fertig: null };
  }
  // Das fertige Programm; null, solange es noch uebersetzt wird (mit `warten` wird gewartet)
  function programm(name, warten) {
    if (!programme[name]) {
      programme[name] = programmBeginnen(name, QUELLEN[name][0], QUELLEN[name][1]);
      if (!warten) return null;
    }
    const b = programme[name];
    if (b.fertig) return b.fertig;
    if (!warten && parallel && (!gl.getProgramParameter(b.prog, parallel.COMPLETION_STATUS_KHR) || (K.uebersetztNichts && !K.uebersetztNichts()))) return null;
    if (!gl.getProgramParameter(b.prog, gl.LINK_STATUS)) {
      // misslungen: der Kern uebersetzt noch einmal und meldet den Fehler mit den Quellzeilen.
      // (Das misslungene Programm wird nicht geloescht: nach einem geloeschten Programm zu fragen,
      // fuellt in manchen Browsern die Konsole mit Warnungen.)
      return (b.fertig = K.programm(name, b.vs, b.fs));
    }
    const prog = b.prog, u = {};
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const un = gl.getActiveUniform(prog, i).name.replace(/\[0\]$/, "");
      u[un] = gl.getUniformLocation(prog, un);
    }
    return (b.fertig = { name, prog, u, nimm() { gl.useProgram(prog); return this; } });
  }
  // Welche Fassung des Kugel-Programms eine Art braucht, und welches Programm ihre Karte zeichnet
  // (die drei Riesen teilen sich eines)
  const fassung = (art) => "planet-" + (art === "ring" ? "ring" : ARTEN[art].relief ? "relief" : "kugel");
  const kartenName = (art) => "karte-" + (RIESEN[art] ? "riese" : art);
  // Die Quellen der Programme, nach Namen
  const QUELLEN = {};
  for (const [f, schalter] of [["relief", "#define RELIEF\n"], ["kugel", ""], ["ring", "#define RING\n"]]) {
    QUELLEN["planet-" + f] = [KUGEL_VS, K.GLSL.kopf + schalter + KUGEL_FS];
  }
  for (const [k, quelle] of [["fels", KARTE_FELS], ["riese", KARTE_RIESE], ["mond", KARTE_MOND]]) QUELLEN["karte-" + k] = [K.GLSL.vollVS, quelle];

  // ---- Karten backen ----
  // Tabellen eines Riesen als Felder fuer das Programm
  function rieseSetzen(p, r) {
    const band = new Float32Array(96), art = new Float32Array(96);
    // Farben ins Licht, dabei um r.saett zum Grau hin: die Filmkurve macht mittlere Toene satter,
    // und satte Baender sehen nach Farbkasten aus statt nach Foto
    const ton = (rr, gg, bb) => {
      const c = [licht8(rr), licht8(gg), licht8(bb)], l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      return c.map((x) => misch(l, x, r.saett));
    };
    let unten = -90;
    r.baender.forEach((b, i) => {
      band.set([...ton(b[1], b[2], b[3]), unten * GRAD], i * 4);
      art.set([b[4] * GRAD, b[5], b[6] * r.zug, b[7]], i * 4);
      unten = b[0];
    });
    gl.uniform4fv(p.u.u_band, band);
    gl.uniform4fv(p.u.u_bandArt, art);
    gl.uniform1i(p.u.u_baender, r.baender.length);
    const w = new Float32Array(64), wf = new Float32Array(64), wa = new Float32Array(64);
    r.wirbel.forEach((v, i) => {
      w.set([v[0] * GRAD, v[1] * GRAD, v[2] * GRAD, v[3] * GRAD], i * 4);
      wf.set([...ton(v[4], v[5], v[6]), v[7]], i * 4);
      wa.set([v[8], v[9], v[10], v[11] || 0], i * 4);
    });
    for (let i = r.wirbel.length; i < 16; i++) w.set([0, 0, 1, 1], i * 4);
    gl.uniform4fv(p.u.u_wirbel, w);
    gl.uniform4fv(p.u.u_wirbelFarbe, wf);
    gl.uniform4fv(p.u.u_wirbelArt, wa);
    gl.uniform1i(p.u.u_wirbelZahl, r.wirbel.length);
    gl.uniform4f(p.u.u_stroemung, r.stroemung[0], r.stroemung[1], r.stroemung[2], r.stroemung[3]);
    gl.uniform4f(p.u.u_feston, r.feston[0] * GRAD, r.feston[1], r.feston[2], r.feston[3] * GRAD);
    gl.uniform3f(p.u.u_festonFarbe, ...ton(...r.festonFarbe));
    gl.uniform3f(p.u.u_mulde, ...ton(...r.mulde));
    const sc = new Float32Array(32);
    r.schleier.forEach((v, i) => sc.set([v[0] * GRAD, v[1] * GRAD, v[2] * GRAD, v[3] * GRAD], i * 4));
    for (let i = r.schleier.length; i < 8; i++) sc.set([0, 0, 1, 1], i * 4);
    gl.uniform4fv(p.u.u_schleier, sc);
    gl.uniform1i(p.u.u_schleierZahl, r.schleier.length);
    gl.uniform4f(p.u.u_pol, ...ton(r.pol[0], r.pol[1], r.pol[2]), r.pol[3] * GRAD);
    gl.uniform4f(p.u.u_fein, r.fein[0], r.fein[1], r.fein[2], r.fein[3]);
    gl.uniform2f(p.u.u_scher, r.scher[0], r.scher[1]);
  }
  // Die Tabelle der Rauschfelder einer Karte
  function felderSetzen(p, felder) {
    const f = new Float32Array(48);
    felder.forEach((e, i) => f.set(e, i * 4));
    gl.uniform4fv(p.u.u_feld, f);
    gl.uniform1i(p.u.u_felder, felder.length);
  }
  // Ein Stueck Arbeit an der Karte einer Art: erst ihr Programm uebersetzen, dann Streifen um
  // Streifen zeichnen, zuletzt die verkleinerten Stufen rechnen. So dauert kein Stueck laenger
  // als ein, zwei Bilder. Ergebnis: ob die Karte fertig ist.
  function karteWeiter(name, warten) {
    const k = karten[name], T = k.tex;
    if (k.fertig) return true;
    const p = programm(kartenName(name), warten);
    if (!p) return false;
    p.nimm();
    gl.uniform1i(p.u.u_eins, 1);
    if (RIESEN[name]) rieseSetzen(p, RIESEN[name]); else felderSetzen(p, name === "fels" ? FELDER_FELS : FELDER_MOND);
    const zeilen = Math.min(T.h - k.zeile, Math.ceil(T.h / ARTEN[name].streifen));
    gl.bindFramebuffer(gl.FRAMEBUFFER, backRahmen);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0);
    gl.viewport(0, 0, T.b, T.h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, k.zeile, T.b, zeilen);
    K.mischart("aus");
    K.voll();
    gl.disable(gl.SCISSOR_TEST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    k.zeile += zeilen;
    if (k.zeile >= T.h) {
      gl.bindTexture(gl.TEXTURE_2D, T.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      k.fertig = true;
    }
    // (kann mitten in einem Bild geschehen: danach wieder ins Bild der Szene zeichnen)
    K.zeichneIn(K.bild);
    return k.fertig;
  }
  // Was noch nicht gebaut ist, entsteht Stueck fuer Stueck, wenn der Browser Luft hat, in der
  // Reihenfolge des Auftritts (lange bevor der Flug dort ankommt). Braucht ein Bild einen Koerper
  // frueher (die Seite wurde mitten in der Reise neu geladen), wartet es nicht darauf: siehe bereit().
  function einStueck() {
    for (const name of ["fels", "eis", "gas", "mond", "ring"]) {
      if (!programm(fassung(name), false)) return true;
      if (!karten[name].fertig) { karteWeiter(name, false); return true; }
    }
    // (Die Programme der Karten bleiben stehen, auch wenn alles gebacken ist: loescht man eines,
    // nach dessen Uebersetzung eben noch gefragt wurde, warnt Chrome in der Konsole.)
    return false;
  }
  function vorarbeiten(meinLauf) {
    const weiter = () => {
      if (meinLauf !== lauf || gl.isContextLost()) return;
      let mehr = false;
      try { mehr = einStueck(); } catch (e) { K.melden("Szene planeten", e); }
      if (mehr) vorarbeiten(meinLauf);
    };
    if (window.requestIdleCallback) window.requestIdleCallback(weiter, { timeout: 300 }); else setTimeout(weiter, 60);
  }
  // Kann ein Koerper jetzt gezeichnet werden? Kein Bild wartet auf das Uebersetzen oder Backen
  // (das hielte die Seite an, im schlimmsten Fall ueber eine Sekunde): fehlt noch etwas, backt
  // dieses Bild einen Streifen weiter und laesst den Koerper aus; ist er fertig, blendet er in
  // einer knappen halben Sekunde ein, statt hineinzuspringen. Nur mit festem Bild (K.entw.fest)
  // wird gewartet, damit jedes Standbild vollstaendig ist. Ergebnis: das Programm, oder null.
  function bereit(name, mitKarte, dt) {
    const k = karten[name], sofort = !!(K.entw && K.entw.fest);
    const p = programm(fassung(name), sofort);
    if (p && mitKarte && !k.fertig) {
      do karteWeiter(name, sofort); while (sofort && !k.fertig);
    }
    if (!p || (mitKarte && !k.fertig)) { k.blende = 0; return null; }
    if (k.blende < 1) k.blende = Math.min(1, k.blende + (dt || 0.016) / 0.4);
    return p;
  }

  // ---- Die Koerper im Raum ----
  // Achse und Nullmeridian jedes Koerpers stehen fest im Raum. Bezug ist der Blick beim
  // Auftritt: vom Koerper zur Bahn, gut zwei Seitenabstaende bevor die Kamera ihn passiert.
  function weltBauen(klein) {
    const b = K.bahn;
    // wo: u an der Bahn, rechts/hoch/voraus = Abstand von ihr in Einheiten, mass = die Laenge,
    // die als ein Seitenabstand gilt
    const bauen = (pl, wo, auftritt) => {
      const art = ARTEN[pl.art], r = b.rahmen(wo.u);
      const ort = b.neben(wo.u, wo.rechts, wo.hoch, 1, wo.voraus || 0);
      const blick = V.norm(V.plus(V.plus(V.mal(r.rechts, -wo.rechts / wo.mass), V.mal(r.oben, -wo.hoch / wo.mass)), V.mal(r.vorn, -2.2)));
      const zuUns = V.norm([blick[0], 0, blick[2]]), nachRechts = [zuUns[2], 0, -zuUns[0]];
      const grad = (n) => (wo[n] !== undefined ? wo[n] : art[n] !== undefined ? art[n] : pl[n]) * GRAD;
      const neigung = grad("neigung"), kipp = grad("kipp");
      const wohin = V.plus(V.mal(zuUns, Math.cos(kipp)), V.mal(nachRechts, Math.sin(kipp)));
      const achse = V.norm(V.plus([0, Math.cos(neigung), 0], V.mal(wohin, Math.sin(neigung))));
      // Laenge 0 zeigt beim Auftritt zum Betrachter
      const b3 = V.norm(V.minus(blick, V.mal(achse, V.dot(blick, achse)))), b1 = V.kreuz(achse, b3);
      return { pl, art, name: pl.art, ort, r: pl.r, u: wo.u, seitlich: Math.hypot(wo.rechts, wo.hoch), achse, b1, b3, auftritt };
    };
    const koerper = {};
    const liste = b.PLANETEN.map((pl) => (koerper[pl.art] = bauen(pl, woSteht(pl, klein), AUFTRITT[pl.art])));
    koerper.fels.erster = true;
    const v = verborgen(koerper.gas, koerper.fels);
    if (v) koerper.gas.auftritt = { verdeckt: true, ein: v.von, voll: v.bis };
    liste.push(bauen(b.MOND, MOND_WO, null));
    return liste;
  }
  // Wo ein Planet steht: wie in bahn.js vermerkt, oder wie in VERLEGT
  const MOND_WO = { u: 0.97, rechts: -430, hoch: 129, voraus: -250, mass: 430 };
  function woSteht(pl, klein) {
    const weite = pl.r * pl.abst * (klein ? 0.55 : 1);
    const v = VERLEGT[pl.art];
    if (!v) return { u: pl.u, rechts: pl.seite * weite, hoch: pl.hoch * weite, mass: weite };
    const wo = klein && v.handy ? v.handy : v;
    return Object.assign({ mass: Math.hypot(wo.rechts, wo.hoch) }, wo);
  }
  // Die Orte aller Koerper im Raum, fuer andere Szenen (raum.js legt seine Lichtwolken dorthin).
  // Rechnet nur mit der Bahn, braucht also weder WebGL noch einrichten().
  function orte(klein) {
    const b = K.bahn, erg = {};
    for (const pl of b.PLANETEN) { const wo = woSteht(pl, !!klein); erg[pl.art] = b.neben(wo.u, wo.rechts, wo.hoch, 1, wo.voraus || 0); }
    erg.mond = b.neben(MOND_WO.u, MOND_WO.rechts, MOND_WO.hoch, 1, MOND_WO.voraus);
    return erg;
  }
  // Der Gasriese steht im Bild hinter dem ersten Planeten, sobald der ausgewachsen ist. In welchem
  // Stueck des Flugs er ganz verdeckt ist, wird hier nachgerechnet (in Winkeln, gilt also fuer
  // jede Bildgroesse). In diesem Stueck wird er sichtbar -- ohne dass man es sehen kann; zieht der
  // erste Planet dann zur Seite, kommt hinter seinem Rand ein Riese in wahrer Groesse hervor.
  function verborgen(hinten, vorn) {
    const b = K.bahn;
    let von = -1, bis = -1;
    for (let q = vorn.auftritt.bis; q < 0.8; q += 0.0005) {
      const k = b.kamera(q), h = b.projiziere(k, hinten.ort, 1, 0, 0), vo = b.projiziere(k, vorn.ort, 1, 0, 0);
      if (!h || !vo) break;
      // (mit Zugabe fuer den Hof der Lufthuelle hinten und den weichen Rand vorn)
      if (Math.hypot(h.x - vo.x, h.y - vo.y) + (1.05 * hinten.r) / h.z <= (0.985 * vorn.r) / vo.z) { if (von < 0) von = q; bis = q; }
      else if (von >= 0) break;
    }
    return bis - von > 0.004 ? { von: misch(von, bis, 0.15), bis: misch(von, bis, 0.8) } : null;
  }
  // Wer das Bild verlassen hat, bleibt draussen. Die Kamera giert auf ihrer Bahn; ein Koerper, an
  // dem sie schon fast vorbei ist, kaeme sonst beim naechsten Schwenk als angeschnittenes Stueck am
  // Bildrand wieder. Fuer die Bildgroesse wird einmal nachgerechnet, bei welchem Flugfortschritt
  // jeder Planet zum ersten Mal ganz aus dem Bild ist, nachdem die Kamera ihm bis auf einen
  // Seitenabstand nahe gekommen ist (dann steht er schraeg voraus und wird nur noch groesser);
  // von da an wird er nicht mehr gezeichnet. In dem Augenblick ist nichts von ihm zu sehen.
  function abgaengeRechnen(welt, s) {
    const b = K.bahn;
    return welt.map((kp) => {
      if (!kp.auftritt) return 2;
      const weit = kp.art === ARTEN.ring ? RING_R1 + 0.1 : 1.15;
      for (let q = 0.3; q <= 1; q += 0.001) {
        if (b.fahrt(q) < kp.u - kp.seitlich / b.LAENGE) continue;
        const m = b.projiziere(b.kamera(q), kp.ort, s.f, s.B, s.H);
        if (!m) return q;
        const R = (weit * kp.r * s.f) / m.z;
        if (m.x + R < 0 || m.x - R > s.B || m.y + R < 0 || m.y - R > s.H) return q;
      }
      return 2;
    });
  }

  // ---- Ein Koerper ----
  function koerperZeichnen(e, s) {
    const kp = e.kp, art = kp.art, k = s.k, R = e.R;
    // Rahmen der Sicht auf den Koerper: z zur Kamera, y nach oben (die Kamera rollt nie), x dorthin,
    // wo im BILD rechts ist. Das muss aus der Achse `rechts` der Kamera kommen, nicht aus einem
    // Kreuzprodukt: die Kamera nimmt den Raum seitenverkehrt auf, und ein Kreuzprodukt zeigte
    // dorthin, wo im Raum rechts ist -- Lichtseite und Ringschatten stuenden dann auf der falschen Seite.
    const rel = V.minus(k.pos, kp.ort), weit = V.laenge(rel);
    const ez = V.mal(rel, 1 / weit);
    const ey = V.norm(V.minus(k.oben, V.mal(ez, V.dot(k.oben, ez))));
    const ex = V.norm(V.minus(V.minus(k.rechts, V.mal(ez, V.dot(k.rechts, ez))), V.mal(ey, V.dot(k.rechts, ey))));
    // Abstand in Radien des GEZEICHNETEN Koerpers (als Punkt ist er kleiner als in Wahrheit)
    const D = Math.max(1.06, (weit / kp.r) * (e.wahr / R));
    const tan = 1 / Math.sqrt(D * D - 1);
    // Eigendrehung um die Achse. Die Seite, die beim Vorbeiflug zur Kamera zeigt (der grosse Sturm,
    // der dunkle Fleck, die Schlucht), ist ueber `phase` gewaehlt -- fuer t = 12 s. Damit sie auch
    // dann vorn ist, wenn der Besucher sich eine Minute Zeit gelassen hat, dreht die Zeit nur noch
    // mit einem Sechstel des Tempos aus bahn.js (beim Gasriesen ein halbes Grad je Sekunde).
    const w = (art.phase + kp.pl.tempo * (12 + (s.still ? 0 : (s.t - 12) / 6))) * GRAD, cw = Math.cos(w), sw = Math.sin(w);
    const b1 = V.plus(V.mal(kp.b1, cw), V.mal(kp.b3, -sw)), b3 = V.plus(V.mal(kp.b1, sw), V.mal(kp.b3, cw)), a = kp.achse;
    const inKoerper = (v) => [V.dot(b1, v), V.dot(a, v), V.dot(b3, v)];
    const mx = inKoerper(ex), my = inKoerper(ey), mz = inKoerper(ez), sonne = inKoerper(K.bahn.SONNE);
    const phase = Math.acos(clamp(V.dot(ez, K.bahn.SONNE), -1, 1));   // Winkel Sonne - Koerper - Kamera

    // Rechteck, das gezeichnet wird (in Radien): Kugel mit Hof, bei den Ringen deren Umriss
    const px = 1 / (R * (K.bild.b / s.B));          // ein Bildpunkt in Radien
    // Vom Stern zur Kugel, alles stetig ueber dem Radius im Bild: der Schein des Lichtpunkts
    // nimmt ab (bis 20 Bildpunkte), die Scheibe deckt (ab 2,6, bei 5 ganz -- da ist sie so klein,
    // dass man kein Durchscheinen sieht), ihre Lichtgestalt (3 bis 12) und Zeichnung (6 bis 26) kommen hinzu.
    // (Der Mond ist nie ein Lichtpunkt: neben der kleinen, scharfen Erde waere er ein grauer Fleck;
    // er ist von Anfang an ein scharfes Scheibchen mit seiner Lichtgestalt.)
    const schein = e.stern ? 1 - stueck(R, 2.6, 20) : 0;
    const scheibe = e.stern ? stueck(R, 2.6, 5) : 1, zeichnung = e.stern ? stueck(R, 6, 26) : 1;
    const rand = Math.max(1 + 6 * art.luftHoehe + 3 * px, schein > 0 ? (12 * Math.max(1.5, 0.5 * R)) / R : 0);
    const rahmen = [-rand, -rand, rand, rand];
    if (art === ARTEN.ring) {
      for (let i = 0; i < 48; i++) {
        const wi = (i / 48) * Math.PI * 2, c = Math.cos(wi) * RING_R1, si = Math.sin(wi) * RING_R1;
        // Ringpunkt in der Sicht (die Achsen x und z des Koerpers spannen die Ringebene auf),
        // dann ins Bild wie im Programm: geteilt durch den Abstand von der Kamera
        const x = mx[0] * c + mx[2] * si, y = my[0] * c + my[2] * si, z = mz[0] * c + mz[2] * si;
        const t = 1 / (Math.max(0.2, D - z) * tan);
        rahmen[0] = Math.min(rahmen[0], x * t - 3 * px); rahmen[2] = Math.max(rahmen[2], x * t + 3 * px);
        rahmen[1] = Math.min(rahmen[1], y * t - 3 * px); rahmen[3] = Math.max(rahmen[3], y * t + 3 * px);
      }
    }
    // nichts davon im Bild? (ein naher Koerper neben dem Bild waere sonst ein Rechteck ueber alles)
    if (e.m.x + rahmen[2] * R < 0 || e.m.x + rahmen[0] * R > s.B || e.m.y - rahmen[1] * R < 0 || e.m.y - rahmen[3] * R > s.H) return;
    if (art !== ARTEN.ring) {
      const dx = Math.max(0, -e.m.x, e.m.x - s.B), dy = Math.max(0, -e.m.y, e.m.y - s.H);
      if (dx * dx + dy * dy > rand * rand * R * R) return;
    }

    // (solange er nur ein Lichtpunkt ist, muss seine Karte noch nicht gebacken sein)
    const p = bereit(kp.name, scheibe > 0, s.dt);
    if (!p) return;
    const tex = karten[kp.name].tex, sicht = e.a * K.glatt(karten[kp.name].blende);
    p.nimm();
    K.mischart("vorm");
    gl.uniform4f(p.u.u_rahmen, rahmen[0], rahmen[1], rahmen[2], rahmen[3]);
    gl.uniform4f(p.u.u_lage, (e.m.x / s.B) * 2 - 1, 1 - (e.m.y / s.H) * 2, (R / s.B) * 2, (R / s.H) * 2);
    matrix.set(mx, 0); matrix.set(my, 3); matrix.set(mz, 6);
    gl.uniformMatrix3fv(p.u.u_koerper, false, matrix);
    gl.uniform3f(p.u.u_auge, mz[0] * D, mz[1] * D, mz[2] * D);
    gl.uniform3f(p.u.u_sonne, sonne[0], sonne[1], sonne[2]);
    gl.uniform3f(p.u.u_stauch, 1, 1 / art.platt, 1);
    gl.uniform1f(p.u.u_tan, tan);
    K.binde(p.u.u_karte, tex, 0);
    // Staub wirft das Licht bei kleinem Phasenwinkel ohne Randverdunklung zurueck, bei grossem
    // naehert er sich der matten Flaeche (so wird der Mond als Sichel nicht am Rand grell)
    const seelig = art.seelig * clamp(1 - phase / (115 * GRAD), 0.1, 1);
    gl.uniform4f(p.u.u_licht, art.hell * e.schub, seelig, art.rand, art.weich);
    // die Lufthuelle streut nach vorn: gegen das Licht gesehen leuchtet der Rand staerker
    const vor = 1 + 2.2 * Math.pow((1 - Math.cos(phase)) / 2, 2);
    const ls = art.luftStaerke * vor * e.schub;
    gl.uniform4f(p.u.u_luft, art.luft[0] * ls, art.luft[1] * ls, art.luft[2] * ls, art.luftHoehe);
    gl.uniform1f(p.u.u_umlauf, 0.3 * Math.pow((1 - Math.cos(phase)) / 2, 3));
    // Deckung laeuft der Helligkeit voraus: ein schwach sichtbarer Koerper verdeckt die Sterne schon
    gl.uniform3f(p.u.u_blick, sicht, 1 - Math.pow(1 - sicht, 3), art.warm);
    // (mittleres Licht einer matten Kugel bei diesem Phasenwinkel, fuer das Scheibchen ohne Zeichnung)
    const mittel = ((2 / 3) * ((Math.PI - phase) * Math.cos(phase) + Math.sin(phase))) / Math.PI;
    gl.uniform4f(p.u.u_klein, scheibe, zeichnung, mittel, stueck(R, 4, 10));
    const ps = PUNKT_HELL[kp.erster ? 0 : 1] * schein * Math.pow(2.6 / Math.max(R, 2.6), 1.6);
    gl.uniform4f(p.u.u_stern, art.punkt[0] * ps, art.punkt[1] * ps, art.punkt[2] * ps, R);
    if (p.u.u_relief) gl.uniform2f(p.u.u_relief, art.relief, (1.5 * Math.PI * 2) / tex.b);
    if (p.u.u_ring) {
      K.binde(p.u.u_ring, ringProfil, 1);
      gl.uniform4f(p.u.u_ringMass, RING_R0, 1 / (RING_R1 - RING_R0), art.hell * e.schub * 1.5, 1.6);
    }
    gl.bindVertexArray(K.leerVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  K.szene({
    name: "planeten",
    orte,
    einrichten() {
      gl = K.gl;
      lauf++;
      karten = {};
      const kante = K.stufe === 1 ? 0.5 : 1;
      for (const name of Object.keys(ARTEN)) {
        const b = ARTEN[name].karte * kante;
        karten[name] = { tex: K.textur(null, { breite: b, hoehe: b / 2, srgb: true, filter: "mip", wickeln: [gl.REPEAT, gl.CLAMP_TO_EDGE] }), zeile: 0, fertig: false, blende: 1 };
      }
      ringProfil = ringProfilBauen(K.stufe === 1 ? 1024 : 2048);
      backRahmen = gl.createFramebuffer();
      parallel = gl.getExtension("KHR_parallel_shader_compile");
      programme = {};
      vorarbeiten(lauf);
    },
    zeichne(s) {
      const planetenSicht = s.himmel * stueck(s.q, 0.44, 0.52);
      const mondSicht = s.erde.sicht * (1 - stueck(s.L, 0, 0.5));
      if (s.himmel <= 0 && mondSicht <= 0) return;
      const nr = s.klein ? 1 : 0;
      const welt = welten[nr] || (welten[nr] = weltBauen(s.klein));
      if (!abgang || abgang.B !== s.B || abgang.H !== s.H || abgang.klein !== s.klein) abgang = { B: s.B, H: s.H, klein: s.klein, ab: abgaengeRechnen(welt, s) };
      const liste = [];
      for (let i = 0; i < welt.length; i++) {
        const kp = welt[i], auf = kp.auftritt;
        if (s.q >= abgang.ab[i]) continue;
        const m = K.bahn.projiziere(s.k, kp.ort, s.f, s.B, s.H);
        if (!m) continue;
        const wahr = (kp.r * s.f) / m.z;
        let a = mondSicht, R = wahr, stern = false;
        if (auf) {
          // (der erste ist der Punkt der Galaxie: er darf schon da sein, solange ihr Bild noch steht)
          a = (kp.erster ? s.himmel : planetenSicht) * stueck(s.q, auf.ein, auf.voll);
          if (!auf.verdeckt) {
            stern = true;
            R = PUNKT_R * Math.pow(Math.max(1, wahr / PUNKT_R), K.glatt(clamp((s.q - auf.von) / (auf.bis - auf.von), 0, 1)));
          }
        }
        a *= clamp((m.z - 40) / 120, 0, 1);
        if (a < 0.003) continue;
        // Als Punkt strahlt er wie ein Stern. Waechst die Scheibe, faellt die Helligkeit ihrer
        // Flaeche stetig auf die einer Tagseite -- langsamer, als die Flaeche waechst: die kleine
        // Scheibe ueberstrahlt noch, wie ein heller Planet im Fernrohr, und zwischen Stern und
        // Kugel liegt kein Sprung
        // (nicht zu stark: ueberstrahlt, wird die kleine Scheibe unter der Filmkurve blass und
        // cremefarben und wechselt beim Wachsen sichtbar zu Rostrot)
        const schub = stern ? 1 + 12 / Math.pow(R, 1.35) : 1;
        liste.push({ kp, m, R, wahr, a, schub, stern });
      }
      if (!liste.length) return;
      // ferne zuerst: ein naher Koerper verdeckt den fernen
      liste.sort((x, y) => y.m.z - x.m.z);
      for (const e of liste) koerperZeichnen(e, s);
      K.mischart("aus");
    },
  });
})();
