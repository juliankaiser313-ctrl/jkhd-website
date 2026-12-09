// ---------- Kino: der Schirm ----------
// Was der Monitor im Rechenzentrum zeigt -- als Zeichenflaeche (canvas 2D), die die Szene
// "halle" als Bild auf den Schirm legt. In dieser Datei gibt es kein WebGL.
//
//   bis 0,87     der Monitor ist an und wartet: ein leeres Blatt mit Randlinie und einer
//                Skala fuer dreissig Zeilen, die Schreibmarke blinkt in der ersten Zeile
//                (solange er weit hinten im Gang steht, leuchtet sein Grund eine Blende heller
//                und die Marke steht ruhig: so liest man ihn von fern als eingeschaltet)
//   0,87-0,93    er rechnet die dreissig Formeln durch, eine je Zeile: die Feder zieht die
//                Formel von links nach rechts auf, eine Punktreihe laeuft zum Ergebnis, dessen
//                Ziffern erst laufen und sich dann von links nach rechts setzen; das Blatt rueckt mit
//   0,93-0,95    das Blatt raeumt sich nach oben, die Schreibmarke wandert zur Mitte und wird
//                zum mittleren Balken des Zeichens: es steht erst gross und allein in der Mitte,
//                dann faehrt der Blick zurueck, und JKHD, der Strich und die beiden Zeilen
//                schreiben sich daneben
//   ab 0,95      das Zeichen steht (das ist auch das Standbild bei reduzierter Bewegung):
//                die Marke aus dem Kopf der Seite, in denselben Verhaeltnissen, nur groesser
//
// Wie weit der Monitor ist, haengt allein am Scrollfortschritt p2, nie an der Zeit: zu jedem
// p2 gehoert genau ein Bild, auch mitten im Rollen sieht man ihn rechnen. Mit der Zeit blinkt
// nur die Schreibmarke.
//
// Der Satz der Formeln ist die Hauptsache: die Schriften von KaTeX (css/katex/fonts/, gleiche
// Herkunft), Variablen kursiv, Ziffern, Operatoren und Funktionsnamen aufrecht, Abstaende nach
// den Regeln von TeX, Hoch- und Tiefstellung mit den Massen von TeX, Wurzeln mit Dach, grosse
// Summen- und Integralzeichen. Die Formeln und Ergebnisse stehen Zeichen fuer Zeichen so da wie
// in js/universum.js (dort FORMELN und ERGEBNISSE; ^{...} hoch, _{...} tief; das Klammerpaar gleich
// hinter einem Wurzelzeichen wird im Satz zum Dach der Wurzel). Geschrieben wird erst, wenn die
// Schriften geladen sind (bis dahin steht das leere Blatt); bleibt eine aus, schreibt nach drei
// Sekunden die Ersatzschrift. Auf der Handy-Stufe hat das Blatt weder Zeilennummern noch Skala,
// dafuer eine groessere Schrift: der Monitor ist dort nur gut dreihundert Bildpunkte breit.
//
// Nach aussen (die Szene "halle" benutzt das):
//   K.schirm.leinwand   die Zeichenflaeche, 1600 x 1000 (auf der Handy-Stufe 1280 x 800)
//   K.schirm.male(s)    zeichnet den Stand s (s.p2, s.t, s.still) -- nur, wenn sich etwas
//                       Sichtbares geaendert hat; liefert true, wenn neu gezeichnet wurde
//   K.schirm.licht(s)   wie hell der Schirm als Lichtquelle ist, 0..1
//   K.schirm.farbe(s)   mittlere Farbe dieses Lichts, [r, g, b] linear 0..1
//   K.schirm.schmutzig  nach einem male(), das true lieferte: null = die ganze Flaeche ist neu, sonst
//                       eine Liste von Rechtecken { x, y, b, h } (Bildpunkte der Flaeche, y nach unten),
//                       ausserhalb derer sich nichts geaendert hat. So kann die Halle beim Blinken und
//                       waehrend eine Zeile sich schreibt nur diese Streifen hochladen.
// Die Textur fuer diese Flaeche ohne sRGB anlegen (K.textur(..., { srgb: false }), also RGBA8)
// und die Farbe im Shader umrechnen (srgbZuLinear): nur dann kopiert der Browser die Flaeche
// auf der Grafikkarte. Gemessen auf einer integrierten Grafikeinheit, Zeichnen und Hochladen je Bild:
// rund 1 ms mit RGBA8, rund 50 ms mit SRGB8_ALPHA8 (der Browser liest die Flaeche dann zurueck).
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.kern || K.schirm) return;
  const clamp = K.clamp, misch = K.misch, glatt = K.glatt, stueck = K.stueck;

  // Der Ordner der KaTeX-Schriften, von dieser Datei aus gesehen (die Seite kann auch in en/ liegen)
  let schriftOrdner = null;
  try { schriftOrdner = new URL("../../css/katex/fonts/", document.currentScript.src).href; } catch (e) { schriftOrdner = null; }

  // ---- Der Inhalt: dreissig Formeln und was der Monitor zu jeder ausrechnet ----
  const FORMELN = [
    "e^{iπ} + 1 = 0", "E = mc^{2}", "∇ · E = ρ / ε_{0}", "iħ ∂ψ/∂t = Ĥψ",
    "∫ e^{−x^{2}} dx = √π", "ζ(s) = Σ n^{−s}", "P(A|B) = P(B|A) P(A) / P(B)",
    "dS_{t} = μS_{t} dt + σS_{t} dW_{t}", "σ^{2} = E[(X − μ)^{2}]", "R_{μν} − ½ R g_{μν} = 8πG T_{μν}",
    "∮ F · dr = ∬ (∇ × F) · dA", "f(x) = Σ a_{n} x^{n}", "a^{2} + b^{2} = c^{2}", "lim_{n→∞} (1 + 1/n)^{n} = e",
    "H = − Σ p_{i} log p_{i}", "∂u/∂t = α ∇^{2}u",
    "φ = (1 + √5) / 2", "Σ_{k=1}^{n} k = n(n + 1) / 2", "f̂(ξ) = ∫ f(x) e^{−2πixξ} dx",
    "∂L/∂q − d/dt ∂L/∂q̇ = 0", "f(x) = e^{−x^{2}/2} / √(2π)", "e^{x} = Σ x^{n} / n!",
    "∇ × B = μ_{0}J + μ_{0}ε_{0} ∂E/∂t", "∮ f(z) dz = 2πi Σ Res", "df = f′ dX + ½ f″ σ^{2} dt",
    "det(A − λI) = 0", "x = (−b ± √(b^{2} − 4ac)) / 2a", "∇^{2}φ = 0", "S = k log W", "F = G m_{1} m_{2} / r^{2}",
  ];
  const ERGEBNISSE = [
    "0", "8.98755e16", "1.12941e11", "ψ ok", "1.772454", "1.644934", "0.618034",
    "σ = 0.1820", "0.033124", "2.0766e-43", "0", "1.000000", "25", "2.718282",
    "2.3219 bit", "u ok", "1.618034", "5050", "ok", "0", "0.398942", "2.718282",
    "ok", "6.283185i", "0.004170", "λ = 3, 1", "2, −3", "0", "1.3807e-23", "1.982e20",
  ];
  const ANZAHL = FORMELN.length;

  // ---- Das Blatt (Masse fuer 1600 x 1000; auf der kleineren Flaeche im selben Verhaeltnis) ----
  // Der Schirm ist 16:10. Soll er 16:9 werden: HOEHE 900, ERSTE 124, UNTEN 784 -- alles andere folgt.
  const BREITE = 1600, HOEHE = 1000;
  const KLEIN = 0.8;         // die Flaeche der Handy-Stufe: 1280 x 800
  const ZEILE = 100;         // Abstand der Grundlinien
  const ERSTE = 134;         // Grundlinie der ersten Zeile
  const UNTEN = 874;         // hier beginnt eine neue Zeile, sobald das Blatt mitrueckt: unter ihr bleibt gut eine Zeile Luft
  const REIHEN = (UNTEN - ERSTE) / ZEILE + 1;   // so viele Zeilen stehen dann im Bild
  // Zwei Blaetter. Das des Rechners: Zeilennummern, Randlinie, Punktreihen und rechts die Skala.
  // Das der Handy-Stufe: dort steht der Monitor nur gut 300 Bildpunkte breit im Bild, Nummern,
  // Skala und Punkte waeren Staub auf dem Glas -- ohne sie ist Platz fuer eine groessere Schrift.
  //   gr, erg, nr: Schriftgrad der Formeln, der Ergebnisse (Schreibmaschine, wirkt kleiner), der Nummern
  //   xNr: rechte Kante der Nummern, xRand: die Randlinie, xFormel: hier beginnen die Formeln,
  //   xErgebnis: rechte Kante der Ergebnisse, xSkala: die Skala (ein Strich je Formel),
  //   punkte: Abstand der Fuehrungspunkte (0 = statt ihrer eine Haarlinie)
  const BLATT = {
    2: { gr: 60, erg: 50, nr: 30, xNr: 118, xRand: 146, xFormel: 184, xErgebnis: 1478, xSkala: 1520, punkte: 16 },
    1: { gr: 68, erg: 57, nr: 0, xNr: 0, xRand: 40, xFormel: 74, xErgebnis: 1534, xSkala: 0, punkte: 0 },
  };
  let blattMass = BLATT[2];

  // ---- Der Ablauf innerhalb einer Zeile (u = 0..1: ihr Anteil am Scrollweg) ----
  const LAUF_ENDE = ANZAHL + 0.4;    // so weit zaehlt der Lauf bis FORMELN_BIS: danach steht alles einen Augenblick
  const SCHREIBEN = 0.5;             // bis hier schreibt sich die Formel
  const ANSATZ = 0.06;               // so weit links vom Zeilenanfang setzt die Feder an (in em): manche Buchstaben ragen nach links ueber
  const RUHE = 5;                    // so viel Luft bleibt zwischen dem letzten Zeichen und der ruhenden Schreibmarke
  const FUEHREN = [0.46, 0.66];      // die Punktreihe laeuft zum Ergebnis
  const ZIFFERN_AB = 0.54;           // ab hier laufen die Ziffern
  const SETZEN = [0.66, 0.96];       // sie setzen sich von links nach rechts
  const TAKTE = 40;                  // so oft je Zeile wechseln die laufenden Ziffern

  // ---- Farben (sRGB): blauschwarzer Grund, kuehles Weiss fuer die Formeln, das Weiss der Marke ----
  const F = {
    grundOben: [11, 15, 26], grundUnten: [6, 8, 14],
    rand: [150, 170, 215],     // Randlinie und Skala (mit wenig Deckkraft)
    tinte: "#e9eef7",          // die Formeln
    fest: "#f6f3ea",           // ein gesetztes Ergebnis
    laufend: "#7d889e",        // Ziffern, die noch laufen
    nummer: "#66718c",
    punkte: "#56617a",
    marke: "#f4f2ee",          // die Schreibmarke und das Zeichen
    matt: "#9d9d99",           // die Kleinbuchstaben der zweiten Zeile der Marke
    strich: "#4a4a4f",         // der Strich der Marke (die drei Toene der Marke sind die des Kopfs bei Nacht)
  };

  // ---- Schriften ----
  // Die KaTeX-Schriften bekommen eigene Namen, damit sie sich nicht mit denen einer Seite
  // beissen, die KaTeX selbst laedt. Bleibt eine aus, zeichnet an ihrer Stelle die Ersatzschrift.
  const KATEX = [
    { name: "JKHD Kino Roman", datei: "KaTeX_Main-Regular", stil: "normal" },
    { name: "JKHD Kino Kursiv", datei: "KaTeX_Math-Italic", stil: "italic" },
    { name: "JKHD Kino Gross", datei: "KaTeX_Size1-Regular", stil: "normal" },
    { name: "JKHD Kino Tasten", datei: "KaTeX_Typewriter-Regular", stil: "normal" },
  ];
  const ERSATZ = '"Cambria Math", "Times New Roman", serif';
  const MONO = '"Cascadia Code", Consolas, monospace', SANS = '"Manrope", "Segoe UI", system-ui, sans-serif';
  const FAMILIE = {
    r: '"JKHD Kino Roman", ' + ERSATZ,       // aufrecht: Ziffern, Operatoren, Funktionsnamen
    k: '"JKHD Kino Kursiv", ' + ERSATZ,      // kursiv: Variablen
    g: '"JKHD Kino Gross", ' + ERSATZ,       // grosse Operatoren, grosse Wurzel
    t: '"JKHD Kino Tasten", ' + MONO,        // Ergebnisse und Zeilennummern: die Schreibmaschine derselben Schriftfamilie
    m: MONO,                                 // die zweite Zeile der Marke, wie im Kopf der Seite
    s7: SANS, s8: SANS,                      // JKHD (Staerke 800) und die erste Zeile der Marke (700)
  };
  const VORSATZ = { k: "italic ", s7: "700 ", s8: "800 " };
  const schriftText = new Map();
  // Die Marke nimmt die Schriften, die die Seite fuer ihren Kopf festlegt (--sans und --mono in der
  // Stilvorlage): so steht auf dem Schirm dieselbe Schrift wie im Kopf, auch auf Geraeten, die die
  // Schriften von Windows nicht haben. Ohne Stilvorlage bleiben die Vorgaben oben.
  function seitenSchriften() {
    let stil = null;
    try { stil = getComputedStyle(document.documentElement); } catch (e) { return; }
    const lies = (name, vorgabe) => {
      const wert = (stil.getPropertyValue(name) || "").replace(/\s+/g, " ").trim();
      if (!wert) return vorgabe;
      // nur uebernehmen, was die Zeichenflaeche als Schriftangabe versteht (sonst behielte sie die letzte Schrift)
      messFlaeche.font = "10px serif";
      messFlaeche.font = "11px " + wert;
      return messFlaeche.font === "10px serif" ? vorgabe : wert;
    };
    FAMILIE.s7 = FAMILIE.s8 = lies("--sans", SANS);
    FAMILIE.m = lies("--mono", MONO);
    FAMILIE.t = '"JKHD Kino Tasten", ' + FAMILIE.m;
    schriftText.clear();
  }
  // CSS-Angabe fuer eine Schrift in einer Groesse (gemerkt: der Browser erkennt gleiche Texte wieder)
  function schrift(f, groesse) {
    const k = f + groesse;
    let t = schriftText.get(k);
    if (!t) {
      t = (VORSATZ[f] || "") + (Math.round(groesse * 100) / 100) + "px " + FAMILIE[f];
      schriftText.set(k, t);
    }
    return t;
  }
  let schriftStand = 0;      // zaehlt hoch, wenn eine Schrift ankommt: dann wird neu gemessen und gezeichnet
  // Die vier Formelschriften werden bestellt, sobald diese Datei geladen ist (zusammen 62 kB, gleiche
  // Herkunft): wer die Seite weit unten neu laedt, soll moeglichst nie vor einem leeren Blatt stehen.
  // Bei der Seite angemeldet wird jede erst, wenn sie da ist -- so wartet document.fonts.ready nicht
  // auf sie (darauf wartet der Vorspann mit dem Hero).
  const bestellt = [];
  let angekommen = () => { schriftStand++; };
  try {
    if (schriftOrdner && window.FontFace && document.fonts) {
      KATEX.forEach((s) => {
        const f = new FontFace(s.name, "url(" + schriftOrdner + s.datei + ".woff2) format('woff2')", { style: s.stil, weight: "400" });
        // jede Schrift meldet sich einzeln: sobald sie zeichnet, muessen auch ihre Masse gelten
        bestellt.push(f.load().then(() => { document.fonts.add(f); angekommen(); }, () => { /* dann bleibt fuer diese die Ersatzschrift */ }));
      });
    }
  } catch (e) { /* ohne Schriften-Schnittstelle zeichnet die Ersatzschrift */ }
  let geladen = false, entschieden = false;   // die Schriften der Marke sind bestellt; ueber jede Schrift ist entschieden (da oder ausgeblieben)
  function schriftenLaden() {
    if (geladen) return;
    geladen = true;
    seitenSchriften();
    // Eine Schrift ist da: neu messen und neu setzen; das naechste male() zeichnet dann neu
    const da = () => {
      schriftStand++;
      massTafel.clear();
      saetze.length = 0;
      zuege.clear();
      lockMasse = null;
      if (entschieden) vorwaermen();
    };
    angekommen = da;
    // Das Standbild (reduzierte Bewegung) zeigt die Marke, und es zeichnet sonst niemand neu,
    // wenn ihre Schrift erst spaeter ankommt
    // (K.neuZeichnen fasst mehrere solche Meldungen im selben Augenblick zu einem Bild zusammen)
    const daMarke = () => {
      da();
      if (K.neuZeichnen) K.neuZeichnen();
    };
    const warten = bestellt.slice();
    try {
      if (document.fonts && document.fonts.load) {
        // die Schrift der Marke laedt die Seite selbst; hier nur sicherstellen, dass beide Staerken da sind
        warten.push(Promise.all([KOPF.wort, KOPF.z1].map((z) => document.fonts.load(schrift(z.f, 32), z.text))).then(daMarke, () => {}));
        if (document.fonts.ready) document.fonts.ready.then(daMarke, () => {});
      }
    } catch (e) { /* dann zeichnet die Ersatzschrift */ }
    // Geschrieben und vorgearbeitet wird erst, wenn ueber jede Schrift entschieden ist (da oder
    // ausgeblieben): der erste Gebrauch der Ersatzschrift fuer Formelzeichen haelt die Seite eine
    // Viertelsekunde an (gemessen), und kurz darauf saehe man die Schrift wechseln. Bis dahin steht
    // das leere Blatt mit der Schreibmarke -- hoechstens drei Sekunden, dann schreibt die Ersatzschrift.
    // Hat jemand das leere Blatt gesehen, blendet das Geschriebene einmal weich ein (siehe male).
    const los = () => {
      if (entschieden) return;
      entschieden = true;
      schriftStand++;
      vorwaermen();
    };
    Promise.all(warten).then(los, los);
    setTimeout(los, 3000);
  }

  // Wenn der Browser Luft hat: jede Formel setzen und einmal zeichnen, die Schriftzuege der Marke
  // messen und einmal zeichnen. Der erste Gebrauch einer Schrift und jedes Zeichens kostet einige
  // Millisekunden -- die sollen nicht in dem Augenblick anfallen, in dem die Formeln oder das
  // Zeichen erscheinen. Gearbeitet wird in kurzen Stuecken (ein paar Millisekunden, dann ist der
  // Browser wieder dran): auch diese Arbeit darf kein Bild der Reise aufhalten.
  let waermtVor = false, vorgewaermt = 0;
  function vorwaermen() {
    vorgewaermt = 0;   // von vorn: mit einer neuen Schrift gelten neue Masse
    if (waermtVor) return;
    waermtVor = true;
    const teile = ["wort", "z1", "z2"], arbeit = ANZAHL + 2 * teile.length;
    const planen = () => { if (window.requestIdleCallback) window.requestIdleCallback(tun, { timeout: 2000 }); else setTimeout(tun, 200); };
    const tun = () => {
      if (!flaecheCtx) { waermtVor = false; return; }
      const ende = performance.now() + 5;
      while (vorgewaermt < arbeit && performance.now() < ende) {
        const n = vorgewaermt++;
        if (n < ANZAHL) fertigeZeile(n, STREIFEN);                // auf einen Streifen, den das Bild nicht benutzt
        else if (n < ANZAHL + teile.length) zug(KOPF[teile[n - ANZAHL]]);
        else {
          const teil = teile[n - ANZAHL - teile.length];
          messFlaeche.font = schrift(KOPF[teil].f, lockup()[teil].gr);
          messFlaeche.fillText(KOPF[teil].text, 0, 100);
        }
      }
      if (vorgewaermt < arbeit) planen(); else waermtVor = false;
    };
    planen();
  }

  // ---- Messen ----
  // Breiten und Hoehen der Zeichen einmal bei 200 px messen, dann nur noch malnehmen (in em)
  const messFlaeche = document.createElement("canvas").getContext("2d");
  const massTafel = new Map();
  function mass(f, z) {
    const k = f + z;
    let m = massTafel.get(k);
    if (!m) {
      messFlaeche.font = schrift(f, 200);
      const t = messFlaeche.measureText(z);
      m = {
        b: t.width / 200,
        h: (t.actualBoundingBoxAscent !== undefined ? t.actualBoundingBoxAscent : 140) / 200,
        t: Math.max(0, (t.actualBoundingBoxDescent !== undefined ? t.actualBoundingBoxDescent : 0) / 200),
        r: (t.actualBoundingBoxRight !== undefined ? t.actualBoundingBoxRight : t.width) / 200,   // so weit reicht seine Farbe nach rechts
      };
      massTafel.set(k, m);
    }
    return m;
  }

  // ---- Formelsatz ----
  // Masse von TeX (Computer Modern), in em der jeweiligen Schriftgroesse; wo drei Werte stehen:
  // fuer Text, Hoch-/Tiefstellung, Stellung in der Stellung
  const TEX = {
    xh: 0.431,                                      // Hoehe des kleinen x
    achse: 0.25,                                    // die Achse, auf der Bruchstriche und Operatoren sitzen
    strich: 0.04,                                   // Dicke von Bruchstrich und Wurzeldach
    hoch: [0.363, 0.431, 0.404],                    // so weit rueckt eine Hochstellung hinauf
    hochEng: [0.289, 0.286, 0.294],                 // ... unter einem Dach und in Tiefstellungen
    hochAb: [0.386, 0.353, 0.494],                  // ... gemessen von der Oberkante eines Kastens
    tief: [0.15, 0.143, 0.2],                       // so weit rueckt eine Tiefstellung hinab
    tiefMit: [0.247, 0.286, 0.4],                   // ... wenn darueber eine Hochstellung steht
    tiefAb: [0.05, 0.071, 0.1],                     // ... gemessen von der Unterkante eines Kastens
    zaehler: 0.394, nenner: 0.345,                  // der kleine Bruch
    raum: [0, 3 / 18, 4 / 18, 5 / 18],              // kein, duenner, mittlerer, dicker Abstand
    nachStellung: 0.05,
  };
  const GRAD = [1, 0.7, 0.5];
  // Kursiv-Ausgleich (so weit ragt der Buchstabe oben rechts ueber seine Breite) und Versatz
  // eines Akzents -- aus den Masstafeln der Schrift, fuer die Buchstaben, die vorkommen
  // (die griechischen: sigma, pi, psi, ny, zeta, xi, alpha; dann die drei Integrale)
  const KURSIV = {
    f: 0.108, F: 0.139, P: 0.139, T: 0.139, W: 0.139, H: 0.081, I: 0.078, X: 0.078, J: 0.096, E: 0.058, S: 0.058, B: 0.05,
    R: 0.008, k: 0.031, r: 0.028, g: 0.036, q: 0.036, z: 0.044,
    "\u03c3": 0.036, "\u03c0": 0.036, "\u03c8": 0.036, "\u03bd": 0.064, "\u03b6": 0.074, "\u03be": 0.046, "\u03b1": 0.004,
    "\u222b": 0.194, "\u222e": 0.194, "\u222c": 0.194,
  };
  const AKZENT_VERSATZ = { H: 0.056, f: 0.167, q: 0.083 };
  // Hoehe und Tiefe der grossen Zeichen (Summe, die drei Integrale); sie sitzen um die Achse
  const GROSS = { "\u2211": [0.75, 0.25], "\u222b": [0.805, 0.306], "\u222e": [0.805, 0.306], "\u222c": [0.805, 0.306] };
  // Die Wurzelzeichen der Schrift: Oberkante, Unterkante (das Dach schliesst an der Oberkante an)
  const WURZEL = "\u221a", WURZELN = [{ f: "r", h: 0.8, t: 0.2 }, { f: "g", h: 0.85, t: 0.35 }];
  // Abstand zwischen zwei Gliedern nach ihrer Art (wie TeX): O gewoehnlich, P Operator (Summe, lim),
  // B Rechenzeichen, R Beziehung (=), A Klammer auf, Z Klammer zu, I Bruch.
  // 1 duenn, 2 mittel, 3 dick; negativ = nur im Text, nicht in Hoch- und Tiefstellungen
  const LUFT = {
    O: { O: 0, P: 1, B: -2, R: -3, A: 0, Z: 0, I: -1 },
    P: { O: 1, P: 1, B: 0, R: -3, A: 0, Z: 0, I: -1 },
    B: { O: -2, P: -2, B: 0, R: 0, A: -2, Z: 0, I: -2 },
    R: { O: -3, P: -3, B: 0, R: 0, A: -3, Z: 0, I: -3 },
    A: { O: 0, P: 0, B: 0, R: 0, A: 0, Z: 0, I: 0 },
    Z: { O: 0, P: 1, B: -2, R: -3, A: 0, Z: 0, I: -1 },
    I: { O: -1, P: 1, B: -2, R: -3, A: -1, Z: 0, I: -1 },
  };
  const WORTE = /^(lim|log|det|Res)(?![A-Za-z])/;   // Funktionsnamen stehen aufrecht
  const BUCHSTABE = /[A-Za-z\u03b1-\u03c9]/;         // lateinisch und klein griechisch: Variablen
  const MINUS = "\u2212";

  // Den Text einer Formel in Glieder zerlegen. Ein Glied: { art, kl, ..., hoch, tief, leer }
  //   art "z" ein Zeichen (z, Schrift f), "w" ein Funktionsname, "wurzel", "bruch"
  //   leer: im Text stand davor ein Leerzeichen (wird zum duennen Abstand, wo TeX keinen setzt)
  function lesen(text) {
    const t = text.normalize ? text.normalize("NFD") : text;   // Buchstabe und Akzent getrennt
    let i = 0;
    function gruppe(zu) {
      const glieder = [];
      let leer = false;
      while (i < t.length) {
        const c = t[i];
        if (c === zu) { i++; break; }
        if (c === " ") { leer = true; i++; continue; }
        const letztes = glieder[glieder.length - 1];
        if ((c === "^" || c === "_") && t[i + 1] === "{") {
          i += 2;
          const inhalt = gruppe("}");
          if (letztes) letztes[c === "^" ? "hoch" : "tief"] = inhalt;
          continue;
        }
        if (c === "\u2032" || c === "\u2033") {   // Ableitungsstriche (einer, zwei) stehen hoch am Buchstaben
          i++;
          if (letztes) {
            if (!letztes.hoch) letztes.hoch = [];
            for (let n = c === "\u2033" ? 2 : 1; n > 0; n--) letztes.hoch.push({ art: "z", z: "\u2032", f: "r", kl: "O" });
          }
          continue;
        }
        const glied = eins();
        glied.leer = leer;
        leer = false;
        glieder.push(glied);
      }
      return glieder;
    }
    function eins() {
      const wort = WORTE.exec(t.slice(i));
      if (wort && !BUCHSTABE.test(t[i - 1] || "")) { i += wort[1].length; return { art: "w", t: wort[1], kl: "P" }; }
      const c = t[i++];
      if (c === WURZEL) {   // ueber dem naechsten Zeichen oder der ganzen Klammer
        if (t[i] !== "(") return { art: "wurzel", inhalt: [eins()], kl: "O" };
        let tiefe = 0, j = i;
        do { if (t[j] === "(") tiefe++; else if (t[j] === ")") tiefe--; j++; } while (j < t.length && tiefe > 0);
        // Das Klammerpaar sagt in der Textzeile nur, wie weit die Wurzel reicht -- wie die geschweiften
        // Klammern einer Hochstellung. Im Satz sagt das das Dach; beides zusammen waere doppelt, und die
        // Klammern verlangten das grosse, schwere Wurzelzeichen. (Sollen die Klammern sichtbar bleiben, t.slice(i, j) lesen.)
        const innen = lesen(t.slice(i + 1, j - 1));
        i = j;
        return { art: "wurzel", inhalt: innen, kl: "O" };
      }
      if (c === "\u00bd") return { art: "bruch", oben: "1", unten: "2", kl: "I" };          // ein halb
      if (c === "\u03a3") return { art: "z", z: "\u2211", f: "g", kl: "P" };                // das Summenzeichen, nicht der Buchstabe Sigma
      if (c === "\u222b" || c === "\u222e" || c === "\u222c") return { art: "z", z: c, f: "g", kl: "P" };   // Integral, Ringintegral, Doppelintegral
      if (c === "+" || c === MINUS || c === "\u00b1" || c === "\u00d7") return { art: "z", z: c, f: "r", kl: "B" };   // plus, minus, plusminus, mal
      if (c === "\u00b7") return { art: "z", z: "\u22c5", f: "r", kl: "B" };                // der Malpunkt der Formelschrift
      if (c === "=" || c === "\u2192") return { art: "z", z: c, f: "r", kl: "R" };          // gleich, Pfeil
      if (c === "|") return { art: "z", z: "\u2223", f: "r", kl: "R" };                     // "gegeben": mit Luft
      if (c === "(" || c === "[") return { art: "z", z: c, f: "r", kl: "A" };
      if (c === ")" || c === "]" || c === "!") return { art: "z", z: c, f: "r", kl: "Z" };
      if (c === "\u0127") return { art: "z", z: "\u210f", f: "r", kl: "O" };                // h quer, wie es die Formelschrift traegt
      if (BUCHSTABE.test(c)) {
        const glied = { art: "z", z: c, f: "k", kl: "O" };
        if (t[i] === "\u0302") { glied.akzent = "\u02c6"; i++; }        // Dach
        else if (t[i] === "\u0307") { glied.akzent = "\u02d9"; i++; }   // Punkt
        return glied;
      }
      return { art: "z", z: c, f: "r", kl: "O" };   // Ziffern, Schraegstrich, Nabla, das runde d, Unendlich
    }
    return gruppe(null);
  }

  // Ein Rechenzeichen ohne linken oder rechten Nachbarn ist ein Vorzeichen: es steht ohne Abstand
  function vorzeichen(glieder) {
    for (let n = 0; n < glieder.length; n++) {
      const a = glieder[n];
      if (a.kl !== "B") continue;
      const vor = n > 0 ? glieder[n - 1].kl : "", nach = n < glieder.length - 1 ? glieder[n + 1].kl : "";
      if (!vor || "BPRA".indexOf(vor) >= 0 || !nach || "RZ".indexOf(nach) >= 0) a.kl = "O";
    }
  }
  function luft(vor, kl, stufe, leer) {
    const n = LUFT[vor][kl];
    const wert = stufe > 0 ? Math.max(0, n) : Math.abs(n);
    return TEX.raum[stufe === 0 && leer ? Math.max(1, wert) : wert];
  }
  function schiebe(teile, dx, dy, nach) {
    for (const q of teile) { const r = Object.assign({}, q); r.x += dx; r.y += dy; nach.push(r); }
  }

  // Der Kern eines Glieds als Kasten: { b Breite, h Hoehe, t Tiefe, kk Kursiv-Ausgleich, einzeln, teile }
  // Alle Masse in em der Grundschrift; teile: { art "z" Zeichen | "l" Linie, x, y (nach unten), b, ... }
  function kern(a, stufe) {
    const gr = GRAD[stufe];
    if (a.art === "w") {
      // Funktionsname: Buchstabe fuer Buchstabe an die Stelle, an die ihn die Schrift im Wort setzt
      const teile = [];
      let h = 0;
      for (let n = 0; n < a.t.length; n++) {
        const davor = n ? mass("r", a.t.slice(0, n)).b : 0, m = mass("r", a.t[n]);
        teile.push({ art: "z", z: a.t[n], f: "r", gr, x: davor * gr, y: 0, b: m.b * gr });
        h = Math.max(h, m.h);
      }
      return { b: mass("r", a.t).b * gr, h: h * gr, t: 0, kk: 0, einzeln: false, teile };
    }
    if (a.art === "bruch") {
      // kleiner Bruch mit waagerechtem Strich: Zaehler und Nenner eine Stufe kleiner
      const kl = GRAD[Math.min(2, stufe + 1)];
      const mo = mass("r", a.oben), mu = mass("r", a.unten);
      const w = Math.max(mo.b, mu.b) * kl, rand = 0.12 * gr;
      const teile = [
        { art: "l", x: rand, y: -(TEX.achse + TEX.strich / 2) * gr, b: w, h: TEX.strich * gr },
        { art: "z", z: a.oben, f: "r", gr: kl, x: rand + (w - mo.b * kl) / 2, y: -TEX.zaehler * gr, b: mo.b * kl },
        { art: "z", z: a.unten, f: "r", gr: kl, x: rand + (w - mu.b * kl) / 2, y: TEX.nenner * gr, b: mu.b * kl },
      ];
      return { b: w + 2 * rand, h: TEX.zaehler * gr + mo.h * kl, t: TEX.nenner * gr + mu.t * kl, kk: 0, einzeln: false, teile };
    }
    if (a.art === "wurzel") {
      // Wie TeX: das Zeichen so gross, dass der Inhalt mit etwas Luft darunter passt; was es
      // groesser ist als noetig, wird zur Haelfte Luft unter dem Dach
      const innen = setze(a.inhalt, stufe, true);
      const dicke = TEX.strich * gr;
      let abstand = dicke * 1.25;
      const noetig = innen.h + innen.t + abstand + dicke;
      const w = noetig <= (WURZELN[0].h + WURZELN[0].t) * gr ? WURZELN[0] : WURZELN[1];
      const unterDach = (w.h + w.t) * gr - dicke;
      if (unterDach > innen.h + innen.t + abstand) abstand = (abstand + unterDach - innen.h - innen.t) / 2;
      const oben = innen.h + abstand + dicke;       // Oberkante des Dachs ueber der Grundlinie
      const breite = mass(w.f, WURZEL).b * gr;
      const teile = [
        { art: "z", z: WURZEL, f: w.f, gr, x: 0, y: -(oben - w.h * gr), b: breite, dach: w.h * gr },
        { art: "l", x: breite - 0.02 * gr, y: -oben, b: innen.b + 0.02 * gr, h: dicke, dach: true },
      ];
      schiebe(innen.teile, breite, 0, teile);
      return { b: breite + innen.b, h: oben, t: Math.max(innen.t, (w.h + w.t) * gr - oben), kk: 0, einzeln: false, teile };
    }
    // ein einzelnes Zeichen
    const m = mass(a.f, a.z), gross = a.f === "g" && GROSS[a.z];
    const teile = [{ art: "z", z: a.z, f: a.f, gr, x: 0, y: 0, b: m.b * gr }];
    let h = (gross ? gross[0] : m.h) * gr;
    if (a.akzent) {
      // der Akzent sitzt fuer ein kleines x richtig; ueber hoeheren Buchstaben rueckt er um den Unterschied hinauf
      const ma = mass("r", a.akzent), hub = Math.max(0, m.h - TEX.xh - 0.01);
      teile.push({ art: "z", z: a.akzent, f: "r", gr, x: ((m.b - ma.b) / 2 + (AKZENT_VERSATZ[a.z] || 0)) * gr, y: -hub * gr, b: ma.b * gr, akzent: true });
      h = (ma.h + hub) * gr;
    }
    return { b: m.b * gr, h, t: (gross ? gross[1] : m.t) * gr, kk: (a.f === "r" ? 0 : KURSIV[a.z] || 0) * gr, einzeln: !gross, teile };
  }

  // Eine Folge von Gliedern setzen: Abstaende, Hoch- und Tiefstellung.
  // stufe 0 Text, 1 Stellung, 2 Stellung in der Stellung; eng: unter einem Dach oder in einer Tiefstellung
  function setze(glieder, stufe, eng) {
    vorzeichen(glieder);
    const gr = GRAD[stufe], teile = [];
    let x = 0, h = 0, t = 0, vor = "";
    for (const a of glieder) {
      if (vor) x += luft(vor, a.kl, stufe, a.leer) * gr;
      const k = kern(a, stufe);
      schiebe(k.teile, x, 0, teile);
      h = Math.max(h, k.h);
      t = Math.max(t, k.t);
      let breite = k.b + k.kk;
      if (a.hoch || a.tief) {
        const st = Math.min(2, stufe + 1), sgr = GRAD[st], xh = TEX.xh * gr;
        const ho = a.hoch ? setze(a.hoch, st, eng) : null, ti = a.tief ? setze(a.tief, st, true) : null;
        // u: so weit rueckt die Hochstellung hinauf, v: so weit die Tiefstellung hinab (Regeln von TeX)
        let u = k.einzeln ? 0 : k.h - TEX.hochAb[st] * sgr, v = k.einzeln ? 0 : k.t + TEX.tiefAb[st] * sgr;
        if (ho) u = Math.max(u, (eng ? TEX.hochEng : TEX.hoch)[stufe] * gr, ho.t + xh / 4);
        if (ti && !ho) v = Math.max(v, TEX.tief[stufe] * gr, ti.h - 0.8 * xh);
        if (ti && ho) {
          v = Math.max(v, TEX.tiefMit[stufe] * gr);
          const zwischen = (u - ho.t) - (ti.h - v), soll = 4 * TEX.strich * gr;
          if (zwischen < soll) {
            v += soll - zwischen;
            const zuTief = 0.8 * xh - (u - ho.t);
            if (zuTief > 0) { u += zuTief; v -= zuTief; }
          }
        }
        let stellung = 0;
        // die Tiefstellung schmiegt sich an den Buchstaben, die Hochstellung haelt seinen Ueberhang frei
        if (ti) { schiebe(ti.teile, x + k.b, v, teile); stellung = ti.b; t = Math.max(t, v + ti.t); }
        if (ho) { schiebe(ho.teile, x + k.b + k.kk, -u, teile); stellung = Math.max(stellung, k.kk + ho.b); h = Math.max(h, u + ho.h); }
        breite = k.b + stellung + TEX.nachStellung * gr;
      }
      x += breite;
      vor = a.kl;
    }
    return { b: x, h, t, teile };
  }

  // Eine ganze Formel: gesetzt, die Teile von links nach rechts geordnet (so ueberstreicht sie die Feder)
  const saetze = [];
  function satz(nr) {
    let s = saetze[nr];
    if (!s) {
      s = setze(lesen(FORMELN[nr]), 0, false);
      s.teile.forEach((q, n) => { q.nr = n; });
      s.teile.sort((a, b) => (a.x - b.x) || (a.nr - b.nr));
      // wo rechts die Farbe endet (ein kursiver Buchstabe ragt ueber seine Breite hinaus): dahinter haelt die Feder
      s.ende = s.teile.reduce((e, q) => Math.max(e, q.x + (q.art === "z" ? Math.max(q.b, mass(q.f, q.z).r * q.gr) : q.b)), s.b);
      saetze[nr] = s;
    }
    return s;
  }

  // ---- Die Flaeche ----
  const leinwand = document.createElement("canvas");
  leinwand.width = BREITE;
  leinwand.height = HOEHE;
  let ctx = null;                         // worauf gerade gezeichnet wird (die Flaeche oder ein Streifen)
  let flaecheCtx = null;
  let B = 0, H = 0, g = 1;                // Groesse der Flaeche; g: Bildpunkte je Mass-Einheit
  let grund = null, grundStand = 0;       // der Grund des Schirms, einmal gerechnet; grundStand zaehlt seine Baender
  let randVerlauf = null;                 // der Verlauf der Randlinie, je Groesse der Flaeche einmal angelegt
  // Der Stand, der gerade gilt (ein Objekt, je Bild neu gefuellt), und der, der auf der Flaeche steht
  const ST = { lauf: 0, z: 0, blink: 1, fern: 0 };
  const GEMALT = { lauf: -1, z: -1, blink: -1, fern: -1, ein: -1, schrift: -1, grund: -1 };
  function flaeche() {
    const klein = K.stufe === 1, anteil = klein ? KLEIN : 1, b = Math.round(BREITE * anteil), h = Math.round(HOEHE * anteil);
    if (leinwand.width !== b || leinwand.height !== h) { leinwand.width = b; leinwand.height = h; }
    flaecheCtx = leinwand.getContext("2d");
    if (!flaecheCtx) return;
    if (!grund || B !== b) grund = grundBauen(b, h);
    B = b; H = h; g = b / BREITE;
    blattMass = BLATT[klein ? 1 : 2];
    lockMasse = null;
    randVerlauf = null;
    GEMALT.lauf = -1;   // das naechste male() zeichnet sicher neu
  }
  // Der Grund: blauschwarz, nach unten und zu den Ecken eine Spur dunkler. Der Verlauf hat nur
  // wenige Helligkeitsstufen; damit er auf dem leuchtenden Schirm keine Streifen zeigt, ist jeder
  // Bildpunkt zufaellig auf- oder abgerundet (feste Saat: jedes Mal dasselbe Bild).
  // Gerechnet wird er in Baendern von 125 Zeilen, je Band wenige Millisekunden, zwischen den Bildern
  // der Reise (1,6 Millionen Bildpunkte am Stueck hielten ein Bild auf). Bis ein Band gerechnet ist,
  // steht dort derselbe Verlauf ohne Streuung und ohne den Abfall zu den Raendern.
  const BAND = 125;
  function grundBauen(b, h) {
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    const k = c.getContext("2d"), o = F.grundOben, u = F.grundUnten;
    const verlauf = k.createLinearGradient(0, 0, 0, h);
    verlauf.addColorStop(0, "rgb(" + o + ")");
    verlauf.addColorStop(1, "rgb(" + u + ")");
    k.fillStyle = verlauf;
    k.fillRect(0, 0, b, h);
    // Die Streuung als Kachel von 256 x 256 Werten (einmal gewuerfelt), der Abfall zu den Seiten je
    // Spalte einmal, und je Bildpunkt ein einziger Schreibvorgang (vier Bytes als eine Zahl; ihre
    // Reihenfolge haengt vom Rechner ab)
    const zufall = K.zufall(1600), streu = new Float32Array(65536), seite = new Float32Array(b);
    for (let i = 0; i < 65536; i++) streu[i] = zufall();
    for (let x = 0; x < b; x++) { const dx = (x / (b - 1)) * 2 - 1; seite[x] = 0.09 * dx * dx; }
    const bild = k.createImageData(b, BAND), ziel = new Uint32Array(bild.data.buffer);
    const kleinVorn = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
    let von = 0;
    const band = () => {
      if (grund !== c) return;   // inzwischen gilt ein anderer Grund (andere Groesse der Flaeche)
      const bis = Math.min(h, von + BAND);
      for (let y = von, i = 0; y < bis; y++) {
        const v = y / (h - 1), dy = v * 2 - 1, hoehe = 1 - 0.09 * dy * dy, reihe = (y & 255) << 8;
        const r0 = misch(o[0], u[0], v), g0 = misch(o[1], u[1], v), b0 = misch(o[2], u[2], v);
        for (let x = 0; x < b; x++, i++) {
          // Wert plus Streuung von 0 bis 1, abgeschnitten: im Mittel genau der Wert
          const f = hoehe - seite[x], z = streu[reihe | (x & 255)];
          const rr = (r0 * f + z) | 0, gg = (g0 * f + z) | 0, bb = (b0 * f + z) | 0;
          ziel[i] = kleinVorn ? (0xff000000 | (bb << 16) | (gg << 8) | rr) : ((rr << 24) | (gg << 16) | (bb << 8) | 0xff);
        }
      }
      k.putImageData(bild, 0, von, 0, 0, b, bis - von);
      von = bis;
      grundStand++;              // das naechste male() zeichnet mit dem neuen Band
      if (von < h) setTimeout(band, 0);
      // das Standbild (reduzierte Bewegung) zeichnet sonst niemand neu, wenn der Grund fertig ist
      else if (K.neuZeichnen) K.neuZeichnen();
    };
    setTimeout(band, 0);
    return c;
  }
  const px = (v) => Math.round(v * g);   // Mass -> ganze Bildpunkte

  // ---- Zeichnen: Formel ----
  let gesetzteSchrift = "";
  function nimmSchrift(f, groesse) {
    const t = schrift(f, groesse);
    if (t !== gesetzteSchrift) { ctx.font = t; gesetzteSchrift = t; }
  }
  // Zeichnet die Formel `s` mit der Grundlinie (x0, y0), Schriftgrad gr (Bildpunkte), Deckkraft alpha.
  // bis: nur, was links dieser Stelle liegt (ganze Bildpunkte ab x0; undefined = alles). So schreibt
  // sich die Formel: die Feder zieht gleichmaessig nach rechts, und was hinter ihr liegt, steht voll
  // da. Die Schreibmarke an der Feder steht damit immer rechts von aller Farbe und nie in einem
  // halb erschienenen Zeichen (ein Strich quer durch ein blasses Minus liest sich als Plus).
  function formelMalen(s, x0, y0, gr, alpha, bis) {
    const teilweise = bis !== undefined;
    if (teilweise) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y0 - 2 * gr, x0 + bis, 3 * gr);
      ctx.clip();
    }
    ctx.globalAlpha = alpha;
    for (const q of s.teile) {
      // (geordnet nach x: was eine Viertelbreite rechts der Feder beginnt, liegt samt Ueberhang noch im Dunkeln)
      if (teilweise && (q.x - 0.25) * gr > bis) break;
      if (q.art === "l") {
        // Linien (Wurzeldach, Bruchstrich) auf ganze Bildpunkte
        ctx.fillRect(x0 + q.x * gr, y0 + Math.round(q.y * gr), q.b * gr, Math.max(1, Math.round(q.h * gr)));
      } else {
        nimmSchrift(q.f, gr * q.gr);
        // Grundlinie auf ganze Bildpunkte; das Wurzelzeichen so, dass seine Oberkante mit dem Dach abschliesst
        const y = q.dach ? y0 + Math.round((q.y - q.dach) * gr) + q.dach * gr : y0 + Math.round(q.y * gr);
        ctx.fillText(q.z, x0 + q.x * gr, y);
      }
    }
    if (teilweise) { ctx.restore(); gesetzteSchrift = ""; }   // (die Flaeche hat mit dem Ausschnitt auch ihre Schrift zurueckgesetzt)
    ctx.globalAlpha = 1;
  }

  // ---- Zeichnen: Ergebnis ----
  // Je Ergebnis seine Zeichen: Ziffern laufen, bis sie sich setzen; was zum Zahlbild gehoert
  // (Komma, Exponent, Vorzeichen vor einer Ziffer), steht schon, waehrend sie laufen; Woerter
  // und Buchstaben (ok, bit, das Formelzeichen davor) erscheinen erst mit dem Setzen
  const ergebnisse = ERGEBNISSE.map((text) => {
    const z = Array.from(text), ziffer = (c) => c !== undefined && c >= "0" && c <= "9";
    const zeichen = z.map((c, n) => {
      const zahlbild = (c === "." || c === "e" || c === ",") ? ziffer(z[n - 1]) && (ziffer(z[n + 1]) || ziffer(z[n + 2]) || ziffer(z[n + 3]))
        : (c === "-" || c === MINUS) ? ziffer(z[n + 1]) : false;
      // ein Formelzeichen (griechisch, oder ein einzelner Buchstabe fuer sich: u, die imaginaere Einheit) steht kursiv wie in der Formel
      const allein = /[a-z]/.test(c) && !/[a-z]/.test(z[n - 1] || "") && (z[n + 1] === undefined || z[n + 1] === " ");
      return { c, ziffer: ziffer(c), bild: ziffer(c) || zahlbild, kursiv: /[\u03b1-\u03c9]/.test(c) || allein };
    });
    zeichen.hatZiffern = zeichen.some((q) => q.ziffer);
    return zeichen;
  });
  // eine laufende Ziffer: fest aus Zeile, Stelle und Takt -- dasselbe p2 gibt dieselbe Ziffer
  function laufZiffer(zeile, stelle, takt) {
    return Math.floor(K.zufall(((zeile + 1) * 73856093) ^ ((stelle + 1) * 19349663) ^ ((takt + 1) * 83492791))() * 10);
  }
  // Zeichnet das Ergebnis der Zeile nr rechtsbuendig; u: Fortschritt der Zeile, alpha: ihre Deckkraft.
  // Liefert seine Breite in Bildpunkten.
  function ergebnisMalen(nr, y0, u, alpha) {
    const zeichen = ergebnisse[nr], n = zeichen.length;
    const gr = blattMass.erg * g;
    const zelle = mass("t", "0").b * gr;
    const xR = blattMass.xErgebnis * g;
    const erscheinen = stueck(u, ZIFFERN_AB, ZIFFERN_AB + 0.08);
    const setzen = clamp((u - SETZEN[0]) / (SETZEN[1] - SETZEN[0]), 0, 1) * (1 + 1 / n);
    const takt = Math.floor(u * TAKTE);
    ctx.textAlign = "center";
    for (let j = 0; j < n; j++) {
      const q = zeichen[j];
      if (q.c === " ") continue;
      // die Front des Setzens laeuft von links nach rechts ueber die Stellen; fest: 0 davor, 1 dahinter.
      // Ein Befund ohne Ziffern erscheint in der Mitte dieser Zeit, Buchstabe fuer Buchstabe.
      const fest = u >= SETZEN[1] ? 1 : clamp((setzen - (zeichen.hatZiffern ? j / n : 0.4 + (0.25 * j) / n)) * n, 0, 1);
      let c = q.c, a;
      if (q.bild) {
        if (fest < 0.5 && q.ziffer) c = String(laufZiffer(nr, j, takt));
        a = fest >= 0.5 ? misch(0.6, 1, fest * 2 - 1) : erscheinen;
        ctx.fillStyle = fest >= 0.5 ? F.fest : F.laufend;
      } else {
        a = fest;
        ctx.fillStyle = F.fest;
      }
      if (a <= 0) continue;
      ctx.globalAlpha = alpha * a;
      nimmSchrift(q.kursiv ? "k" : "t", gr);
      // das Minus traegt die Schreibmaschine als Strich; jedes Zeichen mittig in seiner Zelle
      ctx.fillText(c === MINUS ? "-" : c, xR - (n - j - 0.5) * zelle, y0);
    }
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
    return n * zelle;
  }

  // ---- Zeichnen: eine Zeile ----
  // Nummer, Formel, Punktreihe, Ergebnis -- so weit, wie die Zeile bei u ist (u >= 1: fertig).
  // y: Grundlinie, sicht: Deckkraft. Liefert, wo die Feder steht (Bildpunkte ab dem Anfang der Formel).
  function zeileMalen(nr, y, u, sicht) {
    const M = blattMass, gr = M.gr * g, s = satz(nr), x0 = px(M.xFormel);
    if (M.nr) {
      // die Nummer kommt mit der Zeile (die erste steht schon da, solange der Monitor wartet)
      ctx.globalAlpha = sicht * (nr === 0 ? 1 : stueck(u, 0, 0.08));
      ctx.fillStyle = F.nummer;
      nimmSchrift("t", M.nr * g);
      ctx.textAlign = "right";
      ctx.fillText((nr < 9 ? "0" : "") + (nr + 1), px(M.xNr), y);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = F.tinte;
    // die Feder: vom Ansatz knapp links des Zeilenanfangs bis hinter die Farbe des letzten Zeichens
    const ziel = s.ende * gr + px(RUHE), schreibt = u < SCHREIBEN;
    const feder = schreibt ? Math.round(misch(-ANSATZ * gr, ziel, u / SCHREIBEN)) : ziel;
    formelMalen(s, x0, y, gr, sicht, schreibt ? feder : undefined);
    if (u > FUEHREN[0]) {
      const eb = ergebnisMalen(nr, y, u, sicht);
      const xa = x0 + s.ende * gr + px(28), xb = px(M.xErgebnis) - eb - px(28);
      const reicht = xa + (xb - xa) * clamp((u - FUEHREN[0]) / (FUEHREN[1] - FUEHREN[0]), 0, 1);
      ctx.fillStyle = F.punkte;
      ctx.globalAlpha = sicht;
      if (M.punkte) {
        const schritt = px(M.punkte), d = Math.max(2, px(3));
        ctx.beginPath();
        // die Punkte sitzen auf einem festen Raster ab der rechten Kante: untereinander stehen sie in Spalten
        for (let xp = px(M.xErgebnis) - Math.ceil((px(M.xErgebnis) - xb) / schritt) * schritt; xp >= xa; xp -= schritt) {
          if (xp <= reicht) ctx.rect(xp - d, y - d, d, d);
        }
        ctx.fill();
      } else if (reicht > xa) {
        // eine Haarlinie statt der Punkte: im kleinen Bild des Monitors zerfielen Punkte zu Flimmern
        ctx.globalAlpha = sicht * 0.5;
        ctx.fillRect(Math.round(xa), y - px(6), Math.round(reicht - xa), Math.max(1, px(1.5)));
      }
      ctx.globalAlpha = 1;
    }
    return feder;
  }
  // Fertige Zeilen aendern sich nicht mehr: jede wird einmal auf einen Streifen gezeichnet und
  // dann nur noch aufgelegt (ein Bild statt vierzig Zeichen -- beim Rollen zaehlt jede Millisekunde).
  // Zwoelf Streifen reichen fuer alles, was zugleich im Bild steht; sie werden reihum neu belegt.
  // (platz: ein bestimmter Streifen -- das Vorarbeiten zeichnet auf einen dreizehnten.)
  const STREIFEN = 12, STREIFEN_LINIE = 0.7;    // die Grundlinie liegt bei 70 % der Streifenhoehe (darueber Platz fuer eine Hochstellung in der Hochstellung)
  const streifen = [];
  function fertigeZeile(nr, platz) {
    const hoehe = px(ZEILE), wo = platz === undefined ? nr % STREIFEN : platz;
    let s = streifen[wo];
    if (!s || s.c.width !== B || s.c.height !== hoehe) {
      const c = document.createElement("canvas");
      c.width = B; c.height = hoehe;
      s = streifen[wo] = { c, k: c.getContext("2d"), nr: -1, stand: -1 };
    }
    if (s.nr !== nr || s.stand !== schriftStand) {
      ctx = s.k;
      gesetzteSchrift = "";
      ctx.clearRect(0, 0, B, hoehe);
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      zeileMalen(nr, Math.round(hoehe * STREIFEN_LINIE), 1, 1);
      ctx = flaecheCtx;
      gesetzteSchrift = "";
      s.nr = nr; s.stand = schriftStand;
    }
    return s.c;
  }

  // ---- Zeichnen: die Marke (das Zeichen mit Schrift, genau wie im Kopf der Seite) ----
  // Die Marke auf dem Schirm ist die des Kopfs, nur groesser: dieselben Verhaeltnisse, dieselben
  // Abstaende, dieselben Schriften und Staerken. Darum stehen hier die Masse des Kopfs, wie die
  // Stilvorlage sie festlegt (css/style.css, .brand und seine Teile), in seinen CSS-Bildpunkten --
  // aendert sich der Kopf, sind es diese Zahlen, die mitgehen muessen.
  const KOPF = {
    zeichen: 26,                      // das Quadrat mit den drei Balken (von 100: 10/22/20/56, 40/8/20/84, 70/22/20/56)
    abstand: 12,                      // Luft zwischen Zeichen, Wort, Strich und Zeilen
    // das Wort ist gesperrt; weil die Sperrung auch hinter dem letzten Buchstaben steht, rueckt der
    // Kopf es um die halbe Sperrung nach rechts: so ist links und rechts gleich viel Luft
    // (gr: Schriftgrad, sperrung und schub in em, zeile: Hoehe seiner Zeile -- beim Wort die des Fliesstexts, 1,6)
    wort: { text: "JKHD", f: "s8", gr: 15, sperrung: 0.34, schub: 0.17, zeile: 24 },
    strich: { b: 1, h: 28 },
    // die zwei Zeilen stehen als Block mittig neben dem Strich, jede 1,3 ihrer Schrift hoch
    z1: { text: "Quant Systems", f: "s7", gr: 13, sperrung: 0.05, zeile: 1.3 * 13 },
    z2: { text: "Just Know How to Dominate.", f: "m", gr: 11, sperrung: 0.03, zeile: 1.3 * 11 },
  };
  const FUELLT = 0.9;                 // die Marke fuellt neun Zehntel der Breite des Schirms (ihre zweite Zeile ist klein: jeder Bildpunkt zaehlt)
  const GROSS_HOCH = 0.3;             // so hoch steht das Zeichen zuerst allein im Bild (Anteil der Schirmhoehe)
  // Ein Schriftzug der Marke: wo jedes Zeichen beginnt (in em seiner Schrift, mit der Unterschneidung
  // der Schrift und der Sperrung, wie der Browser den Kopf setzt), wie breit der Zug ist, wo seine
  // Farbe rechts endet -- und wo in seiner Zeile die Grundlinie liegt (Bildpunkte des Kopfs)
  const zuege = new Map();            // einmal gemessen; geleert, wenn eine Schrift ankommt
  function zug(z) {
    if (zuege.has(z)) return zuege.get(z);
    const m = messFlaeche, G = 200, zeichen = Array.from(z.text);
    m.font = schrift(z.f, G);
    let anfang = "";
    // Breite bis einschliesslich dieses Zeichens minus seine eigene: so zaehlt die Unterschneidung mit
    // dem Vorgaenger mit (einzeln gemessene Breiten kennen sie nicht)
    const orte = zeichen.map((c, n) => { anfang += c; return (m.measureText(anfang).width - m.measureText(c).width) / G + n * z.sperrung; });
    const breite = m.measureText(z.text).width / G, letztes = m.measureText(zeichen[zeichen.length - 1]);
    const tinteLetztes = letztes.actualBoundingBoxRight === undefined ? letztes.width : letztes.actualBoundingBoxRight;
    // Die Grundlinie, wie der Browser sie im Kopf legt: er rechnet Ober- und Unterlaenge der Schrift in
    // ihrer Groesse dort auf ganze Bildpunkte und rundet die Luft ueber der Schrift ab. Diese Lage wird
    // hier nachgerechnet und dann vergroessert -- nur so liegt die Marke deckungsgleich auf der des
    // Kopfs (frei gerechnet saesse die untere Zeile um einen Bildpunkt des Kopfs zu tief). Ohne die
    // Masse der Schrift: die Werte von Manrope und Cascadia Code.
    m.font = schrift(z.f, z.gr);
    const t = m.measureText(z.text), mono = z.f === "m";
    const auf = Math.round(t.fontBoundingBoxAscent > 0 ? t.fontBoundingBoxAscent : (mono ? 0.928 : 1.066) * z.gr);
    const ab = Math.round(t.fontBoundingBoxDescent >= 0 ? t.fontBoundingBoxDescent : (mono ? 0.234 : 0.3) * z.gr);
    const ergebnis = { zeichen, orte, b: breite + zeichen.length * z.sperrung, tinte: orte[orte.length - 1] + tinteLetztes / G, linie: Math.floor((z.zeile - auf - ab) / 2) + auf };
    zuege.set(z, ergebnis);
    return ergebnis;
  }
  let lockMasse = null;
  function lockup() {
    if (lockMasse) return lockMasse;
    const k = KOPF, w = zug(k.wort), a = zug(k.z1), b = zug(k.z2);
    // quer, in den Bildpunkten des Kopfs ab der linken Kante des Quadrats
    const wortX = k.zeichen + k.abstand;
    const strichX = wortX + w.b * k.wort.gr + k.abstand;
    const zeilenX = strichX + k.strich.b + k.abstand;
    // Mittig steht die Marke nach dem, was Farbe traegt: links beginnt der erste Balken bei 10 von 100,
    // rechts endet die laengere Zeile mit der Farbe ihres letzten Zeichens, nicht mit dessen Breite
    const tinteLinks = k.zeichen * 0.1, tinteRechts = zeilenX + Math.max(a.tinte * k.z1.gr, b.tinte * k.z2.gr);
    const kf = (FUELLT * B) / (tinteRechts - tinteLinks);       // Bildpunkte des Schirms je Bildpunkt des Kopfs
    const x0 = (B - (tinteLinks + tinteRechts) * kf) / 2;       // linke Kante des Quadrats
    const cy = Math.round(H / 2);
    // hoch, ab der Mitte: alles steht mittig auf einer Achse -- das Wort in seiner Zeile, die zwei Zeilen als Block
    const yWort = -k.wort.zeile / 2 + w.linie;
    const oben = -(k.z1.zeile + k.z2.zeile) / 2, y1 = oben + a.linie, y2 = oben + k.z1.zeile + b.linie;
    const e = (k.zeichen * kf) / 100;                           // Bildpunkte je Einheit des Quadrats
    const bb = Math.round(20 * e), bl = Math.round(10 * e), bx = Math.round(x0 + 10 * e);
    // Das grosse Zeichen des ersten Augenblicks: dieselben drei Balken, mittig, ebenfalls auf ganzen
    // Bildpunkten (die Balkenbreite gerade: so steht es genau in der Mitte)
    const eg = (GROSS_HOCH * H) / 100, gb = 2 * Math.round(10 * eg), gl = Math.round(10 * eg), gx = Math.round((B - 3 * gb - 2 * gl) / 2);
    lockMasse = {
      cy, bb,
      // die drei Balken: linke Kante, halbe Hoehe (alles auf ganzen Bildpunkten: scharfe Kanten)
      balken: [{ x: bx, hh: Math.round(28 * e) }, { x: bx + bb + bl, hh: Math.round(42 * e) }, { x: bx + 2 * (bb + bl), hh: Math.round(28 * e) }],
      // Breiten ab der linken Kante des ersten Balkens: das Zeichen allein, bis ans Ende von JKHD, die ganze Marke
      breite: 3 * bb + 2 * bl,
      wortEnde: x0 + (wortX + (k.wort.schub + w.tinte) * k.wort.gr) * kf - bx,
      ende: FUELLT * B,
      gross: {
        bb: gb, breite: 3 * gb + 2 * gl,
        balken: [{ x: gx, hh: Math.round(28 * eg) }, { x: gx + gb + gl, hh: Math.round(42 * eg) }, { x: gx + 2 * (gb + gl), hh: Math.round(28 * eg) }],
      },
      // die Schriftzuege: Anfang, Grundlinie (auf ganzen Bildpunkten), Schriftgrad, Orte der Zeichen in em
      wort: { x: x0 + (wortX + k.wort.schub * k.wort.gr) * kf, y: cy + Math.round(yWort * kf), gr: k.wort.gr * kf, zeichen: w.zeichen, orte: w.orte },
      strich: { x: Math.round(x0 + strichX * kf), b: Math.max(1, Math.round(k.strich.b * kf)), hh: Math.round((k.strich.h / 2) * kf) },
      z1: { x: x0 + zeilenX * kf, y: cy + Math.round(y1 * kf), gr: k.z1.gr * kf, zeichen: a.zeichen, orte: a.orte },
      z2: { x: x0 + zeilenX * kf, y: cy + Math.round(y2 * kf), gr: k.z2.gr * kf, zeichen: b.zeichen, orte: b.orte },
    };
    return lockMasse;
  }
  const weich = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);   // schnell los, weich ankommen
  // Der Auftritt des Zeichens (z: 0..1 von ZEICHEN_VON bis ZEICHEN_BIS) -- erst das Zeichen allein,
  // gross: das ist der Augenblick, auf den die Reise zulaeuft; dann schreibt sich die Marke daran.
  //   marke    die Schreibmarke wandert in die Mitte und waechst zum mittleren Balken des grossen Zeichens
  //   aussen   ab hier steigen die aeusseren Balken neben ihm auf (der linke eine Spur frueher), je `steigen`
  //            lang; danach steht das Zeichen einen Augenblick gross und allein in der Mitte
  //   blickWort  der Blick macht rechts vom Zeichen Platz -- und kurz nach ihm:
  //   wort     dort schreibt sich JKHD, ebenso gross; Zeichen und Wort stehen dann zusammen mittig
  //   blick    der Blick faehrt zurueck, bis die ganze Marke im Bild steht -- und kurz nach ihm:
  //   zeilen   der Strich und die beiden Zeilen schreiben sich an; von der zweiten kommen erst nur J, K, H, D
  //   rest     zuletzt fuellt sich die zweite Zeile
  // Geschrieben wird wie bei den Formeln von links nach rechts: eine Front laeuft durch die Marke, und
  // der Blick haelt das Geschriebene mittig im Bild. Es ist dabei immer EINE Marke in den Verhaeltnissen
  // des Kopfs, nur groesser und noch nicht zu Ende geschrieben: wo man auch anhaelt, stimmt sie.
  // Der Blick faehrt mit den Buchstaben von JKHD (blickWort = wort): fuehre er voraus, stuende das Zeichen
  // einen Augenblick links neben einer leeren Flaeche. Die Rueckfahrt (blick) ist lang und verkleinert
  // gleichmaessig im Verhaeltnis (siehe markeMalen): sonst fiele die Groesse in einer Rastung des Mausrads.
  const BLATT_FORT = 0.09;            // bis hier hat sich das Blatt geraeumt
  const AUFTRITT = {
    marke: [0.09, 0.25], aussen: [0.18, 0.21], steigen: 0.15,
    blickWort: [0.48, 0.63], wort: [0.48, 0.63], blick: [0.63, 0.92], zeilen: [0.64, 0.88], rest: [0.82, 0.985],
  };
  // Das grosse Zeichen steht etwas gedaempft da und wird auf dem Weg zur fertigen Marke voll hell: eine
  // grosse weisse Flaeche strahlt im Bild der Halle sonst zu einem Lichthof aus (das Leuchten der
  // Nachbearbeitung waechst mit der Flaeche). 0,8 des Weiss bleibt dort unter der Kappe, mit der die Halle
  // reines Weiss begrenzt -- und strahlt damit nur noch schwach.
  const GROSS_HELL = 0.84;
  // das Weiss der Marke, gedaempft auf den Anteil a (in Vierundsechzigsteln: so bleibt die Zahl der Farbtexte klein)
  const MARKE_RGB = [0xf4, 0xf2, 0xee], weissTexte = new Map();
  function hellWeiss(a) {
    const k = Math.round(a * 64);
    let t = weissTexte.get(k);
    if (!t) { t = "rgb(" + MARKE_RGB.map((c) => Math.round((c * k) / 64)).join(", ") + ")"; weissTexte.set(k, t); }
    return t;
  }
  // z: Fortschritt; marke: das Rechteck der Schreibmarke bei z = 0, markeAlpha: ihre Deckkraft dort
  function markeMalen(z, marke, markeAlpha) {
    const m = lockup(), G = m.gross, A = AUFTRITT, xb = m.balken[0].x;
    const st = (a, b) => stueck(z, a, b);
    // Die Front: so weit ist die Marke geschrieben (ab der linken Kante des ersten Balkens, im Mass der
    // fertigen Marke). Sie setzt am J an und haelt hinter JKHD kurz inne, ein Stueck hinter dem D: dann steht es ganz da.
    const ansatz = m.wort.x - xb, halt = m.wortEnde + 0.3 * m.wort.gr;
    // Der Blick: was er fasst, steht mittig, so gross, wie das grosse Zeichen es vorgibt -- und kleiner,
    // sobald es sonst nicht mehr ins Bild passte (das kleinere der beiden Masse, mit weichem Uebergang).
    // Verschoben wird um ganze Bildpunkte: so stehen die Balken scharf, wo er ruht.
    // weit: so viel der Marke (ab dem ersten Balken) steht mittig im Bild; s: Vergroesserung.
    const fertig = z >= A.blick[1], s0 = G.breite / m.breite;
    const passt = (w) => Math.pow(Math.pow(s0, -16) + Math.pow(m.ende / w, -16), -1 / 16);
    const e = st(A.blick[0], A.blick[1]);
    let weit = m.breite + (m.wortEnde - m.breite) * st(A.blickWort[0], A.blickWort[1]), s = passt(weit);
    if (fertig) { weit = m.ende; s = 1; }
    else if (e > 0) {
      // Die Rueckfahrt verkleinert im Verhaeltnis: jede gleiche Strecke Scrollweg um denselben Faktor
      // (sonst fiele fast die ganze Verkleinerung in die letzten Augenblicke). Die Mitte wandert dabei
      // so, dass JKHD am Anfang und die ganze Marke am Ende mittig stehen, und nie mehr als ins Bild passt.
      const sA = passt(m.wortEnde), wA = m.ende / sA;
      s = Math.pow(sA, 1 - e);
      weit = m.wortEnde + ((m.ende - m.wortEnde) * (m.ende / s - wA)) / Math.max(1e-6, m.ende - wA);
    }
    const xl = fertig ? xb : Math.round(B / 2 - (weit * s) / 2);
    // Die Front: so weit ist die Marke geschrieben (ab der linken Kante des ersten Balkens, im Mass der
    // fertigen Marke). Sie setzt am J an und haelt hinter JKHD kurz inne, ein Stueck hinter dem D: dann
    // steht es ganz da. Danach schreibt sie nie ueber das hinaus, was der Blick mittig fasst: was sich
    // schreibt, steht im Bild, und links und rechts der Marke bleibt gleich viel Luft.
    let front = ansatz + (halt - ansatz) * st(A.wort[0], A.wort[1]);
    if (z > A.zeilen[0]) {
      const rand = weit + 0.5 * m.z1.gr;
      front = Math.max(front, Math.min(halt + (m.ende - halt) * st(A.zeilen[0], A.zeilen[1]), rand));
    }
    const v = (s0 - s) / (s0 - 1);   // 0 = das grosse Zeichen (auf ganzen Bildpunkten), 1 = das der fertigen Marke (ebenso)
    const weiss = fertig ? F.marke : hellWeiss(misch(GROSS_HELL, 1, clamp(v, 0, 1)));
    ctx.fillStyle = weiss;
    for (let n = 0; n < 3; n++) {
      const a = G.balken[n], e = m.balken[n];
      let x = xl + misch((a.x - G.balken[0].x) / s0, e.x - xb, v) * s, b = misch(G.bb / s0, m.bb, v) * s;
      let hh = misch(a.hh / s0, e.hh, v) * s, y = m.cy - hh, h = 2 * hh;
      if (n === 1) {
        // die Schreibmarke wandert in die Mitte und waechst zum mittleren Balken
        const t = K.glatter(clamp((z - A.marke[0]) / (A.marke[1] - A.marke[0]), 0, 1));
        if (t < 1) {
          x = Math.round(misch(marke.x, x, t)); b = Math.max(1, Math.round(misch(marke.b, b, t)));
          y = Math.round(misch(marke.y, y, t)); h = Math.round(misch(marke.h, h, t));
        }
        ctx.globalAlpha = misch(markeAlpha, 1, st(0, 0.05));
      } else {
        const t = clamp((z - A.aussen[n >> 1]) / A.steigen, 0, 1);
        if (t <= 0) continue;
        ctx.globalAlpha = stueck(t, 0, 0.7);
        y += Math.round((1 - weich(t)) * hh * 0.6);
      }
      ctx.fillRect(x, y, b, h);
    }
    ctx.globalAlpha = 1;
    if (z <= A.wort[0]) return;
    // Die Schrift steht an ihrem Platz in der Marke und wird durch denselben Blick gesehen wie das Zeichen
    if (!fertig) ctx.setTransform(s, 0, 0, s, xl - xb * s, m.cy * (1 - s));
    // so weit ist ein Zeichen da, dessen linke Kante bei x steht: es erscheint, waehrend die Front die Strecke `weite` ueber es zieht
    const da = (x, weite) => glatt(clamp((front - (x - xb)) / weite, 0, 1));
    // JKHD: Buchstabe fuer Buchstabe, jeder kommt von rechts an seinen Platz
    nimmSchrift(KOPF.wort.f, m.wort.gr);
    m.wort.zeichen.forEach((c, n) => {
      const x = m.wort.x + m.wort.orte[n] * m.wort.gr, t = da(x, 0.9 * m.wort.gr);
      if (t > 0) { ctx.globalAlpha = t; ctx.fillText(c, x + (1 - weich(t)) * 0.3 * m.wort.gr, m.wort.y); }
    });
    // der Strich waechst aus der Mitte
    const ts = da(m.strich.x, 0.6 * m.wort.gr);
    if (ts > 0) {
      const hh = Math.max(1, Math.round(m.strich.hh * ts));
      ctx.globalAlpha = ts;
      ctx.fillStyle = F.strich;
      ctx.fillRect(m.strich.x, m.cy - hh, m.strich.b, 2 * hh);
    }
    // erste Zeile: jeder Buchstabe steigt ein Stueck an seinen Platz
    ctx.fillStyle = weiss;
    nimmSchrift(KOPF.z1.f, m.z1.gr);
    m.z1.zeichen.forEach((c, n) => {
      if (c === " ") return;
      const x = m.z1.x + m.z1.orte[n] * m.z1.gr, t = da(x, 0.9 * m.z1.gr);
      if (t > 0) { ctx.globalAlpha = t; ctx.fillText(c, x, m.z1.y + (1 - weich(t)) * 0.25 * m.z1.gr); }
    });
    // zweite Zeile: mit der Front nur die Anfangsbuchstaben J, K, H, D (hell), danach fuellt sich der Rest (matt)
    const anzahl = m.z2.zeichen.length, dauer = (A.rest[1] - A.rest[0]) * 0.35;
    nimmSchrift(KOPF.z2.f, m.z2.gr);
    m.z2.zeichen.forEach((c, n) => {
      if (c === " ") return;
      const gross = c >= "A" && c <= "Z", x = m.z2.x + m.z2.orte[n] * m.z2.gr, ab = A.rest[0] + (A.rest[1] - A.rest[0] - dauer) * (n / anzahl);
      const t = gross ? da(x, 0.9 * m.z2.gr) : st(ab, ab + dauer);
      if (t > 0) { ctx.globalAlpha = t; ctx.fillStyle = gross ? weiss : F.matt; ctx.fillText(c, x, m.z2.y); }
    });
    ctx.globalAlpha = 1;
    if (!fertig) ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---- Der Stand: alles, was das Bild bestimmt ----
  // Das Blatt rueckt mit: sobald die juengste Zeile sonst zu tief stuende, laeuft es nach oben -- je
  // Zeile um eine Reihe, am Anfang einer Zeile langsam (man sieht ihr beim Schreiben zu), dann zuegig.
  // Eine neue Zeile beginnt dann immer auf der Hoehe UNTEN und steigt, waehrend sie gerechnet wird.
  function versatz(lauf) {
    const d = lauf - (REIHEN - 1.5);
    const stetig = d <= 0 ? 0 : d < 1 ? (d * d) / 2 : d - 0.5;
    const an = clamp(d, 0, 1), u = lauf - Math.floor(lauf);
    return stetig - an * 0.12 * Math.sin(u * Math.PI * 2);
  }
  // aeltere Zeilen treten zurueck: die juengste voll, dann in Stufen bis auf die Haelfte
  // Sie treten je Zeile um eine Stufe zurueck, gleich am Anfang der neuen Zeile (in ihrem ersten Achtel)
  // und dann nicht mehr: waehrend sich eine Zeile schreibt, bleibt der Rest des Blatts Bildpunkt fuer
  // Bildpunkt gleich -- so muss die Halle nur den Streifen der Zeile neu hochladen (siehe schmutzig).
  const STUFE = 0.12;
  const zurueck = (alter) => {
    const a = Math.max(0, alter), ganz = Math.floor(a);
    return 0.5 + 0.5 * Math.exp(-(ganz + stueck(a - ganz, 0, STUFE)) * 0.5);
  };
  // Die Schreibmarke blinkt weich, in drei Stufen: hell, halb, dunkel, halb. Jede Stufe ist ein neues
  // Bild, das die Halle auf die Grafikkarte laedt -- darum nur vier Wechsel in 1,4 Sekunden.
  const BLINK = 1.4;
  function blinken(t) {
    const w = (((t / BLINK) % 1) + 1) % 1;
    return w < 0.5 ? 1 : w < 0.57 ? 0.5 : w < 0.93 ? 0 : 0.5;
  }
  // Solange der Monitor weit hinten im Gang steht (bis FERN[0], dann weich bis FERN[1]): sein Grund
  // eine Blende heller -- ein Schirm, der an ist, leuchtet im dunklen Raum auch mit dunklem Bild, und
  // die Fahrt durch den Gang hat ein Ziel -- und die Schreibmarke ruhig: sie ist dort schmaler als
  // ein Bildpunkt, ihr Blinken saehe niemand, kostete aber sechsmal je Sekunde ein neues Bild.
  const FERN = [0.852, 0.86];
  function stand(s) {
    const Z = K.bahn.Z, p2 = +s.p2 || 0;
    const lauf = clamp((p2 - Z.FORMELN_VON) / (Z.FORMELN_BIS - Z.FORMELN_VON), 0, 1) * LAUF_ENDE;
    const z = clamp((p2 - Z.ZEICHEN_VON) / (Z.ZEICHEN_BIS - Z.ZEICHEN_VON), 0, 1);
    // auf feine Schritte gerundet: so aendert sich das Bild nur, wenn man es sehen kann
    ST.lauf = Math.round(lauf * 400) / 400;
    ST.z = Math.round(z * 2000) / 2000;
    ST.fern = Math.round((1 - stueck(p2, FERN[0], FERN[1])) * 16) / 16;
    ST.blink = s.still || ST.fern > 0 || z >= 0.05 ? 1 : blinken(+s.t || 0);
    return ST;
  }

  // Der Grund, darauf die Randlinie des Blatts und rechts die Skala -- ein Strich je Formel,
  // gerechnete heller, der laufende laenger
  const RAND_FARBE = "rgb(" + F.rand + ")";
  function grundMalen(blatt, lauf, fern) {
    ctx.globalAlpha = 1;
    ctx.drawImage(grund, 0, 0);
    if (fern > 0) {
      // derselbe Grund noch einmal, als Licht dazugezaehlt: doppelt so hell, mit demselben Verlauf
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = fern;
      ctx.drawImage(grund, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
    if (blatt <= 0) return;
    const M = blattMass;
    if (!randVerlauf) {
      const farbe = (a) => "rgba(" + F.rand + ", " + a + ")";
      randVerlauf = ctx.createLinearGradient(0, 0, 0, H);
      randVerlauf.addColorStop(0, farbe(0));
      randVerlauf.addColorStop(0.08, farbe(0.17));
      randVerlauf.addColorStop(0.92, farbe(0.17));
      randVerlauf.addColorStop(1, farbe(0));
    }
    ctx.globalAlpha = blatt;
    ctx.fillStyle = randVerlauf;
    ctx.fillRect(px(M.xRand), 0, Math.max(1, px(2)), H);
    if (M.xSkala) {
      const oben = 96, schritt = (HOEHE - 2 * oben) / (ANZAHL - 1), dicke = Math.max(1, px(2));
      ctx.fillStyle = RAND_FARBE;
      for (let n = 0; n < ANZAHL; n++) {
        const u = clamp(lauf - n, 0, 1), dran = K.fenster(lauf - n, 0, 0.12, 0.88, 1);
        ctx.globalAlpha = blatt * (0.2 + 0.4 * stueck(u, 0, 0.3) + 0.4 * dran);
        ctx.fillRect(px(M.xSkala), px(oben + n * schritt) - (dicke >> 1), px(9 + 5 * glatt(u) + 8 * dran), dicke);
      }
    }
    ctx.globalAlpha = 1;
  }

  const MARKE = { x: 0, y: 0, b: 0, h: 0 };   // das Rechteck der Schreibmarke
  const AKTIV = { y: 0, vs: 0 };              // Grundlinie der Zeile, in der die Schreibmarke steht; wie weit das Blatt gerueckt ist
  // st: der Stand; ein: 0..1, so weit ist das Geschriebene eingeblendet (siehe male)
  function zeichnen(st, ein) {
    // (solange nichts geschrieben werden kann, wartet der Monitor wie am Anfang: Schreibmarke in der ersten Zeile)
    const lauf = ein > 0 ? st.lauf : 0, z = st.z, M = blattMass;
    ctx = flaecheCtx;
    gesetzteSchrift = "";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    // Deckkraft des Blatts: beim Zeichen raeumt es sich -- und ist fort, bevor die Schreibmarke loswandert
    // (AUFTRITT.marke): ein heller Balken quer ueber halb verblasster Schrift schnitte durch die Zeichen
    const blatt = 1 - stueck(z, 0, BLATT_FORT);
    const hub = 3 * Math.pow(clamp(z / (1.5 * BLATT_FORT), 0, 1), 2);   // ... und rueckt dabei schneller nach oben (in Zeilen)
    grundMalen(blatt, lauf * ein, st.fern);                // (ohne Schrift steht auch die Skala noch auf null)
    const vs = versatz(lauf), gr = M.gr * g;
    const grundlinie = (reihe) => Math.round((ERSTE + (reihe - vs - hub) * ZEILE) * g);
    const dran = Math.min(ANZAHL, Math.floor(lauf));       // in dieser Zeile steht die Schreibmarke
    let federX = px(M.xFormel) + Math.round(-ANSATZ * gr);
    if (blatt > 0 && ein > 0) {
      const linie = Math.round(px(ZEILE) * STREIFEN_LINIE);
      for (let nr = Math.max(0, Math.floor(vs + hub) - 1); nr <= Math.min(ANZAHL - 1, dran); nr++) {
        const y = grundlinie(nr), u = lauf - nr;
        // oben laeuft die Zeile aus dem Bild: sie verblasst, bevor der Rand sie schneidet
        const sicht = blatt * ein * stueck(y / g, ERSTE - 96, ERSTE - 16) * zurueck(u - 1);
        if (u >= 1) {
          if (sicht <= 0.003) continue;
          const bild = fertigeZeile(nr);
          ctx.globalAlpha = sicht;
          ctx.drawImage(bild, 0, y - linie);
          ctx.globalAlpha = 1;
        } else {
          federX = px(M.xFormel) + zeileMalen(nr, y, u, sicht);
        }
      }
    }
    // Die Schreibmarke: ein schmaler Balken von der Oberlaenge bis unter die Grundlinie. Sie steht an
    // der Feder (alles Geschriebene liegt links von ihr); ist die Zeile gerechnet, am Anfang der naechsten.
    AKTIV.y = grundlinie(dran); AKTIV.vs = vs + hub;
    MARKE.x = Math.round(federX); MARKE.y = grundlinie(dran) - Math.round(0.8 * gr);
    MARKE.b = Math.max(2, px(4)); MARKE.h = Math.round(1.02 * gr);
    if (z > 0) {
      // beim Zeichen geht sie von ihrem Platz aus in die Mitte (das Blatt rueckt ohne sie weiter)
      MARKE.y = Math.round((ERSTE + (dran - vs) * ZEILE) * g) - Math.round(0.8 * gr);
      markeMalen(z, MARKE, st.blink);
    } else {
      const schreibt = dran < ANZAHL && lauf > dran && lauf - dran < SCHREIBEN;
      ctx.globalAlpha = schreibt ? misch(0.8, 1, st.blink) : misch(0.1, 1, st.blink);
      ctx.fillStyle = F.marke;
      ctx.fillRect(MARKE.x, MARKE.y, MARKE.b, MARKE.h);
      ctx.globalAlpha = 1;
    }
  }

  // Standen die Schriften noch aus, als das Blatt schon haette schreiben sollen, hat man es leer
  // gesehen. Dann blendet das Geschriebene einmal ueber eine Viertelsekunde ein, statt in einem
  // einzigen Bild dazustehen -- das Einzige am Schirm ausser dem Blinken, das an der Uhr haengt,
  // und nur dieses eine Mal. Liefert 0..1 in Achteln (jedes Achtel ist ein neues Bild).
  let leerGesehen = false, einAb = 0;
  function einblenden(st, still) {
    if (!entschieden) {
      if (st.lauf > 0 && st.z < 0.2) leerGesehen = true;
      return 0;
    }
    if (!leerGesehen) return 1;
    if (still || st.lauf <= 0) { leerGesehen = false; return 1; }   // (nichts da, das einblenden koennte)
    const jetzt = performance.now();
    if (!einAb) einAb = jetzt;
    const ein = Math.min(1, Math.round(((jetzt - einAb) / 250) * 8) / 8);
    if (ein >= 1) leerGesehen = false;
    return ein;
  }

  // Die geaenderten Rechtecke { x, y, b, h } in Bildpunkten der Flaeche (ganze Zahlen, mit zwei
  // Bildpunkten Rand: die Halle liest die Flaeche mit gefiltertem Zugriff)
  function schmutzRechtecke(nurMarke, alt) {
    const r = (x, y, b, h) => {
      const x0 = clamp(Math.floor(x) - 2, 0, B), y0 = clamp(Math.floor(y) - 2, 0, H);
      return { x: x0, y: y0, b: clamp(Math.ceil(x + b) + 2, 0, B) - x0, h: clamp(Math.ceil(y + h) + 2, 0, H) - y0 };
    };
    if (nurMarke) {
      // die Marke blinkt an derselben Stelle (oder rueckt mit der Feder: altes und neues Rechteck)
      const x0 = Math.min(alt.x, MARKE.x), x1 = Math.max(alt.x + alt.b, MARKE.x + MARKE.b);
      return [r(x0, Math.min(alt.y, MARKE.y), x1 - x0, Math.max(alt.y + alt.h, MARKE.y + MARKE.h) - Math.min(alt.y, MARKE.y))];
    }
    // der Streifen der laufenden Zeile (so hoch wie die Streifen der fertigen Zeilen) und ihr Strich in der Skala
    const zh = px(ZEILE), liste = [r(0, AKTIV.y - zh * STREIFEN_LINIE, B, zh)];
    if (blattMass.xSkala) {
      const oben = 96, schritt = (HOEHE - 2 * oben) / (ANZAHL - 1), n = Math.min(ANZAHL - 1, Math.floor(GEMALT.lauf));
      liste.push(r(px(blattMass.xSkala), px(oben + n * schritt) - px(2), px(24), px(4)));
    }
    return liste;
  }

  K.szene({
    name: "schirm",
    leinwand,
    einrichten() {
      flaeche();
      schriftenLaden();
    },
    // die Stufe (Rechner oder Handy) kann sich mit der Fenstergroesse aendern
    groesse() { if (Math.round(BREITE * (K.stufe === 1 ? KLEIN : 1)) !== B) flaeche(); },
    male(s) {
      if (!flaecheCtx) { flaeche(); schriftenLaden(); }
      if (!flaecheCtx) { this.schmutzig = null; return false; }
      const st = stand(s), ein = einblenden(st, s.still), G = GEMALT;
      if (st.lauf === G.lauf && st.z === G.z && st.blink === G.blink && st.fern === G.fern && ein === G.ein &&
          schriftStand === G.schrift && grundStand === G.grund) return false;
      // Was sich geaendert hat, wenn nur die Schreibmarke blinkt oder nur die laufende Zeile weiterschreibt
      // (das Blatt steht, die aelteren Zeilen sind schon zurueckgetreten): dann genuegt es der Halle, diese
      // Rechtecke hochzuladen. Sonst (das Blatt rueckt, das Zeichen, der erste Strich) gilt die ganze Flaeche.
      const nurMarke = st.lauf === G.lauf, vorher = G.lauf, vorherVs = AKTIV.vs;
      const teilweise = G.lauf >= 0 && st.z === 0 && G.z === 0 && st.fern === G.fern && ein === G.ein &&
        schriftStand === G.schrift && grundStand === G.grund && (nurMarke || (ein === 1 && Math.floor(st.lauf) === Math.floor(vorher) &&
        st.lauf - Math.floor(st.lauf) > STUFE && vorher - Math.floor(vorher) > STUFE && st.lauf < ANZAHL));
      const altMarke = teilweise ? { x: MARKE.x, y: MARKE.y, b: MARKE.b, h: MARKE.h } : null;
      G.lauf = st.lauf; G.z = st.z; G.blink = st.blink; G.fern = st.fern; G.ein = ein; G.schrift = schriftStand; G.grund = grundStand;
      zeichnen(st, ein);
      this.schmutzig = teilweise && AKTIV.vs === vorherVs ? schmutzRechtecke(nurMarke, altMarke) : null;
      return true;
    },
    // Wie hell der Schirm den Raum beleuchtet: wartend ein Viertel, beim Rechnen mit den Zeilen mehr,
    // am hellsten mit dem Zeichen (schon das grosse Zeichen allein traegt das volle Licht)
    licht(s) {
      const st = stand(s);
      const blatt = 1 - stueck(st.z, 0, 0.3);
      return 0.25 + (0.2 * stueck(st.lauf, 0, 1.5) + 0.15 * stueck(st.lauf, 1.5, REIHEN)) * blatt + 0.55 * stueck(st.z, 0.05, 0.42);
    },
    farbe(s) {
      const st = stand(s);
      const a = stueck(st.lauf, 0, 3), b = stueck(st.z, 0.08, 0.42);
      return [misch(misch(0.6, 0.8, a), 0.9, b), misch(misch(0.73, 0.87, a), 0.94, b), 1];
    },
  });
})();
