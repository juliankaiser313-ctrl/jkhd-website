/* Kuerzel unter den Knoepfen der Startseite: JKHD erscheint, die Bedeutung schiebt sich Buchstabe fuer Buchstabe
   dazwischen (Just Know How to Dominate), steht, rutscht wieder zu JKHD zusammen und verblasst. Einmal je Aufruf
   der Seite, keine Schleife.

   Dieses Skript setzt nur Klassen und Zeitgeber; die Bewegung machen die Uebergaenge in css/kuerzel.css. Alle
   Zeiten stehen hier in ZEIT und werden als Variablen auf das Element geschrieben.

   Start: sobald der Auftakt der Startseite vorbei ist (Klasse auftakt-aus an #universum, Ereignis
   jkhd-auftakt-ende); steht die Klasse schon, sofort. Als Netz spaetestens 6 s, nachdem die geladene Seite
   sichtbar ist. Bei reduzierter Bewegung nie. Das Scrollen bleibt unberuehrt: die Zeile sitzt im Hero und blendet
   mit ihm aus.

   Fuer Standbilder: window.JKHDKuerzel.zeige(sekunden) springt in den Zustand zu dieser Zeit und haelt ihn an. */
(function () {
  "use strict";

  var el = document.querySelector(".hero-kuerzel");
  if (!el) return;

  // Alle Zeiten in Sekunden.
  var ZEIT = {
    ein: 0.6,         // JKHD blendet ein
    atem: 0.2,        // kurzer Halt, dann geht die Bedeutung auf
    auf: 1.6,         // vom ersten bis zum letzten Zeichen der Bedeutung
    aufZeichen: 0.45, // ein einzelnes Zeichen beim Aufgehen
    stehen: 10,       // das Ausgeschriebene steht
    zu: 1.0,          // zurueck zu JKHD (vom Ende her)
    zuZeichen: 0.35,  // ein einzelnes Zeichen beim Zusammenrutschen
    aus: 2.0,         // JKHD verblasst
    netz: 6           // spaetester Start ab Laden und Sichtbarkeit, falls das Signal des Auftakts ausbleibt
  };
  var T_AUF = ZEIT.ein + ZEIT.atem;
  var T_ZU = T_AUF + ZEIT.auf + ZEIT.stehen;
  var T_AUS = T_ZU + ZEIT.zu;
  var T_ENDE = T_AUS + ZEIT.aus;

  var ruhig = false;
  try { ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (ruhig) return;

  // Die Zeichen der Bedeutung zaehlen in Lesereihenfolge (--i); die vier Anfangsbuchstaben tragen die Nummer des
  // Zeichens vor ihnen, damit ihre Sperrung mit ihm aufgeht.
  var rest = 0, letzter = 0, kinder = el.children;
  for (var n = 0; n < kinder.length; n++) {
    if (kinder[n].classList.contains("k-g")) {
      kinder[n].style.setProperty("--i", String(letzter));
    } else {
      kinder[n].style.setProperty("--i", String(rest));
      letzter = rest;
      rest++;
    }
  }
  var spanne = Math.max(1, rest - 1);
  el.style.setProperty("--k-ein", ZEIT.ein + "s");
  el.style.setProperty("--k-aus", ZEIT.aus + "s");
  el.style.setProperty("--k-auf-d", ZEIT.aufZeichen + "s");
  el.style.setProperty("--k-auf-s", ((ZEIT.auf - ZEIT.aufZeichen) / spanne).toFixed(4) + "s");
  el.style.setProperty("--k-zu-d", ZEIT.zuZeichen + "s");
  el.style.setProperty("--k-zu-s", ((ZEIT.zu - ZEIT.zuZeichen) / spanne).toFixed(4) + "s");

  var gestartet = false, fertig = false, uhren = [], beginn = 0, phase = "warten";
  var abschnitt = document.getElementById("universum");

  function planen(sek, f) { uhren.push(setTimeout(f, Math.round(sek * 1000))); }
  function uhrenWeg() { for (var i = 0; i < uhren.length; i++) clearTimeout(uhren[i]); uhren = []; }

  // Passt die Zeile ganz geoeffnet auf die Buehne, ohne die Fragen-Blase zu beruehren? Gemessen wird eine
  // unsichtbare, sofort geoeffnete Kopie. Die Buehne steht beim Zeigen am Platz unter der Kopfzeile; ist sie
  // weggescrollt, wird auf diese Lage zurueckgerechnet (die Blase ist fest am Fenster).
  function passt() {
    var buehne = el.closest(".universum-buehne") || el.parentNode;
    var kopie = el.cloneNode(true);
    kopie.hidden = false;
    kopie.classList.add("ist-offen", "ohne-uebergang");
    kopie.style.visibility = "hidden";
    for (var i = 0; i < kopie.children.length; i++) {
      kopie.children[i].style.removeProperty("width");
      kopie.children[i].style.removeProperty("margin-left");
      kopie.children[i].style.removeProperty("margin-right");
    }
    el.parentNode.insertBefore(kopie, el.nextSibling);
    var b = buehne.getBoundingClientRect();
    var zeile = kopie.getBoundingClientRect();
    var r = document.createRange();
    r.selectNodeContents(kopie);
    var inhalt = r.getBoundingClientRect();
    kopie.parentNode.removeChild(kopie);
    var oben = parseFloat(getComputedStyle(buehne).top);
    var dy = isNaN(oben) ? 0 : oben - b.top;
    var k = { l: inhalt.left, r: inhalt.right, o: zeile.top + dy, u: zeile.bottom + dy };
    var bu = { l: b.left, r: b.right, o: b.top + dy, u: b.bottom + dy };
    if (k.l < bu.l + 8 || k.r > bu.r - 8 || k.u > bu.u - 8) return false;
    // Zur Fragen-Blase bleibt Luft, nach oben wie zur Seite: beruehrte die Zeile sie fast, stuende sie eingeklemmt
    // zwischen Knopf und Blase; dann lieber gar nicht. Sechs Bildpunkte reichen, damit sie auf den ueblichen
    // Handys im Hochformat erscheint (dort endet sie knapp ueber oder neben der Blase).
    var blase = document.querySelector(".helper-btn"), luft = 6;
    if (blase) {
      var h = blase.getBoundingClientRect();
      if (h.width && k.r > h.left - luft && k.l < h.right + luft && k.u > h.top - luft && k.o < h.bottom + luft) return false;
    }
    return true;
  }

  function nachMessen() {
    if (!gestartet || fertig || el.hidden) return;
    el.classList.toggle("ist-zu-eng", !passt());
  }
  var messRahmen = 0;
  function beiGroesse() {
    if (messRahmen) return;
    messRahmen = requestAnimationFrame(function () { messRahmen = 0; nachMessen(); });
  }

  function ende() {
    uhrenWeg();
    fertig = true;
    gestartet = true;
    phase = "vorbei";
    el.hidden = true;
    el.classList.remove("ist-da", "ist-offen", "ist-aus", "ist-zu-eng", "ohne-uebergang");
    window.removeEventListener("resize", beiGroesse);
  }

  function ablauf() {
    if (gestartet) return;
    gestartet = true;
    el.hidden = false;
    if (!passt()) { ende(); phase = "zu-eng"; return; }
    beginn = performance.now();
    void el.offsetWidth;   // Ausgangszustand festschreiben, damit das Einblenden als Uebergang laeuft
    el.classList.add("ist-da");
    phase = "ein";
    window.addEventListener("resize", beiGroesse);
    planen(T_AUF, function () { el.classList.add("ist-offen"); phase = "auf"; });
    planen(T_ZU, function () { el.classList.remove("ist-offen"); phase = "zu"; });
    planen(T_AUS, function () { el.classList.add("ist-aus"); phase = "aus"; });
    planen(T_ENDE, ende);
  }

  // f, sobald die Seite sichtbar ist (sofort, wenn sie es schon ist). Mehrfache Anfragen warten gemeinsam.
  var wartende = [];
  function wennSichtbar(f) {
    if (!document.hidden) { f(); return; }
    wartende.push(f);
    if (wartende.length > 1) return;
    document.addEventListener("visibilitychange", function warten() {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", warten);
      var liste = wartende;
      wartende = [];
      for (var i = 0; i < liste.length; i++) liste[i]();
    });
  }

  // Das Netz zaehlt ab dem Moment, in dem die Seite sichtbar ist -- so wie der Auftakt seine Uhr erst dann
  // startet. In einem im Hintergrund geoeffneten Tab liefe die Zeile sonst unter dem noch schwarzen Hero ab.
  var netzUhr = 0;
  function netz() {
    clearTimeout(netzUhr);
    netzUhr = setTimeout(starten, ZEIT.netz * 1000);
  }

  // Nicht in einem verdeckten Tab beginnen: dort sieht es niemand. Wird die Seite sichtbar, beginnt die Zeile nur,
  // wenn der Auftakt schon vorbei ist; sonst wartet sie auf sein Signal, mit dem Netz ab diesem Moment.
  function starten() {
    if (gestartet) return;
    if (document.hidden) { wennSichtbar(weiter); return; }
    ablauf();
  }
  function weiter() {
    if (gestartet) return;
    if (abschnitt && abschnitt.classList.contains("auftakt-aus")) ablauf();
    else netz();
  }

  if (abschnitt && abschnitt.classList.contains("auftakt-aus")) {
    starten();
  } else {
    document.addEventListener("jkhd-auftakt-ende", starten);
    var nachLaden = function () { wennSichtbar(netz); };
    if (document.readyState === "complete") nachLaden();
    else window.addEventListener("load", nachLaden);
  }

  // Aus dem Zwischenspeicher fuer Vor und Zurueck: nicht noch einmal abspielen, gleich der Endzustand.
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) ende(); });

  // Standbild zu einer Zeit (Sekunden ab dem Erscheinen): die Uebergaenge der laufenden Stufe werden angehalten und
  // auf ihre Stelle gesetzt, damit auch Zwischenzustaende genau stehen.
  function zeige(sek) {
    uhrenWeg();
    gestartet = true;
    fertig = false;
    el.hidden = false;
    var stufen = [
      [0, "ein", [], ["ist-da"]],
      [T_AUF, "auf", ["ist-da"], ["ist-da", "ist-offen"]],
      [T_ZU, "zu", ["ist-da", "ist-offen"], ["ist-da"]],
      [T_AUS, "aus", ["ist-da"], ["ist-da", "ist-aus"]]
    ];
    var teile = [el].concat([].slice.call(el.children));
    for (var w = 0; w < teile.length; w++) {
      teile[w].style.removeProperty("opacity");
      teile[w].style.removeProperty("width");
      teile[w].style.removeProperty("margin-left");
      teile[w].style.removeProperty("margin-right");
    }
    if (sek >= T_ENDE) { ende(); return phase; }
    var s = stufen[0];
    for (var i = 0; i < stufen.length; i++) if (sek >= stufen[i][0]) s = stufen[i];
    el.className = "hero-kuerzel ohne-uebergang " + s[2].join(" ");
    void el.offsetWidth;
    el.classList.remove("ohne-uebergang");
    void el.offsetWidth;
    el.className = "hero-kuerzel " + s[3].join(" ");
    phase = s[1];
    // Die Uebergaenge der Stufe an die Stelle setzen, ihre Werte als feste Angabe uebernehmen und sie dann
    // beenden: so bleibt das Bild stehen, auch wenn spaeter etwas den Stil neu berechnet.
    if (el.getAnimations) {
      var lauf = el.getAnimations({ subtree: true }), fest = [];
      for (var a = 0; a < lauf.length; a++) {
        lauf[a].pause();
        lauf[a].currentTime = Math.max(0, sek - s[0]) * 1000;
        var ziel = lauf[a].effect && lauf[a].effect.target, merkmal = lauf[a].transitionProperty;
        if (ziel && merkmal) fest.push([ziel, merkmal, getComputedStyle(ziel).getPropertyValue(merkmal)]);
      }
      el.classList.add("ohne-uebergang");
      for (var f = 0; f < fest.length; f++) fest[f][0].style.setProperty(fest[f][1], fest[f][2]);
      for (var c = 0; c < lauf.length; c++) lauf[c].cancel();
    }
    el.classList.toggle("ist-zu-eng", !passt());
    return phase;
  }

  window.JKHDKuerzel = {
    zeige: zeige,
    zeiten: ZEIT,
    stand: function () {
      return {
        phase: phase,
        sekunden: gestartet && !fertig && beginn ? Math.round(performance.now() - beginn) / 1000 : null,
        sichtbar: !el.hidden,
        klassen: el.className
      };
    }
  };
})();
