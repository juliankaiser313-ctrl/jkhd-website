// ---------- Kino: das Rechenzentrum mit dem Rechner (Szene "halle") ----------
// Das letzte Stueck der Reise: eine ruhige Fahrt durch den Gang zwischen Serverschraenken auf
// einen Tisch zu, auf dem ein Monitor und ein Rechner stehen. Dort haelt die Kamera; die
// getoente Glasseite des Rechners wird klar, innen liegt die Platine, auf deren Leiterbahnen
// Stroeme in den Prozessor laufen, waehrend der Monitor rechnet (sein Bild kommt aus
// js/kino/schirm.js). Zum Schluss geht das Raumlicht aus, der Monitor ist das letzte Licht.
//
// Gerechnet wird je Bildpunkt ein Sehstrahl in einer kleinen Welt in Metern. Der Gang (Boden,
// Decke, Schrankfronten) besteht nur aus ebenen Flaechen und wird geschnitten wie in der
// Geometrie-Stunde -- das ist genau und kostet fast nichts. Die Tischgruppe ist als Abstandsfeld
// beschrieben und wird abgetastet (weiche Schatten, runde Kanten).
//   Die Fahrt:  jedes Bild entsteht neu, in drei Durchgaengen (der Gang, die Tischgruppe, zuletzt werden die
//               Kanten im ganzen Bild geglaettet). Im Hochformat schaut die Kamera anfangs schraeg auf eine Schrankreihe.
//   Der Halt:   die Kamera steht, also wird das stehende Bild einmal in Ruhe gerechnet, mehrfach mit
//               leicht versetzten Strahlen (glatte Kanten, weiche Schatten), und aufgehoben -- getrennt
//               nach Raumlicht, Licht des Monitors und dem Inneren des Rechners. Je Bild kommt dann nur
//               noch dazu, was sich aendert: das Bild des Schirms, die Stroeme, das Glas, das Licht.
//               Das kostet fast nichts, darum wird das Schlussbild in voller Aufloesung gezeigt.
// Die Programme fuer die Grafikkarte sind gross; der Browser uebersetzt sie nebenher, gefragt wird
// erst, wenn er fertig ist -- sonst stuende die Seite dabei sekundenlang. (Kann ein Browser das nicht
// sagen, bekommt er Zeit, und die Programme werden einzeln in ruhigen Augenblicken geholt.) Danach bereitet sich die
// Halle in kleinen Schritten vor (der Vorlauf, weiter unten), lange bevor die Reise hier ankommt.
// Kommt sie doch frueher an, haelt das Bild auf unscharfen Lichtern (einem winzigen Haltebild, das kein eigenes
// Programm braucht), und die Halle blendet von dort ein und wird scharf.
// Im Hochformat (Handy) ist der Aufbau ein anderer: der Monitor haengt an einem Arm ueber dem Rechner, die Kamera
// steht auf Augenhoehe, und das Bild ist nach unten verschoben wie bei einer Fachkamera (siehe aufbau).
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.kern || K.halle) return;
  const clamp = K.clamp, misch = K.misch, stueck = K.stueck;

  // ---- Masse der Welt in Metern: x quer zum Gang, y hoch, z laengs (die Kamera faehrt nach -z) ----
  const TISCH_H = 0.74;              // Hoehe der Tischplatte
  const TISCH_Z = -24.5;             // Mitte der Platte
  const TISCH_B = 1.0, TISCH_T = 0.45;   // halbe Breite und Tiefe der Platte
  const MON_Z = TISCH_Z - 0.15;      // Ebene des Schirms
  const SCHIRM_DIAG = 0.3429;        // halbe Diagonale des Bilds auf dem Monitor: 27 Zoll
  const TURM = [0.11, 0.24, 0.25];   // halbe Masse des Rechners: 22 cm breit, 48 hoch, 50 tief
  const START_Y = 1.45;              // Augenhoehe der Kamera am Anfang des Gangs
  const NAEHER = 0.028;              // so viel rueckt die Kamera im Stand noch naeher (als Vergroesserung)
  const GLAS_ZU = 0.22;              // so viel Licht laesst die getoente Glasseite durch, bevor sie klar wird
  const INNEN_RUHE = 0.4;            // Licht im Rechner, bevor es aufleuchtet (Anteil)
  const HELL_UNSCHARF = 20;          // um so viel heller leuchten die Leuchten der Schraenke, solange der Schnitt weit unscharf stellt
  const SCHEIBE_DAZU = 0.35;         // eigene Flaeche der Leuchten dabei, als Anteil am Kreis des Weichzeichners
  const SCHARF_AUSLAUF = 0.2;        // das Scharfstellen klingt weich aus: mit diesem Anteil des groessten Kreises (0 = ohne)
  const MAST_X = -0.32;              // Hochformat: so weit steht der Mast des Monitorarms seitlich der Monitormitte
  const KOPF = 74;                   // Hoehe der Kopfleiste der Seite in CSS-Bildpunkten: sie liegt ueber dem Film
  const Z = K.bahn.Z;

  // Stelle der Reise, an der die Halle uebernimmt (die Vergroesserung dort steht im Zeitplan: Z.HALLE_AB_L)
  const P_AN = (function () {
    let a = Z.ZOOM_VON, b = Z.ZOOM_BIS;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (K.bahn.zoom(m) < Z.HALLE_AB_L) a = m; else b = m; }
    return a;
  })();

  // Halbe Breite und Hoehe des Bilds auf dem Monitor. Das Seitenverhaeltnis gibt die Leinwand vor, die er
  // zeigt (js/kino/schirm.js malt 16:10): stimmte es nicht ueberein, waeren Formeln und Zeichen verzerrt.
  function schirmMasse() {
    const lw = K.schirm && K.schirm.leinwand;
    const v = lw && lw.width > 0 && lw.height > 0 ? lw.width / lw.height : 1.6;
    const d = SCHIRM_DIAG / Math.hypot(v, 1);
    return [d * v, d];
  }

  // Wo was steht, haengt vom Format ab: im Querformat steht der Rechner rechts neben dem Monitor. Im Hochformat
  // haengt der Monitor an einem Arm ueber dem Rechner -- nur so sind auf dem Handy beide ganz im Bild und der
  // Monitor trotzdem gross genug zum Lesen. Der Mast des Arms steht seitlich versetzt frei neben dem Rechner:
  // man sieht, worauf der Monitor ruht (hinter dem Rechner versteckt, schwebte der Monitor ueber ihm).
  // Dort steht die Kamera auf Augenhoehe vor dem Schirm, und das Bild ist nach unten verschoben wie bei einer
  // Fachkamera (a.fall, in CSS-Bildpunkten): senkrechte Kanten bleiben senkrecht, aber statt eines leeren
  // dunklen Streifens ueber dem Monitor fuellt unten der Tisch das Bild.
  function aufbau(B, H) {
    const hoch = B / H < 0.95;
    const f = clamp(1.6 * Math.sqrt(B * H), 1.05 * B, 2.4 * B);   // Brennweite in CSS-Bildpunkten: ein ruhiges, eher langes Objektiv
    const schirm = schirmMasse();
    const a = { hoch, f, schirm };
    // Im Hochformat ist der Blick schmal: geradeaus saehe man am Anfang nur Boden, Decke und zwei schmale Raender
    // mit Leuchten. Darum schaut die Kamera dort zuerst schraeg auf die eine Schrankreihe (das Bild ist voller
    // Lichter, wenn es von den Lichtern der Stadt herkommt) und dreht waehrend der Fahrt in den Gang ein; sie
    // beginnt auch tiefer, damit die Schraenke hoeher ins Bild ragen. (Sie giert nur, sie nickt und rollt nie.)
    a.gier = hoch ? 0.27 : 0;
    a.startY = hoch ? 1.05 : START_Y;
    // Unschaerfe des Hintergrunds am Tisch als Winkel; im schmalen Bild etwas mehr (groessere Lichtscheiben), weil
    // dort neben Monitor und Rechner nur wenig von der Schrankreihe zu sehen ist
    a.fern = hoch ? 0.0065 : 0.004;
    let breite, mitteY;
    if (!hoch) {
      a.mon = [-0.329, TISCH_H + 0.295, MON_Z];
      a.turm = [0.3, TISCH_H + 0.015 + TURM[1], MON_Z - 0.05];
      a.dreh = 0.72;                                        // Glasseite schraeg zur Kamera und zum Monitor hin
      a.tast = [-0.305, TISCH_H + 0.005, MON_Z + 0.3];
      a.tastB = 0.19;                                       // bleibt auch nach dem Naeherruecken klar vom Bildrand
      a.maus = [0.03, TISCH_H + 0.0135, MON_Z + 0.31];
      breite = Math.max(1.35, (0.8 * B) / H);
      mitteY = TISCH_H + 0.3;                               // auf Hoehe der Schirmmitte: der Monitor steht mitten im Bild
    } else {
      a.mon = [0, TISCH_H + 0.74, MON_Z];
      a.turm = [0.06, TISCH_H + 0.015 + TURM[1], MON_Z - 0.08];
      a.dreh = 0.4;
      a.tast = [-0.045, TISCH_H + 0.005, MON_Z + 0.42];
      a.tastB = 0.1535;                                     // im schmalen Bild eine kurze Tastatur, damit die Maus daneben Platz hat
      a.maus = [0.175, TISCH_H + 0.0135, MON_Z + 0.43];
      breite = Math.max(0.7, (1.4 * B) / H);              // (in weniger schlanken Hochformaten weiter weg: Tastatur und Maus bleiben ganz im Bild)
      mitteY = TISCH_H + 0.71;                              // Augenhoehe, fast auf der Mitte des Schirms
    }
    a.fall = 0;
    let mitte = mitteY;
    if (hoch) {
      // So weit wird das Bild verschoben: unten liegt die vordere Tischkante knapp im Bild, oben steht der ganze
      // Monitor mit etwas Luft UNTER der Kopfleiste der Seite (sie liegt im Hochformat ueber dem oberen Rand des
      // Films). Reicht die Hoehe des Bilds fuer beides nicht, tritt die Kamera zurueck, bis es passt.
      // (Hoehen auf die Ebene des Monitors bezogen)
      for (let i = 0; i < 24; i++) {
        const d = (f * breite) / B, hoehe = (breite * H) / B;
        const kante = mitteY - (mitteY - TISCH_H) * (d / (d - (TISCH_Z + TISCH_T - MON_Z)));
        const unten = kante - 0.045;
        const oben = a.mon[1] + schirm[1] + 0.03 + ((KOPF + 16) * breite) / B;
        mitte = Math.max(unten + hoehe / 2, oben - hoehe / 2);
        if (oben - unten <= hoehe) break;
        breite *= 1.03;
      }
      a.fall = ((mitteY - mitte) * B) / breite;
    }
    a.ende = [0, mitteY, MON_Z + (f * breite) / B];        // dort steht die Kamera am Schluss
    // Huellen der Teile (fuer das Abstandsfeld: was ein Strahl nicht streift, wird nicht gerechnet)
    const c = Math.cos(a.dreh), s = Math.sin(a.dreh);
    const tx = TURM[0] * s + TURM[2] * c + 0.02, tz = TURM[0] * c + TURM[2] * s + 0.02;
    a.hTurm = [[a.turm[0] - tx, TISCH_H, a.turm[2] - tz], [a.turm[0] + tx, a.turm[1] + TURM[1] + 0.01, a.turm[2] + tz]];
    const mb = schirm[0] + 0.02, mh = schirm[1] + 0.02;
    a.hMon = hoch
      ? [[a.mon[0] + MAST_X - 0.045, TISCH_H, TISCH_Z - TISCH_T], [a.mon[0] + mb, a.mon[1] + mh + 0.03, MON_Z + 0.01]]
      : [[a.mon[0] - mb, TISCH_H, MON_Z - 0.11], [a.mon[0] + mb, a.mon[1] + mh, MON_Z + 0.1]];
    a.hTast = [[a.tast[0] - a.tastB - 0.01, TISCH_H, a.tast[2] - 0.07], [a.tast[0] + a.tastB + 0.01, TISCH_H + 0.022, a.tast[2] + 0.07]];
    a.hMaus = [[a.maus[0] - 0.04, TISCH_H, a.maus[2] - 0.062], [a.maus[0] + 0.04, TISCH_H + 0.04, a.maus[2] + 0.062]];
    a.hAlles = [[-TISCH_B - 0.03, 0, TISCH_Z - TISCH_T - 0.02], [TISCH_B + 0.03, Math.max(a.hTurm[1][1], a.hMon[1][1]) + 0.01, TISCH_Z + TISCH_T + 0.02]];
    return a;
  }

  // Die Kamera: faehrt gerade durch die Mitte des Gangs und sinkt dabei auf Tischhoehe; sie
  // schaut waagerecht nach -z (senkrechte Kanten bleiben senkrecht, der Schirm bleibt ein Rechteck); nur im
  // Hochformat ist sie am Anfang zur Seite gedreht (gier, siehe aufbau).
  // Der Weg ueber dem Scrollen: mit Schwung hinein (das Bild blendet in die Bewegung), weich ankommen.
  function kamera(p2, a) {
    const w = clamp((p2 - P_AN) / (Z.GLAS_VON - P_AN), 0, 1);
    const u = w + w * w - w * w * w;
    return {
      u,
      pos: [misch(0, a.ende[0], u), misch(a.startY, a.ende[1], stueck(u, 0.3, 1)), misch(0, a.ende[2], u)],
      gier: a.gier * (1 - stueck(u, 0, 0.42)),
      fall: a.fall * stueck(u, 0.3, 1),   // (Bildpunkte der CSS-Groesse; waechst mit der Hoehe der Kamera)
      nah: 1,
    };
  }
  // Rechteck im Zielbild (Bildpunkte, Ursprung unten links), das einen Quader der Welt sicher enthaelt
  // (fall: um so viele Bildpunkte des Zielbilds ist das Bild nach unten verschoben, der Inhalt also nach oben)
  function ausschnitt(huelle, auge, f, zb, zh, gier, fall) {
    // (ist die Kamera um gier zur Seite gedreht, liegt rechts von ihr (c, 0, s) und vor ihr (s, 0, -c))
    const c = Math.cos(gier || 0), s = Math.sin(gier || 0);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      const p = [huelle[i & 1][0], huelle[(i >> 1) & 1][1], huelle[(i >> 2) & 1][2]];
      const rx = p[0] - auge[0], rz = p[2] - auge[2];
      const dz = rx * s - rz * c;
      if (dz < 0.05) return [0, 0, zb, zh];
      const x = zb / 2 + ((rx * c + rz * s) / dz) * f, y = zh / 2 + (fall || 0) + ((p[1] - auge[1]) / dz) * f;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    x0 = clamp(Math.floor(x0) - 2, 0, zb); y0 = clamp(Math.floor(y0) - 2, 0, zh);
    x1 = clamp(Math.ceil(x1) + 2, 0, zb); y1 = clamp(Math.ceil(y1) + 2, 0, zh);
    return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
  }

  // ---- Die Leiterbahnen der Platine: Buendel, die rechtwinklig mit abgeschraegten Ecken zum Prozessor laufen ----
  // Orte in Metern auf der Platine (von der Glasseite gesehen: x nach rechts zur Front, y nach oben);
  // n = Zahl der Bahnen im Buendel. Jedes Buendel endet an einer Seite des Prozessorsockels: von den
  // Speicherriegeln links und rechts je drei, von unten (Steckplaetze, Chipsatz, Rand) noch einmal drei.
  const BAHN_MAX = 40;
  const CPU = [0.15, 0.198];         // Mitte des Prozessors auf der Platine (33 cm breit, 30,5 hoch)
  function bahnenBauen() {
    const ECKE = 0.004;
    const seite = [
      { n: 5, p: [[0.084, 0.255], [0.098, 0.255], [0.098, 0.216], [0.113, 0.216]] },
      { n: 7, p: [[0.084, 0.198], [0.113, 0.198]] },
      { n: 5, p: [[0.084, 0.145], [0.098, 0.145], [0.098, 0.18], [0.113, 0.18]] },
    ];
    const wege = seite.concat(
      seite.map((w) => ({ n: w.n, p: w.p.map((q) => [2 * CPU[0] - q[0], q[1]]) })),   // dasselbe gespiegelt von rechts
      [
        { n: 5, p: [[0.045, 0.012], [0.045, 0.118], [0.127, 0.118], [0.127, 0.161]] },
        { n: 7, p: [[0.27, 0.05], [0.27, 0.132], [0.173, 0.132], [0.173, 0.161]] },
        { n: 3, p: [[0.322, 0.008], [0.15, 0.008], [0.15, 0.161]] },
      ]
    );
    const stueckA = [], stueckD = [], enden = [];
    const richtung = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    wege.forEach((w, nr) => {
      const p = w.p, punkte = [p[0]];
      for (let i = 1; i < p.length - 1; i++) {
        const d1 = richtung(p[i - 1], p[i]), d2 = richtung(p[i], p[i + 1]);
        punkte.push([p[i][0] - d1[0] * ECKE, p[i][1] - d1[1] * ECKE], [p[i][0] + d2[0] * ECKE, p[i][1] + d2[1] * ECKE]);
      }
      punkte.push(p[p.length - 1]);
      let weg = 0;
      for (let i = 0; i < punkte.length - 1; i++) {
        const a = punkte[i], b = punkte[i + 1];
        stueckA.push(a[0], a[1], b[0], b[1]);
        stueckD.push(weg, (w.n - 1) / 2, nr + 1, (i === 0 ? 1 : 0) + (i === punkte.length - 2 ? 2 : 0));
        weg += Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
      enden.push({ nr: nr + 1, halb: (w.n - 1) / 2, weg });
    });
    return { zahl: stueckA.length / 4, a: new Float32Array(stueckA), d: new Float32Array(stueckD), enden };
  }
  const BAHNEN = bahnenBauen();
  // Die Streuwerte der Shader (hash11, hash12 des Kerns), hier in einfacher Genauigkeit nachgerechnet: damit
  // laesst sich sagen, wann ein Impuls am Ende seiner Bahn ankommt, ohne es je Bildpunkt zu zaehlen
  const fr = Math.fround, bruch = (x) => fr(x - Math.floor(x));
  function streu1(p) { p = bruch(fr(p * fr(0.1031))); p = fr(p * fr(p + fr(33.33))); p = fr(p * fr(p + p)); return bruch(p); }
  function streu2(x, y) {
    let a = bruch(fr(x * fr(0.1031))), b = bruch(fr(y * fr(0.1031)));
    const d = fr(fr(a * fr(b + fr(33.33))) + fr(b * fr(a + fr(33.33))) + fr(a * fr(a + fr(33.33))));
    a = fr(a + d); b = fr(b + d);
    return bruch(fr(fr(a + b) * a));
  }
  // 0..1: wie viele Impulse eben am Prozessor angekommen sind (jeder klingt ueber gut einen Zentimeter Weg ab).
  // Dieselbe Rechnung wie impuls() im Shader, am Ende jeder Bahn.
  function ankunft(lauf, dichte) {
    let summe = 0;
    for (const e of BAHNEN.enden) {
      for (let k = -e.halb; k <= e.halb; k++) {
        const kenn = e.nr * 16 + k + 40;
        const abstand = 0.07 + 0.05 * streu1(kenn * 3.17);
        const x = (lauf * (0.8 + 0.4 * streu1(kenn * 1.31)) - e.weg * (1 - 0.8 * e.weg)) / abstand - streu1(kenn * 7.31) * 9;
        for (let platz = Math.floor(x) - 1; platz <= Math.floor(x); platz++) {
          if (streu2(platz, kenn) > dichte) continue;
          const d = (x - platz - 0.6 * streu2(platz + 31.7, kenn)) * abstand;
          if (d >= 0) summe += (0.55 + 0.9 * streu2(platz, kenn + 57.3)) * Math.exp(-d / 0.012);
        }
      }
    }
    return 1 - Math.exp(-0.32 * summe);
  }

  const kopf = K.GLSL.kopf, zahl = (x) => (Number.isInteger(x) ? x + ".0" : String(x));

  // ================= Shader-Text =================
  const MASSE = `
#define PI 3.14159265
const float GANG = 1.2;          // halbe Breite des Gangs
const float SCHRANK = 2.2;       // Hoehe der Schraenke
const float DECKE = 3.0;
const float RASTER = 0.6;        // Breite eines Schranks = Kante einer Bodenplatte
const float Z_VORN = 9.0;        // hinter dem Anfang der Fahrt
const float Z_ENDE = -22.2;      // hier enden die Schrankreihen, dahinter der Quergang mit dem Tisch
const float Z_QUER = -28.0;      // Front der Schrankreihe am Ende des Quergangs
const float Z_WAND = -29.0;
const float RAUM_X = 4.2;
const float TISCH_H = ${zahl(TISCH_H)};
const float TISCH_Z = ${zahl(TISCH_Z)};
const float TISCH_B = ${zahl(TISCH_B)};
const float TISCH_T = ${zahl(TISCH_T)};
uniform vec2 u_schirmHalb;       // halbe Breite und Hoehe des Bilds auf dem Monitor (folgt der Leinwand, die er zeigt)
#define SCHIRM u_schirmHalb
const vec3 TURM = vec3(${zahl(TURM[0])}, ${zahl(TURM[1])}, ${zahl(TURM[2])});
const float TIEF = 0.03;         // so weit hinter dem Lochblech sitzen die Geraete
const float DUNST = 0.07;        // Dunst in der Luft: schluckt das Ende des Gangs
const float MAST_X = ${zahl(MAST_X)};
const vec3 NEBEL = vec3(0.007, 0.0095, 0.013);
// Im Rechner (Lage im Gehaeuse: x von der Glasseite weg, y hoch, z zur Front)
const float XB = 0.084;                  // Vorderseite der Platine
const vec2 B0 = vec2(-0.236, -0.107);    // linke untere Ecke der Platine (z, y)
const vec2 CPU = vec2(${zahl(CPU[0])}, ${zahl(CPU[1])});       // Mitte des Prozessors auf der Platine
const float TEILUNG = 0.0024;            // Abstand der Leiterbahnen im Buendel

uniform int u_null;           // immer 0: haelt den Uebersetzer davon ab, Schleifen auszurollen
float kasten(float x, float a, float b, float f) { return clamp((min(x + f, b) - max(x - f, a)) / (2.0 * f), 0.0, 1.0); }
// Anteil eines Strichs der halben Breite w, den ein Bildpunkt der halben Breite f im Abstand d sieht
float strich(float d, float w, float f) { return clamp((w + f - d) / (2.0 * f), 0.0, min(1.0, w / f)); }
float rund(vec3 p, vec3 h, float r) { vec3 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float quader2(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
vec2 quaderEinAus(vec3 ro, vec3 ird, vec3 lo, vec3 hi) {
  vec3 a = (lo - ro) * ird, b = (hi - ro) * ird;
  vec3 mn = min(a, b), mx = max(a, b);
  return vec2(max(max(mn.x, mn.y), mn.z), min(min(mx.x, mx.y), mx.z));
}
vec3 kehr(vec3 rd) { return 1.0 / (sign(rd) * max(abs(rd), vec3(1e-6)) + step(abs(rd), vec3(0.0)) * 1e-6); }
// Glanz (GGX); f0 = Spiegelung bei senkrechtem Blick
vec3 glanz(vec3 n, vec3 v, vec3 l, float rau, vec3 f0) {
  vec3 h = normalize(v + l);
  float nh = max(dot(n, h), 0.0), nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 1e-3), vh = max(dot(v, h), 0.0);
  float a = rau * rau, a2 = a * a;
  float q = nh * nh * (a2 - 1.0) + 1.0;
  float d = a2 / (PI * q * q);
  float k = a * 0.5;
  float g = 1.0 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k));
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
  return f * (d * g * 0.25 * nl);
}
// Bestrahlung durch eine leuchtende Strecke a-b (geschlossene Formel), geteilt durch ihre Staerke;
// er = Richtung zum naechsten Punkt der Strecke
float strecke(vec3 p, vec3 n, vec3 a, vec3 b, out vec3 er) {
  vec3 ab = b - a; float l = length(ab); vec3 u = ab / l;
  float s = dot(p - a, u);
  vec3 r = a + u * s - p; float rho = max(length(r), 0.02); er = r / rho;
  float t1 = -s / rho, t2 = (l - s) / rho;
  float i1 = inversesqrt(1.0 + t1 * t1), i2 = inversesqrt(1.0 + t2 * t2);
  return max(dot(n, er) * (t2 * i2 - t1 * i1) + dot(n, u) * (i1 - i2), 0.0) / rho;
}
vec3 naechsterAufLinie(vec3 p, vec3 R, vec3 a, vec3 b) {
  vec3 ab = b - a, pa = a - p;
  float rab = dot(R, ab), d = dot(ab, ab) - rab * rab;
  return a + ab * clamp((dot(R, pa) * rab - dot(ab, pa)) / max(d, 1e-5), 0.0, 1.0);
}
`;

  // Was alle Programme brauchen, die Strahlen in die Welt schicken
  const STRAHL = `
uniform vec2 u_gr;            // Groesse des Zielbilds in Bildpunkten
uniform vec3 u_auge;          // Ort der Kamera
uniform float u_brenn;        // Brennweite in Bildpunkten des Zielbilds
uniform float u_pix;          // Winkel eines Bildpunkts
uniform vec2 u_zitter;        // Versatz im Bildpunkt (stehendes Bild: jeder Durchgang ein wenig anders)
uniform float u_zeit;
uniform vec3 u_mon, u_turm, u_tast, u_maus;
uniform float u_tastB;        // halbe Breite der Tastatur
uniform vec2 u_turmDreh;      // cos, sin
uniform float u_hoch;
uniform int u_schicht;        // 0 = fertiges Bild (die Fahrt), 1 = nur Raumlicht, 2 = nur Licht des Monitors
uniform float u_raum;         // Raumlicht 0..1
uniform vec3 u_monLicht;      // Licht des Monitors: mittlere Farbe mal Staerke
uniform float u_gewicht;      // Anteil dieses Durchgangs am stehenden Bild
uniform float u_scheibe;      // Leuchten als Scheibchen dieses Winkels (der Schnitt von den Lichtern der Stadt)
uniform float u_hell;         // Helligkeit der Leuchten (unscharf gestellt wirken sie heller)
uniform float u_unscharf;     // 0..1: wie weit der Ablauf beim Schnitt unscharf stellt
uniform float u_fern;         // Unschaerfe des Hintergrunds als Winkel (am Tisch liegt die Schaerfe vorn)
uniform vec4 u_probe;         // Stichprobe fuer weiche Schatten im stehenden Bild
uniform sampler2D u_rausch;
uniform vec2 u_gier;          // cos, sin: so weit ist die Kamera zur Seite gedreht (nur am Anfang der Fahrt im Hochformat)
vec3 sehstrahl() {
  vec3 d = normalize(vec3(gl_FragCoord.xy + u_zitter - 0.5 * u_gr, -u_brenn));
  return vec3(u_gier.x * d.x - u_gier.y * d.z, d.y, u_gier.y * d.x + u_gier.x * d.z);
}
vec3 turmRichtung(vec3 d) { return vec3(u_turmDreh.y * d.x - u_turmDreh.x * d.z, d.y, u_turmDreh.x * d.x + u_turmDreh.y * d.z); }
vec3 turmLage(vec3 p) { return turmRichtung(p - u_turm); }
`;

  // Das Licht im Raum: eine Reihe Lichtstreifen laengs des Gangs, eine quer hinter dem Tisch
  // (Streiflicht von hinten, zeichnet die Oberkanten), ein warmer Strahler von vorn oben auf den Tisch
  const LICHT = `
const vec3 L1A = vec3(0.0, 2.985, Z_VORN), L1B = vec3(0.0, 2.985, -21.3);
const vec3 L2A = vec3(-3.6, 2.985, -25.9), L2B = vec3(3.6, 2.985, -25.9);
const vec3 L3 = vec3(0.0, 2.97, TISCH_Z + 1.15);
const vec3 L3ZIEL = vec3(0.03, TISCH_H + 0.15, TISCH_Z - 0.05);
const vec3 F_STREIF = vec3(0.78, 0.89, 1.0);
const vec3 F_LEUCHTE = vec3(1.0, 0.84, 0.66);
const float S1 = 1.5, S2 = 0.5, S3 = 12.0;
const vec3 GRUND = vec3(0.006, 0.0075, 0.01);      // Licht, das von ueberall ein wenig kommt

// eine Lichtreihe an der Decke: strahlt nach unten
float reihenLicht(vec3 p, vec3 n, vec3 a, vec3 b) { vec3 er; float e = strecke(p, n, a, b, er); return e * max(er.y, 0.0); }
// der Strahler: Richtung und Staerke, ohne Schatten. Sein Kegel ist eng: ein Lichtfleck um Monitor
// und Rechner, zu den Enden des Tischs faellt er ins Dunkel
float strahler(vec3 p, vec3 l3, out vec3 d3) {
  d3 = l3 - p; float r3 = dot(d3, d3); d3 *= inversesqrt(r3);
  return smoothstep(0.905, 0.982, dot(-d3, normalize(L3ZIEL - L3))) / r3;
}
// Licht des Raums auf einen Punkt (ohne Schatten)
vec3 raumLicht(vec3 p, vec3 n) {
  vec3 d3; float k3 = strahler(p, L3, d3);
  return F_STREIF * (S1 * 0.62 * reihenLicht(p, n, L1A, L1B) + S2 * reihenLicht(p, n, L2A, L2B)) + F_LEUCHTE * (S3 * k3 * max(dot(n, d3), 0.0));
}
// Glanzlicht der beiden Lichtreihen: je Reihe der Punkt, dem der Spiegelstrahl am naechsten kommt
vec3 reihenGlanz(vec3 p, vec3 n, vec3 v, vec3 R, float rau, vec3 f0, float w1, float w2) {
  vec3 c1 = naechsterAufLinie(p, R, L1A, L1B) - p; float r1 = length(c1);
  vec3 c2 = naechsterAufLinie(p, R, L2A, L2B) - p; float r2 = length(c2);
  return F_STREIF * (S1 * 0.62 * 1.6 / r1 * w1 * max(c1.y / r1, 0.0)) * glanz(n, v, c1 / r1, rau, f0)
       + F_STREIF * (S2 * 1.6 / r2 * w2 * max(c2.y / r2, 0.0)) * glanz(n, v, c2 / r2, rau, f0);
}
// Bestrahlung durch den leuchtenden Schirm (Rechteck, strahlt nach +z), ohne Verdeckung
float kanteLicht(vec3 a, vec3 b, vec3 n) { return acos(clamp(dot(a, b), -0.9999, 0.9999)) * dot(normalize(cross(a, b)), n); }
float schirmLicht(vec3 p, vec3 n) {
  if (p.z < u_mon.z + 0.001) return 0.0;
  vec3 m = u_mon - p;
  vec3 v0 = normalize(m + vec3(-SCHIRM.x, -SCHIRM.y, 0.0)), v1 = normalize(m + vec3(SCHIRM.x, -SCHIRM.y, 0.0));
  vec3 v2 = normalize(m + vec3(SCHIRM.x, SCHIRM.y, 0.0)), v3 = normalize(m + vec3(-SCHIRM.x, SCHIRM.y, 0.0));
  float s = kanteLicht(v0, v1, n) + kanteLicht(v1, v2, n) + kanteLicht(v2, v3, n) + kanteLicht(v3, v0, n);
  return max(-s, 0.0) / (2.0 * PI);
}
`;

  // ---- Der Gang: ein Raumkasten von innen, darin Schrankbloecke von aussen ----
  // Teil A (Schnitt mit den Flaechen, Leuchten) brauchen beide Durchgaenge; Teil B (die Flaechen
  // im Einzelnen) nur der erste -- die Tischgruppe spiegelt den Gang vereinfacht.
  const GANG_A = `
// art: 1 Boden, 2 Decke, 3 Front links, 4 Front rechts, 5 Front quer, 6 Schrankdach, 7 dunkle Wand,
//      8 Front an der Seite des Quergangs, 9 Kabelrinne
float blockEin(vec3 ro, vec3 ird, vec3 lo, vec3 hi, out vec3 mn) {
  vec3 a = (lo - ro) * ird, b = (hi - ro) * ird;
  mn = min(a, b); vec3 mx = max(a, b);
  float t0 = max(mn.x, max(mn.y, mn.z)), t1 = min(mx.x, min(mx.y, mx.z));
  return (t0 < t1 && t0 > 0.0) ? t0 : 1e9;
}
vec3 blockNormale(float t, vec3 mn, vec3 rd) {
  return t == mn.y ? vec3(0.0, -sign(rd.y), 0.0) : (t == mn.x ? vec3(-sign(rd.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(rd.z)));
}
float gangTreffer(vec3 ro, vec3 rd, out vec3 n, out int art) {
  vec3 ird = kehr(rd);
  vec3 a = (vec3(-RAUM_X, 0.0, Z_WAND) - ro) * ird, b = (vec3(RAUM_X, DECKE, Z_VORN) - ro) * ird;
  vec3 fern = max(a, b);
  float t = min(fern.x, min(fern.y, fern.z));
  if (t == fern.y) { n = vec3(0.0, -sign(rd.y), 0.0); art = rd.y < 0.0 ? 1 : 2; }
  else if (t == fern.x) { n = vec3(-sign(rd.x), 0.0, 0.0); art = 8; }
  else { n = vec3(0.0, 0.0, -sign(rd.z)); art = 7; }
  vec3 mn;
  float tb = blockEin(ro, ird, vec3(-RAUM_X, 0.0, Z_ENDE), vec3(-GANG, SCHRANK, Z_VORN), mn);
  if (tb < t) { t = tb; n = blockNormale(tb, mn, rd); art = n.y > 0.5 ? 6 : (n.x > 0.5 ? 3 : 7); }
  tb = blockEin(ro, ird, vec3(GANG, 0.0, Z_ENDE), vec3(RAUM_X, SCHRANK, Z_VORN), mn);
  if (tb < t) { t = tb; n = blockNormale(tb, mn, rd); art = n.y > 0.5 ? 6 : (n.x < -0.5 ? 4 : 7); }
  tb = blockEin(ro, ird, vec3(-RAUM_X, 0.0, Z_WAND), vec3(RAUM_X, SCHRANK, Z_QUER), mn);
  if (tb < t) { t = tb; n = blockNormale(tb, mn, rd); art = n.y > 0.5 ? 6 : 5; }
  // ueber den Schraenken: je Seite eine Kabelrinne
  tb = blockEin(ro, ird, vec3(-1.78, 2.5, Z_ENDE), vec3(-1.36, 2.56, Z_VORN), mn);
  if (tb < t) { t = tb; n = blockNormale(tb, mn, rd); art = 9; }
  tb = blockEin(ro, ird, vec3(1.36, 2.5, Z_ENDE), vec3(1.78, 2.56, Z_VORN), mn);
  if (tb < t) { t = tb; n = blockNormale(tb, mn, rd); art = 9; }
  return t;
}

float g_strich;   // Spiegelbild auf dem seidenmatten Boden: Leuchten ziehen sich senkrecht in die Laenge
float g_zeit;     // die Zeit, zu der die Leuchten gezeigt werden (das stehende Bild fragt zwei Zeiten ab)
float g_vorweg;   // Weg des Lichts vor diesem Strahl (im Spiegelbild: bis zum Spiegel) -- die Unschaerfe zaehlt den ganzen Weg
// Eine Leuchte als kleine Kuppel: es zaehlt der Abstand des Strahls zu ihrer Mitte, nicht der Ort auf
// der Wand -- so bleibt sie auch flach gesehen rund. Kleiner als ein Bildpunkt wird sie nie gezeichnet
// (sonst flimmert sie in der Fahrt), dafuer entsprechend schwaecher. Unscharf gestellt (weit > 0) ist sie
// eine Lichtscheibe mit weichem Rand: der Weichzeichner des Kerns tastet mit wenigen Stichproben ab, und
// alles mit harter Kante oder kleiner als ihr Abstand gaebe er als Punktmuster wieder.
float leuchte(vec3 d, vec3 v, float r0, float fuss, float weit) {
  vec3 o = d - v * dot(d, v);
  o.y /= g_strich;
  float r = max(r0, max(0.8 * fuss, weit));
  float kante = max(max(0.7 * fuss, 0.1 * r), 0.8 * weit);
  return (1.0 - smoothstep(r - kante, r + kante, length(o))) * (r0 * r0) / ((r * r + 0.2 * kante * kante) * sqrt(g_strich));
}
// Die Zustandsleuchte eines Geraets (je zwei Hoeheneinheiten sitzt eins, k zaehlt sie von unten): einzeln,
// wenige sehr hell, einige blinken langsam. q = Ort auf der Tuer, v = Strahl in (laengs, hoch, hinein).
// Liefert ihr Licht; hof = ihr Schein auf der Blende ringsum; h, h2 = die Streuwerte des Geraets
vec3 zustand(vec2 q, vec3 v, float ia, float k, float saat, float fuss, float t, out vec3 hof, out vec3 h, out vec3 h2) {
  h = hash33(vec3(ia + saat * 61.0, k, saat * 7.0 + 3.0));
  h2 = hash33(vec3(k * 1.7 + 11.0, ia * 0.37 + saat, 5.0));
  // (wo die Leuchte am Geraet sitzt, ist von Bauart zu Bauart verschieden: meist links oder rechts aussen, bei
  // manchen irgendwo dazwischen -- sonst stuenden die Leuchten in zwei schnurgeraden Spalten je Schrank)
  float lx = h.y < 0.42 ? 0.062 + 0.05 * h2.z : (h.y < 0.84 ? 0.488 + 0.05 * h2.z : 0.12 + 0.36 * h2.z);
  vec3 d = vec3(ia * RASTER + lx - q.x, 0.12 + (k + 0.5) * 0.0889 + 0.012 - q.y, TIEF - 0.004);
  vec3 f = h2.x < 0.55 ? vec3(0.5, 0.72, 1.0) : (h2.x < 0.85 ? vec3(0.22, 1.0, 0.42) : vec3(1.0, 0.55, 0.13));
  // Vorn im Gang (dort, wo das Bild von den Lichtern der Stadt herkommt) leuchtet gut die Haelfte warm:
  // bernstein und warmweiss neben kuehlem Weiss -- so werden aus den goldenen Lichtern der Stadt die der Maschinen
  float warm = saat < 2.5 ? smoothstep(-16.0, -5.0, q.x) : 0.0;
  float hw = fract(h2.x * 7.31 + h.y * 3.7);
  if (hw < 0.58 * warm) f = hw < 0.3 * warm ? vec3(1.0, 0.72, 0.4) : vec3(1.0, 0.55, 0.13);
  // Wie viele Geraete eine Leuchte zeigen, ist von Schrank zu Schrank verschieden (keiner ist bestueckt wie der
  // naechste). Vorn im Gang, den man nur unscharf sieht, wenn das Bild von den Lichtern der Stadt herkommt, sind
  // es mehr: dort soll das Bild voller Lichter sein. Jede fuenfte blinkt langsam.
  float dichte = 0.14 + 0.4 * hash12(vec2(ia * 1.7 + 3.0, saat * 13.0 + 2.0)) + (saat < 2.5 ? 0.3 * smoothstep(-17.0, -9.0, q.x) : (saat < 3.5 ? 0.1 : 0.0));
  float an = step(h.x, dichte) * mix(1.0, 0.1 + 0.9 * smoothstep(-0.3, 0.3, sin(g_zeit * (0.5 + 1.6 * h2.z) + 6.283 * h.z)), step(h2.y, 0.2));
  // ... und einige zeigen Betrieb an: sie flackern unregelmaessig, ein paarmal in der Sekunde, nie ganz aus
  // (beim Schnitt, solange unscharf gestellt ist, nur schwach: grosse flackernde Lichtscheiben machten ihn unruhig)
  an *= mix(1.0, 0.45 + 0.55 * step(0.4, hash11(floor(g_zeit * (2.0 + 3.0 * h2.z)) + 91.0 * h.z)), step(0.2, h2.y) * step(h2.y, 0.36) * (1.0 - 0.75 * u_unscharf));
  float st = (10.0 + 140.0 * h.z * h.z * h.z) * an * u_hell;
  vec3 o = d - v * dot(d, v);
  // unscharf gestellt ist auch der Schein keine Spitze mehr: er verlaeuft so weit wie die Scheibe und tritt zurueck
  float weit = u_scheibe * (t + g_vorweg);
  hof = f * (st * 0.000004 / (dot(o, o) + 0.00004 + weit * weit)) * (1.0 - 0.8 * u_unscharf);
  return f * (st * leuchte(d, v, 0.0022, fuss, weit));
}
// Die Leuchten in der Decke: die Streifen laengs und quer. Der Strahler ueber dem Tisch sitzt tief in der
// Decke und ist selbst nicht zu sehen -- eine einzelne helle Scheibe dort oben laese man als Mond.
vec3 deckenLicht(vec3 p, vec3 rd, float fuss) {
  float fz = fuss / max(rd.y, 0.03);
  // Lichtbaender: Leuchte an Leuchte mit schmalem Stoss dazwischen. (Kurze Leuchten mit grossen Luecken stuenden
  // in der Flucht des Gangs als langer und kurzer Strich uebereinander -- man laese ein Ausrufezeichen.)
  float anL = kasten(mod(p.z + 0.45, 2.4), 0.0, 2.3, fz) * step(L1B.z, p.z);
  float anQ = kasten(mod(p.x + 1.15, 2.4), 0.0, 2.3, fuss) * step(abs(p.x), 3.7);
  // (ueber der gewoelbten Abdeckung ist das Licht in der Mitte am hellsten und faellt zum Rand ab -- gleichmaessig
  // weisse, hart beschnittene Balken laese man als aufgeklebte Streifen; aus der Ferne bleibt die Lichtmenge gleich)
  float kL = clamp(abs(p.x) / 0.045, 0.0, 1.0), kQ = clamp(abs(p.z - L2A.z) / 0.045, 0.0, 1.0);
  float laengs = strich(abs(p.x), 0.045, fuss) * anL * mix(0.3 + 0.9 * sqrt(1.0 - kL * kL), 1.0, clamp(fuss / 0.045 - 0.5, 0.0, 1.0));
  float quer = strich(abs(p.z - L2A.z), 0.045, fz) * anQ * mix(0.3 + 0.9 * sqrt(1.0 - kQ * kQ), 1.0, clamp(fz / 0.045 - 0.5, 0.0, 1.0));
  // ihr flaches Gehaeuse: die Wangen neben der Leuchtflaeche bekommen Streiflicht
  float wange = max(strich(abs(p.x), 0.08, fuss) - strich(abs(p.x), 0.045, fuss), 0.0) * anL
              + max(strich(abs(p.z - L2A.z), 0.08, fz) - strich(abs(p.z - L2A.z), 0.045, fz), 0.0) * anQ;
  // beim Schnitt von den Lichtern der Stadt halten sich die Streifen zurueck und kommen mit der Schaerfe:
  // das erste Bild der Halle sind ihre kleinen Lichter, nicht ihre Deckenlampen
  return F_STREIF * ((1.9 * (laengs + quer) + 0.1 * wange) * (1.0 - 0.92 * u_unscharf));
}
`;
  const GANG_B = `
// Eine Reihe kleiner Leuchten im Abstand teil: einzeln, in der Ferne zum Strich verschmolzen (gleiche
// Lichtmenge, sonst flimmert die Reihe). x = Helligkeit, y = Anteil des Strichs
// weit = Halbmesser der Lichtscheibe, wenn unscharf gestellt ist: dann ueberlappen die Scheiben einer Reihe
// und sie wird frueh zum weichen Band (einzelne Punkte gaebe der Weichzeichner als Punktraster wieder)
vec2 reihe(vec3 d, vec3 v, float r0, float teil, float fuss, float fl, float vz, float an, float mittel, float weit) {
  float r = max(max(r0, 0.8 * fuss), weit);
  float dy = (d.y - v.y * dot(d, v)) / g_strich;
  float rand = max(0.7 * fuss, 0.62 * weit);
  float band = (1.0 - smoothstep(r - rand, r + rand, abs(dy))) * PI * r0 * r0 / (teil * vz * 2.0 * r * sqrt(g_strich)) * mittel;
  float anteil = smoothstep(0.5 * teil, 1.6 * teil, max(fl, 2.0 * weit));
  return vec2(mix(an * leuchte(d, v, r0, fuss, weit), band, anteil), anteil);
}
// Eine Schrankfront: q = Ort auf der Tuer (laengs, hoch), v = Strahl in (laengs, hoch, hinein),
// fuss = Groesse eines Bildpunkts dort in Metern, t = Weg des Strahls.
// kante = (Neigung laengs, Neigung hoch, Anteil am Bildpunkt): eine gerundete Kante oder der Griff, die Licht fangen
void front(vec2 q, vec3 v, float saat, float fuss, float t, out vec3 alb, out float rau, out vec3 f0, out vec3 leucht, out vec3 kante) {
  float ia = floor(q.x / RASTER), fa = q.x - ia * RASTER;
  float vz = max(v.z, 0.04);
  float fl = fuss / vz;
  float hoehe = step(q.y, SCHRANK);
  // Jeder Schrank hat seine Tuer: ein Rahmen aus Blech, darin das Lochblech, am breiteren Holm der Griff.
  // Zwischen zwei Tueren bleibt ein Spalt, in den kein Licht faellt -- daran sieht man die einzelnen Schraenke.
  float inHoehe = kasten(q.y, 0.07, SCHRANK - 0.02, fuss) * hoehe;
  float tuer = kasten(fa, 0.006, RASTER - 0.006, fl) * inHoehe;
  float netz = kasten(fa, 0.045, RASTER - 0.05, fl) * kasten(q.y, 0.115, SCHRANK - 0.075, fuss) * hoehe;
  float griff = kasten(fa, RASTER - 0.038, RASTER - 0.018, fl) * kasten(q.y, 1.0, 1.18, fuss);
  vec3 hs = hash33(vec3(ia, saat, 21.0));
  // Kein Schrank gleicht dem naechsten: der Lack ist heller oder dunkler, waermer oder kuehler; etwa jeder siebte
  // hat eine geschlossene Tuer aus Blech statt des Lochblechs (dahinter sieht man nichts); die meisten tragen
  // oben am Rahmen ein helles Schild (ohne Schrift), jedes an etwas anderer Stelle
  float zu = step(hs.x, 0.14);
  netz *= 1.0 - zu;
  alb = mix(vec3(0.003), vec3(0.05, 0.053, 0.06) * (0.68 + 0.6 * hs.y) * vec3(1.0 + 0.1 * (hs.z - 0.5), 1.0, 1.0 - 0.1 * (hs.z - 0.5)), tuer);
  float schild = kasten(fa, 0.09 + 0.25 * hs.z, 0.16 + 0.25 * hs.z, fl) * kasten(q.y, SCHRANK - 0.064, SCHRANK - 0.034, fuss) * step(0.22, hs.y);
  alb = mix(alb, vec3(0.3, 0.31, 0.29) * (0.6 + 0.4 * hs.x), schild);
  // hinter dem Lochblech: die Geraete, je zwei Hoeheneinheiten eins
  vec2 q2 = q + v.xy / vz * TIEF;
  float fa2 = q2.x - ia * RASTER;
  float offen = mix(0.22, 0.52, clamp(v.z * 2.0, 0.0, 1.0));   // Durchsicht des Lochblechs, flach gesehen weniger
  float k = floor((q2.y - 0.12) / 0.0889), ky = q2.y - 0.12 - k * 0.0889;
  float ym = 0.12 + (k + 0.5) * 0.0889;
  vec3 hof, h, h2;
  leucht = zustand(q, v, ia, k, saat, fuss, t, hof, h, h2);
  // nicht jeder Schrank ist voll: bei jedem dritten sitzen ueber den Geraeten nur Blindplatten (dunkel, ohne Leuchten)
  float besetzt = 1.0 - step(hs.z, 0.34) * step(7.0 + 13.0 * hs.y, k);
  leucht *= besetzt; hof *= besetzt;
  float da = step(0.12, q2.y) * step(q2.y, 0.12 + 23.0 * 0.0889) * kasten(fa2, 0.04, RASTER - 0.04, fl);
  vec3 blende = mix(vec3(0.03, 0.031, 0.034), vec3(0.14, 0.145, 0.15), step(0.8, h2.z) * besetzt) * (0.7 + 0.6 * h.y * besetzt);
  blende *= (1.0 - strich(min(ky, 0.0889 - ky), 0.003, fuss)) * da;
  float korn = textureLod(u_rausch, q * vec2(3.1, 3.7), log2(max(fuss * 3.7 * 256.0, 1.0))).r;
  vec3 blech = vec3(0.024, 0.026, 0.03) * (0.8 + 0.4 * korn);
  alb = mix(alb, blech * (1.0 - offen) + blende * offen * offen, netz);
  alb = mix(alb, vec3(0.0), griff);
  // der Rahmen ist glatt lackiert und spiegelt die Lichtstreifen klarer als das Lochblech, das zur Haelfte Loch ist
  f0 = mix(mix(vec3(0.045), vec3(0.04) * (1.0 - offen), netz), vec3(0.5, 0.51, 0.53), griff);
  rau = mix(mix(0.3, 0.42, netz), 0.3, griff);
  // Was Licht faengt: die gerundete Kante der Tuer, die zur Kamera zeigt, die Oberkante des Schranks, der gewoelbte Griff
  float seite = strich(abs(fa - (v.x < 0.0 ? RASTER - 0.008 : 0.008)), 0.002, fl) * inHoehe;
  // (der helle Strich der Oberkante liegt knapp unter ihr und laeuft nach oben auf null aus: genau auf der Kante
  // schnitte ihn der Umriss des Schranks hart ab, und er stuende in der Flucht des Gangs als Treppe da)
  float oben = 0.3 * strich(abs(q.y - (SCHRANK - 0.005) + 0.5 * fuss), 0.004, 0.5 * fuss);
  kante = oben > seite ? vec3(0.0, 1.0, oben) : vec3(v.x < 0.0 ? 1.0 : -1.0, 0.0, seite);
  if (griff > kante.z) kante = vec3(clamp((fa - (RASTER - 0.028)) / 0.01, -1.0, 1.0) * clamp(1.5 - fl / 0.01, 0.0, 1.0), 0.0, griff);
  float sicht = netz * da * offen;
  // Speichergeraete tragen eine Reihe kleiner Leuchten, Verteiler zwei Reihen winziger an den Buchsen
  // (bei jedem vierten Schrank sitzt ganz oben ein Verteilerfeld)
  float speicher = step(0.86, h.z), verteiler = max(step(h.z, 0.09), step(0.75, hs.z) * step(20.5, k));
  float teil = mix(0.0406, 0.0203, verteiler);
  float j = clamp(floor((fa2 - 0.0565) / teil), 0.0, 0.487 / teil - 1.0);
  float versatz = mix(-0.02, q2.y > ym ? 0.011 : -0.011, verteiler);
  vec3 hj = hash33(vec3(ia * 3.1 + j, k * 5.3 + saat + versatz * 300.0, 9.0));
  vec3 d = vec3(ia * RASTER + 0.0565 + (j + 0.5) * teil - q.x, ym + versatz - q.y, TIEF - 0.003);
  float blink = sin(g_zeit * (1.0 + 4.0 * hj.x) + 40.0 * hj.y);
  float an = mix(step(hj.y, 0.7) * (0.4 + 0.6 * hj.x) * mix(1.0, 0.2 + 0.8 * smoothstep(-0.2, 0.2, blink), step(hj.z, 0.3)),
                 step(hj.y, 0.55) * (0.3 + 0.7 * step(-0.6, blink)), verteiler);
  vec2 e = reihe(d, v, mix(0.0013, 0.001, verteiler), teil, fuss, fl, vz, an, 0.42, u_scheibe * (t + g_vorweg));
  vec3 fr = mix(hj.x < 0.7 ? vec3(0.25, 1.0, 0.5) : vec3(0.32, 0.58, 1.0), hj.x < 0.75 ? vec3(0.3, 1.0, 0.45) : vec3(1.0, 0.6, 0.15), verteiler);
  leucht += mix(fr, mix(vec3(0.27, 0.87, 0.65), vec3(0.5, 0.9, 0.38), verteiler), e.y) * (mix(13.0, 8.0, verteiler) * e.x * max(speicher, verteiler) * besetzt);
  leucht = leucht * sicht + hof * blende * offen * netz;
}

// Was ein Strahl im Gang sieht (ohne die Tischgruppe). streu = Unschaerfe als Winkel.
// Nebenergebnisse: g_mon = was davon der Monitor beleuchtet (getrennt, es geht mit dem Bild des Schirms);
// g_glanz > 0: die Flaeche spiegelt (Boden) -- der Aufrufer schickt den Spiegelstrahl nach
vec3 g_mon, g_ort, g_norm; float g_glanz, g_streu, g_zieh;
vec3 gang(vec3 ro, vec3 rd, float streu, bool mitTisch, out float tt) {
  vec3 n; int art;
  float t = gangTreffer(ro, rd, n, art);
  vec3 p = ro + rd * t;
  vec3 alb = vec3(0.02), leucht = vec3(0.0), f0 = vec3(0.04), kante = vec3(0.0), dazu = vec3(0.0);
  float rau = 0.6, schattig = 1.0, schirmAnteil = 0.0, glanzAn = 1.0;
  g_glanz = 0.0; g_mon = vec3(0.0);
  if (mitTisch) {
    // im Spiegelbild des Bodens: der leuchtende Schirm und die Platte, die ihn verdeckt (als einfache Koerper)
    vec3 ird = kehr(rd);
    vec2 tp = quaderEinAus(ro, ird, vec3(-TISCH_B, TISCH_H - 0.08, TISCH_Z - TISCH_T), vec3(TISCH_B, TISCH_H, TISCH_Z + TISCH_T));
    bool platte = tp.x < tp.y && tp.y > 0.0;
    float ts = (u_mon.z - ro.z) / min(rd.z, -1e-5);
    if (rd.z < 0.0 && ts > 0.0 && ts < t && !(platte && tp.x < ts)) {
      vec2 h = (ro + rd * ts).xy - u_mon.xy;
      float w = ts * max(u_pix, streu);
      schirmAnteil = kasten(h.x, -SCHIRM.x, SCHIRM.x, w) * kasten(h.y, -SCHIRM.y, SCHIRM.y, w * g_strich);
    }
    if (platte && tp.x < t) { t = max(tp.x, 0.0); p = ro + rd * t; art = 7; n = vec3(0.0, 0.0, 1.0); }
  }
  tt = t;
  float fuss = t * max(u_pix, streu);
  if (art == 1) {
    // Doppelboden: Platten von 60 cm, seidenmatt, jede im Ton ein wenig anders
    vec2 zl = p.xz / RASTER, zi = floor(zl), zf = zl - zi;
    vec3 hz = hash33(vec3(zi, 4.0));
    float fz = fuss / max(-rd.y, 0.03);
    float fuge = max(strich(min(zf.x, 1.0 - zf.x) * RASTER, 0.0013, fuss), strich(min(zf.y, 1.0 - zf.y) * RASTER, 0.0013, fz));
    float korn = textureLod(u_rausch, p.xz * 1.3, log2(max(fz * 1.3 * 256.0, 1.0))).g;
    // der Glanz wechselt langsam ueber mehrere Platten hinweg (Abnutzung, Pflege), nicht von Platte zu Platte:
    // sonst spiegelte eine einzelne Platte das Lichtband als helles Rechteck und die naechste gar nicht
    float glanzWechsel = rausch(p.xz * 0.55);
    alb = vec3(0.045, 0.05, 0.058) * (0.92 + 0.16 * hz.x) * (0.85 + 0.3 * korn);
    alb = mix(alb, vec3(0.005), fuge);
    rau = 0.1 + 0.07 * glanzWechsel + 0.012 * hz.y;
    n = normalize(vec3((hz.z - 0.5) * 0.003, 1.0, (hz.x - 0.5) * 0.003));
    float nv = max(dot(n, -rd), 0.0);
    g_glanz = (0.05 + 0.95 * pow(1.0 - nv, 5.0)) * (1.0 - fuge);
    g_streu = rau * rau * 0.25; g_zieh = 1.0 + 30.0 * rau; g_ort = p; g_norm = n;
    // Schatten des Tischs unter dem Strahler
    float mass = L3.y / (L3.y - TISCH_H);
    schattig = smoothstep(-0.08, 0.12, quader2(p.xz - L3.xz - (vec2(0.0, TISCH_Z) - L3.xz) * mass, vec2(TISCH_B, TISCH_T) * mass));
    alb *= 0.45 + 0.55 * smoothstep(0.0, 0.3, GANG - abs(p.x) + step(p.z, Z_ENDE) * 9.0);   // dunkler vor dem Sockel der Schraenke
    glanzAn = 0.0;
  } else if (art == 2) {
    // Decke: dunkle Kassetten im Raster des Bodens, darin die Lichtbaender. Neben den Baendern faellt ihr Licht
    // flach auf die Decke und verliert sich zur Seite -- ohne das schwebten weisse Striche in einem schwarzen Loch
    vec2 zf = fract(p.xz / RASTER);
    float fz = fuss / max(rd.y, 0.03);
    float fuge = max(strich(min(zf.x, 1.0 - zf.x) * RASTER, 0.005, fuss), strich(min(zf.y, 1.0 - zf.y) * RASTER, 0.005, fz));
    alb = vec3(0.05, 0.052, 0.056) * (1.0 - 0.6 * fuge);
    dazu = F_STREIF * (1.4 * smoothstep(L1B.z - 0.8, L1B.z + 0.2, p.z) / (1.0 + 5.0 * abs(p.x)) + 0.8 * step(abs(p.x), 3.9) / (1.0 + 5.0 * abs(p.z - L2A.z)));
    leucht = deckenLicht(p, rd, fuss + u_scheibe * t);   // unscharf gestellt: auch die Streifen schon weich
    glanzAn = 0.0;
  } else if (art == 3 || art == 4 || art == 5 || art == 8) {
    vec2 q = art == 5 ? p.xy : p.zy;
    vec3 v = art == 3 ? vec3(rd.z, rd.y, -rd.x) : (art == 4 ? vec3(rd.z, rd.y, rd.x) : (art == 5 ? vec3(rd.x, rd.y, -rd.z) : vec3(rd.z, rd.y, abs(rd.x))));
    float saat = art == 8 ? 4.0 + step(0.0, p.x) : float(art - 2);
    front(q, v, saat, fuss, t, alb, rau, f0, leucht, kante);
    alb *= 0.5 + 0.5 * smoothstep(0.0, 0.25, p.y);
  } else if (art == 6) {
    alb = vec3(0.03, 0.031, 0.034);
  } else if (art == 7 && p.z < Z_QUER - 0.5 && p.y > SCHRANK) {
    // die Wand ueber der hinteren Schrankreihe: helle Paneele mit Fugen, vom Lichtband davor gestreift --
    // sonst stuende ueber den Schraenken (im Hochformat: ueber dem Monitor) ein schwarzes Loch
    vec2 zf = vec2(mod(p.x + 0.6, 1.2), p.y - SCHRANK);
    float fuge = max(strich(min(zf.x, 1.2 - zf.x), 0.004, fuss), strich(abs(zf.y - 0.42), 0.004, fuss));
    alb = vec3(0.085, 0.088, 0.095) * (1.0 - 0.7 * fuge);
  } else if (art == 9) {
    // Kabelrinne aus dunklem Gitter: von unten sieht man die Sprossen, dazwischen die Kabel
    float spr = strich(abs(mod(p.z, 0.3) - 0.15), 0.012, fuss / max(abs(rd.y), 0.05));
    alb = n.y < -0.5 ? mix(vec3(0.008), vec3(0.05, 0.052, 0.056), spr) : vec3(0.05, 0.052, 0.056);
    f0 = vec3(0.12); rau = 0.45;
  }
  vec3 licht = raumLicht(p, n) + dazu;
  if (art == 1) licht = mix(F_STREIF * (S1 * 0.62 * reihenLicht(p, n, L1A, L1B) + S2 * reihenLicht(p, n, L2A, L2B)), licht, 0.3 + 0.7 * schattig);
  // beim Schnitt ist der Raum selbst noch dunkel (belichtet ist auf die Lichter), er hellt mit der Schaerfe auf
  float auf = 1.0 - 0.9 * u_unscharf;
  vec3 c = alb * (licht + GRUND) * auf + leucht;
  if (glanzAn > 0.0) c += auf * reihenGlanz(p, n, -rd, reflect(rd, n), rau, f0, 1.0, 1.0);
  if (kante.z > 0.002 && u_unscharf < 0.999) {
    // die Kante als schraege Flaeche: sie spiegelt die Lichtstreifen der Decke dorthin, wo die glatte Front es nicht tut
    vec3 n2 = normalize(n + (art == 5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0)) * kante.x + vec3(0.0, kante.y, 0.0));
    c += kante.z * (1.0 - u_unscharf) * reihenGlanz(p, n2, -rd, reflect(rd, n2), 0.4, vec3(0.3), 1.0, 1.0);
  }
  // Fernlicht des Monitors (klein und weit weg: wie eine Flaeche von 0,2 m2, die nach +z strahlt)
  vec3 dm = u_mon - p; float rm = dot(dm, dm) + 0.05; dm *= inversesqrt(rm);
  // (das Spiegelbild des Schirms im Boden zeigt seine mittlere Helligkeit; u_monLicht ist das Licht, das er wirft,
  // und das ist fuer das Auge angehoben -- unvermindert laege im Boden ein Rechteck, heller als der Schirm selbst)
  g_mon = alb * (0.2 / PI * max(-dm.z, 0.0) * max(dot(n, dm), 0.0) / rm) + vec3(0.12 * schirmAnteil);
  c *= 1.0 - schirmAnteil;
  float durch = exp(-DUNST * t);
  g_mon *= durch;
  // Dunst im Licht der Streifen: der Strahl sammelt auf seinem Weg ihr Streulicht ein, nah an der Lichtreihe
  // mehr (der Abstand zu ihr laengs des Strahls ist die Wurzel aus a s^2 + b s + c; das Integral ist geschlossen)
  vec2 lo = vec2(ro.x, ro.y - L1A.y);
  float qa = dot(rd.xy, rd.xy) + 1e-4, qb = 2.0 * dot(lo, rd.xy), qc = dot(lo, lo) + 0.01, qw = sqrt(qa);
  float schein = log((2.0 * qw * sqrt(qa * t * t + qb * t + qc) + 2.0 * qa * t + qb) / (2.0 * qw * sqrt(qc) + qb)) / qw;
  return c * durch + (NEBEL + F_STREIF * (0.001 / DUNST * schein / max(t, 0.01))) * (1.0 - durch);
}
`;

  // ---- Die Tischgruppe als Abstandsfeld ----
  const FELD = `
uniform int u_schritte, u_schatten;
uniform float u_kante;        // 1 = Umrisse gegen den Gang weich zeichnen (in der Fahrt)
uniform vec3 u_hAllesA, u_hAllesB, u_hMonA, u_hMonB, u_hTurmA, u_hTurmB, u_hTastA, u_hTastB, u_hMausA, u_hMausB;
bool g_gPlatte, g_gMon, g_gTast, g_gMaus, g_gTurm;
float g_deck;   // Anteil des Bildpunkts, den die Gruppe deckt (am Umriss weniger als 1)
float g_dOrt;   // Abstand des Felds am gelieferten Ort (daraus ergibt sich, wie stark sich die Flaeche dort woelbt)
// stoff: 1 Platte, 2 Gestell, 3 Monitor, 4 Staender, 5 Tastatur, 6 Tasten, 7 Maus, 8 Rechner, 9 Fuesse
float karte(vec3 p, out int stoff) {
  float d = 1e3, e; stoff = 0;
  if (g_gPlatte) {
    d = rund(p - vec3(0.0, TISCH_H - 0.015, TISCH_Z), vec3(TISCH_B, 0.015, TISCH_T), 0.004); stoff = 1;
    // vier schlanke Beine aus Stahl, darunter ein Rahmen
    e = rund(vec3(abs(p.x) - TISCH_B + 0.07, p.y - 0.355, abs(p.z - TISCH_Z) - TISCH_T + 0.07), vec3(0.022, 0.355, 0.022), 0.004);
    e = min(e, rund(p - vec3(0.0, TISCH_H - 0.055, TISCH_Z), vec3(TISCH_B - 0.05, 0.025, TISCH_T - 0.05), 0.004));
    if (e < d) { d = e; stoff = 2; }
  }
  if (g_gMon) {
    vec3 m = p - u_mon;
    e = rund(m - vec3(0.0, -0.003, -0.008), vec3(SCHIRM + vec2(0.0065, 0.0095), 0.008), 0.004);
    if (e < d) { d = e; stoff = 3; }
    if (u_hoch < 0.5) {
      // Hals und Fussplatte
      float hh = 0.5 * (u_mon.y - 0.05 - TISCH_H);
      e = rund(vec3(m.x, p.y - TISCH_H - hh, m.z + 0.03), vec3(0.028, hh, 0.006), 0.003);
      vec3 f = vec3(m.x, p.y - TISCH_H - 0.004, m.z - 0.005);
      vec2 w = vec2(quader2(f.xz, vec2(0.095, 0.07)) - 0.02, abs(f.y) - 0.004) + 0.0015;
      e = min(e, min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.0015);
    } else {
      // Arm: ein Mast, an die hintere Tischkante geklemmt und seitlich versetzt, oben ein Ausleger hinter dem Monitor
      float mz = TISCH_Z - TISCH_T + 0.05, mx = m.x - MAST_X;
      float hh = 0.5 * (u_mon.y + 0.035 - TISCH_H);
      e = max(length(vec2(mx, p.z - mz)) - 0.023, abs(p.y - TISCH_H - hh) - hh);
      e = min(e, rund(vec3(mx, p.y - TISCH_H - 0.024, p.z - mz), vec3(0.04, 0.024, 0.04), 0.006));
      e = min(e, rund(vec3(m.x - 0.5 * MAST_X, m.y, p.z - mz), vec3(-0.5 * MAST_X, 0.02, 0.013), 0.005));
      float al = 0.5 * (u_mon.z - 0.016 - mz);
      e = min(e, rund(vec3(m.x, m.y, p.z - mz - al), vec3(0.03, 0.03, al), 0.004));
    }
    if (e < d) { d = e; stoff = 4; }
  }
  if (g_gTast) {
    vec3 k = p - u_tast;
    e = rund(k, vec3(u_tastB, 0.005, 0.0625), 0.003);
    if (e < d) { d = e; stoff = 5; }
    // Tasten: ein Raster, die vordere Reihe mit einer langen Taste
    const float TEIL = 0.0186;
    float spalten = floor(u_tastB / TEIL - 0.2);
    vec2 c = clamp(floor(k.xz / TEIL), vec2(-spalten, -3.0), vec2(spalten - 1.0, 2.0));
    // (in der vorderen Reihe die lange Taste, links und rechts davon breitere: je zwei Plaetze eine Taste;
    // die Kappen stehen nicht alle gleich hoch -- ein Raster voellig gleicher Tasten sieht gestanzt aus)
    float vorn = step(1.5, c.y);
    float lang = vorn * step(-4.5, c.x) * step(c.x, 1.5), breit = vorn * (1.0 - lang);
    float paarX = c.x < -4.5 ? -5.0 - 2.0 * floor((-5.0 - c.x) * 0.5) : 3.0 + 2.0 * floor((c.x - 2.0) * 0.5);
    vec3 l = vec3(k.x - (c.x + 0.5) * TEIL, k.y - 0.0071 - 0.0005 * hash12(c + 5.0), k.z - (c.y + 0.5) * TEIL);
    l.x = mix(mix(l.x, k.x - paarX * TEIL, breit), k.x + TEIL, lang);
    e = rund(l, vec3(mix(mix(0.0079, TEIL - 0.0014, breit), 3.0 * TEIL - 0.0014, lang), 0.0024, 0.0079), 0.0012);
    if (e < d) { d = e; stoff = 6; }
  }
  if (g_gMaus) {
    const vec3 R = vec3(0.03, 0.0165, 0.052);
    vec3 m = (p - u_maus) / R;
    float k0 = length(m), k1 = length(m / R);
    e = k0 * (k0 - 1.0) / max(k1, 1e-4);
    if (e < d) { d = e; stoff = 7; }
  }
  if (g_gTurm) {
    vec3 q = turmLage(p);
    e = rund(q, TURM, 0.006);
    if (e < d) { d = e; stoff = 8; }
    vec3 f = vec3(abs(q.x) - 0.078, q.y + TURM.y + 0.0075, abs(q.z) - 0.2);
    e = max(length(f.xz) - 0.016, abs(f.y) - 0.0075);
    if (e < d) { d = e; stoff = 9; }
  }
  return d;
}
bool streift(vec3 ro, vec3 ird, vec3 lo, vec3 hi) { vec2 h = quaderEinAus(ro, ird, lo, hi); return h.x < h.y && h.y > 0.0; }
void gruppenStrahl(vec3 ro, vec3 rd) {
  vec3 ird = kehr(rd);
  g_gMon = streift(ro, ird, u_hMonA, u_hMonB); g_gTurm = streift(ro, ird, u_hTurmA, u_hTurmB);
  g_gTast = streift(ro, ird, u_hTastA, u_hTastB); g_gMaus = streift(ro, ird, u_hMausA, u_hMausB);
}
bool nahe(vec3 p, vec3 lo, vec3 hi, float r) { return all(greaterThan(p, lo - r)) && all(lessThan(p, hi + r)); }
void gruppenPunkt(vec3 p, float r) {
  g_gMon = nahe(p, u_hMonA, u_hMonB, r); g_gTurm = nahe(p, u_hTurmA, u_hTurmB, r);
  g_gTast = nahe(p, u_hTastA, u_hTastB, r); g_gMaus = nahe(p, u_hMausA, u_hMausB, r);
}
// Erster Treffer des Strahls mit der Tischgruppe (-1: keiner).
// Die Platte von oben wird als Ebene geschnitten: flach gesehen braeuchte das Abtasten sonst
// Dutzende Schritte, und fast jeder Strahl im Schlussbild sieht sie flach.
float tischTreffer(vec3 ro, vec3 rd, out int stoff, out bool eben) {
  stoff = 0; eben = false;
  vec2 h = quaderEinAus(ro, kehr(rd), u_hAllesA, u_hAllesB);
  if (h.x > h.y || h.y < 0.0) return -1.0;
  gruppenStrahl(ro, rd);
  float t = max(h.x, 0.0), ende = h.y, d = 1.0, tp = -1.0;
  g_gPlatte = true;
  if (rd.y < -1e-4 && ro.y > TISCH_H) {
    float tq = (TISCH_H - ro.y) / rd.y;
    vec3 q = ro + rd * tq;
    if (abs(q.x) < TISCH_B - 0.006 && abs(q.z - TISCH_Z) < TISCH_T - 0.006) { tp = tq; ende = min(ende, tq); g_gPlatte = false; }
  }
  bool treffer = false;
  // Geht der Strahl knapp vorbei, deckt die Gruppe seinen Bildpunkt noch zum Teil: gemerkt wird, wo er ihr am
  // naechsten kam (gemessen in Bildpunkten) -- so bekommt der Umriss eine weiche Kante statt einer Treppe,
  // ohne dass das Abstandsfeld ein einziges Mal oefter gefragt wird
  float nah = 1.0, tNah = -1.0; int stoffNah = 0;
  g_deck = 1.0; g_dOrt = 0.0;
  for (int i = u_null; i < u_schritte; i++) {
    d = karte(ro + rd * t, stoff);
    if (d < 0.0003 + t * u_pix * 0.4) { treffer = true; break; }
    float v = d / (t * u_pix);
    if (v < nah) { nah = v; tNah = t; stoffNah = stoff; }
    t += d;
    if (t > ende) break;
  }
  if (treffer) { g_dOrt = d; return t; }
  if (tp > 0.0) { stoff = 1; eben = true; return tp; }
  if (d < 0.004 && t <= ende) { g_dOrt = d; return t; }
  if (u_kante > 0.5 && tNah > 0.0) { g_deck = 1.0 - nah * nah * (3.0 - 2.0 * nah); stoff = stoffNah; g_dOrt = nah * tNah * u_pix; return tNah; }
  return -1.0;
}
// Dieselbe Gruppe grob, nur die grossen Koerper: fuer die Schatten. Die sind weich, Tasten und Fuesse
// sieht man darin nicht -- und das Programm bleibt kleiner. ohneSchirm: fuer den Strahl zum Schirm zaehlt
// der Monitor selbst nicht (flach an ihm entlang wuerde er sein eigenes Licht verdecken).
float karteGrob(vec3 p, float ohneSchirm) {
  float d = rund(p - vec3(0.0, TISCH_H - 0.015, TISCH_Z), vec3(TISCH_B, 0.015, TISCH_T), 0.004);
  vec3 m = p - u_mon;
  d = min(d, rund(m - vec3(0.0, -0.003, -0.008), vec3(SCHIRM + vec2(0.0065, 0.0095), 0.008), 0.004) + ohneSchirm);
  float hh = 0.5 * (u_mon.y - TISCH_H);
  if (u_hoch < 0.5) {
    d = min(d, rund(vec3(m.x, p.y - TISCH_H - hh, m.z + 0.03), vec3(0.028, hh, 0.006), 0.003));
    d = min(d, rund(vec3(m.x, p.y - TISCH_H - 0.004, m.z - 0.005), vec3(0.115, 0.004, 0.09), 0.003));
  } else {
    d = min(d, rund(vec3(m.x - MAST_X, p.y - TISCH_H - hh, p.z - (TISCH_Z - TISCH_T + 0.05)), vec3(0.02, hh, 0.02), 0.012));
  }
  d = min(d, rund(p - u_tast - vec3(0.0, 0.0025, 0.0), vec3(u_tastB, 0.0075, 0.0625), 0.003));
  d = min(d, (length((p - u_maus) / vec3(0.03, 0.0165, 0.052)) - 1.0) * 0.0165);
  return min(d, rund(turmLage(p), TURM, 0.006));
}
`;

  // Der Gang, wie ihn die Tischgruppe spiegelt (Glas, Lack, Metall): vereinfacht auf das, was man im
  // Spiegelbild erkennt -- die Lichtstreifen, die hellen Zustandsleuchten, den Dunst.
  const SPIEGEL = `
vec3 spiegelbild(vec3 ro, vec3 rd, float streu) {
  vec3 n; int art;
  float t = gangTreffer(ro, rd, n, art);
  vec3 p = ro + rd * t;
  float fuss = t * max(u_pix, streu);
  vec3 alb = vec3(0.025), leucht = vec3(0.0);
  if (art == 1) alb = vec3(0.045, 0.05, 0.058);
  else if (art == 2) { alb = vec3(0.018); leucht = deckenLicht(p, rd, fuss); }
  else if (art == 3 || art == 4 || art == 5 || art == 8) {
    vec2 q = art == 5 ? p.xy : p.zy;
    vec3 v = art == 3 ? vec3(rd.z, rd.y, -rd.x) : (art == 4 ? vec3(rd.z, rd.y, rd.x) : (art == 5 ? vec3(rd.x, rd.y, -rd.z) : vec3(rd.z, rd.y, abs(rd.x))));
    float saat = art == 8 ? 4.0 + step(0.0, p.x) : float(art - 2);
    float ia = floor(q.x / RASTER), fa = q.x - ia * RASTER, vz = max(v.z, 0.04);
    float netz = kasten(fa, 0.038, RASTER - 0.038, fuss / vz) * kasten(q.y, 0.115, SCHRANK - 0.075, fuss) * step(q.y, SCHRANK);
    float hoch = q.y + v.y / vz * TIEF;
    vec3 hof, h, h2;
    g_strich = 1.0; g_vorweg = 0.0;
    leucht = zustand(q, v, ia, floor((hoch - 0.12) / 0.0889), saat, fuss, t, hof, h, h2);
    leucht *= netz * mix(0.22, 0.52, clamp(v.z * 2.0, 0.0, 1.0)) * step(0.12, hoch) * step(hoch, 2.16);
    alb = mix(vec3(0.045, 0.048, 0.054), vec3(0.025), netz);
  }
  float durch = exp(-DUNST * t);
  return (alb * (raumLicht(p, n) + GRUND) + leucht) * durch + NEBEL * (1.0 - durch);
}
`;

  // Das Bild des Schirms (js/kino/schirm.js liefert es als Leinwand)
  const SCHIRMBILD = `
uniform sampler2D u_schirm;
uniform float u_schirmDa;
const float SCHIRM_HELL = 1.35;   // ein Schirm im dunklen Raum wirkt etwas heller als sein Bild auf Papier
// Die Leinwand kommt in Bildschirmwerten (sRGB) und wird hier ins Licht umgerechnet -- als sRGB-Textur
// muesste der Browser sie bei jedem Erneuern zurueck in den Speicher lesen, das kostet Dutzende Millisekunden.
vec3 schirmFarbe(vec2 uv, vec2 d) { return srgbZuLinear(textureGrad(u_schirm, uv, vec2(d.x, 0.0), vec2(0.0, d.y)).rgb); }
// Die Filmkurve der Nachbearbeitung, umgekehrt: mit welcher Strahlung am Ende die Helligkeit y auf der Leinwand
// steht. So zeigt der Monitor sein Bild, wie es gemalt ist -- sonst hoebe die Kurve die halb gedeckten Raender
// der Buchstaben an, und die feine Schrift der Formeln staende fett da.
vec3 vorFilm(vec3 y) {
  y = min(y, vec3(0.86));   // reines Weiss bleibt knapp unter dem Weiss der Leinwand: grosse weisse Flaechen (das Zeichen) strahlen sonst zu einem Lichtblock aus
  vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y;
  return (sqrt(b * b + 0.56 * a * y) - b) / (2.0 * a);
}
// Was der Schirm an der Stelle m (Meter ab seiner Mitte) abstrahlt; fuss = Groesse eines Bildpunkts dort.
// Ohne Bild-Lieferant ein ruhiger blauer Verlauf. Ein Schirm, der an ist, ist nie ganz schwarz: ein Hauch
// Restlicht, zum Rand etwas dunkler.
vec3 schirmStrahlung(vec2 m, float fuss) {
  vec2 uv = vec2(m.x / SCHIRM.x, -m.y / SCHIRM.y) * 0.5 + 0.5;
  vec2 d = vec2(fuss) / (2.0 * SCHIRM);
  vec3 bild;
  if (u_schirmDa > 0.5) {
#ifdef SCHIRM_FEIN
    // im stehenden Bild vier Proben je Bildpunkt: schaerfer als eine einzelne aus der verkleinerten Fassung
    bild = 0.25 * (schirmFarbe(uv + vec2(0.125, 0.375) * d, 0.5 * d) + schirmFarbe(uv + vec2(-0.375, 0.125) * d, 0.5 * d)
                 + schirmFarbe(uv + vec2(0.375, -0.125) * d, 0.5 * d) + schirmFarbe(uv + vec2(-0.125, -0.375) * d, 0.5 * d));
#else
    bild = schirmFarbe(uv, d);
#endif
    bild = vorFilm(bild * SCHIRM_HELL);
  } else bild = 1.3 * mix(vec3(0.011, 0.019, 0.042), vec3(0.002, 0.0035, 0.008), smoothstep(0.0, 0.62, length((uv - vec2(0.5, 0.45)) * vec2(1.0, 0.62))));
  vec2 r = abs(m / SCHIRM);
  return (bild + vec3(0.0025, 0.003, 0.004)) * (1.0 - 0.1 * pow(max(r.x, r.y), 4.0));
}
`;

  // Die Leiterbahnen: zu einem Punkt der Platine die Bahn, auf der er liegt
  const BAHN_GLSL = `
uniform vec4 u_bahnA[${BAHN_MAX}];   // je Stueck: Anfang und Ende
uniform vec4 u_bahnD[${BAHN_MAX}];   // je Stueck: Weg bis zum Anfang, halbe Zahl der Bahnen, Nummer des Buendels, 1 = erstes / 2 = letztes Stueck
uniform int u_bahnZahl;
float g_bQuer, g_bHalb, g_bNr;   // Nebenergebnisse: Abstand zur Mittellinie des Buendels (mit Seite), halbe Zahl seiner Bahnen, seine Nummer
// x = Deckung (0..1), y = Weg laengs der Bahn in Metern, z = Kennung der Bahn, w = Abstand zum Rand des naechsten Buendels
vec4 bahnen(vec2 p, float fuss) {
  float best = 1e9, seite = 0.0, weg = 0.0, halb = 0.0, nr = 0.0;
  for (int i = u_null; i < u_bahnZahl; i++) {
    vec4 s = u_bahnA[i], dd = u_bahnD[i];
    vec2 ab = s.zw - s.xy, ap = p - s.xy;
    float l2 = dot(ab, ab), h = dot(ap, ab) / l2;
    // ueber die Enden eines Buendels hinaus gibt es keine Bahn
    float aussen = step(h, 0.0) * step(0.5, mod(dd.w, 2.0)) + step(1.0, h) * step(1.5, dd.w);
    h = clamp(h, 0.0, 1.0);
    float d = length(ap - ab * h) + aussen * 1e3;
    if (d < best) { best = d; seite = sign(ab.x * ap.y - ab.y * ap.x); weg = dd.x + h * sqrt(l2); halb = dd.y; nr = dd.z; }
  }
  float k = min(floor(best / TEILUNG + 0.5), halb);
  g_bQuer = best * seite; g_bHalb = halb; g_bNr = nr;
  float deck = strich(abs(best - k * TEILUNG), 0.00048, fuss);
  return vec4(deck, weg, nr * 16.0 + k * seite, best - halb * TEILUNG);
}
`;

  // ---- Programm 1: der Gang (erster Durchgang, das ganze Bild) ----
  const GANG_FS = kopf + K.GLSL.rauschen + MASSE + STRAHL + LICHT + GANG_A + GANG_B + `
out vec4 o;
void main() {
  vec3 ro = u_auge, rd = sehstrahl();
  // Was die Tischgruppe sicher verdeckt (Platte, Schirm, Rechner), rechnet der zweite Durchgang
  float tq = (TISCH_H - ro.y) / min(rd.y, -1e-5);
  vec3 q = ro + rd * tq;
  bool zu = rd.y < 0.0 && abs(q.x) < TISCH_B - 0.02 && abs(q.z - TISCH_Z) < TISCH_T - 0.02;
  tq = (u_mon.z - ro.z) / min(rd.z, -1e-5);
  q = ro + rd * tq - u_mon;
  zu = zu || all(lessThan(abs(q.xy), SCHIRM - 0.009));
  vec2 h = quaderEinAus(turmLage(ro), kehr(turmRichtung(rd)), -TURM + 0.012, TURM - 0.012);
  zu = zu || (h.x < h.y && h.y > 0.0);
  if (zu) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float tg; g_strich = 1.0; g_vorweg = 0.0; g_zeit = u_zeit;
  vec3 raum = gang(ro, rd, u_fern, false, tg);
  vec3 mon = g_mon;
  if (g_glanz > 0.0) {
    // der Boden spiegelt: ein zweiter Strahl
    float gew = g_glanz * exp(-DUNST * tg), t2;
    vec3 so = g_ort + vec3(0.0, 0.002, 0.0), sr = reflect(rd, g_norm);
    g_strich = g_zieh; g_vorweg = tg;
    vec3 c2 = gang(so, sr, max(g_streu, u_fern), true, t2);
    raum += gew * c2; mon += gew * g_mon;
  }
  vec3 c = u_schicht == 0 ? raum * u_raum + mon * u_monLicht : (u_schicht == 1 ? raum : mon);
  // unscharf gestellt laeuft das Bild zum linken und rechten Rand ins Dunkel: der Weichzeichner kennt jenseits
  // des Rands nur die letzte Spalte, eine angeschnittene helle Scheibe zoege er dort zu Streifen
  vec2 rand = min(gl_FragCoord.xy, u_gr - gl_FragCoord.xy) / u_gr.x;
  c *= mix(1.0, smoothstep(0.0, 0.035, rand.x), u_unscharf);
  o = vec4(c * u_gewicht, 1.0);
}`;

  // ---- Programm 2: die Tischgruppe (zweiter Durchgang, nur ihr Ausschnitt; wo sie nicht ist, bleibt der Gang stehen) ----
  const TISCH_FS = kopf + K.GLSL.rauschen + K.GLSL.farbe + MASSE + STRAHL + LICHT + GANG_A + SPIEGEL + FELD + SCHIRMBILD + `
uniform sampler2D u_holz;
uniform sampler2D u_innenB;   // das aufgehobene Bild vom Inneren des Rechners (vom Standort am Schluss gesehen)
uniform vec4 u_innenFeld;     // sein Ausschnitt im aufgehobenen Bild
uniform vec2 u_lagerGr;       // Groesse des aufgehobenen Bilds
uniform vec3 u_ende;          // Standort der Kamera am Schluss
uniform float u_brennL;       // Brennweite in Bildpunkten des aufgehobenen Bilds
uniform float u_innenAn;      // so viel vom Inneren scheint durch das getoente Glas
uniform float u_lagerFall;    // um so viele Bildpunkte ist das aufgehobene Bild verschoben (Hochformat)
out vec4 o;
const vec3 HOLZ = vec3(0.06, 0.034, 0.02);   // die Tischplatte im Mittel ihrer Maserung (fuer ihr Spiegelbild)
// Striche des gebuersteten Metalls, laengs lang und quer fein: ganz feine, und groebere Zuege, die man
// auch aus zwei Metern Abstand noch als Strich sieht
float buerste(vec2 uv, float fuss) {
  return 0.5 * textureLod(u_rausch, uv * vec2(1.3, 160.0), log2(max(fuss * 160.0 * 256.0, 1.0))).r
       + 0.5 * textureLod(u_rausch, uv * vec2(0.37, 17.0), log2(max(fuss * 17.0 * 256.0, 1.0))).g;
}
void main() {
  g_zeit = u_zeit;
  vec3 ro = u_auge, rd = sehstrahl();
  int stoff; bool eben;
  float tt = tischTreffer(ro, rd, stoff, eben);
  if (tt < 0.0) discard;
  vec3 p = ro + rd * tt, v = -rd;
  float fuss = tt * u_pix;
  // --- Flaechennormale und wie frei der Punkt liegt (Ecken und Fugen sind dunkler): acht Proben in einer Schleife ---
  vec3 n = vec3(0.0, 1.0, 0.0);
  float frei = 1.0, woelb = 0.0;
  {
    gruppenPunkt(p, 0.15);
    g_gPlatte = !eben;
    float h = max(0.0002, fuss * 0.5), enge = 0.0, gew = 1.0, ds = 0.0;
    vec3 ns = vec3(0.0); int st;
    for (int i = (eben ? 4 : 0) + u_null; i < 8; i++) {
      vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
      float hoch = 0.004 + 0.035 * float(i - 4);
      float d = karte(i < 4 ? p + e * h : p + n * hoch, st);
      if (i < 4) { ns += e * d; ds += d; if (i == 3) n = normalize(ns); }
      else { enge += (hoch - d) * gew; gew *= 0.7; }
    }
    frei = clamp(1.0 - 2.4 * enge, 0.0, 1.0);
    // Um wie viel sich die Flaechennormale innerhalb des Bildpunkts dreht (aus denselben vier Proben: an den
    // gerundeten Kanten viel, auf den Flaechen nichts). Dort wird unten der Glanz breiter und matter gerechnet --
    // sonst blitzte auf jeder Kante eine Kette einzelner greller Bildpunkte, die beim Fahren flimmert.
    if (!eben) woelb = fuss * max((ds - 4.0 * g_dOrt) * 1.5 / (h * h), 0.0);
  }
  float nv = max(dot(n, v), 1e-3);
  // --- Stoffe ---
  vec3 alb = vec3(0.02), f0 = vec3(0.04), leucht = vec3(0.0), selbst = vec3(0.0);
  float rau = 0.5, met = 0.0, spiegel = 0.0, spiegelStreu = 0.0;
  if (stoff == 1) {
    // Nussbaum, seidenmatt lackiert
    vec2 gr = vec2(2.0 * TISCH_B, 2.0 * TISCH_T);
    vec2 uv = (p.xz - vec2(-TISCH_B, TISCH_Z - TISCH_T)) / gr;
    vec3 dpx = fuss * (vec3(1.0, 0.0, 0.0) - rd * (n.x / dot(rd, n)));
    vec3 dpy = fuss * (vec3(0.0, 1.0, 0.0) - rd * (n.y / dot(rd, n)));
    vec4 h;
    if (n.y > 0.5) h = textureGrad(u_holz, uv, dpx.xz / gr, dpy.xz / gr);
    else h = textureLod(u_holz, vec2(uv.x, 0.04 + p.y * 0.7), 1.0) * vec4(0.8, 0.8, 0.8, 1.0);
    alb = h.rgb * h.rgb;
    rau = 0.25 + 0.16 * h.a;
    spiegel = 1.0; spiegelStreu = rau * rau * 0.3;
  } else if (stoff == 2 || stoff == 9) {
    alb = vec3(0.012); rau = 0.55;
  } else if (stoff == 3) {
    vec3 m = p - u_mon;
    if (abs(m.x) < SCHIRM.x && abs(m.y) < SCHIRM.y && n.z > 0.7) {
      // der Schirm: schwarzes, entspiegeltes Glas, dahinter das Bild. Die Entspiegelung laesst von den
      // Lichtstreifen der Decke nur einen Hauch uebrig -- sonst laege im Hochformat (der Monitor haengt dort
      // ueber Augenhoehe) ein heller Schleier ueber den oberen Zeilen
      alb = vec3(0.0); rau = 0.26; f0 = vec3(0.015); spiegel = 0.3; spiegelStreu = 0.012;
      selbst = schirmStrahlung(m.xy, fuss);
    } else {
      alb = vec3(0.011, 0.011, 0.012); rau = 0.36;
    }
  } else if (stoff == 4) {
    // gebuerstetes Aluminium
    float b = buerste(vec2(p.x, p.y + p.z), fuss);
    met = 1.0; f0 = vec3(0.56, 0.57, 0.59) * (0.9 + 0.2 * b); rau = 0.3 + 0.1 * b; spiegel = 0.7; spiegelStreu = 0.03;
    // (der Mast des Arms im Hochformat steht im Schatten des Monitors: blankes Metall spiegelte dort nur das Dunkel
    // und verschwaende -- er ist grau lackiert und faengt das Licht der Decke)
    if (u_hoch > 0.5) { met = 0.5; alb = vec3(0.2, 0.205, 0.215); }
  } else if (stoff == 5) {
    // Tastatur: dunkles Aluminium; zwischen den Tasten schimmert ihr Licht
    met = 1.0; f0 = vec3(0.2, 0.205, 0.215); rau = 0.38;
    if (n.y > 0.8) leucht = vec3(0.62, 0.72, 0.9) * 0.2;
  } else if (stoff == 6) {
    alb = vec3(0.016, 0.016, 0.018); rau = n.y > 0.8 ? 0.36 : 0.5;
  } else if (stoff == 7) {
    // Maus: matter Kunststoff, vorn die Fuge zwischen den Tasten, dazwischen das geriffelte Rad aus Gummi, ringsum
    // die Naht zwischen Schale und Boden; darunter glaenzen die Flanken staerker als die matte Schale
    vec3 m = p - u_maus;
    float fuge = strich(abs(m.x), 0.0007, fuss) * step(m.z, -0.004);
    float rad = (1.0 - smoothstep(0.003, 0.004, abs(m.x))) * (1.0 - smoothstep(0.008, 0.0095, abs(m.z + 0.026)));
    float naht = strich(abs(m.y + 0.005), 0.0005, fuss);
    alb = mix(vec3(0.016, 0.016, 0.018), vec3(0.002), max(fuge, naht));
    alb = mix(alb, vec3(0.05, 0.051, 0.055) * (0.55 + 0.45 * sin(m.z * 2600.0)), rad);
    rau = mix(mix(0.5, 0.3, step(m.y, -0.0055)), 0.75, rad);
  } else if (stoff == 8) {
    vec3 q = turmLage(p);
    vec2 rand = abs(q.yz) - (TURM.yz - 0.016);
    if (q.x < -TURM.x + 0.002 && max(rand.x, rand.y) < 0.0) {
      // die Glasseite: getoent, spiegelt den Raum (beide Seiten der Scheibe zusammen); das Spiegelbild ist nie
      // gestochen scharf -- einzelne ferne Leuchten staenden sonst als Sternchen auf dem Glas. In den Ecken
      // die vier Raendelschrauben
      alb = vec3(0.007); rau = 0.04; f0 = vec3(0.07);   // ein Hauch Staub: im Licht des Strahlers ist Glas nie ganz schwarz
      // Ein weicher Schleier, oben heller: die Scheibe spiegelt die helle Decke ueber dem Tisch als breiten Verlauf.
      // Ohne ihn waere sie, wo kein Licht der Schraenke in ihr liegt (auf dem Handy fast ueberall), eine matte dunkle Tafel.
      leucht = F_STREIF * (0.011 * smoothstep(-0.12, 0.23, q.y) * (1.0 + 3.0 * pow(1.0 - nv, 3.0)));
      spiegel = 1.0; spiegelStreu = 0.005;
      float schraube = 1.0 - smoothstep(0.0055, 0.0065, length(abs(q.yz) - (TURM.yz - 0.034)));
      met = schraube; f0 = mix(f0, vec3(0.6, 0.61, 0.63), schraube); rau = mix(rau, 0.3, schraube); spiegel = 1.0 - 0.6 * schraube;
      // Getoentes Glas laesst einen Teil des Lichts durch: das Innere steht von Anfang an schwach dahinter (so hat
      // der Rechner Tiefe und ist nie eine schwarze Tafel), und das Klarwerden ist spaeter ein Aufhellen. Sein
      // Bild ist vom Standort am Schluss aus gerechnet und wird hier auf die Ebene der Platine gelegt -- auf den
      // letzten Metern der Fahrt weicht das vom wahren Anblick um weniger als einen Bildpunkt ab.
      if (u_innenAn > 0.0 && schraube < 0.5) {
        vec3 rt = turmRichtung(rd);
        vec3 dE = p + rd * ((XB - 0.02 - q.x) / max(rt.x, 1e-4)) - u_ende;
        vec2 ortI = 0.5 * u_lagerGr + vec2(0.0, u_lagerFall) + dE.xy / max(-dE.z, 0.05) * u_brennL - u_innenFeld.xy;
        if (all(greaterThan(ortI, vec2(1.0))) && all(lessThan(ortI, u_innenFeld.zw - 1.0)))
          selbst = textureLod(u_innenB, ortI / u_innenFeld.zw, 0.0).rgb * u_innenAn;
      }
    } else {
      // dunkel eloxiertes, gebuerstetes Aluminium: Metall streut kein Licht, es spiegelt -- dunkler Grundton,
      // helle Zuege dort, wo die Striche des Schliffs das Licht der Decke fangen; die Front fein gelocht
      float b = buerste(vec2(q.y, q.z + q.x), fuss);
      met = 1.0; f0 = vec3(0.27, 0.275, 0.29) * (0.75 + 0.5 * b); rau = 0.28 + 0.16 * b; spiegel = 0.8; spiegelStreu = 0.06;
      if (q.x < -TURM.x + 0.002) {
        // rings um die Scheibe ist der Rahmen blank angefast: ein feiner Strich, der Licht faengt
        // (als Strich, der zur Scheibe hin auf null auslaeuft: hart an ihr abgeschnitten stuende er in Stufen da)
        float fase = strich(abs(max(rand.x, rand.y) - (0.0007 + 0.5 * fuss)), 0.0007, 0.5 * fuss);
        vec3 nl = rand.x > rand.y ? vec3(-1.0, -sign(q.y), 0.0) : vec3(-1.0, 0.0, -sign(q.z));
        n = normalize(mix(n, vec3(u_turmDreh.y * nl.x + u_turmDreh.x * nl.z, nl.y, u_turmDreh.y * nl.z - u_turmDreh.x * nl.x), 0.7 * fase));
        f0 = mix(f0, vec3(0.6, 0.61, 0.63), fase); rau = mix(rau, 0.3, fase); spiegel = mix(spiegel, 0.25, fase);
      }
      if (q.z > TURM.z - 0.002) {
        // die Front: fein gelochtes Blech (lackiert), links ein blanker Streifen mit der Betriebsleuchte (klein, weiss)
        float loch = textureLod(u_rausch, q.xy * 9.0, log2(max(fuss * 9.0 * 256.0, 1.0))).b;
        float streifen = step(q.x, -TURM.x + 0.03);
        met = streifen;
        alb = vec3(0.028) * (0.8 + 0.4 * loch); f0 = mix(vec3(0.06), f0, streifen); rau = mix(0.6, rau, streifen); spiegel = 0.15 + 0.65 * streifen;
        leucht = vec3(0.9, 0.95, 1.0) * 9.0 * (1.0 - smoothstep(0.0022, 0.0034, length(q.xy - vec2(-TURM.x + 0.015, 0.2))));
      }
    }
  }
  // --- Licht ---
  // (in der Fahrt, wo je Bildpunkt nur ein Strahl faellt, noch breiter: das Glanzlicht auf einer gerundeten Kante
  // muss mehrere Bildpunkte breit sein, sonst trifft es jeden zweiten und steht als Perlenkette da)
  rau = sqrt(sqrt(rau * rau * rau * rau + min(mix(0.5, 3.0, u_kante) * woelb * woelb, mix(0.18, 0.32, u_kante))));
  nv = max(dot(n, v), 1e-3);
  vec3 po = p + n * 0.0015;
  vec3 streu = alb * (1.0 - met);
  vec3 R = reflect(rd, n);
  // Im Spiegelbild liegt vor dem Raum die Tischplatte (als Ebene, im Mittel ihrer Maserung): die Glasseite des
  // Rechners zeigt sie im Licht des Strahlers und im Schein des Monitors -- daran erkennt man, dass es Glas ist
  vec3 qp = po + R * ((TISCH_H - po.y) / min(R.y, -1e-4));
  float platte = (R.y < 0.0 && po.y > TISCH_H + 0.002 && stoff == 8)
    ? kasten(qp.x, -TISCH_B, TISCH_B, 0.01) * kasten(qp.z, TISCH_Z - TISCH_T, TISCH_Z + TISCH_T, 0.01) : 0.0;
  float e1 = reihenLicht(p, n, L1A, L1B) * 0.62, e2 = reihenLicht(p, n, L2A, L2B);
  vec3 d3; float k3 = strahler(p, L3 + vec3(u_probe.z, 0.0, u_probe.w) * 0.09, d3);
  float em = stoff == 3 ? 0.0 : schirmLicht(p, n);
  vec3 zm = u_mon + vec3(u_probe.x * SCHIRM.x, u_probe.y * SCHIRM.y, 0.0) * 0.7 - p;
  float lm = length(zm);
  vec3 l2 = normalize(vec3(clamp(p.x + u_probe.z * 1.5, L2A.x, L2B.x), L2A.y, L2A.z) - p);
  // Schatten: bis zu drei Strahlen (zum Strahler, zum Monitor, zum Streifen hinten) nacheinander in EINER
  // Schleife -- jede weitere Kopie des Abstandsfelds im Programm kostet beim Uebersetzen Sekunden
  vec3 sch = vec3(1.0, 1.0, frei);
  {
    int nr = -1, zahl = 0; bool aktiv = false;
    float res = 1.0, t = 0.0, tMax = 0.0, hart = 1.0, vor = 1e9;
    float start = 0.003 + 0.004 * hash12(gl_FragCoord.xy + u_probe.xy * 37.0);   // je Bildpunkt ein wenig anders: ein Rest von Stufen wird zu Korn
    vec3 d = vec3(0.0, 1.0, 0.0);
    for (int i = u_null; i < 3 * u_schatten + 3; i++) {
      if (!aktiv) {
        nr++;
        if (nr > 2) break;
        bool will;
        if (nr == 0) { d = d3; tMax = 2.8; hart = 16.0; will = u_schicht != 2 && k3 * max(dot(n, d3), 0.0) > 0.0004 && !(stoff == 4 && u_hoch > 0.5); }
        // (der Schatten im Licht des Monitors nur im stehenden Bild: in der Fahrt ist sein Licht schwach, dort
        // steht dafuer die Enge des Orts -- ein Schattenstrahl je Bildpunkt weniger)
        else if (nr == 1) { d = zm / lm; tMax = lm - 0.01; hart = 6.0; will = u_schicht == 2 && em > 0.0005; }
        else { d = l2; tMax = 2.5; hart = 7.0; will = u_schicht == 1 && e2 > 0.0005; }
        if (!will) continue;
        // was der Strahl nicht streift, wirft keinen Schatten; hinter der Huelle der Gruppe ist Schluss
        gruppenStrahl(po, d);
        if (!(d.y < 0.0 || po.y < TISCH_H || g_gMon || g_gTast || g_gMaus || g_gTurm)) continue;
        tMax = min(tMax, quaderEinAus(po, kehr(d), u_hAllesA, u_hAllesB).y);
        aktiv = true; res = 1.0; t = start; zahl = 0; vor = 1e9;
      }
      // Halbschatten aus dem Abstand des Strahls zur naechsten Kante, geschaetzt aus zwei aufeinander folgenden
      // Schritten: die einfache Schaetzung (Abstand durch Weg) springt von Schritt zu Schritt und zeichnet
      // Raender wie Wasserflecken um alles, was flach auf dem Tisch liegt
      float h = karteGrob(po + d * t, nr == 1 ? 1.0 : 0.0);
      float y = h * h / (2.0 * vor), e = sqrt(max(h * h - y * y, 0.0));
      res = min(res, hart * e / max(t - y, 1e-4));
      vor = h;
      t += clamp(h, 0.004, 0.12);
      zahl++;
      if (res < 0.004 || t > tMax || zahl >= u_schatten) {
        res = clamp(res, 0.0, 1.0); res = res * res * (3.0 - 2.0 * res);
        if (nr == 0) sch.x = res; else if (nr == 1) sch.y = res; else sch.z = res;
        aktiv = false;
      }
    }
  }
  if (stoff == 4 && u_hoch > 0.5 && d3.z > 1e-3) {
    // Der Mast im Hochformat steht hinter dem Monitor: dessen Schatten im Licht des Strahlers wird hier
    // geometrisch gerechnet (ein Rechteck, mit weichem Rand). Abgetastet braeuchte der schlanke Mast viele
    // Schritte, sonst stuende die Schattengrenze in der Fahrt als Griess auf ihm.
    float ts = (u_mon.z - 0.008 - po.z) / d3.z;
    vec2 hm = (po + d3 * ts).xy - u_mon.xy;
    float w = 0.01 + 0.035 * ts;
    sch.x = 1.0 - kasten(hm.x, -SCHIRM.x - 0.0065, SCHIRM.x + 0.0065, w) * kasten(hm.y, -SCHIRM.y - 0.0125, SCHIRM.y + 0.0065, w) * step(0.0, ts);
  }
  vec3 raum = vec3(0.0), mon = vec3(0.0);
  vec3 fres = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
  if (u_schicht != 2) {
    raum = streu * (F_STREIF * (S1 * e1 * frei + S2 * e2 * sch.z) + F_LEUCHTE * (S3 * k3 * max(dot(n, d3), 0.0) * sch.x) + GRUND * frei);
    // (auf stark gewoelbten Kanten ist das Glanzlicht des Strahlers gedeckelt: einzelne grelle Bildpunkte reihten
    // sich sonst entlang der Kante wie Perlen)
    raum += F_LEUCHTE * (S3 * k3 * sch.x) * min(glanz(n, v, d3, rau, f0), vec3(mix(8.0, 0.5, clamp(woelb * 2.5, 0.0, 1.0))));
    raum += reihenGlanz(p, n, v, R, rau, f0, frei, sch.z);
    raum += leucht;
    // Spiegelbild des Raums, davor die Tischplatte
    if (spiegel > 0.0) {
      vec3 bild = platte < 1.0 ? spiegelbild(po, R, spiegelStreu) : vec3(0.0);
      if (platte > 0.0) bild = mix(bild, HOLZ * (raumLicht(qp, vec3(0.0, 1.0, 0.0)) + GRUND), platte);
      raum += fres * (spiegel * (0.4 + 0.6 * frei)) * bild;
    }
  }
  if (u_schicht == 0) sch.y = frei;
  if (u_schicht != 1) {
    // der Monitor als leuchtende Flaeche: streuend nach der Formel, als Spiegelbild ueber den Spiegelstrahl
    // (je rauer die Flaeche, desto weiter verlaeuft das Spiegelbild des Schirms)
    mon = streu * em * sch.y * 30.0;
    if (R.z < -1e-4 && p.z > u_mon.z + 0.002 && stoff != 3) {
      float ts = (u_mon.z - p.z) / R.z;
      vec2 h = (p + R * ts).xy - u_mon.xy;
      float w = max(0.004, rau * ts * 0.45);
      float flaeche = SCHIRM.x * SCHIRM.y / ((SCHIRM.x + w) * (SCHIRM.y + w));
      mon += fres * (2.0 * kasten(h.x, -SCHIRM.x, SCHIRM.x, w) * kasten(h.y, -SCHIRM.y, SCHIRM.y, w) * flaeche * sch.y * (1.0 - 0.5 * rau));
    }
    if (platte > 0.0) mon += fres * (spiegel * platte * 30.0 * schirmLicht(qp, vec3(0.0, 1.0, 0.0))) * HOLZ;
  }
  float durch = exp(-DUNST * tt);
  raum = raum * durch + NEBEL * (1.0 - durch);
  vec3 c = u_schicht == 0 ? raum * u_raum + (mon * u_monLicht + selbst) * durch : (u_schicht == 1 ? raum : mon * durch);
  o = vec4(c * (u_gewicht * g_deck), g_deck);
}`;

  // ---- Programm 3: das Innere des Rechners hinter der Glasseite (nur fuer das stehende Bild) ----
  // rgb = was man durch das klare Glas saehe, beleuchtet von einer Lichtleiste oben im Gehaeuse;
  // a = 1 auf der blanken Platine (dort laufen spaeter die Stroeme), 2 auf dem Sockel des Prozessors, 3 auf seinem Deckel
  const INNEN_FS = kopf + K.GLSL.rauschen + MASSE + STRAHL + BAHN_GLSL + `
uniform int u_schritte, u_schatten;
out vec4 o;
const vec3 LA = vec3(-0.088, 0.224, -0.21), LB = vec3(-0.088, 0.224, 0.21);   // die Lichtleiste
const float LUEFTER_Y = 0.111;   // Hoehe des Luefters an der Rueckwand: auf der des Prozessors
float kapsel(vec3 p, vec3 a, vec3 b) { vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
// stoff: 1 Gehaeuse, 2 Platine, 3 Netzteil-Abdeckung, 4 Grafikkarte, 5 Speicherriegel, 6 Kuehlkoerper, 7 Deckel des
// Prozessors, 8 Sockel, 9 Kupfer, 10 Lamellen, 11 Kondensatoren, 12 Luefter vorn, 13 Stecker, 14 Luefter hinten, 15 Kabel
float innenKarte(vec3 q, out int stoff) {
  vec2 b = vec2(q.z - B0.x, q.y - B0.y);    // Ort auf der Platine
  float hx = XB - q.x;                      // Hoehe ueber der Platine
  float u = abs(b.x - CPU.x);               // um den Prozessor ist der Aufbau spiegelgleich
  float d = min(0.092 - q.x, min(0.233 - abs(q.y), 0.243 - abs(q.z))), e; stoff = 1;
  e = rund(vec3(hx + 0.0008, b.y - 0.1525, b.x - 0.165), vec3(0.0008, 0.1525, 0.165), 0.0004);
  if (e < d) { d = e; stoff = 2; }
  // Netzteil-Abdeckung unten, Luefter vorn (hochkant gesehen)
  e = rund(q - vec3(-0.003, -0.181, 0.0), vec3(0.095, 0.052, 0.243), 0.003);
  if (e < d) { d = e; stoff = 3; }
  e = rund(q - vec3(-0.005, 0.04, 0.2175), vec3(0.07, 0.165, 0.0125), 0.003);
  if (e < d) { d = e; stoff = 12; }
  // der Luefter an der Rueckwand: durch die Glasseite sieht man schraeg auf sein Rad
  e = rund(q - vec3(-0.012, LUEFTER_Y, -0.2305), vec3(0.06, 0.06, 0.0125), 0.004);
  if (e < d) { d = e; stoff = 14; }
  // Stromkabel der Grafikkarte: zwei ummantelte Leitungen, im Bogen hinunter in die Abdeckung des Netzteils
  vec3 kb = vec3(q.x, q.y, abs(q.z - (B0.x + 0.245)) - 0.0062);
  e = min(kapsel(kb, vec3(-0.036, B0.y + 0.088, 0.0), vec3(-0.066, B0.y + 0.03, 0.0)),
          kapsel(kb, vec3(-0.066, B0.y + 0.03, 0.0), vec3(-0.05, -0.135, 0.0))) - 0.005;
  // ... und der breite Kabelstrang zum Stecker am Rand der Platine, aus der Durchfuehrung in der Rueckwand
  e = min(e, kapsel(vec3(q.x, q.y - B0.y - 0.175, q.z - B0.x), vec3(0.07, 0.0, 0.322), vec3(0.03, 0.006, 0.345)) - 0.011);
  e = min(e, kapsel(vec3(q.x, q.y - B0.y - 0.175, q.z - B0.x), vec3(0.03, 0.006, 0.345), vec3(0.088, 0.012, 0.358)) - 0.011);
  if (e < d) { d = e; stoff = 15; }
  // Grafikkarte
  e = rund(vec3(hx - 0.06, b.y - 0.082, b.x - 0.15), vec3(0.06, 0.022, 0.15), 0.004);
  if (e < d) { d = e; stoff = 4; }
  // Speicher: je vier Riegel links und rechts des Prozessors
  float i = clamp(floor((u - 0.07) / 0.0095 + 0.5), 0.0, 3.0);
  e = rund(vec3(hx - 0.017, b.y - 0.2075, u - 0.07 - i * 0.0095), vec3(0.017, 0.0675, 0.0032), 0.001);
  if (e < d) { d = e; stoff = 5; }
  // Kuehlkoerper: Anschlussblende am Rand, Spannungswandler oben links und rechts, Chipsatz, Speicherkarte
  e = rund(vec3(hx - 0.018, b.y - 0.215, b.x - 0.015), vec3(0.018, 0.085, 0.015), 0.003);
  e = min(e, rund(vec3(hx - 0.01, b.y - 0.287, u - 0.086), vec3(0.01, 0.01, 0.028), 0.002));
  e = min(e, rund(vec3(hx - 0.004, b.y - 0.03, b.x - 0.27), vec3(0.004, 0.018, 0.03), 0.0015));
  e = min(e, rund(vec3(hx - 0.002, b.y - 0.027, b.x - 0.17), vec3(0.002, 0.011, 0.04), 0.001));
  if (e < d) { d = e; stoff = 6; }
  // Prozessor: Sockel, darauf der Deckel
  e = rund(vec3(hx - 0.002, b.y - CPU.y, u), vec3(0.002, 0.037, 0.037), 0.001);
  if (e < d) { d = e; stoff = 8; }
  e = rund(vec3(hx - 0.0055, b.y - CPU.y, u), vec3(0.0035, 0.028, 0.028), 0.0015);
  if (e < d) { d = e; stoff = 7; }
  // Kupfer: ein Kontaktblock quer ueber dem oberen Teil des Deckels, drei Waermerohre hinauf zum Lamellenblock
  e = rund(vec3(hx - 0.013, b.y - CPU.y - 0.019, u), vec3(0.004, 0.007, 0.028), 0.0015);
  float j = clamp(floor((b.x - CPU.x) / 0.016 + 0.5), -1.0, 1.0);
  vec3 pa = vec3(hx - 0.015, b.y - CPU.y - 0.024, b.x - CPU.x - j * 0.016), ba = vec3(0.019, 0.262 - CPU.y - 0.024, 0.0);
  e = min(e, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - 0.0032);
  if (e < d) { d = e; stoff = 9; }
  e = rund(vec3(hx - 0.034, b.y - 0.279, u), vec3(0.02, 0.0165, 0.052), 0.001);
  if (e < d) { d = e; stoff = 10; }
  // Kondensatoren: je eine Spalte aussen neben dem Speicher
  j = clamp(floor((b.y - 0.15) / 0.0125 + 0.5), 0.0, 7.0);
  e = max(length(vec2(u - 0.1145, b.y - 0.15 - j * 0.0125)) - 0.0036, abs(hx - 0.0055) - 0.0055) - 0.0004;
  if (e < d) { d = e; stoff = 11; }
  // Stromstecker am Rand
  e = rund(vec3(hx - 0.006, b.y - 0.175, b.x - 0.322), vec3(0.006, 0.026, 0.006), 0.001);
  if (e < d) { d = e; stoff = 13; }
  return d;
}
void main() {
  // der Sehstrahl im Gehaeuse; er muss durch die Glasscheibe hereinkommen
  vec3 ro = turmLage(u_auge), rd = turmRichtung(sehstrahl());
  float tg = (-TURM.x - ro.x) / max(rd.x, 1e-5);
  vec3 q0 = ro + rd * tg;
  if (rd.x <= 0.0 || abs(q0.y) > TURM.y - 0.016 || abs(q0.z) > TURM.z - 0.016) { o = vec4(0.0); return; }
  float t = tg + 0.004 / rd.x, d = 1.0; int stoff = 0; bool treffer = false;
  for (int i = u_null; i < u_schritte; i++) {
    d = innenKarte(ro + rd * t, stoff);
    if (d < 0.00015 + (t - tg) * 0.0004) { treffer = true; break; }
    t += d;
    if (t > tg + 0.9) break;
  }
  vec3 p = ro + rd * t, v = -rd;
  float fuss = t * u_pix;
  // Normale und Enge, acht Proben
  vec3 n = vec3(-1.0, 0.0, 0.0);
  float frei = 1.0;
  {
    float enge = 0.0, gew = 1.0; vec3 ns = vec3(0.0); int st;
    for (int i = u_null; i < 8; i++) {
      vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
      float hoch = 0.002 + 0.011 * float(i - 4);
      float dd = innenKarte(i < 4 ? p + e * 0.0002 : p + n * hoch, st);
      if (i < 4) { ns += e * dd; if (i == 3) n = normalize(ns); }
      else { enge += (hoch - dd) * gew; gew *= 0.75; }
    }
    frei = clamp(1.0 - 9.0 * enge, 0.0, 1.0);
  }
  // Stoffe
  vec2 b = vec2(p.z - B0.x, p.y - B0.y);
  vec3 alb = vec3(0.012), f0 = vec3(0.04), glimm = vec3(0.0);
  float rau = 0.6, met = 0.0, maske = 0.0, grund = 0.02;
  if (stoff == 1) {
    // die Rueckwand des Gehaeuses neben der Platine: Blech mit zwei Durchfuehrungen fuer Kabel; zu den Ecken
    // des Gehaeuses hin faellt weniger Licht
    float loch = kasten(b.x, 0.348, 0.366, fuss) * max(kasten(b.y, 0.05, 0.13, fuss), kasten(b.y, 0.17, 0.25, fuss));
    // (schwarz lackiert: das Innere eines Rechners ist dunkel, hell sind nur Glanzlichter)
    alb = mix(vec3(0.0115, 0.0118, 0.0125), vec3(0.003), loch) * step(0.5, -n.x) + vec3(0.007) * step(-n.x, 0.5);
    alb *= 0.45 + 0.55 * smoothstep(0.0, 0.11, min(0.233 - abs(p.y), 0.243 - abs(p.z)));
    rau = 0.5;
  } else if (stoff == 2 && n.x < -0.5) {
    // die Platine: fast schwarzer Lack mit gruenem Ton und seidigem Glanz; darauf die goldenen Bahnen, kleine
    // Bauteile und die feinen weissen Linien des Bestueckungsdrucks (Umrisse, keine Schrift)
    float ton = textureLod(u_rausch, b * 6.0, 0.0).r;
    alb = vec3(0.007, 0.016, 0.012) * (0.8 + 0.4 * ton); rau = 0.4 + 0.1 * ton; f0 = vec3(0.05); maske = 1.0;
    float ub = abs(b.x - CPU.x);
    float druck = strich(abs(max(ub, abs(b.y - CPU.y)) - 0.0425), 0.00028, fuss)
                + strich(abs(max(abs(ub - 0.0843) - 0.0215, abs(b.y - 0.2075) - 0.0715)), 0.00028, fuss)
                + strich(abs(max(abs(b.x - 0.15) - 0.153, abs(b.y - 0.0335) - 0.019)), 0.00028, fuss);
    alb = mix(alb, vec3(0.2, 0.21, 0.2), 0.55 * min(druck, 1.0));
    vec4 bn = bahnen(b, fuss);
    // verdeckte Bahnen unter dem Lack: ein feines rechtwinkliges Muster, nur ein Hauch heller
    float quer = step(0.5, hash12(floor(b / 0.012)));
    float fein = strich(abs(fract(mix(b.y, b.x, quer) / 0.0012) - 0.5) * 0.0012, 0.0002, fuss);
    alb *= 1.0 + 0.5 * fein * step(0.0015, bn.w);
    // kleine Bauteile in Reihen
    vec2 bz = floor(b / vec2(0.004, 0.0028)), bf = fract(b / vec2(0.004, 0.0028));
    float teil = step(0.94, hash12(bz + 17.0)) * step(0.004, bn.w) * kasten(bf.x, 0.15, 0.85, fuss / 0.004) * kasten(bf.y, 0.2, 0.8, fuss / 0.0028);
    alb = mix(alb, mix(vec3(0.018), vec3(0.085, 0.075, 0.06), step(0.5, hash12(bz + 3.0))), teil);
    // Steckleisten fuer Karten: zwei schwarze Leisten unter der Grafikkarte
    float leiste = kasten(b.x, 0.04, 0.12, fuss) * max(strich(abs(b.y - 0.045), 0.004, fuss), strich(abs(b.y - 0.022), 0.004, fuss));
    alb = mix(alb, vec3(0.006), leiste);
    // die Bahnen: vergoldetes Kupfer
    float gold = bn.x * (1.0 - leiste);
    alb = mix(alb, vec3(0.0), gold); met = gold; f0 = mix(f0, vec3(1.0, 0.74, 0.32), gold); rau = mix(rau, 0.4, gold);
  } else if (stoff == 3) {
    // Abdeckung des Netzteils: schwarz lackiertes Blech. Zur Glasseite hin ein Ausschnitt, hinter dem das Netzteil
    // sitzt (sein Lochblech, davor ein Buendel ummantelter Leitungen), daneben eine Reihe Lueftungsschlitze; obenauf
    // die Durchfuehrung, in der die Kabel der Grafikkarte verschwinden. Ohne das waere das untere Drittel ein leerer Kasten.
    alb = vec3(0.0105, 0.0105, 0.0115); rau = 0.55;
    if (n.x < -0.5) {
      vec2 a = vec2(p.z, p.y);
      vec2 fa = abs(a - vec2(-0.108, -0.182)) - vec2(0.078, 0.024);
      float df = length(max(fa, 0.0)) + min(max(fa.x, fa.y), 0.0) - 0.006;
      float aus = 1.0 - smoothstep(-fuss, fuss, df);
      // das Netzteil liegt ein Stueck hinter dem Ausschnitt: oben faellt der Schatten der Abdeckung darauf
      vec2 w = a / vec2(0.0058, 0.005); w.x += 0.5 * mod(floor(w.y), 2.0);
      float wabe = mix(1.0 - smoothstep(0.26, 0.34, length(fract(w) - 0.5)), 0.3, clamp(fuss / 0.002 - 0.4, 0.0, 1.0));
      vec3 netzteil = mix(vec3(0.03, 0.031, 0.034), vec3(0.002), wabe) * (0.15 + 0.85 * smoothstep(0.004, 0.03, -0.152 - a.y));
      // drei Leitungen im Gewebemantel, schraeg durch den Ausschnitt
      float quer = (a.y + 0.2 - 0.22 * (a.x + 0.19)) * 0.976;
      float nr = clamp(floor(quer / 0.0105 + 0.5), 0.0, 2.0);
      float dk = abs(quer - nr * 0.0105) / 0.0045;
      float kabel = 1.0 - smoothstep(1.0 - fuss / 0.0045, 1.0 + fuss / 0.0045, dk);
      netzteil = mix(netzteil, vec3(0.02, 0.02, 0.022) * (0.25 + 0.75 * sqrt(max(1.0 - dk * dk, 0.0))), kabel);
      alb = mix(alb, netzteil, aus);
      // der Rand des Ausschnitts ist umgebogen und faengt Licht
      float rand = strich(abs(df - 0.0006), 0.0006, fuss);
      alb = mix(alb, vec3(0.05, 0.051, 0.055), 0.6 * rand);
      // Lueftungsschlitze zur Front hin
      vec2 sl = vec2(abs(mod(a.x, 0.012) - 0.006), max(abs(a.y + 0.181) - 0.02, 0.0));
      float schlitz = (1.0 - smoothstep(0.0017 - fuss, 0.0017 + fuss, length(sl))) * kasten(a.x, 0.048, 0.204, fuss);
      alb = mix(alb, vec3(0.002), schlitz * clamp(1.6 - fuss / 0.002, 0.35, 1.0));
    } else if (n.y > 0.5) {
      vec2 g = (vec2(p.z - (B0.x + 0.245), p.x + 0.05)) / vec2(0.026, 0.017);
      alb = mix(alb, vec3(0.002), 1.0 - smoothstep(0.85, 1.0, length(g)));
    }
  } else if (stoff == 4) {
    // Grafikkarte: dunkles Metall. Zur Glasseite hin die Kante ihres Gehaeuses: eine Fuge, darin ein schmaler
    // weisser Lichtstreif, und zwei schraege Abschnitte in mattem Kunststoff; obenauf die Rueckenplatte, gebuerstet
    met = 1.0; f0 = vec3(0.16, 0.165, 0.175); rau = 0.42;
    if (n.x < -0.5) {
      float fuge = strich(abs(b.y - 0.074), 0.0016, fuss) * kasten(b.x, 0.012, 0.288, fuss);
      float matt = kasten(b.x + (b.y - 0.082) * 1.1, 0.19, 0.3, fuss);
      f0 = mix(f0, vec3(0.045), matt); met = 1.0 - matt; alb = vec3(0.012); rau = mix(rau, 0.6, matt);
      f0 = mix(f0, vec3(0.02), fuge);
      glimm = vec3(1.0, 0.97, 0.92) * (0.55 * strich(abs(b.y - 0.074), 0.0006, fuss) * kasten(b.x, 0.02, 0.18, 0.004));
    } else if (n.y > 0.5) {
      float zug = textureLod(u_rausch, vec2(b.x * 1.5, (XB - p.x) * 90.0), 0.0).r;
      f0 = vec3(0.2, 0.205, 0.215) * (0.75 + 0.5 * zug); rau = 0.3 + 0.12 * zug;
    }
  } else if (stoff == 5) {
    // Speicherriegel: schwarze Kuehlbleche; in der Kante zur Glasseite ein matter weisser Lichtstreif
    // (ohne Lichtstreifen: acht weisse Balken neben dem Prozessor laese man als Kaemme aus Plastik)
    float kante = step(n.x, -0.6);
    float zug = textureLod(u_rausch, vec2(b.y * 2.0, b.x * 150.0), 0.0).r;
    met = 1.0; f0 = mix(vec3(0.06, 0.062, 0.066), vec3(0.3, 0.305, 0.32) * (0.7 + 0.6 * zug), kante); rau = mix(0.4, 0.3, kante);
  } else if (stoff == 6) {
    // Kuehlkoerper: Aluminium mit Rippen; die Blende der Anschluesse am Rand glatt und dunkel
    float rippe = smoothstep(0.2, 0.8, 0.5 + 0.5 * sin((b.x + b.y) * 2100.0));
    float blende = step(b.x, 0.031);
    met = 1.0; f0 = mix(vec3(0.22, 0.225, 0.24) * (0.5 + 0.5 * rippe), vec3(0.08, 0.082, 0.088), blende); rau = 0.36;
  } else if (stoff == 7) {
    // Deckel des Prozessors: vernickeltes Kupfer mit seidigem Schliff -- dunkel, mit einem weichen Verlauf des
    // Lichts von oben. Darauf geaetzt: ein feiner Rahmen, zwei Striche und ein Feld aus Punkten (keine Schrift).
    vec2 dl = vec2(b.x - CPU.x, b.y - CPU.y);
    float seide = textureLod(u_rausch, vec2(dl.x * 3.0, dl.y * 60.0), 0.0).g;
    met = 1.0; f0 = vec3(0.56, 0.55, 0.52) * (0.88 + 0.24 * seide); rau = 0.29 + 0.07 * seide; grund = 0.03;
    if (n.x < -0.5) {
      maske = 3.0;
      float aetz = strich(abs(max(abs(dl.x), abs(dl.y)) - 0.0234), 0.00022, fuss);
      vec2 pf = (dl - vec2(0.0095, -0.0212)) / 0.0011;
      float punkt = mix(step(0.45, hash12(floor(pf) + 3.0)), 0.55, clamp(fuss / 0.0011 - 0.5, 0.0, 1.0));
      aetz = max(aetz, punkt * step(0.0, min(pf.x, pf.y)) * step(max(pf.x, pf.y), 10.0));
      aetz = max(aetz, 0.8 * strich(abs(dl.y + 0.0125), 0.00045, fuss) * kasten(dl.x, -0.0205, 0.004, fuss));
      aetz = max(aetz, 0.8 * strich(abs(dl.y + 0.0165), 0.00045, fuss) * kasten(dl.x, -0.0205, -0.004, fuss));
      f0 *= 1.0 - 0.4 * aetz; rau += 0.2 * aetz;
    }
  } else if (stoff == 8) {
    met = 1.0; f0 = vec3(0.2, 0.2, 0.21); rau = 0.5; maske = 2.0;
  } else if (stoff == 9) {
    met = 1.0; f0 = vec3(0.86, 0.5, 0.33); rau = 0.26; grund = 0.085;
  } else if (stoff == 10) {
    // Lamellenblock: duenne Bleche hochkant, dazwischen dunkle Spalte -- von vorn sieht man nur ihre Kanten
    float lam = 0.5 + 0.5 * cos(b.x * 3900.0);
    lam = smoothstep(0.7, 0.98, lam) * min(1.0, 0.0016 / max(fuss, 1e-5) * 0.6 + 0.4);
    met = 1.0; f0 = vec3(0.85, 0.86, 0.88) * (0.03 + 0.5 * lam); rau = 0.3;
    if (n.x > -0.5) f0 = vec3(0.16, 0.165, 0.175);   // die Seiten: das aeusserste Blech, flach gesehen
  } else if (stoff == 11) {
    met = step(n.x, -0.6); f0 = mix(vec3(0.04), vec3(0.6, 0.61, 0.63), met); alb = vec3(0.016, 0.014, 0.02); rau = 0.4;
  } else if (stoff == 14) {
    // Luefter: schwarzer Rahmen, darin das Rad mit sieben geschwungenen Fluegeln und der Nabe
    alb = vec3(0.011); rau = 0.5;
    if (n.z > 0.5) {
      vec2 w = vec2(p.x + 0.012, p.y - LUEFTER_Y) / 0.06;
      float r = length(w), wi = atan(w.y, w.x) + r * 1.5;
      float rad = smoothstep(0.96, 0.92, r);
      float fluegel = smoothstep(-0.25, 0.25, sin(wi * 7.0)) * smoothstep(0.3, 0.36, r);
      float nabe = smoothstep(0.34, 0.3, r);
      alb = mix(alb, mix(vec3(0.002), vec3(0.03, 0.031, 0.034) * (0.6 + 0.6 * fract(wi * 7.0 / 6.2832)), fluegel), rad);
      alb = mix(alb, vec3(0.022), nabe);
      alb = mix(alb, vec3(0.09, 0.092, 0.1), smoothstep(0.17, 0.15, r) * smoothstep(0.1, 0.12, r));
      f0 = vec3(0.05); rau = 0.35;
    }
  } else if (stoff == 15) {
    // Kabel im Gewebemantel: matt, fast schwarz
    alb = vec3(0.01, 0.01, 0.011); rau = 0.75; f0 = vec3(0.03);
  }
  // Licht im Gehaeuse (weiss): eine Leiste oben vorn, mit weichem Schatten zu einem Punkt auf ihr, und das
  // weiche Licht, das von der Glasseite her alles ein wenig aufhellt
  const vec3 F_LEISTE = vec3(1.0, 0.95, 0.88);
  vec3 er;
  float e = strecke(p, n, LA, LB, er);
  vec3 lz = mix(LA, LB, 0.5 + 0.42 * u_probe.x) - p;
  float ll = length(lz); lz /= ll;
  float sch = 1.0;
  {
    float tt = 0.002; int st;
    for (int i = u_null; i < u_schatten; i++) {
      float h = innenKarte(p + n * 0.0006 + lz * tt, st);
      sch = min(sch, 10.0 * h / tt);
      tt += clamp(h, 0.002, 0.03);
      if (sch < 0.004 || tt > ll - 0.012) break;
    }
    sch = clamp(sch, 0.0, 1.0); sch = sch * sch * (3.0 - 2.0 * sch);
  }
  float vorn = 0.25 + 0.75 * max(-n.x, 0.0);
  vec3 R = reflect(rd, n);
  vec3 cg = naechsterAufLinie(p, R, LA, LB) - p; float rg = max(length(cg), 0.07);
  vec3 c = alb * (1.0 - met) * F_LEISTE * (0.26 * e * sch + 1.3 * vorn * frei);
  c += F_LEISTE * (0.06 / rg * sch) * min(glanz(n, v, normalize(cg), rau, f0), vec3(1.6));
  // Metall spiegelt das Innere des Gehaeuses: dunkel, nur oben vorn die Lichtleiste, breit verlaufend -- je
  // naeher der Spiegelstrahl an ihr vorbeigeht, desto heller. (Ein gleichmaessiger Grundglanz machte aus jedem
  // Metall eine graue oder beige Pappe.)
  float zurLeiste = max(dot(R, cg / max(length(cg), 1e-4)), 0.0);
  float zl2 = zurLeiste * zurLeiste, zl4 = zl2 * zl2;
  c += f0 * met * frei * (grund + 0.3 * zl4 * zl4 * zl4 * (0.3 + 0.7 * sch));
  c += glimm;
  if (!treffer) { c = vec3(0.0); maske = 0.0; }
  // durch das Glas: ein Teil geht an der Scheibe verloren (flach gesehen mehr)
  float durchGlas = 1.0 - (0.05 + 0.95 * pow(1.0 - rd.x, 5.0));
  o = vec4(c * durchGlas, maske) * u_gewicht;
}`;

  // ---- Programm 4: das stehende Bild zusammensetzen ----
  // Aus den aufgehobenen Bildern (Raumlicht, Licht des Monitors, Inneres des Rechners) und dem, was sich
  // aendert: das Bild des Schirms, die Stroeme, das Glas -- und die Leuchten der Schraenke im Hintergrund, die
  // weiter blinken wie in der Fahrt (sonst stuende hinter dem Rechner ein Foto).
  const FERTIG_FS = kopf + "#define SCHIRM_FEIN\n" + K.GLSL.rauschen + K.GLSL.farbe + MASSE + STRAHL + LICHT + GANG_A + GANG_B + SCHIRMBILD + BAHN_GLSL + `
uniform sampler2D u_raumB, u_monB, u_innenB, u_halt;
uniform vec2 u_lagerGr;       // Groesse der aufgehobenen Bilder in Bildpunkten
uniform vec4 u_innenFeld;     // der Ausschnitt daraus (x, y, Breite, Hoehe), den das Bild vom Inneren des Rechners deckt
uniform float u_nah;          // im Stand rueckt die Kamera noch ganz langsam naeher: Vergroesserung um die Bildmitte
uniform float u_durchsicht;   // wie klar das Glas ist
uniform float u_innen;        // Licht im Rechner
uniform float u_strom;        // Staerke der Stroeme
uniform float u_dichte;       // Anteil der Plaetze auf den Bahnen, an denen ein Impuls laeuft
uniform float u_lauf;         // Weg, den die Stroeme zurueckgelegt haben (Meter)
uniform float u_ankunft;      // 0..1: wie viele Impulse eben im Prozessor angekommen sind
uniform float u_sicht;        // 0 = das letzte Bild der Fahrt, 1 = das stehende Bild
out vec4 o;
// Ein aufgehobenes Bild abtasten, ohne dass es weich wird (Catmull-Rom aus fuenf Proben): die Bilder sind
// nicht immer so gross wie die Leinwand und werden beim Naeherruecken leicht vergroessert -- einfach gemittelt
// staende die Tischgruppe weicher da als die Schrift auf dem Schirm daneben.
vec4 fein(sampler2D bild, vec2 uv, vec2 gr) {
  vec2 ort = uv * gr, m = floor(ort - 0.5) + 0.5, f = ort - m;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (1.5 * f - 2.5);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (0.5 * f - 0.5);
  vec2 w12 = w1 + w2, t0 = (m - 1.0) / gr, t3 = (m + 2.0) / gr, t12 = (m + w2 / w12) / gr;
  vec4 s = texture(bild, vec2(t12.x, t0.y)) * (w12.x * w0.y) + texture(bild, vec2(t0.x, t12.y)) * (w0.x * w12.y)
         + texture(bild, t12) * (w12.x * w12.y) + texture(bild, vec2(t3.x, t12.y)) * (w3.x * w12.y)
         + texture(bild, vec2(t12.x, t3.y)) * (w12.x * w3.y);
  return max(s / (w12.x + w12.y * (w0.x + w3.x)), 0.0);
}
// Die Impulse auf der Bahn kenn an der Stelle weg: x = der Kopf (kurz, sehr hell), y = sein Schweif (beginnt
// matt und klingt ueber einen Zentimeter ab), z = der Kopf breiter gefasst (fuer den Schein um ihn herum).
// Die Koepfe stehen bei den ganzen Zahlen von x und laufen mit u_lauf zum Prozessor (wachsender Weg).
vec3 impuls(float weg, float kenn, float fuss) {
  float abstand = 0.07 + 0.05 * hash11(kenn * 3.17);
  // (zum Prozessor hin werden sie schneller: der Weg zaehlt dort weniger)
  float x = (u_lauf * (0.8 + 0.4 * hash11(kenn * 1.31)) - weg * (1.0 - 0.8 * weg)) / abstand - hash11(kenn * 7.31) * 9.0;
  float platz = floor(x);
  float s2 = 1.2e-6 + 0.25 * fuss * fuss;   // der Kopf, ueber den Bildpunkt gemittelt (sonst stuende er in Stufen auf der Bahn)
  vec3 r = vec3(0.0);
  // Kein Impuls gleicht dem anderen: jeder sitzt ein Stueck versetzt auf seinem Platz und ist heller oder
  // matter -- in gleichen Abstaenden und gleich hell laese man die Bahnen als Lichterketten.
  for (int k = u_null - 1; k <= 1; k++) {
    float pk = platz + float(k);
    if (hash12(vec2(pk, kenn)) > u_dichte) continue;
    float d = (x - pk - 0.6 * hash12(vec2(pk + 31.7, kenn))) * abstand;   // > 0: hinter dem Kopf
    float st = 0.55 + 0.9 * hash12(vec2(pk, kenn + 57.3));
    r += st * vec3(exp(-d * d / s2) * 0.0011 * inversesqrt(s2), exp(-max(d, 0.0) / 0.0075) * smoothstep(0.0, 0.0025, d), exp(-d * d / 9.0e-6));
  }
  return r;
}
void main() {
  g_zeit = u_zeit; g_strich = 1.0; g_vorweg = 0.0;
  vec2 uv = gl_FragCoord.xy / u_gr;
  vec2 uvL = 0.5 + (uv - 0.5) / u_nah;
  vec4 raumL = fein(u_raumB, uvL, u_lagerGr);
  vec3 c = raumL.rgb * u_raum + fein(u_monB, uvL, u_lagerGr).rgb * u_monLicht;
  vec2 ortI = uvL * u_lagerGr - u_innenFeld.xy;
  vec4 innen = vec4(0.0);
  if (ortI.x > 1.0 && ortI.y > 1.0 && ortI.x < u_innenFeld.z - 1.0 && ortI.y < u_innenFeld.w - 1.0) innen = fein(u_innenB, ortI / u_innenFeld.zw, u_innenFeld.zw);
  vec3 alt = texture(u_halt, uv).rgb;
  vec3 rd = normalize(vec3(gl_FragCoord.xy - 0.5 * u_gr + u_zitter * u_nah, -u_brenn * u_nah));
  float pix = u_pix / u_nah;
  // --- hinter der Tischgruppe: die Leuchten der Schrankreihe blinken weiter. Aufgehoben sind sie im Zustand
  //     der Zeit 0; dazu kommt, was sich seither geaendert hat (dieselbe Rechnung wie in der Fahrt) ---
  float hinten = 1.0 - clamp(raumL.a, 0.0, 1.0);
  if (hinten > 0.01 && u_zeit != 0.0) {
    float tw = (Z_QUER - u_auge.z) / rd.z;
    vec3 pw = u_auge + rd * tw;
    if (abs(pw.x) < RAUM_X && pw.y < SCHRANK && pw.y > 0.0) {
      vec3 v = vec3(rd.x, rd.y, -rd.z), alb, f0, leucht, kante, dl = vec3(0.0); float rau;
      float fuss = tw * max(pix, u_fern);
      for (int i = u_null; i < 2; i++) {
        g_zeit = i == 0 ? 0.0 : u_zeit;
        front(pw.xy, v, 3.0, fuss, tw, alb, rau, f0, leucht, kante);
        dl += i == 0 ? -leucht : leucht;
      }
      c = max(c + dl * (exp(-DUNST * tw) * hinten * u_raum), 0.0);
    }
  }
  // --- im Rechner: die Platine im Licht, darauf die Stroeme ---
  vec3 drin = innen.rgb * u_innen;
  float deckel = clamp(innen.a - 2.0, 0.0, 1.0), sockel = clamp(innen.a - 1.0, 0.0, 1.0) - deckel;
  float platine = clamp(innen.a, 0.0, 1.0) - sockel - deckel;
  const vec3 WARM = vec3(1.0, 0.8, 0.52);
  // der Prozessor glimmt mit jedem Impuls auf, der bei ihm ankommt: am Rand des Sockels, dort wo die Buendel
  // enden -- der Deckel selbst bleibt dunkles Metall und bekommt nur einen Hauch davon ab
  drin += WARM * (u_strom * deckel * 0.03 * u_ankunft);
  vec3 dq = u_auge - u_turm;
  vec3 ro = vec3(u_turmDreh.y * dq.x - u_turmDreh.x * dq.z, dq.y, u_turmDreh.x * dq.x + u_turmDreh.y * dq.z);
  vec3 rl = vec3(u_turmDreh.y * rd.x - u_turmDreh.x * rd.z, rd.y, u_turmDreh.x * rd.x + u_turmDreh.y * rd.z);
  if (sockel > 0.002) {
    vec3 qs = ro + rl * ((XB - 0.004 - ro.x) / max(rl.x, 1e-5));
    vec2 ds = vec2(qs.z - B0.x, qs.y - B0.y) - CPU, as = abs(ds);
    float seitlich = min(min(abs(ds.y - 0.018), abs(ds.y)), abs(ds.y + 0.018));
    float unten = min(min(abs(ds.x - 0.023), abs(ds.x)), abs(ds.x + 0.023));
    float heiss = exp(-((as.x - 0.037) * (as.x - 0.037) + seitlich * seitlich) / 3.0e-5)
                + exp(-((ds.y + 0.037) * (ds.y + 0.037) + unten * unten) / 3.0e-5);
    drin += WARM * (u_strom * sockel * (0.008 + (0.035 * smoothstep(0.029, 0.037, max(as.x, as.y)) + 0.55 * heiss) * u_ankunft));
  }
  if (platine > 0.002) {
    // (nur auf der Platine: die Suche nach der Bahn ist eine Schleife, der Rest des Bilds braucht sie nicht)
    float t = (XB - ro.x) / max(rl.x, 1e-5);
    vec3 q = ro + rl * t;
    vec2 b = vec2(q.z - B0.x, q.y - B0.y);
    float fuss = t * pix;
    vec4 bn = bahnen(b, fuss);
    // Lichtimpulse: auf der eigenen Bahn Kopf und Schweif, dazu der Schein der Koepfe auf den Nachbarbahnen --
    // ein Impuls ist heller als alles ringsum und strahlt ein paar Bahnbreiten weit auf den Lack
    float mitte = clamp(floor(g_bQuer / TEILUNG + 0.5), -g_bHalb, g_bHalb);
    vec3 licht = vec3(0.0);
    for (int j = u_null - 1; j <= 1; j++) {
      float kj = mitte + float(j);
      if (abs(kj) > g_bHalb + 0.5) continue;
      float quer = abs(g_bQuer - kj * TEILUNG);
      vec3 im = impuls(bn.y, g_bNr * 16.0 + kj + 40.0, fuss);
      float bahn = strich(quer, 0.00048, fuss);
      licht += vec3(1.0, 0.9, 0.74) * (7.0 * im.x * bahn) + vec3(1.0, 0.7, 0.36) * (0.8 * im.y * bahn)
             + WARM * (0.75 * im.z * exp(-quer * quer / 3.2e-6));
    }
    drin += licht * (u_strom * platine);
    // die Bahnen schimmern mit, um den Prozessor herum staerker
    float nah = exp(-dot(b - CPU, b - CPU) / 0.0016);
    drin += WARM * (u_strom * (0.05 * bn.x + 0.05 * nah * u_ankunft) * platine);
  }
  c += drin * u_durchsicht;
  // --- der Schirm: sein Bild, scharf aus der Leinwand (nichts steht davor) ---
  float ts = (u_mon.z - u_auge.z) / rd.z;
  vec2 m = (u_auge + rd * ts).xy - u_mon.xy;
  float fuss = ts * pix;
  float deck = kasten(m.x, -SCHIRM.x, SCHIRM.x, 0.5 * fuss) * kasten(m.y, -SCHIRM.y, SCHIRM.y, 0.5 * fuss);
  c += schirmStrahlung(m, fuss) * (deck * exp(-DUNST * ts));
  o = vec4(mix(alt, c, u_sicht), 1.0);
}`;

  const LEER_FS = kopf + "out vec4 o; void main() { o = vec4(0.0); }";
  const KOPIE_FS = kopf + "in vec2 v_uv; uniform sampler2D u_bild; out vec4 o; void main() { o = vec4(texture(u_bild, v_uv).rgb, 1.0); }";

  // ---- Programm 5: Kanten glaetten in der Fahrt ----
  // In der Fahrt faellt je Bildpunkt EIN Strahl, und das Bild ist kleiner gerechnet als die Leinwand: jede lange,
  // schraege Kante (Schrankreihen, Kabelrinnen, Tischplatte, Monitor, Rechner) stuende als Treppe da und kroeche beim Fahren.
  // Dieser Durchgang findet solche Kanten am Helligkeitssprung, misst, wie lang die Stufe nach beiden Seiten
  // ist, und mischt den Bildpunkt mit seinem Nachbarn jenseits der Kante -- so viel, wie die Kante ihn anschneidet
  // (bekannt als FXAA). Gemischt wird im gestauchten Massstab, so wie das Auge die Helligkeit nach der Filmkurve
  // sieht; kleine, sehr helle Leuchten bleiben unberuehrt und behalten ihr Licht.
  const GLATT_FS = kopf + `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_bild; uniform vec2 u_px; uniform int u_null;
const vec3 HELL = vec3(0.2126, 0.7152, 0.0722);
vec3 nimm(vec2 uv) { return textureLod(u_bild, uv, 0.0).rgb; }
float seh(vec3 c) { float h = dot(c, HELL); return sqrt(h / (1.0 + h)); }
void main() {
  vec3 m = nimm(v_uv);
  float lM = seh(m);
  float lO = seh(nimm(v_uv + vec2(0.0, u_px.y))), lU = seh(nimm(v_uv - vec2(0.0, u_px.y)));
  float lR = seh(nimm(v_uv + vec2(u_px.x, 0.0))), lL = seh(nimm(v_uv - vec2(u_px.x, 0.0)));
  float lMax = max(lM, max(max(lO, lU), max(lR, lL))), lMin = min(lM, min(min(lO, lU), min(lR, lL)));
  float spanne = lMax - lMin;
  // nichts zu tun: kein Sprung -- oder eine Leuchte (sehr hell und klein)
  if (spanne < max(0.03, 0.12 * lMax) || lMax > 0.9) { o = vec4(m, 1.0); return; }
  float lOL = seh(nimm(v_uv + vec2(-u_px.x, u_px.y))), lOR = seh(nimm(v_uv + u_px));
  float lUL = seh(nimm(v_uv - u_px)), lUR = seh(nimm(v_uv + vec2(u_px.x, -u_px.y)));
  float kW = abs(lOL + lUL - 2.0 * lL) + 2.0 * abs(lO + lU - 2.0 * lM) + abs(lOR + lUR - 2.0 * lR);
  float kS = abs(lOL + lOR - 2.0 * lO) + 2.0 * abs(lL + lR - 2.0 * lM) + abs(lUL + lUR - 2.0 * lU);
  bool waag = kW >= kS;                       // die Kante laeuft waagerecht
  float l1 = waag ? lU : lL, l2 = waag ? lO : lR;
  float g1 = l1 - lM, g2 = l2 - lM;
  bool erste = abs(g1) >= abs(g2);            // der steilere Sprung liegt nach unten (oder links)
  float mass = 0.25 * max(abs(g1), abs(g2));
  float quer = (waag ? u_px.y : u_px.x) * (erste ? -1.0 : 1.0);
  float lKante = 0.5 * ((erste ? l1 : l2) + lM);
  vec2 uv = v_uv + (waag ? vec2(0.0, 0.5 * quer) : vec2(0.5 * quer, 0.0));
  vec2 laengs = waag ? vec2(u_px.x, 0.0) : vec2(0.0, u_px.y);
  // der Kante entlang nach beiden Seiten, bis die Stufe endet (erst in einzelnen Bildpunkten, dann in groesseren Schritten)
  vec2 uv1 = uv - laengs, uv2 = uv + laengs;
  float e1 = seh(nimm(uv1)) - lKante, e2 = seh(nimm(uv2)) - lKante;
  bool da1 = abs(e1) >= mass, da2 = abs(e2) >= mass;
  for (int i = u_null; i < 9; i++) {
    if (da1 && da2) break;
    float w = i < 3 ? 1.0 : (i < 6 ? 2.0 : 4.0);
    if (!da1) { uv1 -= laengs * w; e1 = seh(nimm(uv1)) - lKante; da1 = abs(e1) >= mass; }
    if (!da2) { uv2 += laengs * w; e2 = seh(nimm(uv2)) - lKante; da2 = abs(e2) >= mass; }
  }
  float d1 = waag ? v_uv.x - uv1.x : v_uv.y - uv1.y, d2 = waag ? uv2.x - v_uv.x : uv2.y - v_uv.y;
  float anteil = 0.5 - min(d1, d2) / (d1 + d2);
  // nur wenn die Stufe an ihrem naeheren Ende wirklich auf die andere Seite wechselt
  bool passt = (((d1 < d2) ? e1 : e2) < 0.0) != (lM < lKante);
  if (!passt || anteil <= 0.0) { o = vec4(m, 1.0); return; }
  vec3 nb = nimm(v_uv + (waag ? vec2(0.0, quer) : vec2(quer, 0.0)));
  vec3 a = m / (1.0 + dot(m, HELL)), b = nb / (1.0 + dot(nb, HELL));
  vec3 c = mix(a, b, anteil);
  o = vec4(c / max(1.0 - dot(c, HELL), 0.02), 1.0);
}`;

  // Die Maserung der Tischplatte, einmal gerechnet: Nussbaum (Farbe als Wurzel abgelegt, a = Glanzwechsel)
  const HOLZ_FS = kopf + K.GLSL.rauschen + `
in vec2 v_uv; out vec4 o;
void main() {
  vec2 p = v_uv * vec2(2.0, 0.9);
  float bohle = floor(p.y / 0.225), by = fract(p.y / 0.225);
  vec2 q = vec2(p.x + bohle * 3.7, p.y + bohle * 1.3);
  float welle = fbm(vec2(q.x * 1.3, q.y * 9.0), 4);
  float ringe = sin(q.y * 58.0 + welle * 10.0 + fbm(vec2(q.x * 0.7, bohle), 3) * 7.0);
  float faser = fbm(vec2(q.x * 7.0, q.y * 260.0), 5);
  float poren = smoothstep(0.66, 0.92, rausch(vec2(q.x * 45.0, q.y * 950.0)));
  float m = clamp(0.46 + 0.3 * ringe * (0.35 + 0.65 * welle) + 0.6 * (faser - 0.5), 0.0, 1.0);
  vec3 c = mix(vec3(0.026, 0.014, 0.009), vec3(0.115, 0.066, 0.039), m);
  c *= 1.0 - 0.35 * poren;
  c *= 0.92 + 0.16 * hash11(bohle + 2.0);
  c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.004, min(by, 1.0 - by)));
  o = vec4(sqrt(c), clamp(0.5 + 0.5 * (faser - 0.5) + 0.3 * poren, 0.0, 1.0));
}`;

  // nur im Entwicklungsmodus: damit laesst sich messen, wie lange das Uebersetzen der Programme dauert
  if (K.entw) K._halleQuelle = { gang: GANG_FS, tisch: TISCH_FS, innen: INNEN_FS, fertig: FERTIG_FS, glatt: GLATT_FS };

  // ================= Ablauf im Browser =================
  let gl, parallel, lage = null;
  let aGang, aTisch, aHolz, aInnen, aFertig, aLeer, aKopie, aGlatt;   // Auftraege an den Uebersetzer
  let bestelltUm = 0;    // wann sie in Auftrag gegeben wurden (Uhr der Seite)
  let zaun = null;       // Marke hinter den Auftraegen: ist sie erreicht, hat die Grafikkarte sie abgearbeitet
  let alleDa = false;    // alle Programme sind uebersetzt
  let tRausch, tHolz, tSchirm, tHalt;
  let lager = null;      // das aufgehobene stehende Bild
  let halt = null;       // das letzte Bild der Fahrt (fuer das weiche Ueberblenden beim Halt)
  let roh = null;        // Kopie des Bilds der Fahrt, vor dem Glaetten der Kanten
  let haltDa = false;    // halt zeigt das juengste Bild der Fahrt
  let innenAuf = 0;      // Einblenden des Inneren hinter dem Glas (in der Fahrt), wenn sein Bild fertig wird
  let sicht = 0;         // 0 = Fahrbild, 1 = stehendes Bild
  let lauf = 0;          // Weg der Stroeme
  let warteUhr = 0;
  let vorlaufUhr = 0, vorlaufSchritt = 0;
  let einblenden = 1;    // 0 = die Halle war noch nicht fertig, das Bild haelt auf unscharfen Lichtern (dem Haltebild); 1 = Halle
  let stillAuf = 1;      // Einblenden des stehenden Einzelbilds (reduzierte Bewegung), wenn es warten musste

  // Ein Programm in Auftrag geben, ohne auf den Uebersetzer zu warten
  function auftrag(name, fs) {
    const mk = (art, q) => { const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); return s; };
    const a = { name, fs, prog: gl.createProgram(), vs: mk(gl.VERTEX_SHADER, K.GLSL.vollVS), f: mk(gl.FRAGMENT_SHADER, fs), u: null };
    gl.attachShader(a.prog, a.vs);
    gl.attachShader(a.prog, a.f);
    gl.linkProgram(a.prog);
    a.nimm = function () { gl.useProgram(a.prog); return a; };
    return a;
  }
  // Ist das Programm benutzbar? warten = notfalls so lange stehen, bis es fertig ist.
  // Ein Fehler im Shader wird hier gemeldet (mit der Zeile), wie es der Kern bei seinen Programmen tut.
  function fertig(a, warten) {
    if (a.u) return true;
    // Kann der Browser nicht sagen, ob er fertig ist (die Erweiterung dafuer fehlt), dann wartet jede Frage auf
    // den Uebersetzer: das Programm gilt so lange als nicht fertig, bis der Vorlauf es geholt hat (in einem
    // eigenen Schritt, nachdem der Uebersetzer Zeit hatte) -- die laufende Schleife haelt deshalb nie an
    if (!warten && (!parallel || !gl.getProgramParameter(a.prog, parallel.COMPLETION_STATUS_KHR) || (K.uebersetztNichts && !K.uebersetztNichts()))) return false;
    if (!gl.getProgramParameter(a.prog, gl.LINK_STATUS)) {
      const log = gl.getShaderInfoLog(a.f) || gl.getShaderInfoLog(a.vs) || gl.getProgramInfoLog(a.prog) || "";
      const m = /ERROR:\s*\d+:(\d+)/.exec(log), zeilen = a.fs.split("\n");
      let umfeld = "";
      if (m) { const z = parseInt(m[1], 10); for (let i = Math.max(1, z - 2); i <= Math.min(zeilen.length, z + 2); i++) umfeld += "\n" + (i === z ? ">> " : "   ") + i + ": " + zeilen[i - 1]; }
      throw new Error("Shader " + a.name + ": " + log + umfeld);
    }
    a.u = {};
    const n = gl.getProgramParameter(a.prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(a.prog, i).name.replace(/\[0\]$/, ""); a.u[name] = gl.getUniformLocation(a.prog, name); }
    gl.deleteShader(a.vs);
    gl.deleteShader(a.f);
    return true;
  }

  // Sind alle Programme uebersetzt? Hier wird nur nachgesehen, nie gewartet. (Ohne die Erweiterung zum Nachsehen:
  // erst, wenn der Vorlauf sie geholt hat.) Wichtig ist das ALLE: nach dem Ergebnis eines fertigen Programms zu
  // fragen wartet, bis die Grafikkarte auch die spaeter bestellten abgearbeitet hat -- so lange stuende die Seite.
  function alleUebersetzt() {
    if (alleDa) return true;
    alleDa = [aLeer, aKopie, aGlatt, aHolz, aGang, aFertig, aInnen, aTisch].every((a) => a.u || (!!parallel && gl.getProgramParameter(a.prog, parallel.COMPLETION_STATUS_KHR)));
    return alleDa;
  }

  function rauschTextur() {
    const z = K.zufall(7411), n = 256, d = new Uint8Array(n * n * 4);
    for (let i = 0; i < d.length; i++) d[i] = (z() * 256) | 0;
    return K.textur(null, { breite: n, hoehe: n, daten: d, wickeln: gl.REPEAT, filter: "mip" });
  }
  // Das Haltebild: die letzten unscharfen Lichter der Stadt -- wenige warme Punkte in Gold und Bernstein auf
  // Schwarz, winzig klein abgelegt. Gezeigt wird es unscharf gestellt -- der Weichzeichner des Kerns macht aus den
  // Punkten Lichtscheiben, wie aus den Lichtern der Stadt beim Schnitt. Es braucht kein eigenes Programm (kopiert
  // wird mit dem Kern) und ist darum sofort da: wer mitten in der Halle ankommt, bevor ihre Programme uebersetzt
  // sind, sieht nicht Schwarz. Es ist bewusst ruhiger und dunkler als der Film ringsum: es kann sekundenlang
  // stehen, und dann darf es nichts behaupten -- keine bunten Leuchten der Schraenke (das waere Konfetti), nur das
  // Nachglimmen des Bilds davor, aus dem die Halle dann einblendet und scharf wird.
  function haltTextur() {
    const z = K.zufall(9127);
    const b = K.B < K.H ? 80 : 160, h = Math.max(8, Math.round((b * K.H) / K.B));
    const d = new Float32Array(b * h * 4);
    for (let i = 0; i < b * h; i++) { d[i * 4] = 0.0016; d[i * 4 + 1] = 0.0012; d[i * 4 + 2] = 0.0009; d[i * 4 + 3] = 1; }
    // Natriumgelb bis warmweiss, wie die Lichter der Stadt; kein Gruen, kein Blau
    const FARBEN = [[1.0, 0.6, 0.26], [1.0, 0.68, 0.36], [1.0, 0.76, 0.5], [0.95, 0.8, 0.62]];
    // Die Lichter liegen in wenigen Haufen (Orte) mit viel Dunkel dazwischen, um die Bildmitte -- wie die Stadt,
    // die eben noch vor der Kamera lag; die Raender bleiben schwarz
    const orte = [];
    for (let i = 0; i < 5; i++) orte.push([0.22 + 0.56 * z(), 0.3 + 0.4 * z(), 0.05 + 0.08 * z()]);
    const n = Math.round(b * h * 0.0019);
    for (let i = 0; i < n; i++) {
      const o0 = orte[Math.floor(z() * orte.length)];
      const w = z() * 6.283, r = o0[2] * Math.sqrt(-2 * Math.log(1 - 0.95 * z()));
      const x = clamp(o0[0] + r * Math.cos(w) * (h / b), 0, 0.999), y = clamp(o0[1] + r * Math.sin(w), 0.04, 0.95);
      const o = (Math.floor(y * h) * b + Math.floor(x * b)) * 4;
      const f = FARBEN[Math.floor(z() * FARBEN.length)], st = 0.4 + 3 * Math.pow(z(), 3);
      d[o] += f[0] * st; d[o + 1] += f[1] * st; d[o + 2] += f[2] * st;
    }
    return K.textur(null, { breite: b, hoehe: h, daten: d, format: "rgba16f" });
  }
  // (auch dieses kleine Programm wird nebenher uebersetzt: jede Frage nach einem Uebersetzungsergebnis, die
  // nicht warten kann, haelt die Seite an, bis der Uebersetzer Zeit fuer sie hat)
  function holzTextur() {
    const klein = K.stufe === 1;
    const z = K.ziel(klein ? 512 : 1024, klein ? 256 : 512, { hdr: false, filter: "mip" });
    const p = aHolz;
    K.zeichneIn(z);
    K.mischart("aus");
    p.nimm();
    K.voll();
    gl.bindTexture(gl.TEXTURE_2D, z.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return z;
  }
  // Das Bild des Schirms holen (js/kino/schirm.js malt es auf eine Leinwand); null, wenn es keins gibt
  function schirmHolen(s) {
    const m = K.schirm;
    if (!m || !m.male || !K.bereite(m)) return null;
    const neu = m.male(s);
    const lw = m.leinwand;
    if (!lw || !lw.width) return null;
    let frisch = false;
    if (!tSchirm || tSchirm.b !== lw.width || tSchirm.h !== lw.height) {
      // Die Textur behaelt ihren Speicher; erneuert wird nur der Inhalt. (Legte man sie bei jedem neuen Bild
      // des Schirms neu an, kostete das beim Rollen durch die Formeln in jedem Bild Zeit.) Nicht als sRGB:
      // umgerechnet wird im Shader (schirmFarbe).
      if (tSchirm) gl.deleteTexture(tSchirm.tex);
      tSchirm = { tex: gl.createTexture(), b: lw.width, h: lw.height };
      gl.bindTexture(gl.TEXTURE_2D, tSchirm.tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(lw.width, lw.height))), gl.RGBA8, lw.width, lw.height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      frisch = true;
    }
    if (neu || frisch) {
      gl.bindTexture(gl.TEXTURE_2D, tSchirm.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, lw);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    return tSchirm;
  }
  // Farbe und Staerke des Lichts, das der Schirm in den Raum wirft. Der Lieferant des Bilds kann beides
  // angeben (farbe(s), licht(s)); sonst ein kuehles Grundlicht. Ein dunkles Bild beleuchtet den Tisch
  // immer noch sichtbar (wie fuer das Auge im dunklen Raum), ein helles nicht zwanzigmal so stark.
  function schirmLicht(s) {
    const m = K.schirm;
    let f = [0.42, 0.55, 1.0], l = 0.16;
    if (m && m.bereit) {
      const ff = m.farbe && m.farbe(s), ll = m.licht && m.licht(s);
      if (ff && ff.length >= 3 && isFinite(ff[0] + ff[1] + ff[2])) {
        const mx = Math.max(ff[0], ff[1], ff[2], 1e-4);
        f = [ff[0] / mx, ff[1] / mx, ff[2] / mx];
        if (typeof ll !== "number") l = 0.2126 * ff[0] + 0.7152 * ff[1] + 0.0722 * ff[2];
      }
      if (typeof ll === "number" && isFinite(ll)) l = ll;
    }
    const st = 0.9 * Math.sqrt(clamp(l, 0, 1)) + 0.04;
    return [f[0] * st, f[1] * st, f[2] * st];
  }

  // Was alle Strahl-Programme wissen muessen: Kamera, Zielbild, Aufbau
  function weltSetzen(p, a, auge, zb, zh, zeit, gier, nah) {
    const u = p.u, f = ((a.f * zb) / K.B) * (nah || 1);
    gl.uniform2f(u.u_gr, zb, zh);
    gl.uniform2f(u.u_gier, Math.cos(gier || 0), Math.sin(gier || 0));
    gl.uniform3f(u.u_auge, auge[0], auge[1], auge[2]);
    gl.uniform1f(u.u_brenn, f);
    gl.uniform1f(u.u_pix, 1 / f);
    gl.uniform1f(u.u_zeit, zeit);
    gl.uniform1i(u.u_null, 0);
    gl.uniform2fv(u.u_schirmHalb, a.schirm);
    gl.uniform3fv(u.u_mon, a.mon);
    gl.uniform3fv(u.u_turm, a.turm);
    gl.uniform3fv(u.u_tast, a.tast);
    gl.uniform1f(u.u_tastB, a.tastB);
    gl.uniform3fv(u.u_maus, a.maus);
    gl.uniform2f(u.u_turmDreh, Math.cos(a.dreh), Math.sin(a.dreh));
    gl.uniform1f(u.u_hoch, a.hoch ? 1 : 0);
    gl.uniform3fv(u.u_hAllesA, a.hAlles[0]); gl.uniform3fv(u.u_hAllesB, a.hAlles[1]);
    gl.uniform3fv(u.u_hMonA, a.hMon[0]); gl.uniform3fv(u.u_hMonB, a.hMon[1]);
    gl.uniform3fv(u.u_hTurmA, a.hTurm[0]); gl.uniform3fv(u.u_hTurmB, a.hTurm[1]);
    gl.uniform3fv(u.u_hTastA, a.hTast[0]); gl.uniform3fv(u.u_hTastB, a.hTast[1]);
    gl.uniform3fv(u.u_hMausA, a.hMaus[0]); gl.uniform3fv(u.u_hMausB, a.hMaus[1]);
    K.binde(u.u_rausch, tRausch, 0);
    if (u.u_holz) K.binde(u.u_holz, tHolz, 1);
  }
  function bahnenSetzen(p) {
    gl.uniform4fv(p.u.u_bahnA, BAHNEN.a);
    gl.uniform4fv(p.u.u_bahnD, BAHNEN.d);
    gl.uniform1i(p.u.u_bahnZahl, BAHNEN.zahl);
  }
  function schere(r) {
    if (r) { gl.enable(gl.SCISSOR_TEST); gl.scissor(r[0], r[1], r[2], r[3]); } else gl.disable(gl.SCISSOR_TEST);
  }
  function schnitt(a, b) {
    const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]);
    return [x0, y0, Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - x0), Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - y0)];
  }

  // Ein Bild der Fahrt in das Ziel z: erst der Gang, dann die Tischgruppe in ihrem Ausschnitt
  function fahrbild(z, s, a, kam, schirm, licht, zeit, rest) {
    const unscharf = Math.max(stueck(s.L, Z.UNSCHARF_VON, Z.UNSCHARF_BIS) * (1 - stueck(s.L, Z.SCHARF_VON, Z.SCHARF_BIS)), rest);
    // (kam.nah: im Stand rueckt die Kamera noch unmerklich naeher -- als Vergroesserung um die Bildmitte, wie im
    // stehenden Bild; kam.fall: das im Hochformat nach unten verschobene Bild)
    const f = ((a.f * z.b) / K.B) * kam.nah, fall = ((kam.fall * z.b) / K.B) * kam.nah;
    const feld = ausschnitt(a.hAlles, kam.pos, f, z.b, z.h, kam.gier, fall);   // wo die Tischgruppe im Bild steht
    K.zeichneIn(z);
    K.mischart("aus");
    for (const p of [aGang, aTisch]) {
      p.nimm();
      const u = p.u;
      weltSetzen(p, a, kam.pos, z.b, z.h, zeit, kam.gier, kam.nah);
      gl.uniform2f(u.u_zitter, 0, -fall);
      gl.uniform1i(u.u_schicht, 0);
      gl.uniform1f(u.u_gewicht, 1);
      gl.uniform1f(u.u_raum, licht.raum);
      gl.uniform3fv(u.u_monLicht, licht.mon);
      // Der Schnitt von den Lichtern der Stadt: zu Lichtscheiben macht die Leuchten der Weichzeichner des Kerns, mit
      // demselben Kreis, der auch die Kanten der Schraenke verwischt -- so schrumpfen Scheiben und Unschaerfe
      // gemeinsam, wenn scharf gestellt wird. Die Szene gibt nur so viel eigene Flaeche dazu, wie noetig ist, damit
      // der Weichzeichner bei grossem Kreis kein Punktmuster in die Scheibe legt (er tastet mit wenigen Proben ab);
      // bei kleinem Kreis gar keine: sonst blieben die Scheiben dick stehen, waehrend die Schraenke schon scharf waeren.
      // Heller sind die Leuchten nur, solange weit unscharf gestellt ist (sonst gingen die fernen im Kreis unter).
      const kreis = (unscharf * Math.min(s.B, s.H) * Z.UNSCHARF_WEIT) / a.f;
      gl.uniform1f(u.u_scheibe, SCHEIBE_DAZU * kreis * stueck(unscharf, 0.3, 0.8));
      gl.uniform1f(u.u_hell, 1 + HELL_UNSCHARF * unscharf * unscharf);
      gl.uniform1f(u.u_unscharf, unscharf);
      gl.uniform1f(u.u_fern, a.fern * stueck(kam.u, 0.7, 1));
      gl.uniform4f(u.u_probe, 0, 0, 0, 0);
      if (p === aTisch) {
        gl.uniform1i(u.u_schritte, K.stufe === 1 ? 44 : 72);
        gl.uniform1i(u.u_schatten, K.stufe === 1 ? 10 : 16);
        K.binde(u.u_schirm, schirm || tRausch, 2);
        gl.uniform1f(u.u_schirmDa, schirm ? 1 : 0);
        // hinter dem getoenten Glas das Innere, sobald sein Bild gerechnet ist (es blendet dann weich dazu)
        const da = !!lager && (lager.innenDa || lager.durch >= 1);
        innenAuf = da ? Math.min(1, innenAuf + (s.dt || 0.016) / 0.6) : 0;
        K.binde(u.u_innenB, da ? lager.innen : tRausch, 3);
        if (da) {
          gl.uniform4fv(u.u_innenFeld, lager.fTurm);
          gl.uniform2f(u.u_lagerGr, lager.b, lager.h);
          gl.uniform3fv(u.u_ende, a.ende);
          gl.uniform1f(u.u_brennL, (a.f * lager.b) / K.B);
          gl.uniform1f(u.u_lagerFall, lager.fall);
        }
        gl.uniform1f(u.u_innenAn, licht.innen * K.glatt(innenAuf));
        // Umrisse gegen den Gang weich: die Farbe ist schon mit der Deckung malgenommen
        gl.uniform1f(u.u_kante, 1);
        K.mischart("vorm");
        schere(feld);
      }
      K.voll();
    }
    K.mischart("aus");
    schere(null);
    // Kanten glaetten (siehe GLATT_FS), im ganzen Bild: nicht nur die Tischgruppe, auch die Oberkanten der Schraenke
    // und die Kabelrinnen laufen sonst als Treppen durch die Flucht des Gangs und kriechen beim Fahren. Das Bild
    // wird dazu in ein zweites kopiert und von dort geglaettet zurueckgezeichnet (ein guenstiger Durchgang; solange
    // weit unscharf gestellt ist, entfaellt er -- dann gibt es keine Kanten).
    if (unscharf < 0.6 && fertig(aGlatt, false)) {
      if (!roh) roh = K.ziel(z.b, z.h); else K.zielGroesse(roh, z.b, z.h);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, z.fbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, roh.fbo);
      gl.blitFramebuffer(0, 0, z.b, z.h, 0, 0, z.b, z.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      K.zeichneIn(z);
      const p = aGlatt.nimm();
      K.binde(p.u.u_bild, roh, 0);
      gl.uniform2f(p.u.u_px, 1 / roh.b, 1 / roh.h);
      gl.uniform1i(p.u.u_null, 0);
      K.voll();
    }
  }

  // ---- Das stehende Bild: in Streifen und mehreren Durchgaengen gerechnet, als laufender Mittelwert ----
  function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
  function lagerAnlegen(a) {
    // So gross wie die Leinwand, soweit der Speicher reicht (zwei Bilder ganz, das Innere des Rechners nur in
    // seinem Ausschnitt): kleiner gerechnet und gestreckt staende die Tischgruppe weicher da als die Schrift
    // auf dem Schirm -- zwei Schaerfen in einer Ebene verraten das zusammengesetzte Bild.
    const anteil = Math.min(1, Math.sqrt((K.stufe === 1 ? 0.74e6 : 1.8e6) / (K.bild.b * K.bild.h)));
    const b = Math.max(2, Math.round(K.bild.b * anteil)), h = Math.max(2, Math.round(K.bild.h * anteil));
    if (lager && lager.b === b && lager.h === h && lager.a === a) return;
    if (lager) for (const z of [lager.raum, lager.mon, lager.innen]) { gl.deleteFramebuffer(z.fbo); gl.deleteTexture(z.tex); }
    const f = (a.f * b) / K.B, fall = (a.fall * b) / K.B;
    const fTurm = ausschnitt(a.hTurm, a.ende, f, b, h, 0, fall);
    lager = {
      a, b, h, raum: K.ziel(b, h), mon: K.ziel(b, h), innen: K.ziel(Math.max(2, fTurm[2]), Math.max(2, fTurm[3])),
      durch: 0, zeile: 0, innenZeile: 0, innenDa: false, innenVor: false, warm: false,
      durchgaenge: K.kannHdr ? (K.stufe === 1 ? 6 : 10) : 1,
      streifen: K.stufe === 1 ? 40 : 30,   // schmale Streifen: keiner haelt ein Bild der Schleife lange auf
      kam: { u: 1, pos: a.ende, gier: 0 },
      fall,
      fTisch: ausschnitt(a.hAlles, a.ende, f, b, h, 0, fall),
      fTurm,
    };
  }
  // Ein Programm fuer einen Durchgang des stehenden Bilds einstellen
  function lagerSetzen(p, schicht, L, k, zit, probe) {
    p.nimm();
    const u = p.u, a = L.a;
    weltSetzen(p, a, L.kam.pos, L.b, L.h, 0);
    gl.uniform2f(u.u_zitter, zit[0], zit[1] - L.fall);
    gl.uniform1i(u.u_schicht, schicht);
    gl.uniform1f(u.u_gewicht, 1 / (k + 1));
    gl.uniform1f(u.u_raum, 1);
    gl.uniform3f(u.u_monLicht, 1, 1, 1);
    gl.uniform1f(u.u_scheibe, 0);
    gl.uniform1f(u.u_hell, 1);
    gl.uniform1f(u.u_unscharf, 0);
    gl.uniform1f(u.u_fern, a.fern);
    gl.uniform4fv(u.u_probe, probe);
    gl.uniform1i(u.u_schritte, K.stufe === 1 ? 44 : 72);
    gl.uniform1i(u.u_schatten, K.stufe === 1 ? 12 : 24);
  }
  // Ein Stueck vom Bild des Inneren im Durchgang k rechnen (der Versatz zu seinem Ausschnitt steckt im Zittern)
  function innenTeil(L, rechteck, k, zit, probe) {
    K.zeichneIn(L.innen);
    schere(rechteck);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendColor(0, 0, 0, k / (k + 1));
    gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA);   // hier ist das Alpha keine Maske, es wird mitgemittelt
    aLeer.nimm();
    K.voll();
    gl.blendFunc(gl.ONE, gl.ONE);
    lagerSetzen(aInnen, 0, L, k, zit, probe);
    gl.uniform2f(aInnen.u.u_zitter, zit[0] + L.fTurm[0], zit[1] + L.fTurm[1] - L.fall);
    bahnenSetzen(aInnen);
    gl.uniform1i(aInnen.u.u_schritte, K.stufe === 1 ? 40 : 56);
    K.voll();
  }
  // Der erste Durchgang des Inneren vorab, in wenigen breiten Streifen (sein Bild ist klein): kommt die Reise am
  // Tisch an, bevor das stehende Bild gerechnet ist, zeigt die Fahrt das Innere so nach wenigen Bildern hinter
  // dem Glas. true, wenn es da ist
  function innenVorab() {
    const L = lager;
    if (L.innenDa || L.durch >= 1) { L.innenDa = true; return true; }
    const hoehe = Math.ceil(L.innen.h / (K.stufe === 1 ? 6 : 4));
    innenTeil(L, [0, L.innenZeile, L.innen.b, Math.min(hoehe, L.innen.h - L.innenZeile)], 0, [0, 0], [0, 0, 0, 0]);
    schere(null);
    K.mischart("aus");
    L.innenZeile += hoehe;
    if (L.innenZeile >= L.innen.h) L.innenDa = L.innenVor = true;
    return L.innenDa;
  }
  // Einen Streifen des laufenden Durchgangs rechnen; true, wenn danach alles fertig ist
  function lagerStreifen() {
    const L = lager;
    if (L.durch >= L.durchgaenge) return true;
    const k = L.durch, hoehe = Math.ceil(L.h / L.streifen);
    const streifen = [0, L.zeile, L.b, Math.min(hoehe, L.h - L.zeile)];
    const zit = k === 0 ? [0, 0] : [halton(k, 2) - 0.5, halton(k, 3) - 0.5];
    const probe = k === 0 ? [0, 0, 0, 0] : [2 * halton(k, 5) - 1, 2 * halton(k, 7) - 1, 2 * halton(k, 11) - 1, 2 * halton(k, 13) - 1];
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendColor(0, 0, 0, k / (k + 1));
    const setze = (p, schicht) => lagerSetzen(p, schicht, L, k, zit, probe);
    // das Alte auf seinen Anteil am Mittelwert bringen (und dabei die Maske im Alpha leeren)
    const abschwaechen = () => { gl.blendFuncSeparate(gl.ZERO, gl.CONSTANT_ALPHA, gl.ZERO, gl.ZERO); aLeer.nimm(); K.voll(); };
    for (let schicht = 1; schicht <= 2; schicht++) {
      K.zeichneIn(schicht === 1 ? L.raum : L.mon);
      schere(streifen);
      abschwaechen();
      // die Tischgruppe: dazuzaehlen, und im Alpha merken, wo sie ist ...
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ZERO);
      setze(aTisch, schicht);
      gl.uniform1f(aTisch.u.u_innenAn, 0);
      gl.uniform1f(aTisch.u.u_kante, 0);   // hier glaetten die versetzten Durchgaenge
      gl.uniform1f(aTisch.u.u_schirmDa, 0);
      K.binde(aTisch.u.u_schirm, tRausch, 2);
      schere(schnitt(streifen, L.fTisch));
      K.voll();
      // ... der Gang nur dort, wo sie nicht ist
      gl.blendFuncSeparate(gl.ONE_MINUS_DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      setze(aGang, schicht);
      schere(streifen);
      K.voll();
    }
    // das Innere: sein Bild deckt nur den Ausschnitt des Rechners (sein erster Durchgang kann schon vorab gerechnet sein)
    const innenStreifen = schnitt([0, L.zeile - L.fTurm[1], L.innen.b, streifen[3]], [0, 0, L.innen.b, L.innen.h]);
    if (innenStreifen[3] > 0 && !(k === 0 && L.innenVor)) innenTeil(L, innenStreifen, k, zit, probe);
    schere(null);
    K.mischart("aus");
    L.zeile += hoehe;
    if (L.zeile >= L.h) { L.zeile = 0; L.durch++; }
    return L.durch >= L.durchgaenge;
  }

  // Das Zwischenbild der Halle (K.klein) auf einen Anteil der vollen Aufloesung bringen und binden.
  // Die Fahrt rechnet sparsam (Anteil des Kerns); das stehende Bild kostet je Bild fast nichts und
  // wird deshalb voll gezeigt -- nur so ist die Schrift auf dem Monitor scharf.
  function zielbild(voll) {
    const anteil = voll ? 1 : K.kleinAnteil;
    const b = Math.max(1, Math.round(K.bild.b * anteil)), h = Math.max(1, Math.round(K.bild.h * anteil));
    const neu = K.klein.b !== b || K.klein.h !== h;
    if (neu) K.zielGroesse(K.klein, b, h);
    K.zeichneIn(K.klein);
    return neu;
  }
  // Das stehende Bild in das Ziel z zeichnen (w: was sich je Bild aendert)
  function standbild(z, a, schirm, licht, zeit, w) {
    K.zeichneIn(z);
    K.mischart("aus");
    const p = aFertig.nimm(), u = p.u;
    weltSetzen(p, a, lager.kam.pos, z.b, z.h, zeit);
    gl.uniform2f(u.u_zitter, 0, (-a.fall * z.b) / K.B);
    gl.uniform1f(u.u_scheibe, 0);
    gl.uniform1f(u.u_hell, 1);
    gl.uniform1f(u.u_unscharf, 0);
    gl.uniform1f(u.u_fern, a.fern);
    gl.uniform2f(u.u_lagerGr, lager.b, lager.h);
    gl.uniform4fv(u.u_innenFeld, lager.fTurm);
    gl.uniform1f(u.u_nah, w.nah);
    gl.uniform1f(u.u_raum, licht.raum);
    gl.uniform3fv(u.u_monLicht, licht.mon);
    gl.uniform1f(u.u_durchsicht, w.durchsicht);
    gl.uniform1f(u.u_innen, w.innen);
    gl.uniform1f(u.u_strom, w.strom);
    gl.uniform1f(u.u_dichte, w.dichte);
    gl.uniform1f(u.u_lauf, lauf);
    gl.uniform1f(u.u_ankunft, w.strom > 0 ? ankunft(lauf, w.dichte) : 0);
    gl.uniform1f(u.u_sicht, w.sicht);
    bahnenSetzen(p);
    K.binde(u.u_raumB, lager.raum, 0);
    K.binde(u.u_monB, lager.mon, 1);
    K.binde(u.u_schirm, schirm || tRausch, 2);
    K.binde(u.u_innenB, lager.innen, 3);
    K.binde(u.u_halt, w.sicht < 1 && halt ? halt : lager.raum, 4);
    K.binde(u.u_rausch, tRausch, 5);
    gl.uniform1f(u.u_schirmDa, schirm ? 1 : 0);
    K.voll();
  }
  function spaeterNochmal(ms) {
    if (!warteUhr) warteUhr = setTimeout(() => { warteUhr = 0; K.neuZeichnen(); }, ms);
  }
  // Das Haltebild in K.klein zeichnen: allein (anteil 1) oder mit diesem Anteil ueber dem Bild der Halle, wenn sie
  // daraus einblendet. Beim Schnitt blendet der Ablauf von den Lichtern der Stadt darauf ueber wie sonst auf die
  // Halle selbst.
  function haltebild(anteil) {
    if (anteil >= 1) { K.kopiere(tHalt, K.klein); return; }
    K.zeichneIn(K.klein);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendColor(0, 0, 0, anteil);
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    aKopie.nimm();
    K.binde(aKopie.u.u_bild, tHalt, 0);
    K.voll();
    K.mischart("aus");
  }

  // ---- Der Vorlauf: was beim ersten Bild der Halle sonst auf einmal anfiele, vorab in kleinen Schritten ----
  // Sobald der Browser die Programme uebersetzt hat (hier wird nur gefragt, nie gewartet), geschieht nach und
  // nach, jeweils in einem eigenen kurzen Schritt: die Programme werden abgefragt, das Holz gebacken, die Fahrt
  // einmal auf einem winzigen Bild gezeichnet (das erste Zeichnen mit einem neuen Programm kostet die Karte
  // Zeit), der Schirm malt je einmal Formeln, Uebergang und Zeichen (sein erstes Bild jeder Art dauert sonst
  // bis zu einer Viertelsekunde -- genau dann, wenn das Zeichen erscheint), und die ersten Durchgaenge des
  // stehenden Bilds werden gerechnet. Kommt die Reise an, ist alles schon da.
  const SCHIRM_PROBEN = [0.872, 0.885, 0.9, 0.9305, 0.94, 0.95];
  // Kann der Browser nicht sagen, ob er fertig uebersetzt hat, bekommt er erst diese Zeit (Millisekunden); dann
  // holt der Vorlauf je Schritt EIN Programm, die kleinen zuerst. Nur dieser Schritt kann dann noch warten
  // muessen -- frueh, waehrend der Besucher noch weit vor der Halle ist, und nie in der laufenden Schleife.
  // (Das stehende Einzelbild bei reduzierter Bewegung wartet kuerzer: dort laeuft nichts, was stocken koennte.)
  const OHNE_FRAGE = 8000;
  // Manche Browser uebersetzen gleich beim Auftrag, der Reihe nach (und bieten deshalb nichts zum Nachfragen an).
  // Bei ihnen sagt die Marke hinter den Auftraegen, wann alles abgearbeitet ist; das Nachsehen haelt die Seite
  // nicht an. Laenger als eine halbe Minute wird darauf nicht gewartet.
  function zaunOffen() {
    if (!zaun) return false;
    if (performance.now() - bestelltUm < 30000 && gl.getSyncParameter(zaun, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    gl.deleteSync(zaun);
    zaun = null;
    return false;
  }
  function vorlaufStarten() {
    if (vorlaufUhr) return;
    vorlaufUhr = setTimeout(vorlauf, 200);
  }
  function vorlauf() {
    vorlaufUhr = 0;
    if (K.aus || K.verloren || !lage || gl.isContextLost()) return;
    let pause = 120;
    try {
      if (vorlaufSchritt === 0) {
        const alle = [aLeer, aKopie, aGlatt, aHolz, aGang, aFertig, aInnen, aTisch];
        const offen = alle.find((a) => !a.u);
        if (!offen) vorlaufSchritt = 1;
        else if (parallel) {
          if (alleUebersetzt()) alle.forEach((a) => fertig(a, false));
          else pause = 200;
        } else if (performance.now() - bestelltUm < (K.still ? 3000 : OHNE_FRAGE) || zaunOffen()) pause = 300;
        else { fertig(offen, true); pause = 50; }
        // das stehende Einzelbild (reduzierte Bewegung) braucht vom Vorlauf nur die Programme
        if (K.still && alle.every((a) => a.u)) { K.neuZeichnen(); return; }
      } else if (K.still) {
        return;
      } else if (vorlaufSchritt === 1) {
        if (!tHolz) tHolz = holzTextur();
        vorlaufSchritt = 2;
      } else if (vorlaufSchritt === 2) {
        const z = K.ziel(16, 16);
        fahrbild(z, K.bahn.stand(0.83, 1, K.B, K.H), lage, kamera(0.83, lage), null, { raum: 1, mon: [0.1, 0.1, 0.1], innen: 0 }, 0, 0);
        gl.deleteFramebuffer(z.fbo);
        gl.deleteTexture(z.tex);
        vorlaufSchritt = 3;
      } else if (vorlaufSchritt < 3 + SCHIRM_PROBEN.length) {
        const s0 = K.bahn.stand(SCHIRM_PROBEN[vorlaufSchritt - 3], 1, K.B, K.H);
        s0.t = 0; s0.dt = 0; s0.still = false;
        schirmHolen(s0);
        vorlaufSchritt++;
        pause = 250;
      } else {
        lagerAnlegen(lage);
        if (lager.durch >= (K.stufe === 1 ? 1 : 3)) {
          // zuletzt das stehende Bild einmal winzig zusammensetzen: das erste Zeichnen mit seinem Programm kostet
          // die Karte Zeit, die sonst im Augenblick des Ankommens anfiele. Den Rest verfeinert das stehende Bild selbst
          const z = K.ziel(16, 16);
          standbild(z, lage, null, { raum: 1, mon: [0.1, 0.1, 0.1] }, 0, { sicht: 1, nah: 1, durchsicht: 0.5, innen: 1, strom: 1, dichte: 0.5 });
          gl.deleteFramebuffer(z.fbo);
          gl.deleteTexture(z.tex);
          K.mischart("aus");
          return;
        }
        lagerStreifen();
        pause = 60;
      }
    } catch (e) {
      // (mit der Erweiterung tritt der Fehler beim Zeichnen wieder auf und wird dort gemeldet; ohne sie fragt
      // das Zeichnen nie selbst nach, also wird er hier gemeldet)
      if (!parallel && vorlaufSchritt === 0) K.melden("Szene halle", e);
      return;
    }
    K.mischart("aus");
    vorlaufUhr = setTimeout(vorlauf, pause);
  }

  K.szene({
    name: "halle",
    einrichten() {
      gl = K.gl;
      parallel = gl.getExtension("KHR_parallel_shader_compile");
      // nach einem verlorenen Kontext muss die Erweiterung neu verlangt werden, sonst laesst sich in die
      // Zwischenbilder mit hohem Helligkeitsumfang nicht mehr zeichnen
      if (K.kannHdr && !gl.getExtension("EXT_color_buffer_float")) gl.getExtension("EXT_color_buffer_half_float");
      tSchirm = null; tHolz = null; tHalt = null; lager = null; halt = null; roh = null; haltDa = false; sicht = 0; einblenden = 1; stillAuf = 1;
      bestelltUm = performance.now(); alleDa = false;
      if (vorlaufUhr) clearTimeout(vorlaufUhr);
      vorlaufUhr = 0; vorlaufSchritt = 0;
      tRausch = rauschTextur();
      // alle Programme nur in Auftrag geben (in der Reihenfolge, in der sie gebraucht werden) -- hier wird auf
      // keins gewartet, sonst stuende die Seite waehrend des Einrichtens
      aGang = auftrag("halle-gang", GANG_FS);
      aTisch = auftrag("halle-tisch", TISCH_FS);
      aHolz = auftrag("halle-holz", HOLZ_FS);
      aFertig = auftrag("halle-fertig", FERTIG_FS);
      aInnen = auftrag("halle-innen", INNEN_FS);
      aLeer = auftrag("halle-leer", LEER_FS);
      aKopie = auftrag("halle-kopie", KOPIE_FS);
      aGlatt = auftrag("halle-glatt", GLATT_FS);
      zaun = parallel ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (zaun) gl.flush();
    },
    // Wie weit die Szene ist, fuer Pruefungen von aussen: kann die Fahrt gezeichnet werden, kann das stehende
    // Bild gerechnet werden, und welcher Anteil seiner Durchgaenge ist gerechnet
    bereitschaft() {
      const da = (a) => !!a && (!!a.u || (!!parallel && !!gl.getProgramParameter(a.prog, parallel.COMPLETION_STATUS_KHR)));
      return { fahrt: da(aGang) && da(aTisch) && da(aHolz), halt: da(aInnen) && da(aFertig), lager: lager ? lager.durch / lager.durchgaenge : 0 };
    },
    groesse() {
      const a = (lage = aufbau(K.B, K.H));
      if (tHalt) gl.deleteTexture(tHalt.tex);
      tHalt = haltTextur();
      // wo der Schirm im Schlussbild steht (Mitte und Halbmesser in CSS-Bildpunkten), fuer Pruefungen von aussen
      const m = a.f / (a.ende[2] - a.mon[2]);
      this.schirmMitte = { x: K.B / 2 + (a.mon[0] - a.ende[0]) * m, y: K.H / 2 - a.fall - (a.mon[1] - a.ende[1]) * m, r: SCHIRM_DIAG * m };
      vorlaufStarten();
    },
    zeichne(s) {
      const a = lage || (lage = aufbau(s.B, s.H));
      const still = !!s.still;
      // Der Browser uebersetzt die Programme nebenher. Bis sie fertig sind, haelt das Bild auf unscharfen Lichtern
      // (dem Haltebild), danach blendet die Halle von dort ein und wird scharf -- nie ein schwarzes Bild, nie ein
      // Sprung; ebenso das stehende Einzelbild bei reduzierter Bewegung.
      // Nur wer ausserhalb der laufenden Schleife ein einzelnes Bild verlangt, bekommt es sofort: dann wird gewartet.
      const warten = !still && !K.laeuft();
      const da = warten || alleUebersetzt();
      const fahrtBereit = da && fertig(aGang, warten) && fertig(aTisch, warten) && fertig(aHolz, warten);
      const lagerBereit = fahrtBereit && fertig(aInnen, warten) && fertig(aFertig, warten) && fertig(aLeer, warten);
      if (warten) fertig(aGlatt, true);
      const unscharfVoll = Math.min(s.B, s.H) * Z.UNSCHARF_WEIT;   // so weit stellt der Ablauf beim Schnitt unscharf
      if (!fahrtBereit || (still && !lagerBereit)) {
        if (still) { stillAuf = 0; spaeterNochmal(200); } else einblenden = 0;
        K.post.unschaerfe = unscharfVoll;
        zielbild(false);
        haltebild(1);
        return;
      }
      if (!tHolz) tHolz = holzTextur();
      // kam die Reise hier an, bevor die Halle fertig war, blendet sie aus dem Haltebild ein
      if (einblenden < 1) einblenden = Math.min(1, einblenden + s.dt / 0.9);
      const rest = still ? 0 : 1 - K.glatt(einblenden);
      const kam = kamera(s.p2, a);
      const zeit = still ? 0 : s.t;
      const schirm = schirmHolen(s);
      const p2 = s.p2;
      const steht = kam.u >= 1;
      // die Kamera ist angekommen und rueckt nur noch unmerklich naeher, solange der Monitor rechnet
      const nah = still ? 1 : 1 + NAEHER * stueck(p2, Z.GLAS_VON, Z.DUNKEL_VON);
      if (steht) kam.nah = nah;
      // Das Scharfstellen nach dem Schnitt endet im Zeitplan in einem kurzen Stueck der Fahrt; die letzten Bildpunkte
      // Unschaerfe verschwaenden von einem Bild aufs naechste, die Lichtscheiben fielen zu Punkten zusammen. Wer
      // an einem Objektiv scharf stellt, bremst vor dem Ziel ab: ein kleiner Rest laeuft etwas laenger aus.
      if (!still && SCHARF_AUSLAUF > 0) {
        const spanne = Z.SCHARF_BIS - Z.SCHARF_VON;
        K.post.unschaerfe = Math.max(K.post.unschaerfe, SCHARF_AUSLAUF * unscharfVoll * stueck(s.L, Z.SCHARF_VON - 0.2 * spanne, Z.SCHARF_VON) * (1 - stueck(s.L, Z.SCHARF_VON + 0.3 * spanne, Z.SCHARF_BIS + 0.5 * spanne)));
      }
      // Lichthoefe etwas kraeftiger als im All (Leuchten und Schirm schimmern im Dunst), der Rand etwas dunkler
      // (am Tisch weniger: die grossen hellen Flaechen des Schirms sollen nicht ausstrahlen)
      K.post.bloom = misch(K.post.bloom, misch(0.7, 0.5, stueck(p2, Z.GLAS_VON - 0.006, Z.GLAS_VON + 0.004)), s.halle);
      K.post.vignette = misch(K.post.vignette, 0.36, s.halle);
      // Das Raumlicht geht zum Schluss zuerst aus, der Monitor bleibt als letztes Licht
      const licht = { raum: 1 - 0.9 * stueck(p2, Z.DUNKEL_VON - 0.009, Z.DUNKEL_VON + 0.004), mon: schirmLicht(s) };
      // das Glas wird klar, das Innere leuchtet auf -- dieselben Werte fuer das stehende Bild und fuer das Bild der
      // Fahrt (das an seiner Stelle steht, solange das stehende noch gerechnet wird: beim Wechsel aendert sich dann
      // nur die Quelle, nicht der Inhalt)
      const glas = stueck(p2, Z.GLAS_VON, Z.GLAS_BIS);
      const aus = 1 - stueck(p2, Z.DUNKEL_VON - 0.004, Z.DUNKEL_VON + 0.008);
      const durchsicht = misch(GLAS_ZU, 0.92, K.glatt(glas));
      const innenLicht = misch(INNEN_RUHE, 1, stueck(glas, 0.1, 1)) * aus * misch(licht.raum, 1, glas);
      licht.innen = durchsicht * innenLicht;
      if (lagerBereit) lagerAnlegen(a);
      // die Stroeme laufen mit der Zeit, etwas schneller, solange der Monitor rechnet
      const rechnet = stueck(p2, Z.FORMELN_VON, Z.FORMELN_VON + 0.006) * (1 - stueck(p2, Z.ZEICHEN_VON, Z.ZEICHEN_BIS));
      lauf = still ? 3.1 : lauf + s.dt * 0.1 * (1 + 0.6 * rechnet);

      if (!steht || !lagerBereit || (lager.durch < 1 && !still)) {
        // --- die Fahrt (oder: die Kamera steht schon, das stehende Bild ist aber noch nicht da) ---
        sicht = 0;
        zielbild(false);
        if (kam.u > 0.9 && !still) {
          // Die letzten Bilder der Fahrt entstehen in einem eigenen Bild und werden von dort gezeigt: beim Halt
          // liegt das Ausgangsbild fuer das weiche Ueberblenden dann schon da und muss nicht im selben
          // Augenblick noch einmal gerechnet werden (das gaebe genau beim Ankommen einen Ruck)
          if (!halt) halt = K.ziel(K.klein.b, K.klein.h); else K.zielGroesse(halt, K.klein.b, K.klein.h);
          fahrbild(halt, s, a, kam, schirm, licht, zeit, rest);
          K.kopiere(halt, K.klein);
          haltDa = true;
        } else {
          fahrbild(K.klein, s, a, kam, schirm, licht, zeit, rest);
          haltDa = false;
        }
        // Nebenher am stehenden Bild rechnen: frueh in der Fahrt kostet das Bild wenig, da ist Luft. Steht die Kamera
        // schon (die Reise kam hier an, bevor das stehende Bild da war), dann zuerst das Innere des Rechners (die
        // Fahrt zeigt es gleich hinter dem Glas) und danach mehrere Streifen je Bild: die Wartezeit soll kurz sein.
        if (lagerBereit) {
          if (steht) { if (innenVorab()) for (let i = 0; i < (K.stufe === 1 ? 2 : 3); i++) lagerStreifen(); }
          else if (kam.u < 0.75) lagerStreifen();
        }
      } else {
        // das stehende Einzelbild: je Aufruf ein Durchgang (kein Bild dauert lange), es wird in ein paar Schritten feiner
        if (still && lager.durch < lager.durchgaenge) { const n = lager.streifen; for (let i = 0; i < n; i++) lagerStreifen(); }
        if (sicht <= 0 && !still && !haltDa) {
          // (nur wenn die Reise mit einem Satz hier ankam: das Ausgangsbild fuer das Ueberblenden jetzt rechnen)
          const b = Math.max(1, Math.round(K.bild.b * K.kleinAnteil)), h = Math.max(1, Math.round(K.bild.h * K.kleinAnteil));
          if (!halt) halt = K.ziel(b, h); else K.zielGroesse(halt, b, h);
          fahrbild(halt, s, a, kam, schirm, licht, zeit, rest);
          haltDa = true;
        }
        sicht = still ? 1 : Math.min(1, sicht + s.dt / 0.4);
        const umgebaut = zielbild(true);
        standbild(K.klein, a, schirm, licht, zeit, {
          sicht, nah, durchsicht, innen: innenLicht,
          strom: stueck(p2, Z.GLAS_VON + 0.008, Z.GLAS_BIS) * aus,
          dichte: 0.3 + 0.35 * rechnet,
        });
        if (sicht >= 1 && halt) { gl.deleteFramebuffer(halt.fbo); gl.deleteTexture(halt.tex); halt = null; haltDa = false; }
        // (auch das Hilfsbild der Fahrt braucht im Stand niemand: sein Speicher wird frei, bis wieder gefahren wird)
        if (sicht >= 1 && roh) { gl.deleteFramebuffer(roh.fbo); gl.deleteTexture(roh.tex); roh = null; }
        // weiter verfeinern, bis alle Durchgaenge gerechnet sind (nicht in dem Bild, das schon das Zielbild umbaut)
        if (!still && !umgebaut) { lagerStreifen(); lagerStreifen(); }
      }
      // Musste die Halle warten, liegt das Haltebild noch anteilig darueber, und die Schaerfe kommt mit ihr zurueck
      // (auch das stehende Einzelbild bei reduzierter Bewegung blendet so ein, in ein paar Schritten)
      const darueber = still ? 1 - K.glatt(stillAuf) : rest;
      if (darueber > 0) {
        if (fertig(aKopie, true)) haltebild(darueber);
        K.post.unschaerfe = Math.max(K.post.unschaerfe, darueber * unscharfVoll);
      }
      if (still) {
        if (stillAuf < 1) stillAuf = Math.min(1, stillAuf + 0.125);
        if (stillAuf < 1 || lager.durch < Math.min(6, lager.durchgaenge)) spaeterNochmal(40);
      }
      K.zeichneIn(K.klein);
      K.mischart("aus");
    },
  });
})();
