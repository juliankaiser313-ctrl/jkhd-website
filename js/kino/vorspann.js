// ---------- Kino: der Vorspann ----------
// Der Hero der Startseite wird zur Milchstrasse. Der echte Hero (Ueberschrift, Zeichen, Knoepfe,
// Raster) liegt ueber der Leinwand und blendet am Anfang aus; die Leinwand zeigt darunter schon
// DASSELBE Bild, zerlegt in kleine Kacheln -- jede Kachel traegt genau ihr Stueck des Heros, das
// Bild sitzt deshalb auf den Bildpunkt. Dann loesen sich die Kacheln als Punkte (erst das Raster,
// zufaellig; dann die Schrift, Teil fuer Teil, kurz bevor die Nacht sie erreicht) und drehen sich um die
// Mitte in die Arme und den Kern der Galaxie, waehrend der Grund schwarz wird. Jeder Punkt fliegt in
// einen bestimmten Stern der Galaxie, wie js/kino/raum.js sie festlegt (K.raum.galaxie). Angekommen
// sehen die Punkte genau so aus, wie raum.js die Sterne der Galaxie zeichnet: am Ende des Vorspanns
// uebernimmt raum.js, ohne dass man es sieht.
//
// Die Galaxie ist dabei nicht von Anfang an fertig: sie ENTSTEHT. Ihr weiches Licht geht frueh auf
// (Scheibe und Kern -- der Kern erst, wenn das Zeichen des Heros vor ihm vergangen ist; raum.js: lichtZeichnen), in einer Scheibe, die anfangs weit und
// offen ist, sich zusammenzieht und dabei aufwickelt (innen schneller als aussen) -- die Arme stehen
// erst offen und ziehen sich bis zum Ende des Vorspanns zu. Ihre uebrigen Sterne (die vielen
// schwachen, die nicht aus dem Hero stammen) kommen an ihrem Platz aus dem Nichts hervor. Die Punkte
// des Heros wirbeln in diese Scheibe hinein und legen sich in ihre Arme. Wie hell ein Punkt dabei
// ist, bestimmt sein Stern: wenige helle, sehr viele schwache -- ein Schwarm aus Sternen, kein
// Gestoeber gleicher Kugeln.
//
// Der Grund wird nicht als Flaeche grau: die Nacht steigt von unten auf. Das Papier ist ein grosser
// Lichtkreis, dessen Mitte ueber dem Bild liegt; er zieht sich nach oben zurueck, sein weicher Rand
// wandert als flacher Bogen durch das Bild. Oben, unter der Kopfzeile der Seite, bleibt es am
// laengsten hell (und wird dabei etwas dunkler) -- bis auch die Kopfzeile ihre Nacht-Toene bekommt;
// dann vergeht der Rest. Wo die Nacht schon ist, steht die entstehende Galaxie als Licht. Die Schrift
// wartet nicht, bis die Nacht ueber sie zieht: jedes Teil des Heros (die Knoepfe, das Zeichen, die
// Ueberschrift) zerfaellt, kurz BEVOR der Rand der Nacht es erreicht -- als Ganzes, in feine Broesel --,
// und seine Punkte sind schon Licht, wenn die Nacht ueber die Stelle zieht; von dort wirbeln sie in
// die Galaxie, die allermeisten ein Hauch, wenige hell. (Stuende ein Teil noch, wenn der Rand kommt,
// liefe die Grenze mitten hindurch: unten Licht, oben Tinte, mit einer Naht im Balken des Zeichens;
// und was in der Nacht noch stuende, waere dort ein greller Rest mit harten Kanten neben der weichen
// Galaxie. Ein Schwarm dunkler Punkte auf hellem Papier laese sich nicht als Galaxie, eher als Auge;
// dunkle Tinte ueber dunklem Grund als Schmutz; ein Schwarm gleich heller Punkte als Salz.)
//
// Zwei Zeichenwege: Solange ein Stueck des Heros an seinem Platz steht, wird es NACH der Entwicklung
// direkt auf die Leinwand gesetzt (ueber(): genau die Farben der Seite). Als Lichtpunkt wird es ins
// Zwischenbild mit hohem Helligkeitsumfang gezeichnet (zeichne(): mit Lichthof und Filmkurve wie die
// Sterne).
// Alles Bewegte rechnet die Grafikkarte: je Punkt Start, Ziel, Startzeit, Drehung; ein Zeichenaufruf.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.szene || K.vorspann) return;
  const clamp = K.clamp, stueck = K.stueck, misch = K.misch;

  const DAUER = 0.5;            // so lange (im Vorspann) fliegt ein Punkt -- wie in js/universum.js
  const RASTER = 72;            // die Kachel des Rasters im Hero (.hero::before in css/style.css)
  // Die Nacht steigt von unten durch das Bild (siehe teichBei): bis PAPIER_VON liegt das Papier
  // ueberall; bei LOS_VON steht ihre Grenze unter der Schrift des Heros, und von dort steigt sie in
  // einem Zug -- erst langsam, dann rascher -- ueber die Flaeche, auf der die Schrift steht (jedes Teil
  // zerfaellt, kurz bevor sie ankommt: punkteBauen); bei KOPF_NACHT erreicht sie die obere Kante des
  // Bildes -- von da an traegt die Kopfzeile der Seite ihre Nacht-Toene (ablauf.js liest kopfAb) --,
  // und ab PAPIER_BIS liegt nirgends mehr Papier.
  const PAPIER_VON = 0.1, LOS_VON = 0.19, KOPF_NACHT = 0.37, PAPIER_BIS = 0.41;
  // Breite des weichen Rands zwischen Papier und Nacht, als Anteil der Bildhoehe: breit genug fuer
  // einen ruhigen, weichen Bogen. (Noch breiter laese er sich als Abdunklung des Bildrands und sein
  // grauer Guertel als graue Phase.)
  const RAND_WEICH = 0.15;
  const FLUG_FLUSS = 0.24;      // Helligkeit eines fliegenden Punktes, dessen Stern den Fluss 0,1 hat (Fluss in CSS-Bildpunkten)
  const FUNKE = 0.45;           // Helligkeit eines Punktes im Augenblick des Abhebens: das Licht seines Stuecks Schrift
  // Ein Teil des Heros zerfaellt, bevor der Rand der Nacht es erreicht (alle Spannen im Vorspann):
  const VORLAUF = 0.034;        // so viel frueher beginnt es, als der Rand an seiner Unterkante ankommt
  const FRANSEN = 0.01;         // ueber diese Spanne streut der Beginn innerhalb des Teils (in weichen Flecken)
  const VERGEHEN = 0.05;        // Anteil des Flugs, ueber den ein Stueck an seinem Platz zerbroeselt (mal DAUER: im Vorspann)
  const TEIL_HOCH = 0.13;       // was hoeher ist (Anteil der Bildhoehe, eine mehrzeilige Ueberschrift), zerfaellt von unten her
  const KERN_FREI = 0.16;       // ab hier darf der Kern der Galaxie leuchten, wenn in der Bildmitte nichts vom Hero steht
  // Solange die Kopie des Heros noch nicht gezeichnet werden kann (die ersten Augenblicke nach dem
  // Laden -- auch wenn die Seite mitten im Vorspann geoeffnet wird): bis zur ersten Stelle bleibt der
  // echte Hero auf seinem Papier stehen; von dort blendet er aus, und ab der zweiten -- wo die
  // Kopfzeile ihre Nacht-Toene bekommt -- steht die Nacht ohne ihn. Unter einer Kopfzeile in
  // Nacht-Toenen liegt so nie Papier.
  const OHNE_KOPIE = [0.31, KOPF_NACHT];
  const ZUSATZ_EIN = [0.12, 0.46];   // in dieser Spanne kommen die zusaetzlichen Sterne der Galaxie aus dem Nichts
  const GROESSE_RUHE = 150;     // so lange (ms) muss die Groesse des Fensters ruhen, bevor neu abgetastet wird

  let gl = null, hero = null, leinwand = null;
  let veraltet = true;          // der Hero muss sofort neu abgetastet werden (Schriften, Design)
  let groesseZuletzt = -1e9;    // wann sich die Groesse zuletzt geaendert hat (ms)
  let beobachtet = false;
  let lichtFuer = null;         // der Stand, fuer den das Licht der Punkte schon im Zwischenbild steht
  let selbstFuer = null;        // das Bild, das der Vorspann selbst entwickelt (siehe entwickelt())
  let halb = null;              // ein begonnenes Abtasten: die Kacheln stehen, die Punkte fehlen noch
  let gehalten = 0;             // so viel vom echten Hero steht noch, weil die Kopie fehlte (0..1)
  const P = {}, G = {}, T = {};
  const stand = { held: 0, kachel: 2, b: 0, h: 0, B: 0, H: 0, unten: 0, ecke: [0, 0], glanz: [1, 1, 1, 0], linie: [0.5, 0.5, 0.5, 0], tinte: [1, 1, 1], lichtTon: [1, 1, 1] };
  const grundFarbe = [0, 0, 0];
  const szene = { name: "vorspann" };
  const lageJetzt = {}, teichJetzt = { x: 0, y: 0, innen: 0, aussen: 1, staerke: 1, unruhe: 0, dreh: 0 }, teichProbe = Object.assign({}, teichJetzt);
  const mass = { B: 0, H: 0, u: -1, weich: 0, breit: 1, nah: 0, start: 0, ende: 0, unten: 0 };

  // ---- Shader ----
  // Wie viel Papier an einer Stelle des Bildes noch liegt (1 = Papier, 0 = Nacht): ein Lichtkreis
  // mit weichem Rand -- im Bild ein ruhiger Bogen. Er schwingt nur ganz leicht und weit (ein paar
  // Bildpunkte auf einige hundert): genug, dass er nicht wie mit dem Zirkel gezogen ist. (Staerkeres,
  // feineres Rauschen liesse den Rand als wolkige, bucklige Grenze erscheinen, wie Rauch.)
  const GLSL_PAPIER = `
uniform vec4 u_teich;                   // Mitte (CSS, y nach unten), innerer und aeusserer Halbmesser des weichen Rands (CSS)
uniform vec4 u_teichMass;               // Staerke, Unruhe des Rands (CSS-Bildpunkte), Drehung der Unruhe, 1 = das Papier ist dunkel
float papier(vec2 ort) {
  vec2 d = ort - u_teich.xy;
  float c = cos(u_teichMass.z), s = sin(u_teichMass.z);
  vec2 q = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  float unruhe = (rausch(q / 520.0 + 3.1) - 0.5) + 0.25 * (rausch(q / 210.0 + 7.7) - 0.5);
  return u_teichMass.x * (1.0 - smoothstep(u_teich.z, u_teich.w, length(d) + u_teichMass.y * unruhe));
}
// 1 = unter dieser Stelle ist der Grund schon dunkel (weniger als die Haelfte Papier): dort ist Tinte Licht
float nachtBei(vec2 ort) { return 1.0 - smoothstep(0.42, 0.58, papier(ort)); }
`;
  // Der Flug eines Punktes (fuer beide Zeichenwege gleich): um die Mitte gedreht, im Sinn der Arme,
  // aeussere Punkte oefter als innere. Die Drehung ist so bemessen, dass der Punkt genau in seinem
  // Stern landet -- und der steht selbst nicht still, solange die Galaxie noch entsteht.
  const GLSL_FLUG = `
layout(location = 0) in vec4 a_start;   // Ort im Hero (CSS, y nach unten), Deckung der Kachel, Art (0 Schrift, 1 Raster, 2 Zusatz)
layout(location = 1) in vec4 a_ziel;    // der Stern: Ort in der Galaxie (x, y, Hoehe), Fluss
layout(location = 2) in vec4 a_flug;    // Startzeit, Umdrehungen, Zufall, frei
layout(location = 3) in vec4 a_farbe;   // Farbe der Kachel (sRGB), Temperatur des Sterns
uniform vec4 u_bild;                    // Breite, Hoehe (CSS), Bildpunkte des Zwischenbilds je CSS-Bildpunkt (x, y)
uniform vec4 u_gang;                    // Fortschritt des Vorspanns, Mitte der Drehung (x, y), Kantenlaenge der Kachel
uniform vec4 u_licht;                   // Verstaerkung der Sterne der Galaxie, Sicht der Zusatzpunkte, frei, frei
uniform vec4 u_auftakt;                 // der Auftakt der Seite: sein Anteil am Bild (0 = keiner), wie weit die Punkte aufgegangen sind (ab 1 alle), Drehung der Scheibe (Bogenmass), frei
${GLSL_PAPIER}
float flugX() { return clamp((u_gang.x - a_flug.x) / ${DAUER.toFixed(2)}, 0.0, 1.0); }
// Der Fortschritt des Flugs, weich an beiden Enden. Im Auftakt -- er laeuft rueckwaerts, aus der Scheibe
// an den Platz -- liegt das weiche Ende lang am Platz: der Punkt kommt ruhig an, und die Schrift steht
// als Bild aus Punkten schon eine Weile beinahe, bevor sie wirklich steht.
float flugE() {
  float x = flugX();
  return mix(x * x * (3.0 - 2.0 * x), x * x * x * x * (5.0 - 4.0 * x), u_auftakt.x);
}
// Wo der Stern des Punktes gerade steht: je weiter der Flug, desto mehr nimmt ihn die Galaxie mit, die
// sich noch aufwickelt -- so haben schon die anfliegenden Punkte die Ordnung der Arme. Im Auftakt
// dreht sich die Scheibe dazu als Ganzes (u_auftakt.z); ein Punkt auf dem Weg zwischen Scheibe und
// Hero nimmt davon nur so viel mit, wie er noch zur Scheibe gehoert.
vec3 sternJetzt(float e) {
  vec3 g = galaxieWickel(a_ziel.xyz, smoothstep(0.0, 0.6, e));
  float w = u_auftakt.z * e, c = cos(w), s = sin(w);
  return galaxieBild(vec3(c * g.x - s * g.y, s * g.x + c * g.y, g.z));
}
// ziel: wo der Stern jetzt steht; fertig: wo er am Ende des Vorspanns steht
vec2 flugOrt(float e, vec2 ziel, vec2 fertig) {
  vec2 von = a_start.xy - u_gang.yz + 1e-4, nach = ziel - u_gang.yz, zuletzt = fertig - u_gang.yz;
  float a0 = atan(von.y, von.x), um = 6.2831853 * a_flug.y;
  // Jeder Punkt geht seinen eigenen Weg: er findet seinen Abstand zur Mitte schneller oder langsamer
  // und liegt unterwegs ein Stueck weiter innen oder aussen (floegen alle nach derselben Regel, wuerden
  // aus den Zeilen des Heros Ringe um die Mitte). Im Winkel halten Nachbarn dagegen zusammen: jeder
  // Punkt hat einen Stern bekommen, zu dem er etwa so weit zu drehen hat wie seine Nachbarn
  // (punkteBauen). So zieht die Drehung -- aussen mehr als innen -- die Schrift zu Stroemen aus, die
  // sich wie Arme um die Mitte legen, statt sie zu einem gleichmaessigen Ring zu verruehren.
  float z1 = fract(a_flug.z * 37.17), z2 = fract(a_flug.z * 91.73), mitten = sin(3.14159265 * e);
  // Gleich nach dem Abheben stiebt jedes Stueck auseinander, im Winkel wie im Abstand (und findet sich
  // zum Ziel hin wieder): sonst zoegen die Buchstaben als Striche auf gleichen Bahnen um die Mitte, wie
  // die Zinken eines Kamms.
  float streu = smoothstep(0.0, 0.1, flugX()) * (1.0 - e);
  // Was an Drehung noch fehlt. Die ganze Drehung ist am fertigen Ort bemessen (der Wert darf sich
  // unterwegs nicht aendern, sonst spraenge der Punkt um eine volle Runde). Ihr groesster Teil geschieht
  // frueh, in weiten Boegen; dann legt sich der Punkt in seinen Arm -- so zeigt schon der anfliegende
  // Schwarm die Arme und ist kein Knaeuel. Aeussere Punkte drehen anfangs deutlich schneller als
  // innere: eine Zeile der Schrift wird so sofort zur Spirale verzogen, statt als gerades Band zu kippen.
  float rest = (um + mod(a0 - atan(zuletzt.y, zuletzt.x) - um, 6.2831853)) * pow(1.0 - e, 1.2 + 1.1 * a_flug.y);
  float w = atan(nach.y, nach.x) + rest + (z1 - 0.5) * (0.5 * mitten + 0.9 * streu);
  float r = mix(length(von), length(nach), 1.0 - pow(1.0 - e, 1.7 + 2.4 * z2)) * (1.0 + (z2 - 0.5) * (0.6 * mitten + 0.45 * streu));
  vec2 ort = u_gang.yz + r * vec2(cos(w), sin(w));
  // Beim Abheben zerfaellt die Schrift: jeder Punkt rueckt sofort ein kleines Stueck von seinem Platz,
  // und die Punkte stehen nicht mehr im Raster der Kacheln (Lichtpunkte in Reih und Glied laesen sich
  // im Dunkeln als Fehler im Bild). Im Flug verliert sich der Versatz wieder.
  ort += (vec2(fract(a_flug.z * 53.31), fract(a_flug.z * 71.93)) - 0.5) * 9.0 * smoothstep(0.0, 0.03, flugX()) * (1.0 - e);
  // Im Auftakt geht der Punkt einen ruhigeren Weg zwischen Scheibe und Platz: eine Runde weniger, die
  // Drehung gleichmaessig ueber den Flug verteilt, ohne das Auseinanderstieben. Die Schrift dreht sich
  // so als Ganzes in ihre Lage, aussen weiter als innen, und bleibt dabei ein Bild. (Der kleine Versatz
  // am Platz bleibt, verliert sich aber schon auf dem Weg: die Stuecke der Schrift sollen sich fuegen, bevor sie
  // ganz decken -- sonst flimmerte eine gefuellte Flaeche wie das Schneebild eines Fernsehers. Er ist
  // vergangen, solange ein Stueck noch zur Haelfte durchsichtig ist: eine gefuellte Flaeche schliesst
  // sich dann an ihrem Platz, statt aus verrutschten Stuecken mit Luecken und Kanten zu bestehen, und
  // eine feine Linie steht gerade.) Klingt der Auftakt aus, gleitet jeder Punkt geradewegs von diesem
  // Weg auf den des Films.
  if (u_auftakt.x > 0.0) {
    float wa = atan(nach.y, nach.x) + (um + mod(a0 - atan(zuletzt.y, zuletzt.x) - um, 6.2831853) - 6.2831853) * (1.0 - e);
    float ra = mix(length(von), length(nach), pow(e, 0.7 + 0.6 * z2));
    vec2 oa = u_gang.yz + ra * vec2(cos(wa), sin(wa)) + (vec2(fract(a_flug.z * 53.31), fract(a_flug.z * 71.93)) - 0.5) * 9.0 * smoothstep(0.1, 0.24, flugX()) * (1.0 - e);
    ort = mix(ort, oa, u_auftakt.x);
  }
  return e >= 1.0 ? ziel : (e <= 0.0 ? a_start.xy : ort);
}
// 1 = der Punkt wird als Stueck des Heros gezeichnet (ueber()), 0 = er ist ein Lichtpunkt (zeichne()).
// Ein Stueck Schrift bleibt an seinem Platz stehen, bis es abhebt -- und das tut es, bevor die Nacht
// es erreicht (punkteBauen). Welche Farbe es dort hat, entscheidet trotzdem der Grund unter jedem
// seiner Bildpunkte (Tinte auf Papier, Licht in der Nacht): so steht auf keinem Format je dunkle
// Tinte ueber dunklem Grund. Beim Abheben vergeht das Stueck rasch und weich (Nachbarn heben fast
// zugleich ab: das Teil loest sich in Flecken mit weichem Rand auf, nicht in Kloetzchen), und an
// seiner Stelle geht ein Lichtpunkt auf. Die
// Punkte des Rasters heben frueher ab und treiben als feiner Staub ueber das Papier, der sich im Flug
// verliert (kaeme er als Tinte in der Mitte an, laege er als Schmutz auf dem Schein des Kerns);
// Licht werden sie, wo unter ihnen Nacht ist, auf dunklem Papier schon beim Abheben.
float tinte(vec2 ort, float e) {
  float staub = (1.0 - nachtBei(ort)) * (1.0 - smoothstep(0.1, 0.5, e)) * (1.0 - u_teichMass.w * smoothstep(0.02, 0.22, e));
  // (im Auftakt setzt sich ein Stueck Schrift ueber das letzte Drittel seines Wegs zusammen, statt in
  // einem Augenblick zu zerfallen: es kommt geflogen und wird dabei sichtbar)
  return mix(1.0 - smoothstep(0.0, mix(${VERGEHEN.toFixed(3)}, 0.3, u_auftakt.x), flugX()), staub, step(0.5, a_start.w));
}
// Wie hell ein Punkt unterwegs ist, gemessen an seinem Stern (1 = Stern mit Fluss 0,1) -- steil wie am
// Himmel: die allermeisten sind ein Hauch unter der Schwelle des Auges, wenige Prozent deutlich, eine
// Handvoll hell (rund 300 zu 1). Gleich helle Punkte laesen sich als Salz, nicht als Sterne.
float rang() { return clamp(pow(a_ziel.w / 0.1, 1.15), 0.02, 8.0); }
`;

  function programmeBauen() {
    const kopf = K.GLSL.kopf, gal = K.raum.galaxie;
    // Die Punkte als Licht: unterwegs Lichtpunkte nach ihrem Rang, am Ziel genau die Sterne der Galaxie
    P.licht = gal.programmBeginnen("vorspann-licht", kopf + K.GLSL.farbe + K.GLSL.rauschen + gal.GLSL + gal.GLSL_FLECK_VS + GLSL_FLUG + `
out vec3 v_farbe; out vec2 v_fleck;
void main() {
  float e = flugE();
  vec3 zb = sternJetzt(e);
  vec2 ort = flugOrt(e, zb.xy, galaxieBild(a_ziel.xyz).xy);
  float zusatz = step(1.5, a_start.w), raster = step(0.5, a_start.w);
  // Punkte des Heros leuchten, sobald sie abgehoben haben (der Staub des Rasters: wo unter ihm Nacht
  // ist); die zusaetzlichen kommen mit der entstehenden Galaxie aus dem Nichts
  float licht = mix(mix(smoothstep(0.0, 0.03, flugX()), 1.0 - tinte(ort, e), raster), u_licht.y, zusatz);
  // Im Auftakt gehen die Punkte nacheinander auf, jeder zu seiner Zeit und weich (sonst stehen alle: u_auftakt.y = 1)
  float wann = 0.85 * fract(a_flug.z * 61.37);
  licht *= smoothstep(wann, wann + 0.15, u_auftakt.y);
  float amZiel = galaxieFluss(a_ziel.w, zb.z) * u_licht.x;
  // Im Augenblick des Abhebens traegt der Punkt das Licht seines Stuecks Schrift (ein Funke); gleich
  // danach nur noch das seines Sterns -- die Schrift zerstiebt zu einem Hauch mit wenigen hellen
  // Sternen. Schon der Funke ist nach dem Stern gestuft (gleich helle Funken liessen einen Knopf als
  // dichtes Rechteck aus Salz stehen). Und lange bevor er ankommt, hat er die Helligkeit, die er in der Galaxie haben wird:
  // das Licht traegt dann schon die Scheibe, der Schwarm um sie verblasst, statt als Hof stehen zu bleiben.
  // (auf kleinen Schirmen, wo die Galaxie klein und ihre Sterne schwach sind, entsprechend schwaecher:
  // sonst staende dort ein Schwarm heller Punkte um eine blasse Galaxie)
  float steil = ${FLUG_FLUSS.toFixed(2)} * rang() * clamp(u_galDreh.z, 0.3, 1.5);
  float funke = ${FUNKE.toFixed(2)} * a_start.z * (0.3 + 0.7 * min(rang(), 2.0));
  // (im Auftakt kommt der Punkt an, statt abzuheben: sein Funke geht schon im Anflug auf und ist heller -- die
  // Schrift steht erst als Bild aus Lichtpunkten, bevor sie fest wird, und springt nicht aus dem Dunkel)
  funke *= mix(1.0, 1.8, u_auftakt.x);
  float unterwegs = mix(mix(funke, steil, raster), steil, smoothstep(0.0, mix(0.1, 0.3, u_auftakt.x), flugX()));
  float fluss = mix(unterwegs, amZiel, smoothstep(0.05, 0.5, e)) * licht;
  vec3 f = sternFleck(fluss, u_bild.z, 6.0);
  bool sichtbar = f.y > 0.003;
  gl_Position = sichtbar ? vec4(ort.x / u_bild.x * 2.0 - 1.0, 1.0 - ort.y / u_bild.y * 2.0, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = sichtbar ? f.x : 0.0;
  v_farbe = mix(vec3(1.0), sternFarbe(a_farbe.a), max(e, zusatz)) * f.y;
  v_fleck = f.xz;
}`, kopf + gal.GLSL_FLECK_FS + `
in vec3 v_farbe; in vec2 v_fleck; out vec4 o;
void main() { o = vec4(v_farbe * fleck(gl_PointCoord, v_fleck.x, v_fleck.y), 1.0); }`);

    // Die Punkte als Stuecke des Heros: jede Kachel der Schrift mit genau ihren Bildpunkten, an ihrem
    // Platz, bis sie abhebt (dann vergeht sie, und ihr Lichtpunkt geht auf); der Staub des Rasters
    // fliegt als kleiner runder Punkt, blass, je nach seinem Stern. Die FARBE kommt vom Grund unter jedem
    // Bildpunkt: auf dem Papier die Tinte der Seite, in der Nacht ihr Licht. Die Schrift ist zwar
    // vergangen, ehe die Nacht sie erreicht; der Staub des Rasters aber fliegt ueber die Grenze -- und
    // kippte jedes Stueck fuer sich, nach seiner Startzeit oder einer eigenen Schwelle, staende dunkle
    // Tinte ueber dunklem Grund: wie verkohlt, und an der Grenze laege ein Band schwarzer Splitter.
    P.tinte = gal.programmBeginnen("vorspann-tinte", kopf + K.GLSL.rauschen + gal.GLSL + GLSL_FLUG + `
uniform vec2 u_ecke;                    // linke obere Ecke des Kachel-Bilds auf der Leinwand (Bildpunkte)
out vec4 v_farbe; out vec4 v_kachel; out float v_klein;
void main() {
  float e = flugE();
  float raster = step(0.5, a_start.w);                       // 0 = Kachel der Schrift, 1 = runder Punkt (Staub)
  // (im Auftakt fliegen auch die Kacheln der Schrift: jede kommt mit ihrem Lichtpunkt an ihren Platz)
  vec2 ort = raster > 0.5 || u_auftakt.x > 0.0 ? flugOrt(e, sternJetzt(e).xy, galaxieBild(a_ziel.xyz).xy) : a_start.xy;
  float flug = smoothstep(0.0, 0.16, e), rel = clamp(pow(a_ziel.w / 0.1, 0.6), 0.25, 6.0);
  float gr = mix(u_gang.w, max(4.0, ceil(u_gang.w * 1.25) + 2.0), raster);
  float da = tinte(ort, e);
  gl_Position = vec4(ort.x / u_bild.x * 2.0 - 1.0, 1.0 - ort.y / u_bild.y * 2.0, 0.0, 1.0);
  gl_PointSize = da > 0.001 ? gr : 0.0;
  v_farbe = vec4(a_farbe.rgb, da * mix(1.0, 0.55 * a_start.z * mix(1.0, clamp(0.1 + 0.45 * rel, 0.0, 1.0), flug), raster));
  // Ecke der Kachel im Kachel-Bild (ganze Bildpunkte), Mischung, Punktgroesse
  v_kachel = vec4(floor(a_start.xy * u_bild.zw - 0.5 * u_gang.w + 0.5) - u_ecke, raster, gr);
  v_klein = mix(0.8, clamp(0.4 + 0.3 * rel, 0.5, 0.8), flug);
}`, kopf + K.GLSL.rauschen + `
in vec4 v_farbe; in vec4 v_kachel; in float v_klein; out vec4 o;
uniform sampler2D u_raster; uniform float u_kante;
uniform vec4 u_bild; uniform vec3 u_lichtTon; uniform vec4 u_auftakt;
${GLSL_PAPIER}
void main() {
  // die Kachel liegt in der Mitte des Punktquadrats (das beim Staub groesser ist als sie)
  vec2 k = (gl_PointCoord - 0.5) * v_kachel.w / u_kante + 0.5;
  vec4 t = texelFetch(u_raster, ivec2(v_kachel.xy + clamp(k, 0.0, 0.999) * u_kante), 0);
  float inKachel = step(0.0, k.x) * step(k.x, 1.0) * step(0.0, k.y) * step(k.y, 1.0);
  float d = length(gl_PointCoord - 0.5) * v_kachel.w, halb = 0.564 * u_kante * v_klein;
  float rund = 1.0 - smoothstep(halb - 0.6, halb + 0.6, d);
  // der Grund unter diesem Bildpunkt (CSS, y nach unten): ist er dunkel, ist die Tinte hier Licht
  vec2 ort = vec2(gl_FragCoord.x / u_bild.z, u_bild.y - gl_FragCoord.y / u_bild.w);
  vec3 c = mix(mix(t.rgb, v_farbe.rgb, v_kachel.z), u_lichtTon, nachtBei(ort));
  // Eine Kachel, die abhebt, vergeht nicht als Ganzes (auf dem Handy sind die Kacheln gross: eine
  // Flaeche loeste sich sonst als Mosaik aus Kloetzchen auf): sie zerbroeselt, Bildpunkt fuer
  // Bildpunkt, nach einem Rauschen in drei Groessen -- wo es niedrig ist, haelt sie sich am laengsten.
  // (Das grobe Rauschen fuehrt: nur fein gekoernt flimmerte eine gefuellte Flaeche -- ein Knopf --
  // beim Zerfallen wie das Schneebild eines Fernsehers.)
  float broesel = 0.5 * rausch(ort * 0.16 + 3.0) + 0.33 * rausch(ort * 0.5 + 17.0) + 0.17 * rausch(ort * 1.3 + 5.0);
  // (im Auftakt fuegen sich die Stuecke ueber viele Bilder zusammen, und zwar in groesseren, weichen
  // Flecken: mit dem feinen Korn stuende ein gefuellter Knopf so lange als Schneebild da)
  broesel = mix(broesel, 0.7 * rausch(ort * 0.05 + 3.0) + 0.3 * rausch(ort * 0.16 + 17.0), u_auftakt.x);
  // (und die Broesel verblassen dabei: blieben sie bis zuletzt in voller Farbe, flimmerte der Rest als hartes Muster)
  float steht = smoothstep(0.0, 0.3, v_farbe.a * 1.3 - broesel) * (0.3 + 0.7 * v_farbe.a);
  o = vec4(c, mix(t.a * inKachel * steht, rund * v_farbe.a, v_kachel.z));
}`);

    // Das Papier selbst: der Grund des Heros mit seinem weichen Glanz oben und den Linien des Rasters,
    // gerechnet wie in css/style.css (.hero und .hero::before) -- als Lichtfleck (papier()); wo er
    // nicht mehr liegt, bleibt das entwickelte Bild der Nacht stehen. u_sicht.z: 1 = das Papier deckt das
    // Bild darunter; 0 = es legt sich als Licht darueber (dunkles Papier: sonst loeschte es das Licht
    // der entstehenden Galaxie, und ihre Mitte waere dunkler als ihr Rand)
    P.papier = gal.programmBeginnen("vorspann-papier", K.GLSL.vollVS, kopf + K.GLSL.rauschen + GLSL_PAPIER + `
in vec2 v_uv; out vec4 o;
uniform vec4 u_bild; uniform vec4 u_glanz; uniform vec4 u_linie; uniform vec3 u_sicht; uniform vec4 u_grund;   // u_grund.a: Ton des Papiers (1 = seine Farbe)
void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_bild.xy;
  // Glanz: Ellipse 60 % x 45 % um (50 %, -8 %), laeuft bis 65 % des Radius aus
  float ag = u_glanz.a * clamp(1.0 - length((p - vec2(0.5, -0.08) * u_bild.xy) / (vec2(0.6, 0.45) * u_bild.xy)) / 0.65, 0.0, 1.0) * u_sicht.x;
  // Linien: der erste Bildpunkt jeder Kachel von 72; Anteil des Bildpunkts, der auf der Linie liegt
  vec2 hb = 0.5 / u_bild.zw, m = mod(p, ${RASTER.toFixed(1)});
  vec2 auf = (clamp(m + hb, 0.0, 1.0) - clamp(m - hb, 0.0, 1.0) + clamp(m + hb - ${RASTER.toFixed(1)}, 0.0, 1.0)) / (2.0 * hb);
  // Maske: Ellipse 75 % x 65 % um (50 %, 0), voll bis 25 %, weg ab 75 %
  float maske = clamp((0.75 - length(vec2((p.x - 0.5 * u_bild.x) / (0.75 * u_bild.x), p.y / (0.65 * u_bild.y)))) / 0.5, 0.0, 1.0);
  float al = (1.0 - (1.0 - u_linie.a * auf.x) * (1.0 - u_linie.a * auf.y)) * maske * u_sicht.y;
  vec3 c = mix(mix(u_grund.rgb, u_glanz.rgb, ag), u_linie.rgb, al) * u_grund.a;
  float a = papier(p);
  // im weichen Rand ein Hauch Rauschen gegen Stufen (wo das Papier voll liegt, bleibt seine Farbe genau)
  a += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * step(a, 0.999) * step(0.001, a);
  o = vec4(c * a, a * u_sicht.z);
}`);
  }

  // ---- Den Hero abtasten ----
  const farbe = (text) => {
    const m = /rgba?\(([^)]+)\)/.exec(text || "");
    if (!m) return null;
    const t = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
    return [t[0] / 255, t[1] / 255, t[2] / 255, t.length > 3 ? t[3] : 1];
  };
  // nur die Farben (auch ohne fertiges Layout richtig): Grund, Glanz, Linien, Schrift
  function farbenLesen() {
    if (!hero) return;
    const cs = getComputedStyle(hero), h1 = hero.querySelector("h1");
    const grund = farbe(cs.backgroundColor) || [0, 0, 0, 1];
    grundFarbe[0] = grund[0]; grundFarbe[1] = grund[1]; grundFarbe[2] = grund[2];
    stand.glanz = farbe(cs.backgroundImage) || [1, 1, 1, 0];
    stand.linie = farbe(getComputedStyle(hero, "::before").backgroundImage) || [0.5, 0.5, 0.5, 0];
    const tinte = farbe(getComputedStyle(h1 || hero).color) || [0.96, 0.95, 0.93, 1];
    stand.tinte = [tinte[0], tinte[1], tinte[2]];
    // Der Ton der Schrift, wo sie in der Nacht steht: der hellere von Tinte und Papier (im dunklen
    // Design ist die Tinte selbst schon hell, im hellen leuchtet die Schrift im Ton des Papiers)
    const hell = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    stand.lichtTon = hell(tinte) > hell(grund) ? stand.tinte : [grund[0], grund[1], grund[2]];
  }
  // Weiches Rauschen ueber dem Bild (0..1) mit fester Saat; weite = Maschenweite in CSS-Bildpunkten
  function flecken(saat, weite) {
    const N = 64, z = K.zufall(saat), w = new Float32Array(N * N);
    for (let i = 0; i < w.length; i++) w[i] = z();
    const g = (a, b) => w[(a & 63) * N + (b & 63)];
    return (x, y) => {
      x /= weite; y /= weite;
      const xi = Math.floor(x), yi = Math.floor(y);
      let fx = x - xi, fy = y - yi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      return misch(misch(g(xi, yi), g(xi + 1, yi), fx), misch(g(xi, yi + 1), g(xi + 1, yi + 1), fx), fy);
    };
  }
  function rund(g, x, y, b, h, r) {
    g.beginPath();
    if (r > 0 && g.roundRect) g.roundRect(x, y, b, h, r); else g.rect(x, y, b, h);
  }
  // Den Hero zeichnen, wie er im Dokument steht: jedes Schriftzeichen aus seiner Schrift an seiner
  // Stelle (die Masse kommen aus dem Dokument, Zeichen fuer Zeichen), die Balken des Zeichens, die
  // Knoepfe (gefuellte mit ausgesparter Schrift). Gezeichnet wird nur das Rechteck, in dem der Hero
  // steht (mit etwas Rand), in Bildpunkten der Leinwand (b x h): das ganze Bild abzutasten kostete
  // ein Vielfaches. Liefert das Bild und seine linke obere Ecke auf der Leinwand.
  function heroZeichnen(b, h) {
    const B = K.B, H = K.H;
    // laufende Einblend-Animationen des Heros zu Ende bringen: sonst stehen die Masse noch verschoben
    // (nicht die der Zeile unter den Knoepfen: sie gehoert nicht zum Bild der Punkte und laeuft fuer sich)
    for (const el of hero.querySelectorAll(".hero-inner > *:not(.hero-kuerzel)")) {
      if (el.getAnimations) for (const an of el.getAnimations()) an.finish();
    }
    const sr = leinwand.getBoundingClientRect();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const teile = [];   // die Rechtecke der Teile im Bild (CSS, y nach unten): jedes zerfaellt spaeter als Ganzes
    for (const el of hero.querySelectorAll("h1, .hero-actions .btn, .hero-zeichen")) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      teile.push([r.left - sr.left, r.top - sr.top, r.right - sr.left, r.bottom - sr.top]);
      x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
    }
    if (x1 <= x0) return null;
    // Rand: Schrift ragt ueber ihr Rechteck hinaus; und jede Kachel (hoechstens 8 Bildpunkte) soll ganz im Bild liegen
    const rand = Math.max(14, (10 * B) / b);
    const ex = clamp(Math.floor(((x0 - sr.left - rand) * b) / B), 0, b - 1), ey = clamp(Math.floor(((y0 - sr.top - rand) * h) / H), 0, h - 1);
    const c = document.createElement("canvas");
    c.width = Math.max(1, clamp(Math.ceil(((x1 - sr.left + rand) * b) / B), 1, b) - ex);
    c.height = Math.max(1, clamp(Math.ceil(((y1 - sr.top + rand) * h) / H), 1, h) - ey);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.setTransform(b / B, 0, 0, h / H, -ex, -ey);
    // Flaechen und Raender setzt der Browser auf ganze Bildpunkte des Geraets; hier genauso, sonst
    // haetten die Knoepfe und das Zeichen in der Kopie weiche Kanten, wo das Original scharfe hat
    const dp = window.devicePixelRatio || 1, ganz = (x) => Math.round(x * dp) / dp;
    const links = ganz(sr.left), oben0 = ganz(sr.top);
    const gefuellt = new Set();
    for (const el of hero.querySelectorAll(".hero-actions .btn")) {
      const st = getComputedStyle(el), r = el.getBoundingClientRect();
      const x = ganz(r.left) - links, y = ganz(r.top) - oben0, breite = ganz(r.right) - ganz(r.left), hoehe = ganz(r.bottom) - ganz(r.top);
      const flaeche = farbe(st.backgroundColor), ecke = parseFloat(st.borderTopLeftRadius) || 0;
      if (flaeche && flaeche[3] > 0.5) { gefuellt.add(el); g.fillStyle = st.backgroundColor; rund(g, x, y, breite, hoehe, ecke); g.fill(); }
      const strich = farbe(st.borderTopColor);
      let breit = parseFloat(st.borderTopWidth) || 0;
      if (breit > 0 && strich && strich[3] > 0.05) {
        breit = Math.max(1, Math.round(breit * dp)) / dp;
        g.strokeStyle = st.borderTopColor; g.lineWidth = breit;
        rund(g, x + breit / 2, y + breit / 2, breite - breit, hoehe - breit, Math.max(0, ecke - breit / 2));
        g.stroke();
      }
    }
    const range = document.createRange();
    for (const el of hero.querySelectorAll("h1, .hero-actions .btn")) {
      const st = getComputedStyle(el);
      g.font = st.fontStyle + " " + st.fontWeight + " " + st.fontSize + " " + st.fontFamily;
      // Jedes Zeichen auf seine Grundlinie: das Rechteck eines Zeichens im Dokument reicht von der Ober- bis
      // zur Unterlaenge der Schrift, fontBoundingBoxAscent ist dieselbe Oberlaenge
      const mass = g.measureText("Hg");
      const oben = Number.isFinite(mass.fontBoundingBoxAscent) ? mass.fontBoundingBoxAscent : null;
      g.textBaseline = oben === null ? "middle" : "alphabetic";
      // Auf einem gefuellten Knopf ist die Schrift ausgespart (sie hat die Farbe des Grunds). Auch dann
      // wird in ihrer Farbe gezeichnet: der Browser rechnet die Kanten heller Schrift kraeftiger als die
      // dunkler, und nur so sind die Aussparungen so breit wie die Schrift im Dokument.
      g.globalCompositeOperation = gefuellt.has(el) ? "destination-out" : "source-over";
      g.fillStyle = st.color;
      const gross = st.textTransform === "uppercase";
      const laeufer = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let knoten;
      while ((knoten = laeufer.nextNode())) {
        const text = knoten.nodeValue;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch.trim() === "") continue;
          range.setStart(knoten, i);
          range.setEnd(knoten, i + 1);
          const r = range.getClientRects()[0];
          if (!r || r.width <= 0) continue;
          g.fillText(gross ? ch.toUpperCase() : ch, r.left - sr.left, r.top - sr.top + (oben === null ? r.height / 2 : oben));
        }
      }
    }
    g.globalCompositeOperation = "source-over";
    for (const svg of hero.querySelectorAll(".hero-zeichen")) {
      const r = svg.getBoundingClientRect(), k = r.width / 100, x = ganz(r.left) - links, y = ganz(r.top) - oben0;
      g.fillStyle = getComputedStyle(svg).fill;
      for (const re of svg.querySelectorAll("rect")) {
        g.fillRect(x + re.x.baseVal.value * k, y + re.y.baseVal.value * k, re.width.baseVal.value * k, re.height.baseVal.value * k);
      }
    }
    return { g, x: ex, y: ey, b: c.width, h: c.height, teile };
  }
  // Die Unterkante des Teils, in dem eine Stelle liegt (ausserhalb aller Teile: die Stelle selbst)
  function unterkante(teile, x, y) {
    for (const t of teile) if (x >= t[0] - 3 && x <= t[2] + 3 && y >= t[1] - 3 && y <= t[3] + 3) return t[3];
    return y;
  }

  // Abtasten, in zwei Schritten (in zwei aufeinander folgenden Bildern: in einem hielten sie die Seite
  // spuerbar auf). Erster Schritt: das Bild des Heros in Kacheln, je Kachel ein Punkt; dazu die Punkte
  // des Rasters.
  function abtasten() {
    veraltet = false;
    farbenLesen();
    const gal = K.raum.galaxie, B = K.B, H = K.H, b = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const bild = hero ? heroZeichnen(b, h) : null;
    // Kacheln: zwei CSS-Bildpunkte gross, in ganzen Bildpunkten der Leinwand (am Raster der Leinwand
    // ausgerichtet, nicht an dem des Ausschnitts); groesser, wenn es zu viele wuerden
    const hoechstens = Math.min(K.stufe >= 2 ? 16000 : 8000, gal.anzahl - 2000);
    let kachel = Math.max(2, Math.round((2 * b) / B)), zellen = [], kanten = [], d = null;
    while (bild) {
      if (!d) d = bild.g.getImageData(0, 0, bild.b, bild.h).data;
      zellen = []; kanten = [];
      const xe = bild.x + bild.b, ye = bild.y + bild.h;
      for (let y = Math.floor(bild.y / kachel) * kachel; y + kachel <= h && y < ye; y += kachel) {
        for (let x = Math.floor(bild.x / kachel) * kachel; x + kachel <= b && x < xe; x += kachel) {
          let sa = 0, sr = 0, sg = 0, sb = 0, max = 0;
          for (let dy = 0; dy < kachel; dy++) {
            const yy = y + dy - bild.y;
            if (yy < 0 || yy >= bild.h) continue;
            for (let dx = 0; dx < kachel; dx++) {
              const xx = x + dx - bild.x;
              if (xx < 0 || xx >= bild.b) continue;
              const i = (yy * bild.b + xx) * 4, a = d[i + 3];
              if (a) { sa += a; sr += d[i] * a; sg += d[i + 1] * a; sb += d[i + 2] * a; if (a > max) max = a; }
            }
          }
          if (max > 8) {
            const cx = (x + kachel / 2) * (B / b), cy = (y + kachel / 2) * (H / h);
            zellen.push(cx, cy, sa / (kachel * kachel * 255), sr / sa / 255, sg / sa / 255, sb / sa / 255, 0);
            kanten.push(unterkante(bild.teile, cx, cy));
          }
        }
      }
      if (zellen.length / 7 <= hoechstens * 0.86 || kachel >= 8) break;
      kachel++;
    }
    // wie tief die Schrift im Bild reicht (CSS, y nach unten): von dort an steigt die Nacht ueber ihre Flaeche
    let unten = -Infinity;
    for (let i = 1; i < zellen.length; i += 7) unten = Math.max(unten, zellen[i]);
    if (unten < 0) unten = 0.6 * H;
    // das Raster: die Kreuzungen (deutlicher) und Punkte entlang der Linien, mit der Maske des Rasters
    if (hero) {
      const maske = (x, y) => clamp((0.75 - Math.hypot((x - B / 2) / (0.75 * B), y / (0.65 * H))) / 0.5, 0, 1);
      const t = stand.tinte, punkt = (x, y, hell) => zellen.push(x + 0.5, y + 0.5, hell, t[0], t[1], t[2], 1);
      const SCHRITT = 18;
      for (let y = 0; y <= H; y += RASTER) {
        for (let x = 0; x <= B; x += SCHRITT) {
          const m = maske(x, y);
          if (m > 0.04) punkt(x, y, x % RASTER === 0 ? 0.2 + 0.3 * m : 0.1 + 0.2 * m);
        }
      }
      for (let x = 0; x <= B; x += RASTER) {
        for (let y = SCHRITT; y <= H; y += SCHRITT) {
          if (y % RASTER === 0) continue;
          const m = maske(x, y);
          if (m > 0.04) punkt(x, y, 0.1 + 0.2 * m);
        }
      }
    }
    halb = { zellen, kanten, kachel, bild, d, b, h, B, H, unten };
  }

  // Wann (im Vorspann) die Nacht eine Stelle des Bildes erreicht: das Papier dort sinkt unter die
  // Schwelle des Punktes. Der Weg der Grenze steht dafuer in einer kleinen Tafel (je Zeitschritt Hoehe
  // der Mitte, innerer Halbmesser, Breite des Rands, Staerke); gerechnet wird wie papier() in den
  // Shadern, ohne die Unruhe des Rands.
  const STUFEN = 64, tafel = new Float32Array((STUFEN + 1) * 4);
  function tafelBauen(B, H) {
    for (let k = 0; k <= STUFEN; k++) {
      const t = teichBei(PAPIER_VON + ((PAPIER_BIS - PAPIER_VON) * k) / STUFEN, B, H, teichProbe);
      tafel[k * 4] = t.y; tafel[k * 4 + 1] = t.innen; tafel[k * 4 + 2] = t.aussen - t.innen; tafel[k * 4 + 3] = t.staerke;
    }
  }
  function papierIn(k, dx, y) {
    const o = k * 4, dy = y - tafel[o], u = clamp((Math.sqrt(dx * dx + dy * dy) - tafel[o + 1]) / tafel[o + 2], 0, 1);
    return tafel[o + 3] * (1 - u * u * (3 - 2 * u));
  }
  function nachtAb(dx, y, schwelle) {
    let a = 0, b = STUFEN;
    while (b - a > 1) { const m = (a + b) >> 1; if (papierIn(m, dx, y) > schwelle) a = m; else b = m; }
    const pa = papierIn(a, dx, y), pb = papierIn(b, dx, y);
    return PAPIER_VON + ((PAPIER_BIS - PAPIER_VON) * (a + clamp((pa - schwelle) / Math.max(1e-6, pa - pb), 0, 1))) / STUFEN;
  }

  // Zweiter Schritt: jeder Punkt bekommt seinen Stern und seine Startzeit, die uebrigen Sterne werden
  // zu Zusatzpunkten.
  function punkteBauen() {
    const { zellen, kanten, kachel, bild, d, b, h, B, H } = halb;
    stand.unten = halb.unten;
    halb = null;
    const gal = K.raum.galaxie, held = Math.min(zellen.length / 7, gal.anzahl - 1);

    // Jedem Punkt sein Stern. Die hellsten Sterne stehen vorn im Katalog, die Punkte des Heros
    // bekommen die ersten (Stern 0 ist der Punkt, der spaeter zum Planeten wird, und bleibt ein
    // Zusatzpunkt). Welcher Punkt welchen bekommt, entscheidet der Winkel: jeder Punkt dreht sich im
    // Flug eine bestimmte Strecke um die Mitte (aeussere oefter als innere), und er bekommt einen
    // Stern, der am Ende etwa dort steht, wohin ihn diese Drehung und eine halbe Runde dazu bringen.
    // Nachbarn im Hero drehen sich so fast gleich weit und bleiben als Strom beisammen; wie hell ein
    // Punkt wird und wie weit aussen er landet, bleibt dabei Zufall (kein Stueck der Schrift ist
    // heller als ein anderes, keines fliegt als Klumpen an eine Stelle).
    const z = K.zufall(7), n = gal.anzahl, sterne = gal.sterne, RUND = 2 * Math.PI;
    const mx = B / 2, my = H * 0.46, rmax = Math.hypot(B / 2, H / 2);
    const um = new Float32Array(held), soll = new Float32Array(held), ist = new Float32Array(held);
    const fertig = gal.lage({ q: 0, v: 1, f: K.bahn.brennweite(B, H), B, H }), wo = {};
    for (let i = 0; i < held; i++) {
      const dx = zellen[i * 7] - mx, dy = zellen[i * 7 + 1] - my;
      um[i] = 0.7 + 1.2 * Math.min(1, Math.sqrt(dx * dx + dy * dy) / rmax) + z() * 0.1;
      soll[i] = (((Math.atan2(dy, dx) - um[i] * RUND - Math.PI) % RUND) + RUND) % RUND;
      gal.insBild(fertig, sterne[(i + 1) * 8], sterne[(i + 1) * 8 + 1], sterne[(i + 1) * 8 + 2], wo);
      ist[i] = (Math.atan2(wo.y - my, wo.x - mx) + RUND) % RUND;
    }
    const punkte = new Uint16Array(held), ziele = new Uint16Array(held), sternVon = new Uint16Array(held);
    for (let i = 0; i < held; i++) punkte[i] = ziele[i] = i;
    punkte.sort((a, b) => soll[a] - soll[b]);
    ziele.sort((a, b) => ist[a] - ist[b]);
    // beide Reihen laufen einmal um den Kreis; gegeneinander so verschoben, dass die Winkel am besten passen
    let versatz = 0, beste = Infinity;
    for (let v = 0; v < 24 && held > 24; v++) {
      const ver = Math.floor((v * held) / 24);
      let summe = 0;
      for (let k = 0; k < held; k += 16) {
        const dw = Math.abs(ist[ziele[(k + ver) % held]] - soll[punkte[k]]);
        summe += Math.min(dw, RUND - dw);
      }
      if (summe < beste) { beste = summe; versatz = ver; }
    }
    for (let k = 0; k < held; k++) sternVon[punkte[k]] = ziele[(k + versatz) % held] + 1;
    tafelBauen(B, H);

    const daten = new Float32Array(n * 16), fransen = flecken(23, 30);
    const kernNah = 0.11 * Math.min(B, H);
    let kernEnde = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 16, istHeld = i < held;
      const st = (istHeld ? sternVon[i] : i === held ? 0 : i) * 8;
      let x, y, deckung = 1, art = 2, rot = 1, gruen = 1, blau = 1, start;
      if (istHeld) {
        const q = i * 7;
        x = zellen[q]; y = zellen[q + 1]; deckung = zellen[q + 2]; rot = zellen[q + 3]; gruen = zellen[q + 4]; blau = zellen[q + 5]; art = zellen[q + 6];
        // Das Raster loest sich zuerst (zufaellig: Staub, der vom Papier abhebt), spaetestens wenn die Nacht
        // es erreicht. Ein Stueck Schrift hebt ab, BEVOR die Nacht es erreicht: sein ganzes Teil (ein Knopf,
        // das Zeichen, die Ueberschrift) zerfaellt, kurz bevor der Rand der Nacht an der Unterkante des
        // Teils ankommt -- und ist vergangen, ehe das Papier dort merklich dunkler wird. So laeuft die
        // Grenze der Nacht nie durch ein stehendes Teil, und in der Nacht bleibt kein Rest von ihm
        // stehen. Der Bogen der Nacht kommt an den Seiten etwas frueher an als in der Mitte: eine breite
        // Zeile loest sich deshalb von ihren Enden her. Innerhalb des Teils streut der Beginn in weichen
        // Flecken, weit groesser als eine Kachel (einzeln und gleichzeitig abhebende Kacheln liessen
        // Kloetzchen stehen; das Rauschen wird schraeg gelesen, sonst fraesse es rechtwinklige Stuecke);
        // die feine Gestalt des Zerfalls gibt das Rauschen je Bildpunkt im Shader.
        // Nie bevor der Hero des Dokuments ganz ausgeblendet ist: bis dahin muss die Kopie stillstehen.
        if (art === 1) start = Math.min(0.04 + z() * 0.18, nachtAb(x - mx, y, 0.5));
        else {
          const kante = Math.min(kanten[i], y + TEIL_HOCH * H), fleck = fransen(x + 0.6 * y, y - 0.6 * x);
          start = Math.max(0.145, nachtAb(x - mx, kante, 0.96) - VORLAUF + FRANSEN * fleck + z() * 0.002);
          // (was um die Mitte der Galaxie steht -- meist das Zeichen --, muss vergangen sein, bevor ihr Kern aufgeht)
          if (Math.abs(x - mx) < kernNah && Math.abs(y - my) < kernNah) kernEnde = Math.max(kernEnde, start);
        }
      } else {
        // Die Zusatzpunkte fliegen nicht: sie SIND die entstehende Galaxie. Von Anfang an stehen sie an
        // ihrem Platz in der Scheibe, die noch weit und offen ist und sich zusammenzieht (raum.js:
        // galaxieWickel), und kommen dort aus dem Nichts hervor -- so ist die Ordnung der Arme schon
        // da, waehrend die Punkte des Heros noch hineinwirbeln.
        x = mx; y = my; start = -1;
      }
      daten[o] = x; daten[o + 1] = y; daten[o + 2] = deckung; daten[o + 3] = art;
      daten[o + 4] = sterne[st]; daten[o + 5] = sterne[st + 1]; daten[o + 6] = sterne[st + 2]; daten[o + 7] = sterne[st + 3];
      daten[o + 8] = start; daten[o + 9] = istHeld ? um[i] : 0; daten[o + 10] = z(); daten[o + 11] = 0;
      daten[o + 12] = rot; daten[o + 13] = gruen; daten[o + 14] = blau; daten[o + 15] = sterne[st + 4];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.punkte.puffer);
    gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
    G.punkte.anzahl = n;
    if (T.raster) gl.deleteTexture(T.raster.tex);
    T.raster = d ? K.textur(null, { breite: bild.b, hoehe: bild.h, daten: new Uint8Array(d.buffer), filter: "nah" })
                 : K.textur(null, { breite: 1, hoehe: 1, daten: new Uint8Array(4), filter: "nah" });
    stand.held = held; stand.kachel = kachel; stand.b = b; stand.h = h; stand.B = B; stand.H = H;
    stand.ecke[0] = bild ? bild.x : 0; stand.ecke[1] = bild ? bild.y : 0;
    szene.kernAb = kernEnde > 0 ? kernEnde + VERGEHEN * DAUER : KERN_FREI;
  }

  // ---- Einrichten ----
  function einrichten() {
    gl = K.gl;
    if (!K.raum || !K.bereite(K.raum)) throw new Error("der Vorspann braucht die Galaxie aus raum.js");
    leinwand = K.leinwand;
    const abschnitt = document.getElementById("universum");
    hero = abschnitt ? abschnitt.querySelector(".universum-hero") : null;
    programmeBauen();
    G.punkte = K.geometrie(new Float32Array(16), 16, [0, 1, 2, 3].map((i) => ({ ort: i, groesse: 4, versatz: i * 4 })));
    T.raster = null;
    stand.b = stand.h = 0;
    veraltet = true;
    lichtFuer = selbstFuer = halb = null;
    gehalten = 0;
    farbenLesen();
    // wechselt das Design der Seite (hell/dunkel), haben Schrift und Grund andere Farben
    if (!beobachtet) {
      beobachtet = true;
      const neu = () => { veraltet = true; farbenLesen(); };
      new MutationObserver(neu).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      const system = window.matchMedia("(prefers-color-scheme: dark)");
      if (system.addEventListener) system.addEventListener("change", neu);
    }
  }
  // Ist alles da, was der Vorspann zeichnet? Die Shader uebersetzt die Grafikkarte nebenher (je Bild
  // wird nach einem gefragt), die Sterne der Galaxie entstehen in raum.js in kleinen Schritten.
  // Abgetastet wird erst, wenn gezeichnet wird: dann steht das Layout (der Hero liegt ueber der
  // Leinwand). Aendert sich die Groesse des Fensters, wird erst abgetastet, wenn sie zur Ruhe
  // gekommen ist (so lange steht das alte Bild) -- sonst kostete jedes Bild des Ziehens ein Abtasten.
  function sicher() {
    const gal = K.raum.galaxie;
    const offen = !P.papier.da ? P.papier : !P.tinte.da ? P.tinte : !P.licht.da ? P.licht : null;
    if (offen) { gal.programmDa(offen); return false; }
    if (!gal.sterne) return false;
    if (halb) punkteBauen();
    else {
      const andereGroesse = stand.b !== gl.drawingBufferWidth || stand.h !== gl.drawingBufferHeight || stand.B !== K.B || stand.H !== K.H;
      if (veraltet || stand.b === 0 || (andereGroesse && performance.now() - groesseZuletzt > GROESSE_RUHE)) abtasten();
    }
    return stand.b !== 0;   // gezeichnet wird, sobald einmal ganz abgetastet ist
  }

  // ---- Zeichnen ----
  // Wo Papier liegt und wo Nacht (Masse in CSS-Bildpunkten, y nach unten): das Papier ist ein grosser
  // Lichtkreis, dessen Mitte ueber dem Bild liegt; sein weicher Rand ist im Bild ein Bogen, der von
  // unten nach oben wandert. Anfangs liegt die Mitte nah (ein deutlicher Bogen: die Nacht kommt aus den
  // unteren Ecken), am Ende weit (der Rand liegt fast waagerecht: die obere Kante wird in einem Zug
  // dunkel -- unter der Kopfzeile der Seite stehen weder frueh dunkle Ecken noch spaet ein heller Rest).
  // Der Weg der Grenze, gemessen in der Bildmitte (dort liegt noch die Haelfte des Papiers): bis
  // PAPIER_VON unter dem Bild (alles ist Papier, auch die unteren Ecken); rasch herauf bis unter die
  // Schrift des Heros (LOS_VON -- wie tief sie reicht, hat abtasten() gemessen); von dort in einem Zug
  // ueber ihre Flaeche hinweg zur oberen Kante (KOPF_NACHT), erst langsam, dann rascher und ohne
  // Sprung im Tempo: so zerfallen die Teile des Heros in gleichmaessigem Abstand nacheinander, und
  // ueber das leere Papier, das danach noch bleibt, zieht die Nacht zuegig hinweg; dann hinaus (PAPIER_BIS).
  function teichMass(B, H) {
    const m = mass;
    if (m.B !== B || m.H !== H || m.u !== stand.unten) {
      m.B = B; m.H = H; m.u = stand.unten;
      m.weich = RAND_WEICH * H;
      // (auf sehr breiten Schirmen liegt die Mitte des Kreises entsprechend weiter weg: sonst stiege die
      // Nacht dort an den Seiten weit hoeher als in der Mitte, und das Papier staende als Kuppel im Bild)
      m.breit = Math.max(1, B / H / 1.6);
      m.nah = 0.8 * H * m.breit;
      m.start = Math.hypot(B / 2, H + m.nah) - m.nah + m.weich / 2;
      m.ende = -m.weich;
      // (bei LOS_VON liegt der ganze weiche Rand noch unter der Schrift)
      m.unten = clamp(stand.unten + 0.5 * m.weich + 8, 0.25 * H, m.start - 1);
    }
    return m;
  }
  function teichBei(v, B, H, t) {
    const m = teichMass(B, H);
    let y;
    if (v <= PAPIER_VON) y = m.start;
    else if (v < LOS_VON) { const u = 1 - (v - PAPIER_VON) / (LOS_VON - PAPIER_VON); y = misch(m.unten, m.start, u * u); }
    else if (v < KOPF_NACHT) { const w = (v - LOS_VON) / (KOPF_NACHT - LOS_VON); y = m.unten * (1 - 0.3 * w - 0.7 * w * w); }
    else y = misch(0, m.ende, Math.min(1, (v - KOPF_NACHT) / (PAPIER_BIS - KOPF_NACHT)));
    // die Mitte des Kreises rueckt mit dem Weg der Grenze nach oben weg
    const hoch = m.nah + (2.2 * H * m.breit * (m.start - y)) / (m.start - m.ende);
    t.x = B / 2;
    t.y = -hoch;
    t.innen = v <= PAPIER_VON ? 1e6 : hoch + y - m.weich / 2;
    t.aussen = v <= PAPIER_VON ? 2e6 : hoch + y + m.weich / 2;
    // (der letzte Streifen Papier an der oberen Kante vergeht rasch, um den Augenblick herum, in dem
    // die Kopfzeile umschaltet: so steht sie nur kurz ueber einem Grund, der nicht zu ihr passt)
    t.staerke = 1 - stueck(v, KOPF_NACHT - 0.02, KOPF_NACHT + 0.015);
    // die leichte Unruhe des Rands (in Bildpunkten: ein kleiner Teil seiner Breite) kommt mit der Nacht
    // auf und wandert mit dem Fortschritt ein Stueck am Bogen entlang
    t.unruhe = 0.14 * m.weich * stueck(v, PAPIER_VON, 0.18);
    t.dreh = 0.3 * (v - PAPIER_VON);
    return t;
  }
  function papierWerte(p, s) {
    const t = teichBei(s.v, s.B, s.H, teichJetzt);
    gl.uniform4f(p.u.u_teich, t.x, t.y, t.innen, t.aussen);
    // (dunkles Papier: unter 0,1 Helligkeit; dazwischen gleitend)
    const hell = 0.2126 * grundFarbe[0] + 0.7152 * grundFarbe[1] + 0.0722 * grundFarbe[2];
    gl.uniform4f(p.u.u_teichMass, t.staerke, t.unruhe, t.dreh, 1 - clamp((hell - 0.1) / 0.3, 0, 1));
  }
  // Der Auftakt der Seite (js/kino/ablauf.js) spielt den Vorspann rueckwaerts, nach der Uhr: am Anfang
  // steht die Scheibe der Punkte allein auf Schwarz, ohne das weiche Licht der Galaxie dahinter. Dafuer
  // ist sie hier groesser und heller als im Film, ihre Punkte gehen nacheinander auf, und sie dreht
  // sich als Ganzes in ihre Lage -- anfangs deutlich, dann auslaufend. s.auftakt (0..1) sagt, wie weit
  // der Auftakt das Bild bestimmt, s.auftaktZeit die Sekunden seit seinem Beginn; ohne Auftakt ist
  // s.auftakt 0, und nichts hiervon wirkt.
  const AUF_GROSS = 2.2;          // so viel groesser steht die Scheibe im Auftakt
  const AUF_HELL = 2.6;           // so viel heller leuchten ihre Punkte
  const AUF_AUFGEHEN = 0.7;       // in dieser Zeit (Sekunden) gehen die Punkte auf
  const AUF_DREHUNG = [1.3, 1.7]; // um so viel (Bogenmass) dreht sich die Scheibe in ihre Lage, in dieser Zeit (Sekunden)
  const AUF_ZUSATZ = [0.32, 0.62]; // ueber diese Spanne des Vorspanns vergehen im Auftakt die Zusatzpunkte
  function gemeinsam(p, s) {
    const L = K.raum.galaxie.lage(s, lageJetzt);
    const a = s.auftakt || 0, t = s.auftaktZeit || 0;
    let aufgegangen = 1, drehung = 0, hell = 1, zusatz = stueck(s.v, ZUSATZ_EIN[0], ZUSATZ_EIN[1]);
    if (a > 0) {
      // (die Punkte, die nicht aus dem Hero stammen, vergehen, waehrend die anderen sich einfinden: stuenden
      // sie laenger, laege der Kern der Scheibe als Fleck hinter der fertigen Schrift)
      zusatz = misch(zusatz, stueck(s.v, AUF_ZUSATZ[0], AUF_ZUSATZ[1]), a);
      // (groesser um die Mitte, um die sich alles dreht)
      const gross = misch(1, AUF_GROSS, a);
      L.gr *= gross; L.ax = s.B / 2 + gross * (L.ax - s.B / 2); L.ay = s.H * 0.46 + gross * (L.ay - s.H * 0.46);
      hell = misch(1, AUF_HELL, a);
      // erst wenige, dann rasch mehr
      aufgegangen = misch(1, Math.pow(clamp(t / AUF_AUFGEHEN, 0, 1), 1.6), a);
      // die Drehung laeuft aus: am Anfang am schnellsten, am Ende steht die Scheibe in ihrer Lage
      const rest = 1 - clamp(t / AUF_DREHUNG[1], 0, 1);
      drehung = -AUF_DREHUNG[0] * rest * rest * a;
    }
    K.raum.galaxie.uniformen(p, L);
    gl.uniform4f(p.u.u_bild, s.B, s.H, stand.b / s.B, stand.h / s.H);
    gl.uniform4f(p.u.u_gang, s.v, s.B / 2, s.H * 0.46, stand.kachel);
    // Solange die Galaxie noch weit ist und ihr weiches Licht erst aufgeht, leuchten ihre Sterne etwas
    // heller -- aber nur etwas: das Licht traegt die Scheibe, die Sterne sind ihr Korn. (Staerker
    // angehoben stuenden die vielen schwachen Sterne als Hof gleich heller Punkte um die Galaxie.)
    // Die Zusatzpunkte kommen ueber ZUSATZ_EIN aus dem Nichts.
    if (p.u.u_licht) gl.uniform4f(p.u.u_licht, (1 + 0.3 * (1 - s.auftauchen)) * Math.sqrt(L.weite) * hell, zusatz, 0, 0);
    gl.uniform4f(p.u.u_auftakt, a, aufgegangen, drehung, 0);
    if (p.u.u_lichtTon) gl.uniform3f(p.u.u_lichtTon, stand.lichtTon[0], stand.lichtTon[1], stand.lichtTon[2]);
    papierWerte(p, s);
  }
  function lichtZeichnen(s) {
    // solange der Schwarm sich dreht, strahlt er etwas mehr; am Ende gilt wieder der Wert des Raums
    K.post.bloom = Math.max(K.post.bloom, misch(0.55, 0.7, K.fenster(s.v, 0.15, 0.4, 0.8, 0.98)));
    K.mischart("licht");
    gemeinsam(P.licht.nimm(), s);
    gl.bindVertexArray(G.punkte.vao);
    gl.drawArrays(gl.POINTS, 0, G.punkte.anzahl);
    gl.bindVertexArray(null);
    K.mischart("aus");
  }

  // ins Zwischenbild (wird vom Ablauf gerufen, sobald der Raum auftaucht)
  function zeichne(s) {
    if (!sicher()) return;
    lichtZeichnen(s);
    lichtFuer = s;
  }
  // Der Ablauf fragt vor dem Entwickeln, ob der Vorspann dieses Bild selbst entwickelt. Ja, solange er
  // den Grund legt (das Papier als Lichtfleck statt als Flaeche ueber allem) oder der Raum noch nicht
  // gezeichnet wird: dann entfaellt die Entwicklung des Ablaufs (sie liefe doppelt und waere ganz
  // uebermalt). Nein, solange noch nicht alles da ist, was ueber() braucht -- so lange legt der Ablauf
  // den Grund als Flaeche.
  function entwickelt(s) {
    const da = hero && P.papier && P.papier.da && P.tinte.da && P.licht.da && K.raum.galaxie.sterne && stand.b !== 0;
    // Solange die Kopie fehlt (siehe OHNE_KOPIE): der Ablauf legt den Grund als Flaeche -- genau so viel
    // Papier, wie vom echten Hero noch steht, danach Nacht.
    if (hero && !da) K.post.grundAnteil = 1 - stueck(s.v, OHNE_KOPIE[0], OHNE_KOPIE[1]);
    selbstFuer = da && (s.v < PAPIER_BIS || s.auftauchen <= 0) ? s : null;
    return selbstFuer === s;
  }
  // nach der Entwicklung direkt auf die Leinwand: das Papier und die Punkte, solange sie Tinte sind
  function ueber(s) {
    const gal = K.raum.galaxie;
    gal.schub(5);   // was in raum.js noch einzurichten ist, kommt mit jedem Bild ein Stueck voran
    if (!sicher()) {
      // Solange die Kopie des Heros noch nicht steht (die ersten Augenblicke nach dem Laden), bleibt der
      // echte Hero stehen: der Ablauf blendet ihn nach dem Scrollweg aus, und ohne die Kopie staende
      // sonst leeres Papier im Bild. Weiter hinten (die Seite wurde mitten im Vorspann geoeffnet) geht
      // er: dort steht die Nacht, siehe entwickelt(). Geschrieben wird nur ueber den Ablauf
      // (K.heroSetzen), der seine Werte mit dem naechsten Bild wieder selbst setzt.
      gehalten = hero && K.heroSetzen ? 1 - stueck(s.v, OHNE_KOPIE[0], OHNE_KOPIE[1]) : 0;
      if (gehalten > 0) K.heroSetzen(gehalten);
      lichtFuer = selbstFuer = null; K.zeichneIn(null); return;
    }
    // Die Kopie steht. Was vom echten Hero ihretwegen noch stand, blendet in einer Drittelsekunde aus:
    // er deckt mit seinem Papier das Bild darunter -- so blendet das fertige Bild weich ein, statt zu
    // springen (mitten im Vorspann sieht es ganz anders aus als der Hero). Nie mehr, als ohne Kopie an
    // dieser Stelle stuende: wer in diesem Augenblick weit gerollt ist, bekommt den Hero nicht noch
    // einmal ueber die Nacht gelegt.
    if (gehalten > 0) {
      gehalten = Math.max(0, Math.min(gehalten - (s.dt || 0.016) / 0.35, 1 - stueck(s.v, OHNE_KOPIE[0], OHNE_KOPIE[1])));
      const steht = hero.style.opacity === "" ? 1 : parseFloat(hero.style.opacity);
      if (gehalten > steht) K.heroSetzen(gehalten);
    }
    const nacht = s.v > PAPIER_VON;
    // Sobald irgendwo Nacht ist, wird das Bild HIER entwickelt: das Licht der entstehenden Galaxie und
    // der Punkte im Zwischenbild, mit Lichthof und Filmkurve, ohne den flachen Grund -- das Papier
    // kommt danach als Lichtfleck darueber. (Zeichnet der Ablauf den Raum noch nicht, kommt das Licht
    // hier erst ins Zwischenbild. Solange das Papier ueberall liegt, deckt es alles: dann gibt es
    // nichts zu entwickeln.)
    if (nacht && (selbstFuer === s || lichtFuer !== s || s.v < PAPIER_BIS)) {
      if (lichtFuer !== s) { K.zeichneIn(K.bild); gal.lichtZeichnen(s); lichtZeichnen(s); }
      K.post.grundAnteil = 0;
      K.entwickeln(K.bild, s.t);
    }
    selbstFuer = null;
    lichtFuer = null;
    if (s.v >= PAPIER_BIS) { K.mischart("aus"); return; }
    K.zeichneIn(null);
    if (hero) {
      const seite = 1 - stueck(s.v, PAPIER_VON, PAPIER_BIS);
      // helles Papier deckt; dunkles legt sich, sobald Nacht ist, als Licht ueber das Bild
      const hell = 0.2126 * grundFarbe[0] + 0.7152 * grundFarbe[1] + 0.0722 * grundFarbe[2];
      K.mischart("vorm");
      const p = P.papier.nimm();
      gl.uniform4f(p.u.u_bild, s.B, s.H, stand.b / s.B, stand.h / s.H);
      gl.uniform4f(p.u.u_glanz, stand.glanz[0], stand.glanz[1], stand.glanz[2], stand.glanz[3]);
      gl.uniform4f(p.u.u_linie, stand.linie[0], stand.linie[1], stand.linie[2], stand.linie[3]);
      gl.uniform3f(p.u.u_sicht, seite, seite * (1 - stueck(s.v, 0.04, 0.4)), nacht ? clamp((hell - 0.1) / 0.3, 0, 1) : 1);
      // helles Papier wird etwas dunkler, waehrend die Nacht steigt: der letzte helle Streifen oben
      // staende sonst wie eine Lampe ueber dem Dunkel
      gl.uniform4f(p.u.u_grund, grundFarbe[0], grundFarbe[1], grundFarbe[2], 1 - 0.24 * clamp((hell - 0.1) / 0.3, 0, 1) * stueck(s.v, 0.2, KOPF_NACHT));
      papierWerte(p, s);
      K.voll();
    }
    if (stand.held > 0) {
      K.mischart("ueber");
      const p = P.tinte.nimm();
      gemeinsam(p, s);
      K.binde(p.u.u_raster, T.raster, 0);
      gl.uniform1f(p.u.u_kante, stand.kachel);
      gl.uniform2f(p.u.u_ecke, stand.ecke[0], stand.ecke[1]);
      gl.bindVertexArray(G.punkte.vao);
      gl.drawArrays(gl.POINTS, 0, stand.held);
      gl.bindVertexArray(null);
    }
    K.mischart("aus");
  }

  szene.einrichten = einrichten;
  szene.groesse = () => { groesseZuletzt = performance.now(); };
  szene.schriftenDa = () => { veraltet = true; };
  // (fuer den Auftakt: kann gezeichnet werden, und zwar mit einer frischen Abtastung des Heros, die zur
  // Groesse des Bildes passt? -- hat sich das Fenster seit dem Abtasten geaendert, wird erst neu abgetastet)
  szene.steht = () => sicher() && !veraltet && !halb &&
    stand.b === gl.drawingBufferWidth && stand.h === gl.drawingBufferHeight && stand.B === K.B && stand.H === K.H;
  // (fuer den Auftakt: den ersten Schritt des Abtastens schon tun, waehrend die Galaxie noch entsteht --
  // ihre Sterne braucht erst der zweite; so koennen die Punkte kommen, sobald die Sterne da sind)
  szene.vorab = () => { if (gl && !halb && (veraltet || stand.b === 0)) abtasten(); };
  // (fuer den Ablauf: ab welcher Stelle des Vorspanns an einem Ort des Bildes -- CSS, y nach unten --
  // Nacht ist, also weniger als die Haelfte Papier liegt; gilt, sobald abgetastet ist)
  szene.nachtAb = (x, y) => nachtAb(x - stand.B / 2, y, 0.5);
  szene.zeichne = zeichne;
  szene.ueber = ueber;
  szene.entwickelt = entwickelt;
  szene.grund = grundFarbe;       // Farbe des Grunds (sRGB 0..1): damit mischt der Ablauf, solange der Vorspann noch nicht zeichnen kann
  szene.kopfAb = KOPF_NACHT;
  K.szene(szene);
})();
