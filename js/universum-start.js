// ---------- Startseite: welche Fassung der Reise laeuft ----------
// Die Reise durchs All gibt es in zwei Fassungen:
//   js/kino/*.js    das gerechnete Bild in WebGL 2 (Licht, Lichthoefe, Filmkurve) -- fuer jeden
//                   Browser, der WebGL 2 mit der Grafikkarte kann
//   js/universum.js die gezeichnete Fassung (Leinwand 2D) -- fuer alle anderen, und als Rueckfall,
//                   wenn im Kino etwas scheitert (ein Shader, den eine Karte nicht uebersetzt)
// Diese Datei entscheidet und laedt nur die Fassung, die laeuft. Ohne JavaScript steht der Hero
// wie gewohnt, darunter das Zeichen auf Schwarz (css/style.css, .universum-ohne-js).
(function () {
  "use strict";
  var abschnitt = document.getElementById("universum");
  if (!abschnitt) return;
  var dieses = document.currentScript;
  // Ordner und Versionsstempel dieser Datei gelten auch fuer die nachgeladenen (auch von en/ aus)
  var ordner = "js/", stempel = "";
  try { var u = new URL(dieses.src); stempel = u.search; ordner = new URL(".", u).href; } catch (e) {}

  // Der Abspann (das Inhaltsverzeichnis auf Schwarz nach der Reise) ist dieselbe Nacht wie die Buehne:
  // solange er unter der Kopfzeile liegt, traegt sie weiter die Nacht-Toene, solange er unter der
  // Fragen-Blase liegt, diese. Eigene Klassen (nicht ist-im-all), damit sich Reise und Abspann die
  // Klasse nicht gegenseitig nehmen. Gilt fuer beide Fassungen der Reise.
  (function () {
    var abspann = document.querySelector(".abspann");
    if (!abspann || !("IntersectionObserver" in window)) return;
    var wurzel = document.documentElement;
    function streifen(klasse, rand) {
      new IntersectionObserver(function (eintraege) {
        wurzel.classList.toggle(klasse, eintraege[eintraege.length - 1].isIntersecting);
      }, { rootMargin: rand }).observe(abspann);
    }
    // der oberste Streifen des Fensters (dort steht die Kopfzeile), der unterste (dort die Blase)
    streifen("ist-im-abspann-oben", "0px 0px -94% 0px");
    streifen("ist-im-abspann-unten", "-94% 0px 0px 0px");
  })();

  // Der Abschnitt bekommt seinen Scrollweg sofort, nicht
  // erst, wenn das Kino eingerichtet ist: sonst stellt der Browser beim Neuladen die alte Scrollstelle
  // auf einer noch kurzen Seite wieder her und landet falsch. Bei reduzierter Bewegung steht gleich
  // die kurze Fassung. (Beide Fassungen der Reise setzen diese Klassen danach ohnehin selbst.)
  abschnitt.classList.add("ist-aktiv");
  try { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) abschnitt.classList.add("ist-still"); } catch (e) {}

  var alteFassungGeladen = false;
  function alteFassung() {
    if (alteFassungGeladen) return;
    alteFassungGeladen = true;
    var K = window.JKHDKino;
    if (K) { K.aus = true; if (K.anhalten) K.anhalten(); }
    // Eine Leinwand kann nur eine Art Zeichenflaeche tragen: hat das Kino sie schon belegt, bekommt
    // die gezeichnete Fassung eine frische
    var leinwand = abschnitt.querySelector(".universum-leinwand");
    if (leinwand && (belegt || (K && K.gl))) leinwand.parentNode.replaceChild(leinwand.cloneNode(false), leinwand);
    var spruch = abschnitt.querySelector(".universum-schluss");
    if (spruch) spruch.parentNode.removeChild(spruch);
    abschnitt.classList.remove("ist-kino");
    document.documentElement.classList.remove("ist-im-all");
    var hero = abschnitt.querySelector(".universum-hero");
    if (hero) { hero.style.opacity = ""; hero.classList.remove("ist-weg"); }
    var s = document.createElement("script");
    s.src = ordner + "universum.js" + stempel;
    document.body.appendChild(s);
  }

  // Geprueft wird gleich an der Leinwand der Buehne, mit den Einstellungen des Kinos: das Kino
  // bekommt spaeter genau diese Zeichenflaeche wieder (eine zweite anzulegen kostete beim Laden
  // der Seite jedes Mal einen spuerbaren Augenblick). Taugt sie nicht, bekommt die gezeichnete
  // Fassung eine frische Leinwand (siehe alteFassung).
  var belegt = false, probe = null;
  function kannKino() {
    try {
      var leinwand = abschnitt.querySelector(".universum-leinwand");
      if (!leinwand) return false;
      // failIfMajorPerformanceCaveat: ohne Grafikkarte (nur gerechnet) lieber die gezeichnete Fassung
      var gl = leinwand.getContext("webgl2", {
        alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
        preserveDrawingBuffer: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true
      });
      if (!gl) return false;
      belegt = true;
      probe = gl;
      return gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
    } catch (e) { return false; }
  }
  // Die erste Zeichenflaeche mit WebGL kostet den Browser einmal viel: er startet dafuer die
  // Grafikkarte, und getContext haelt die Seite so lange an; deren Einrichten laeuft danach noch eine
  // Weile nebenher, und die erste Frage, auf die die Seite eine Antwort der Karte braucht (eine
  // Erweiterung, ein Programm), wartet dann mit. Ohne Vorkehrung sind das zwei Stillstaende von je
  // etwa einer Drittelsekunde gleich nach dem Laden. Darum zahlt diesen Anfang ein Helfer im
  // Hintergrund (ein Worker mit einer Leinwand ausserhalb der Seite): er legt eine Zeichenflaeche an
  // und wartet einmal auf die Karte. Waehrenddessen bleibt die Seite frei; danach ist die Karte
  // wach, und die Pruefung unten an der Leinwand der Buehne geht schnell. Kann der Browser das
  // nicht (kein OffscreenCanvas), wird ohne Helfer gleich geprueft. Hoechstens vier Sekunden.
  var VORWAERMEN = "try{var g=new OffscreenCanvas(1,1).getContext('webgl2',{powerPreference:'high-performance'," +
    "failIfMajorPerformanceCaveat:true});if(g){g.getExtension('EXT_color_buffer_float');" +
    "g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));}}catch(e){}postMessage(1);";
  function vorwaermen(weiter) {
    var helfer = null, adresse = "", gerufen = false, uhr = 0;
    function dann() {
      if (gerufen) return;
      gerufen = true;
      clearTimeout(uhr);
      weiter();
      // (erst nach der Pruefung beenden: solange haelt seine Zeichenflaeche die Karte wach)
      if (helfer) setTimeout(function () { try { helfer.terminate(); } catch (e) {} if (adresse) URL.revokeObjectURL(adresse); }, 0);
    }
    if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined" || !window.Blob || !window.URL) { weiter(); return; }
    try {
      adresse = URL.createObjectURL(new Blob([VORWAERMEN], { type: "text/javascript" }));
      helfer = new Worker(adresse);
      helfer.onmessage = dann;
      helfer.onerror = dann;
      uhr = setTimeout(dann, 4000);
    } catch (e) { helfer = null; dann(); }
  }

  // Alle Dateien gleichzeitig holen (schon waehrend der Helfer wartet), in dieser Reihenfolge
  // ausfuehren (async = false); los geht es, wenn sie da sind UND die Leinwand geprueft ist
  var DATEIEN = ["kern", "bahn", "vorspann", "raum", "planeten", "erde", "halle", "schirm", "ablauf"];
  var offen = DATEIEN.length, gescheitert = false, geprueft = false;
  vorwaermen(function () {
    if (gescheitert) return;
    if (!kannKino()) { gescheitert = true; alteFassung(); return; }
    geprueft = true;
    if (offen === 0) fertig();
  });
  // (ohne Helfer ist schon entschieden: ohne WebGL 2 wird nichts vom Kino geholt)
  if (gescheitert) return;
  function fertig() {
    if (gescheitert) return;
    gpuBereit(starten);
  }
  // Auch nach dem Aufwachen laeuft das Einrichten der Karte noch nebenher: ein Zaun hinter allem,
  // was bisher bestellt ist, und erst wenn er erreicht ist, richtet sich das Kino ein. Nach seinem
  // Stand wird ohne Warten gefragt (ein Zaun meldet sich im naechsten Durchlauf der
  // Ereignisschleife), die Seite bleibt also frei. Solange bleibt der Hero stehen; das erste Bild kommt
  // dadurch nicht spaeter, denn bis dahin haette die Karte ohnehin nichts uebersetzt.
  // Hoechstens drei Sekunden.
  function gpuBereit(weiter) {
    var gl = probe, zaun = null;
    try { zaun = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { zaun = null; }
    if (!zaun) { weiter(); return; }
    var seit = performance.now();
    (function schauen() {
      var da = true;
      try { da = gl.isContextLost() || gl.getSyncParameter(zaun, gl.SYNC_STATUS) === gl.SIGNALED; } catch (e) { da = true; }
      if (!da && performance.now() - seit < 3000) { setTimeout(schauen, 16); return; }
      try { gl.deleteSync(zaun); } catch (e) {}
      weiter();
    })();
  }
  function starten() {
    if (gescheitert || alteFassungGeladen) return;
    var K = window.JKHDKino, laeuft = false;
    try {
      // scheitert spaeter etwas (eine Szene, ein Bild), uebernimmt die gezeichnete Fassung
      K.beiFehler = alteFassung;
      laeuft = !!K && !!K.los && K.los();
    } catch (e) { laeuft = false; }
    if (!laeuft) alteFassung();
  }
  DATEIEN.forEach(function (name) {
    var s = document.createElement("script");
    s.async = false;
    s.src = ordner + "kino/" + name + ".js" + stempel;
    s.onload = function () { if (--offen === 0 && geprueft) fertig(); };
    s.onerror = function () { if (!gescheitert) { gescheitert = true; alteFassung(); } };
    document.body.appendChild(s);
  });
})();
