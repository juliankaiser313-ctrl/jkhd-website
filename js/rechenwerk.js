// ---------- Rechenwerk: das Zeichen als Verteilung (mathematik.html, en/mathematics.html) ----------
// Die drei Balken des Zeichens sind 56 : 84 : 56 hoch, also 2 : 3 : 2. Genau dieses Verhaeltnis hat
// eine Normalverteilung, die in drei gleich breite Klassen um ihre Mitte geteilt wird (Breite
// 0,934 Sigma). Das Bild rechnet es vor: eine feste Stichprobe von Zufallszahlen, gezaehlt in sieben
// Klassen, ist das Zeichen (mit kleinen Resten links und rechts). Dann teilt sich jede Klasse in drei,
// dann noch einmal; darueber zieht sich die genaue Dichte als Linie; am Ende ruht es wieder als
// Zeichen, jetzt unter seiner Glockenkurve.
// Jedes Bild des Laufs ist volle Tinte: die Balken stehen vom ersten Augenblick an als Flaechen da, es
// gibt keine leeren Umrisse und keine einzelnen Punkte in der Luft.
// Nichts ist gestellt: jede Hoehe ist gezaehlt, die Saat steht fest und wurde nicht nach dem Ergebnis
// gewaehlt. Darum stehen die Balken nicht aufs Haar gleich hoch -- der Rest ist der Zufall der Stichprobe.
// Keine Worte, keine Zahlen; ohne Skript bleibt der Platz leer.
(function () {
  "use strict";
  const halter = document.querySelector("[data-rechenwerk]");
  if (!halter) return;
  const leinwand = document.createElement("canvas");
  const k = leinwand.getContext && leinwand.getContext("2d");
  // Ohne Leinwand kein Bild -- dann auch kein leerer Platz.
  if (!k || !window.requestAnimationFrame) { halter.remove(); return; }

  // ---- Feste Groessen (in Spalten und Reihen des Rasters) ----
  const KLASSE = 27;                 // eine Klasse: 18 Spalten Balken, 9 Spalten Luecke -- 2 : 1 wie im Zeichen
  const SIGMA = KLASSE / 0.9338765;  // Spalten je Sigma; bei dieser Klassenbreite fassen die drei mittleren 2 : 3 : 2
  const N = 3831;                    // so viele Zahlen fuellen das Zeichen im Mittel genau (51 / 76,5 / 51 Reihen)
  const HALB = 94;                   // Spalten links und rechts der Mitte: sieben Klassen
  const GIPFEL = 1.5 * N / (SIGMA * Math.sqrt(2 * Math.PI));   // Scheitel der Dichte in Reihen
  const REIHEN = 91;                 // die hoechste Klasse des Laufs (90 Reihen, feinste Stufe) und eine Reihe Luft
  const SAAT = 232;                  // die Ziffern von 2 : 3 : 2; nicht nach dem Ergebnis ausgesucht
  const BREITE = [27, 9, 3], RAND = [3, 10, 31];   // drei Stufen: Spalten je Klasse und aeusserste Klasse (7, 21, 63 Klassen)
  // ---- Zeitplan in Sekunden (ab dem Augenblick, in dem die Tafel ganz im Bild steht) ----
  const T_TEIL = [1.0, 2.9], T_KURVE = 4.6, D_KURVE = 1.4, T_HEIM = 7.4, T_ENDE = 8.6;
  const D_FELD = 0.4, STAFFEL = 0.07;   // Dauern der Seite; die Mitte fuehrt
  // Ein Umzug in die naechste Stufe sind zwei ruhige Schritte: die Streifen ruecken (0,4 s), die Hoehen
  // setzen sich (0,4 s); die aeusseren Klassen folgen der mittleren.
  const D_UMZUG = 2 * D_FELD + 3 * STAFFEL;

  // ---- Hilfen ----
  function zufall(saat) {
    let a = saat >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // die Kurven der Seite (cubic-bezier wie in css/style.css), damit das Bild sich bewegt wie alles andere
  function bezier(x1, y1, x2, y2) {
    const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let n = 0; n < 8; n++) {
        const s = (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;
        if (Math.abs(s) < 1e-6) break;
        t -= (f(x1, x2, t) - x) / s;
      }
      return f(y1, y2, t);
    };
  }
  const aus = bezier(0.16, 1, 0.3, 1);         // --ease-out: was ankommt
  const weich = bezier(0.2, 0.7, 0.2, 1);      // --ease: Zustandswechsel

  // ---- Die Stichprobe: N Zahlen aus N(0,1) (Box-Muller auf dem Zufallsgenerator der Seite) ----
  const z = new Float64Array(N);
  const wuerfel = zufall(SAAT);
  for (let i = 0; i < N; i++) z[i] = Math.sqrt(-2 * Math.log(1 - wuerfel())) * Math.cos(2 * Math.PI * wuerfel());

  // ---- Zaehlen: je Stufe, wie viele Zahlen in jede Klasse fallen. Mehr weiss das Bild nicht. ----
  const fach = (i, s) => clamp(Math.round(z[i] * SIGMA / BREITE[s]), -RAND[s], RAND[s]);
  const zahl = RAND.map((r) => new Int32Array(2 * r + 1));
  for (let i = 0; i < N; i++) for (let s = 0; s < 3; s++) zahl[s][fach(i, s) + RAND[s]]++;
  // Die drei mittleren Klassen der ersten Stufe sind das Zeichen. Was daneben faellt, zaehlt genauso,
  // steht dort aber heller: so ruht die Figur als Zeichen unter seiner Kurve, mit den Auslaeufern als
  // leisem Rest. In den feineren Stufen sind alle Klassen gleich.
  const TON = 0.4;
  // Ein Balken waechst Reihe um Reihe. Die angefangene oberste Reihe steht geschlossen zur Mitte der
  // Verteilung hin (links von ihr rechtsbuendig, rechts linksbuendig, in der Mitte mittig): jeder Balken
  // endet in einer klaren Kante mit einer Stufe, die faellt, wie die Dichte faellt.
  const anfang = (j, n, w) => (j < 0 ? w - n : j > 0 ? 0 : (w - n) >> 1);

  // ---- Aufbau: Tafel und Flaeche im Satzspiegel, darin Leinwand und Knopf ----
  const satz = document.createElement("div"), tafel = document.createElement("div"), flaeche = document.createElement("div");
  satz.className = "container"; tafel.className = "rw-tafel"; flaeche.className = "rw-flaeche";
  const knopf = document.createElement("button");
  knopf.type = "button";
  leinwand.setAttribute("aria-hidden", "true");
  flaeche.append(leinwand, knopf); tafel.append(flaeche); satz.append(tafel); halter.append(satz);

  // ---- Zustand ----
  let B = 0, H = 0, ma = 1, p = 4, h = 1, Xc = 0, Yb = 0, ende = 0, feder = 1.5;
  let tinte = "#101012", punkte = tinte, verlauf = null;
  let zeit = 0, letzter = 0, takt = 0, sichtbar = false, los = false;
  const stillWunsch = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ruhig = () => stillWunsch.matches;

  // der Knopf heisst nach dem, was er gerade tut: anhalten, solange das Bild laeuft; danach erneut abspielen
  const benennen = () => {
    const laeuft = los && zeit < T_ENDE && !ruhig();
    knopf.setAttribute("aria-label", halter.getAttribute(laeuft ? "data-halt" : "data-neu") || "");
    halter.classList.toggle("laeuft", laeuft);
  };

  // Die Balken stehen in Tinte. Ist die Tinte hell (Nacht), stuenden volle Flaechen als leuchtende Platten
  // da, heller als der Titel: dort tragen sie einen Ton weniger. Linie und Grundlinie bleiben, wie sie sind.
  function farbenLesen() {
    tinte = getComputedStyle(halter).color;
    const c = (tinte.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const hell = c.length === 3 && 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 128;
    punkte = hell ? "rgba(" + c.join(",") + ",0.78)" : tinte;
    verlauf = null;
  }

  // ---- Vermessen: das Raster in ganzen Geraete-Bildpunkten, damit jede Kante scharf steht ----
  function vermessen() {
    const breite = flaeche.clientWidth;
    if (breite < 120) return false;
    ma = Math.min(window.devicePixelRatio || 1, 2);
    h = Math.max(1, Math.round(ma));
    // Das Rastermass gibt das CSS je Breite vor; passt die Figur so nicht in die Tafel, wird es kleiner.
    const soll = parseFloat(getComputedStyle(halter).getPropertyValue("--rw-p")) || 2;
    const ueber = Math.round(4 * ma);
    p = Math.floor(Math.min(soll * ma, (breite * ma - 2 * ueber) / (2 * HALB + 1)) + 0.001);
    if (p < 1) return false;
    feder = clamp(p / ma / 2, 1, 1.5);            // die Linie der Dichte wird mit dem Raster feiner
    const halbe = (HALB + 0.5) * p;
    B = (2 * HALB + 1) * p + 2 * ueber; H = REIHEN * p + h;
    Xc = ueber + Math.round(halbe);
    Yb = H - h;
    // die Flaeche bekommt genau die Hoehe der Figur; die Figur steht mittig in der Tafel
    const hoch = H / ma + "px";
    if (flaeche.style.height !== hoch) flaeche.style.height = hoch;
    const links = Math.round((breite * ma - B) / 2) / ma;
    leinwand.width = B; leinwand.height = H;
    leinwand.style.left = links + "px";
    leinwand.style.width = B / ma + "px"; leinwand.style.height = H / ma + "px";
    // der Knopf ist so breit wie die Grundlinie und steht auf ihr; oben endet er 12 px ueber dem Scheitel
    const oben = Math.max(0, (Yb - GIPFEL * p) / ma - 12);
    knopf.style.left = links + (Xc - halbe) / ma + "px"; knopf.style.width = 2 * halbe / ma + "px";
    knopf.style.top = oben + "px"; knopf.style.height = (Yb + h) / ma - oben + "px";
    // Die Linie der Dichte endet, wo sie sich der Grundlinie bis auf ihre eigene Staerke naehert: laege sie
    // auf ihr, wirkte die Grundlinie an beiden Enden dicker.
    ende = Math.min(halbe, SIGMA * p * Math.sqrt(2 * Math.log(GIPFEL * p / (1.5 * feder * ma))));
    verlauf = null;
    return true;
  }

  // ---- Zeichnen: das Bild ist eine Funktion der Zeit ----
  // Ein Balken: n Zahlen in w Spalten, linke Kante bei x (Bildpunkte der Leinwand), fuer die Klasse j.
  // Volle Reihen als eine Flaeche, darauf die angefangene Reihe.
  function balken(x, w, n, j) {
    const voll = Math.floor(n / w), rest = n - voll * w;
    if (voll) k.fillRect(x, Yb - voll * p, w * p, voll * p);
    if (rest) k.fillRect(x + anfang(j, rest, w) * p, Yb - (voll + 1) * p, rest * p, p);
  }
  // Eine Stufe in Ruhe: jede Klasse ein Balken ihrer Zahl
  function stand(s) {
    const w = 2 * BREITE[s] / 3;
    for (let f = -RAND[s]; f <= RAND[s]; f++) {
      k.globalAlpha = s || Math.abs(f) < 2 ? 1 : TON;
      balken(Xc + (BREITE[s] * f - w / 2) * p, w, zahl[s][f + RAND[s]], f);
    }
  }
  // Der Umzug zwischen zwei Stufen, tt Sekunden nach seinem Beginn. Jeder Balken der groeberen Stufe ist
  // dasselbe wie die Streifen seiner feineren Klassen, dicht nebeneinander und gleich hoch. Teilen: erst
  // ruecken die Streifen auseinander, dann setzt sich jeder auf seine eigene Zahl. Vereinen: erst gleichen
  // sich die Hoehen an, dann schliessen sich die Luecken. Jeder Streifen bleibt dabei eine volle Flaeche;
  // nichts fliegt, nichts liegt uebereinander, und an beiden Enden stimmt jede Zahl.
  function umzug(tt, von, nach) {
    const teilen = nach > von, F = teilen ? nach : von, C = teilen ? von : nach;
    const K = BREITE[C] / BREITE[F], w = 2 * BREITE[F] / 3, W = K * w;
    for (let f = -RAND[F]; f <= RAND[F]; f++) {
      const j = Math.round(f / K), q = f - K * j + (K - 1) / 2, j0 = Math.abs(Math.round(f * BREITE[F] / KLASSE));
      // was vom groben Balken in diesem Streifen liegt: seine vollen Reihen und sein Stueck der angefangenen
      const nj = zahl[C][j + RAND[C]], voll = Math.floor(nj / W), rest = nj - voll * W, a = anfang(j, rest, W);
      const grob = voll * w + clamp(Math.min(a + rest, (q + 1) * w) - Math.max(a, q * w), 0, w), fein = zahl[F][f + RAND[F]];
      const u = tt - STAFFEL * j0;                 // die Mitte fuehrt
      const offen = teilen ? aus(u / D_FELD) : 1 - aus((u - D_FELD) / D_FELD);
      const eigen = teilen ? weich((u - D_FELD) / D_FELD) : 1 - weich(u / D_FELD);
      const xa = BREITE[C] * j - W / 2 + q * w, xb = BREITE[F] * f - w / 2;
      // die Auslaeufe sind nur in der ersten Stufe heller
      const hell = von && nach ? 0 : (teilen ? 1 - clamp(u / D_FELD / 2, 0, 1) : clamp(u / D_FELD / 2, 0, 1));
      k.globalAlpha = j0 < 2 ? 1 : 1 - (1 - TON) * hell;
      balken(Xc + Math.round((xa + (xb - xa) * offen) * p), w, Math.round(grob + (fein - grob) * eigen), f);
    }
  }

  function zeichnen(t) {
    const halbe = (HALB + 0.5) * p;
    k.clearRect(0, 0, B, H);
    k.fillStyle = punkte;
    if (t < T_TEIL[0]) stand(0);
    else {
      const [von, nach, beginn] = t < T_TEIL[1] ? [0, 1, T_TEIL[0]] : t < T_HEIM ? [1, 2, T_TEIL[1]] : [2, 0, T_HEIM];
      if (t < beginn + D_UMZUG) umzug(t - beginn, von, nach); else stand(nach);
    }
    k.globalAlpha = 1;

    // Die genaue Dichte: eine Linie aus der Mitte nach beiden Seiten. Ueber den Balken ist ihr eine Gasse
    // freigeraeumt (ausgestanzt, nicht uebermalt: das Papier der Tafel scheint durch), damit sie frei steht;
    // in den flachen Auslaeufen nicht -- dort naehme die Gasse die niedrigen Balken weg. An ihren Enden
    // laeuft die Linie aus.
    if (t > T_KURVE) {
      const w = aus((t - T_KURVE) / D_KURVE) * ende, kurve = (x) => Yb - GIPFEL * p * Math.exp(-x * x / (2 * SIGMA * SIGMA * p * p));
      const weg = new Path2D();
      for (let x = -w; x < w; x += 2) weg.lineTo(Xc + x, kurve(x));
      weg.lineTo(Xc + w, kurve(w));
      if (!verlauf) {
        const klar = (tinte.match(/[\d.]+/g) || []).slice(0, 3), aus0 = klar.length === 3 ? "rgba(" + klar.join(",") + ",0)" : "transparent";
        const s = Math.min(0.25, 14 * ma / ende);
        verlauf = k.createLinearGradient(Xc - ende, 0, Xc + ende, 0);
        [[0, aus0], [s, tinte], [1 - s, tinte], [1, aus0]].forEach(([o, f]) => verlauf.addColorStop(o, f));
      }
      k.lineJoin = k.lineCap = "round";
      k.save();
      k.beginPath(); k.rect(0, 0, B, Yb - 5 * p); k.clip();
      k.globalCompositeOperation = "destination-out"; k.lineWidth = 3 * feder * ma; k.stroke(weg);
      k.restore();
      k.save();
      k.beginPath(); k.rect(0, 0, B, Yb); k.clip();   // nichts unter der Grundlinie
      k.strokeStyle = verlauf; k.lineWidth = feder * ma; k.stroke(weg);
      k.restore();
    }

    // Grundlinie zuletzt, damit nichts sie anschneidet; so lang wie die Figur, vom ersten Bild an.
    k.fillStyle = tinte;
    k.globalAlpha = 0.85;
    k.fillRect(Math.round(Xc - halbe), Yb, Math.round(2 * halbe), h);
    k.globalAlpha = 1;
  }

  // ---- Ablauf: nur wenn die Figur im Bild und das Fenster vorn ist; in Ruhe laeuft nichts ----
  function schritt(jetzt) {
    takt = 0;
    zeit = Math.min(T_ENDE, zeit + Math.min(0.05, (jetzt - letzter) / 1000));
    letzter = jetzt;
    zeichnen(zeit);
    if (zeit < T_ENDE) takt = requestAnimationFrame(schritt);
    else benennen();
  }
  function weiter() {
    if (takt || !sichtbar || !los || document.hidden || ruhig() || zeit >= T_ENDE || !B) return;
    letzter = performance.now();
    takt = requestAnimationFrame(schritt);
  }
  function halt() { if (takt) cancelAnimationFrame(takt); takt = 0; }
  // Bevor der Lauf beginnt, steht das Zeichen schon in voller Tinte da (sein erstes Bild).
  const bild = () => zeichnen(zeit);
  function einrichten() {
    farbenLesen();
    knopf.hidden = ruhig();                       // ohne Bewegung gibt es nichts neu zu starten
    if (ruhig()) { halt(); zeit = T_ENDE; }
    benennen();
    if (vermessen()) { bild(); weiter(); }
  }
  // Ein Klick haelt das laufende Bild an (es springt in seine Ruhe), der naechste laesst es von vorn laufen:
  // was sich laenger als ein paar Sekunden von selbst bewegt, muss sich anhalten lassen.
  knopf.addEventListener("click", () => {
    if (ruhig()) return;
    const ziel = los && zeit < T_ENDE ? T_ENDE : 0;
    halt(); los = true;
    halter.classList.add("ist-neu");              // kurz ausblenden, dann das neue Bild
    window.setTimeout(() => { zeit = ziel; benennen(); if (B) zeichnen(zeit); halter.classList.remove("ist-neu"); weiter(); }, 170);
  });

  einrichten();
  if ("IntersectionObserver" in window) {
    // Der Lauf beginnt einmal je Besuch, wenn die ganze Figur bis zur Grundlinie im Bild steht -- sonst
    // spielte der Anfang unter dem Rand; ist das Fenster niedriger als die Figur, wenn sie es fuellt. Er
    // ruht, sobald nichts mehr von ihr zu sehen ist, und geht beim Wiederkommen dort weiter.
    new IntersectionObserver((e) => {
      const x = e[e.length - 1], f = x.rootBounds ? x.rootBounds.height : innerHeight;
      sichtbar = x.intersectionRatio > 0;
      if (!los && sichtbar && x.intersectionRect.height >= 0.97 * Math.min(x.boundingClientRect.height, f)) {
        los = true; benennen();
      }
      if (sichtbar) weiter(); else halt();
    }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 0.9, 0.98] }).observe(knopf);
  } else { sichtbar = los = true; weiter(); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) halt(); else weiter(); });
  const neuMessen = () => { if (vermessen()) bild(); };
  if ("ResizeObserver" in window) new ResizeObserver(neuMessen).observe(tafel);
  else window.addEventListener("resize", neuMessen);
  if (stillWunsch.addEventListener) stillWunsch.addEventListener("change", einrichten);
  // Farben wechseln mit der Darstellung (hell/dunkel: der Schalter setzt data-theme) und mit dem Kontrastdesign
  const umfaerben = () => { farbenLesen(); if (B) bild(); };
  new MutationObserver(umfaerben).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const kontrast = window.matchMedia("(forced-colors: active)");
  if (kontrast.addEventListener) kontrast.addEventListener("change", umfaerben);
})();
