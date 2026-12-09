// ---------- Vitrine: Urkunden unter Glas ----------
// Drei Dinge, alle als Schicht ueber Links, die auch ohne dieses Skript funktionieren:
//   1. Jede Urkunde bekommt ihr Seitenverhaeltnis als --zert-v (das Blatt passt damit in jeden Rahmen).
//   2. Mit feinem Zeiger folgen Licht und Glanz im Rahmen dem Zeiger (--vx, --vy).
//   3. Ein Klick auf eine Urkunde oeffnet sie gross im Betrachter, statt die Bilddatei aufzurufen:
//      sie waechst von ihrem Platz in der Karte, laesst sich vergroessern und verschieben, und
//      die Nachbarn derselben Reihe sind einen Schritt entfernt. Die volle Datei wird erst dann
//      geladen. Mit Strg, Umschalt, Alt oder der mittleren Taste gilt der Link wie immer.
//      Geschlossen wird mit dem Kreuz, mit Escape, mit einem Klick neben das Blatt, mit "zurueck" -- und am
//      Handy, indem der Finger das Blatt nach oben oder unten wegzieht.
// Nichts wird gespeichert, nichts von fremden Servern geladen; die Seite dahinter bleibt, wie sie ist.
(function () {
  "use strict";

  var wurzel = document.documentElement;
  var rahmen = Array.prototype.slice.call(document.querySelectorAll("a.zert-bild"));
  if (!rahmen.length) return;

  var EN = wurzel.lang === "en";
  function T(de, en) { return EN ? en : de; }
  function abfrage(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
  var ruhig = abfrage("(prefers-reduced-motion: reduce)");
  var fein = abfrage("(hover: hover) and (pointer: fine)");
  function bildIn(link) { return link.querySelector("img"); }

  // ---- 1. Seitenverhaeltnis ----
  // Aus den Massen im HTML, nicht aus der geladenen Datei: der Wert steht, bevor ein Bild da ist.
  rahmen.forEach(function (link) {
    var bild = bildIn(link);
    var b = bild && Number(bild.getAttribute("width")), h = bild && Number(bild.getAttribute("height"));
    if (b > 0 && h > 0) link.style.setProperty("--zert-v", (b / h).toFixed(4));
  });

  // ---- 2. Licht und Glanz ----
  // Ein Rahmen zur Zeit, hoechstens eine Messung je Bild. Bei reduzierter Bewegung und ohne feinen
  // Zeiger bleibt es beim ruhigen Zustand aus dem Stylesheet.
  var imLicht = null, zx = 0, zy = 0, lichtBild = 0;
  function lichtSetzen() {
    lichtBild = 0;
    if (!imLicht) return;
    var r = imLicht.getBoundingClientRect();
    if (!r.width || !r.height) return;
    imLicht.style.setProperty("--vx", ((zx - r.left) / r.width).toFixed(3));
    imLicht.style.setProperty("--vy", ((zy - r.top) / r.height).toFixed(3));
  }
  function lichtAn(e) {
    if (e.pointerType === "touch" || !fein.matches || ruhig.matches) return;
    imLicht = e.currentTarget;
    zx = e.clientX; zy = e.clientY;
    if (e.type === "pointerenter") lichtSetzen();   // erst die Stelle, dann das Licht: es geht dort an, wo der Zeiger ist
    else if (!lichtBild) lichtBild = requestAnimationFrame(lichtSetzen);
    imLicht.classList.add("ist-im-licht");
  }
  function lichtAus(e) {
    e.currentTarget.classList.remove("ist-im-licht");
    if (imLicht === e.currentTarget) imLicht = null;
  }
  if (window.PointerEvent) {
    rahmen.forEach(function (link) {
      if (link.closest(".zert-breit")) return;   // der Auszug liegt nicht unter Glas
      link.addEventListener("pointerenter", lichtAn);
      link.addEventListener("pointermove", lichtAn);
      link.addEventListener("pointerleave", lichtAus);
    });
  }

  // ---- 3. Der Betrachter ----
  // Ohne Zeiger-Ereignisse, Web-Animationen oder inert (die Seite dahinter muss stillgelegt werden koennen)
  // bleibt der Link, was er ist.
  if (!window.PointerEvent || !("animate" in Element.prototype) || !("inert" in HTMLElement.prototype)) return;

  var DAUER = 400, DAUER_MITTEL = 240, DAUER_KURZ = 160;       // --t-feld, --t-mittel, --t-kurz
  var AUS = "cubic-bezier(0.16, 1, 0.3, 1)", EIN = "cubic-bezier(0.7, 0, 0.84, 0)";   // --ease-out, --ease-in
  var NACHLAUF = 70;                                           // die aeusseren Blenden folgen der mittleren

  var v = null, teile = {};        // der Betrachter und seine Teile, gebaut beim ersten Oeffnen
  var offen = false, imGang = false;   // imGang: Oeffnen oder Schliessen laeuft
  var zuDanach = false;            // Schliessen wurde verlangt, waehrend das Oeffnen noch lief
  var gruppe = [], stelle = 0;     // die Urkunden einer Reihe und die gezeigte
  var gesperrt = [];               // was hinter dem Betrachter inert gesetzt wurde
  var passt = { l: 0, o: 0, b: 0, h: 0 };   // das Blatt in ganzer Ansicht, in Bildpunkten der Buehne
  var raum = { b: 0, h: 0, l: 0, o: 0 };    // die Buehne im Fenster
  var z = 1, x = 0, y = 0, zmax = 2;        // Vergroesserung und Verschiebung um die Mitte der Buehne
  var niedrig = false, knapp = false;       // die Form des Raums (raumForm)
  var bedarf = 0;                           // niedriger Raum: Breite, die die Bedienung an jeder Seite braucht
  var geladen = {};                // volle Dateien, die schon da sind (je Adresse das Bildelement)
  var ladung = 0, ladeUhr = 0;     // Zaehler gegen ueberholte Ladevorgaenge; Uhr fuer den Takt

  function el(tag, klasse, eltern) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (eltern) eltern.appendChild(e);
    return e;
  }
  // Zeichen aus Linien, 24er Feld, Strichstaerke 1,5; die Farbe kommt vom Knopf
  function zeichen(pfad) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + pfad + '"/></svg>';
  }
  function knopf(klasse, name, pfad, eltern) {
    var k = el("button", "vitrine-knopf " + klasse, eltern);
    k.type = "button";
    k.setAttribute("aria-label", name);
    k.innerHTML = zeichen(pfad);
    return k;
  }
  function gilt(k) { return k.getAttribute("aria-disabled") !== "true"; }
  function sperrKnopf(k, aus) { if (aus) k.setAttribute("aria-disabled", "true"); else k.removeAttribute("aria-disabled"); }

  function bauen() {
    if (v) return;
    // die Farben des Raums sind die Nachtwerte der Seite (css/feinschliff.css, .nachtfarben): keine eigene Abschrift
    v = el("div", "vitrine nachtfarben");
    v.hidden = true;
    v.tabIndex = -1;
    v.setAttribute("role", "dialog");
    v.setAttribute("aria-modal", "true");

    // Grund: drei Blenden, die mittlere zuerst
    var blenden = el("div", "vitrine-blenden", v);
    blenden.setAttribute("aria-hidden", "true");
    el("i", "", blenden); el("i", "", blenden); el("i", "", blenden);

    // Kopf: steht genau ueber der Kopfzeile der Seite -- der Takt am Platz des Zeichens, Schliessen am
    // Platz des Menueknopfs
    var kopf = el("div", "vitrine-kopf", v);
    var kopfInnen = el("div", "vitrine-innen", kopf);
    teile.takt = el("div", "vitrine-takt", kopfInnen);
    teile.takt.setAttribute("aria-hidden", "true");
    el("i", "", teile.takt); el("i", "", teile.takt); el("i", "", teile.takt);
    teile.zu = knopf("vitrine-zu", T("Schließen", "Close"), "M6 6l12 12M18 6L6 18", kopfInnen);

    // Buehne mit dem Blatt
    teile.buehne = el("div", "vitrine-buehne", v);
    teile.blatt = el("div", "vitrine-blatt", teile.buehne);
    teile.bild = el("img", "vitrine-bild", teile.blatt);
    teile.bild.draggable = false;
    teile.bild.decoding = "sync";   // die Datei der Karte ist schon da: das Blatt fliegt vom ersten Bild an gefuellt
    teile.bild.addEventListener("load", function () { v.classList.remove("ist-leer"); });
    teile.bild.addEventListener("error", function () { v.classList.remove("ist-leer"); });
    // derselbe Takt noch einmal mitten auf dem Blatt: fuer den Fall, dass es beim Laden noch gar kein Bild hat
    var warte = el("div", "vitrine-takt vitrine-takt-blatt", teile.blatt);
    warte.setAttribute("aria-hidden", "true");
    el("i", "", warte); el("i", "", warte); el("i", "", warte);

    // Fuss: Aussteller und Titel der Karte (woertlich aus der Seite), Blaettern, Vergroessern
    var fuss = el("div", "vitrine-fuss", v);
    var fussInnen = el("div", "vitrine-innen", fuss);
    teile.legende = el("div", "vitrine-legende", fussInnen);
    teile.legende.setAttribute("aria-live", "polite");
    teile.marke = el("span", "vitrine-marke", teile.legende);
    teile.titel = el("span", "vitrine-titel", teile.legende);
    teile.titel.id = "vitrine-titel";
    teile.blaettern = el("div", "vitrine-blaettern", fussInnen);
    teile.vor = knopf("vitrine-vor", T("Vorheriges Bild", "Previous image"), "M14.5 5.5L8 12l6.5 6.5", teile.blaettern);
    teile.zaehler = el("span", "vitrine-zaehler", teile.blaettern);
    teile.weiter = knopf("vitrine-weiter", T("Nächstes Bild", "Next image"), "M9.5 5.5L16 12l-6.5 6.5", teile.blaettern);
    var lupe = el("div", "vitrine-lupe", fussInnen);
    teile.kleiner = knopf("vitrine-kleiner", T("Verkleinern", "Zoom out"), "M5 12h14", lupe);
    teile.groesser = knopf("vitrine-groesser", T("Vergrößern", "Zoom in"), "M12 5v14M5 12h14", lupe);

    document.body.appendChild(v);

    teile.zu.addEventListener("click", function () { schliessen(); });
    teile.vor.addEventListener("click", function () { if (gilt(teile.vor)) blaettern(-1); });
    teile.weiter.addEventListener("click", function () { if (gilt(teile.weiter)) blaettern(1); });
    teile.kleiner.addEventListener("click", function () { if (gilt(teile.kleiner)) stufe(-1); });
    teile.groesser.addEventListener("click", function () { if (gilt(teile.groesser)) stufe(1); });
    // ein Klick neben das Blatt und neben die Bedienung schliesst (auf der Buehne entscheidet die Geste unten)
    v.addEventListener("click", function (e) {
      if (e.target === v || e.target === kopf || e.target === fuss || e.target === kopfInnen || e.target === fussInnen || blenden.contains(e.target)) schliessen();
    });
    v.addEventListener("wheel", rad, { passive: false });
    teile.buehne.addEventListener("pointerdown", zeigerAb);
    teile.buehne.addEventListener("pointermove", zeigerZug);
    teile.buehne.addEventListener("pointerup", zeigerAuf);
    teile.buehne.addEventListener("pointercancel", zeigerAuf);
    // kein Kontextmenue des Fingers auf dem Bild, kein Ziehen des Bilds aus dem Fenster
    teile.buehne.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  // ---- Lage und Mass ----
  function masse(link) {
    var bild = bildIn(link);
    var b = Number(bild.getAttribute("width")) || bild.naturalWidth || 4;
    var h = Number(bild.getAttribute("height")) || bild.naturalHeight || 3;
    return { b: b, h: h };
  }
  // Wie breit die Urkunde in ihrer Karte steht
  function inKarte(link) { return bildIn(link).getBoundingClientRect().width || 0; }
  // Was die Datei hergibt: in ganzer Ansicht wird sie hoechstens 1,25-fach hochgerechnet (in Bildpunkten des
  // Geraets) und zeigt nie mehr Bildpunkte der Seite, als sie selbst breit ist -- unter Glas liegt ein scharfes
  // Blatt. Kleiner als in ihrer Karte steht sie deshalb nie.
  function dateiGrenze(m, k) {
    return Math.max(k, m.b * 1.25 / Math.max(1.25, window.devicePixelRatio || 1));
  }
  function einpassen(m, breite, hoehe, grenze) {
    return Math.max(40, Math.round(Math.min(grenze, breite, hoehe * m.b / m.h)));
  }
  // Raender des Blatts im hohen Raum. Schmal (der Satzspiegel der Seite bis 560 px): das Blatt steht auf dessen
  // Kanten, 20 px vom Rand -- auf einer Linie mit Legende und Pfeil darunter. Flach: 16 px, damit die
  // Schnittmarken (12 px) die Linien von Kopf und Fuss nicht beruehren.
  function raender(r) {
    var schmal = r.width <= 560, flach = r.height < 420;
    return { x: schmal ? 20 : 32, y: flach ? 16 : schmal ? 20 : 32, eng: schmal || flach };
  }
  // Die Form des Raums. Sie gilt fuer die ganze Reihe und wird je Oeffnen und je Fenstergroesse einmal bestimmt:
  // beim Blaettern bleibt die Bedienung, wo sie ist.
  //   hoch:    Kopf oben, Fuss unten, dazwischen die Buehne.
  //   niedrig: (Handy quer, flaches Fenster -- ueberall, wo eine Urkunde zwischen Kopf und Fuss kleiner stuende als
  //            in ihrer Karte) die Bedienung steht an den Seiten, das Blatt bekommt die ganze Hoehe.
  //   knapp:   reicht auch die nicht fuer die Groesse der Karte, weichen die Schnittmarken und ihr Rand.
  function raumForm() {
    teile.blaettern.hidden = gruppe.length < 2;
    teile.zaehler.textContent = zwei(stelle + 1) + " / " + zwei(gruppe.length);   // er wird unten mitgemessen
    v.classList.toggle("ist-einzeln", gruppe.length < 2);
    v.classList.remove("ist-niedrig", "ist-knapp");
    niedrig = false; knapp = false; bedarf = 0;
    v.classList.remove("ist-ohne-titel", "ist-ohne-legende");
    v.style.removeProperty("--vitrine-frei");
    var r = teile.buehne.getBoundingClientRect(), rd = raender(r);
    var B = v.clientWidth, H = v.clientHeight;
    var eng = H < 520, summeHoch = 0;
    var karten = gruppe.map(function (link) {
      var m = masse(link), k = inKarte(link);
      var b = einpassen(m, r.width - 2 * rd.x, r.height - 2 * rd.y, dateiGrenze(m, k));
      if (b < k - 0.5) eng = true;
      summeHoch += b;
      return { m: m, k: k };
    });
    if (!eng) return;
    v.classList.add("ist-niedrig");
    // was an den Seiten steht (Kreuz, Pfeile, Zaehler, Lupe), wird gemessen: Seitenrand und Aussparungen des
    // Geraets sind darin schon enthalten
    var links = 0, rechts = B;
    [teile.vor, teile.zaehler].forEach(function (e) { var q = e.getBoundingClientRect(); if (q.width) links = Math.max(links, q.right); });
    [teile.zu, teile.weiter, teile.kleiner, teile.groesser].forEach(function (e) { var q = e.getBoundingClientRect(); if (q.width) rechts = Math.min(rechts, q.left); });
    var seite = Math.max(links, B - rechts) + 12;
    var s = teile.buehne.getBoundingClientRect();
    var rx = 16, ry = 16;
    function breiten(rand) {
      return karten.map(function (c) {
        return einpassen(c.m, Math.min(B - 2 * rand, s.width - 2 * rx), H - 2 * ry, dateiGrenze(c.m, c.k));
      });
    }
    function genug(g) { return g.every(function (b, i) { return b >= karten[i].k - 0.5; }); }
    var f = breiten(seite);
    knapp = !genug(f);
    if (knapp) { rx = 2; ry = 8; f = breiten(seite); }          // 2 px bleiben auch seitlich: die Papierkante wird nie abgeschnitten
    // schmal und niedrig zugleich (ein kleines Fenster hochkant): dort bleibt zwischen den Seiten weniger als
    // zwischen Kopf und Fuss
    if (f.reduce(function (a, b) { return a + b; }, 0) <= summeHoch) { v.classList.remove("ist-niedrig"); knapp = false; return; }
    niedrig = true; bedarf = seite;
    v.classList.toggle("ist-knapp", knapp);
    // Die Legende steht links neben dem Blatt, fuer die ganze Reihe in einer Breite: der kleinsten, die neben den
    // Blaettern der Reihe frei bleibt, 24 px vor dem Blatt. Beim Blaettern bricht sie deshalb nicht anders um und
    // springt nicht. Reicht das nicht fuer das laengste Wort der Titel, bleibt der Aussteller (Mono, schmal) ueber dem
    // Zaehler stehen; erst wo auch er nicht passt, tritt die Legende ganz zurueck (sichtbar -- vorgelesen wird sie
    // weiter). Fehlt nur wenig, ruecken die Blaetter fuer sie zusammen -- solange jedes noch mindestens so gross steht
    // wie in seiner Karte. Flach haelt sie Abstand zum Pfeil auf halber Hoehe: der Titel ab 320 px, der Aussteller ab
    // 220 px.
    var lx = teile.legende.getBoundingClientRect().left, wort = wortBreiten();
    function freiNeben(g) { return Math.floor(Math.min.apply(null, g.map(function (b) { return s.left + (s.width - b) / 2 - lx - 24; }))); }
    var stufen = H >= 320 ? [["", wort.titel], ["ist-ohne-titel", wort.marke]] : H >= 220 ? [["ist-ohne-titel", wort.marke]] : [];
    var art = "ist-ohne-legende", frei = freiNeben(f);
    for (var i = 0; i < stufen.length; i++) {
      if (frei >= stufen[i][1]) { art = stufen[i][0]; break; }
      var rand = Math.max(seite, Math.ceil(lx + stufen[i][1] + 24)), g = breiten(rand);
      if (!knapp && genug(g)) { f = g; bedarf = rand; frei = freiNeben(g); art = stufen[i][0]; break; }
    }
    v.style.setProperty("--vitrine-frei", Math.max(0, frei) + "px");
    if (art) v.classList.add(art);
  }
  // Das laengste Wort der Aussteller und der Titel einer Reihe, in der Schrift, die sie im Raum haben
  function wortBreiten() {
    var mess = el("span", "", v), w = { marke: 0, titel: 0 };
    mess.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap";
    gruppe.forEach(function (link) {
      var karte = karteVon(link);
      [["marke", ".zert-label", "vitrine-marke"], ["titel", "h2, h3", "vitrine-titel"]].forEach(function (a) {
        var q = karte && karte.querySelector(a[1]);
        if (!q) return;
        mess.className = a[2];
        q.textContent.trim().split(/\s+/).forEach(function (t) {
          mess.textContent = t;
          w[a[0]] = Math.max(w[a[0]], Math.ceil(mess.getBoundingClientRect().width));
        });
      });
    });
    v.removeChild(mess);
    return w;
  }
  // Das Blatt in ganzer Ansicht: in die Buehne eingepasst, mit Rand fuer die Schnittmarken.
  function ordnen() {
    var r = teile.buehne.getBoundingClientRect();
    raum = { b: r.width, h: r.height, l: r.left, o: r.top };
    var link = gruppe[stelle], m = masse(link), k = inKarte(link);
    var rd = niedrig ? { x: Math.max(knapp ? 2 : 16, bedarf - r.left), y: knapp ? 8 : 16, eng: true } : raender(r);
    v.classList.toggle("ist-eng", rd.eng);                  // kleinere Schnittmarken: sie muessen in den Rand passen
    var b = einpassen(m, r.width - 2 * rd.x, r.height - 2 * rd.y, dateiGrenze(m, k));
    var h = Math.round(b * m.h / m.b);
    passt = { b: b, h: h, l: Math.round((r.width - b) / 2), o: Math.round((r.height - h) / 2) };
    var s = teile.blatt.style;
    s.left = passt.l + "px"; s.top = passt.o + "px"; s.width = b + "px"; s.height = h + "px";
    // Vergroessert zeigt das Blatt hoechstens das Doppelte der Bildpunkte der Datei; ein Schritt bleibt immer.
    zmax = Math.max(1.5, 2 * m.b / ((window.devicePixelRatio || 1) * b));
  }
  function grenzen() {
    z = Math.min(zmax, Math.max(1, z));
    var gx = Math.max(0, (passt.b * z - raum.b) / 2), gy = Math.max(0, (passt.h * z - raum.h) / 2);
    x = Math.min(gx, Math.max(-gx, x));
    y = Math.min(gy, Math.max(-gy, y));
  }
  function form() {
    return "translate(" + x.toFixed(2) + "px, " + y.toFixed(2) + "px) scale(" + z.toFixed(4) + ")";
  }
  // weich: ein kurzer Uebergang (Knopf, Taste, Rad, Doppelklick); sonst folgt das Blatt der Hand unmittelbar
  function anwenden(weich) {
    grenzen();
    var s = teile.blatt.style;
    s.transition = weich ? "transform var(--t-" + (weich === "kurz" ? "kurz" : "mittel") + ") var(--ease)" : "none";
    s.transform = form();
    v.classList.toggle("ist-gross", z > 1.001);
    sperrKnopf(teile.kleiner, z <= 1.001);
    sperrKnopf(teile.groesser, z >= zmax - 0.001);
  }
  // Vergroessern um einen Punkt des Fensters: was unter ihm liegt, bleibt unter ihm
  function vergroessern(zNeu, px, py, weich) {
    zNeu = Math.min(zmax, Math.max(1, zNeu));
    var k = zNeu / z;
    var mx = raum.l + raum.b / 2, my = raum.o + raum.h / 2;
    x = (px - mx) * (1 - k) + k * x;
    y = (py - my) * (1 - k) + k * y;
    z = zNeu;
    if (z <= 1.001) { z = 1; x = 0; y = 0; }
    anwenden(weich);
  }
  function stufe(richtung) {
    var mx = raum.l + raum.b / 2, my = raum.o + raum.h / 2;
    vergroessern(richtung > 0 ? z * 1.5 : z / 1.5, mx, my, true);
  }

  // ---- Inhalt: Bild, Legende, Zaehler ----
  function karteVon(link) { return link.closest(".zert"); }
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  function zeigen() {
    var link = gruppe[stelle], klein = bildIn(link), karte = karteVon(link);
    var marke = karte && karte.querySelector(".zert-label"), titel = karte && karte.querySelector("h2, h3");
    teile.marke.textContent = marke ? marke.textContent : "";
    teile.titel.textContent = titel ? titel.textContent : "";
    if (titel) { v.setAttribute("aria-labelledby", "vitrine-titel"); v.removeAttribute("aria-label"); }
    else { v.removeAttribute("aria-labelledby"); v.setAttribute("aria-label", klein.alt); }
    teile.zaehler.textContent = zwei(stelle + 1) + " / " + zwei(gruppe.length);   // zweistellig wie die Tafelnummern der Karten
    sperrKnopf(teile.vor, stelle === 0);
    sperrKnopf(teile.weiter, stelle === gruppe.length - 1);

    // erst die Datei, die die Karte schon zeigt (ist da, ohne zu laden); die volle legt sich darueber
    var alt = teile.blatt.querySelector(".ist-voll");
    if (alt) teile.blatt.removeChild(alt);
    teile.bild.alt = klein.alt;
    // hat die Karte ihr Bild noch nicht (sie liegt weit unten, die Leitung ist langsam), ist das Blatt vorerst leer:
    // dann schlaegt der Takt auf dem Blatt selbst, bis das erste Bild da ist
    v.classList.toggle("ist-leer", !(klein.complete && klein.naturalWidth > 0));
    teile.bild.src = klein.currentSrc || klein.src;
    z = 1; x = 0; y = 0;
    ordnen();
    anwenden(false);
    laden(link, klein);
  }
  function takt(an) {
    clearTimeout(ladeUhr);
    if (an) ladeUhr = setTimeout(function () { v.classList.add("ist-am-laden"); }, 120);   // kurze Ladezeiten bleiben still
    else v.classList.remove("ist-am-laden");
  }
  function laden(link, klein) {
    var adresse = link.href, nr = ++ladung;
    takt(false);
    function auflegen(bild) {
      if (nr !== ladung || !offen) return;
      takt(false);
      v.classList.remove("ist-leer");
      bild.className = "vitrine-bild ist-voll";
      bild.alt = "";
      bild.draggable = false;
      teile.blatt.appendChild(bild);
    }
    if (geladen[adresse]) { auflegen(geladen[adresse]); return; }
    if ((klein.currentSrc || klein.src) === adresse && klein.complete && klein.naturalWidth) return;   // die Karte zeigt schon die volle Datei
    takt(true);
    var bild = new Image();
    bild.decoding = "async";
    bild.src = adresse;
    var fertig = bild.decode ? bild.decode() : new Promise(function (ja, nein) { bild.onload = ja; bild.onerror = nein; });
    fertig.then(function () { geladen[adresse] = bild; auflegen(bild); }, function () { if (nr === ladung) takt(false); });
  }

  // ---- Oeffnen und Schliessen ----
  function sperren(an) {
    gesperrt.forEach(function (e) { e.inert = false; });
    gesperrt = [];
    if (!an) return;
    Array.prototype.forEach.call(document.body.children, function (e) {
      if (e !== v && e.tagName !== "SCRIPT" && !e.inert) { e.inert = true; gesperrt.push(e); }
    });
  }
  // Die Seite dahinter steht: ohne Rollbalken, und der Platz, den er hatte, bleibt frei (nichts rueckt). Das gilt
  // vom ersten Bild des Oeffnens bis nach dem letzten des Schliessens -- der Balken geht und kommt, waehrend der
  // Raum noch nicht oder nicht mehr steht, nie neben ihm.
  function seiteHalten(an) {
    if (an) wurzel.style.setProperty("--vitrine-rand", (window.innerWidth - wurzel.clientWidth) + "px");
    wurzel.classList.toggle("vitrine-offen", an);
    if (!an) wurzel.style.removeProperty("--vitrine-rand");
  }
  // Solange der Raum steht, nimmt auch die Browser-Oberflaeche (Adressleiste auf dem Handy) seine Farbe an; danach
  // gilt wieder die der Seite -- es sei denn, das Thema hat inzwischen gewechselt (dann hat js/main.js sie gesetzt).
  var farbMeta = document.querySelector('meta[name="theme-color"]'), farbeVorher = null, themaVorher = null;
  function leisteFaerben(an) {
    if (!farbMeta) return;
    if (an) {
      var grund = getComputedStyle(v).getPropertyValue("--bg").trim();
      if (!grund) return;
      farbeVorher = farbMeta.getAttribute("content");
      themaVorher = wurzel.getAttribute("data-theme");
      farbMeta.setAttribute("content", grund);
    } else if (farbeVorher !== null) {
      if (wurzel.getAttribute("data-theme") === themaVorher) farbMeta.setAttribute("content", farbeVorher);
      farbeVorher = null;
    }
  }
  // Von wo das Blatt kommt und wohin es zurueckkehrt: die Urkunde in der Karte, als Verschiebung und
  // Massstab gegenueber der ganzen Ansicht
  function vonKarte(link) {
    var r = bildIn(link).getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
    var dx = r.left + r.width / 2 - (raum.l + passt.l + passt.b / 2);
    var dy = r.top + r.height / 2 - (raum.o + passt.o + passt.h / 2);
    return "translate(" + dx.toFixed(2) + "px, " + dy.toFixed(2) + "px) scale(" + (r.width / passt.b).toFixed(5) + ")";
  }
  function versteckt(link, an) { bildIn(link).style.visibility = an ? "hidden" : ""; }

  // "Zurueck" schliesst den Betrachter, statt die Seite zu verlassen: wer auf dem Handy zurueckwischt, meint das
  // Blatt vor sich. Beim Oeffnen bekommt der Verlauf dafuer einen Eintrag mit derselben Adresse (kein Anker, nichts
  // wird gemerkt); wird anders geschlossen, geht das Skript diesen Schritt selbst zurueck. Fuer den Eintrag der
  // Seite ruht solange das Wiederherstellen der Rollposition: beim Blaettern ist die Seite dahinter zur gezeigten
  // Urkunde mitgerollt und soll beim Schliessen dort bleiben.
  // Der Eintrag traegt ein Kennzeichen in seinem eigenen Zustand (nirgends sonst): bleibt er ohne offenen Betrachter
  // zurueck -- die Seite wurde neu geladen, waehrend er offen stand, oder jemand geht im Verlauf wieder vor --, wird
  // er uebersprungen. Sonst taete "zurueck" dort einmal nichts.
  var imVerlauf = false, rollArt = "", springt = false;
  function gekennzeichnet() {
    var s = null;
    try { s = history.state; } catch (f) {}
    return !!s && typeof s === "object" && s.vitrine === true;
  }
  function verlaufAuf() {
    try {
      if ("scrollRestoration" in history) { rollArt = history.scrollRestoration; history.scrollRestoration = "manual"; }
      var s = history.state, neu = { vitrine: true };
      if (s && typeof s === "object") { for (var name in s) if (!(name in neu)) neu[name] = s[name]; }
      history.pushState(neu, "");
      if (rollArt) history.scrollRestoration = rollArt;   // der neue Eintrag selbst verhaelt sich wie gewohnt (Neuladen)
      imVerlauf = true;
    } catch (f) {
      // kein Eintrag (der Browser laesst ihn hier nicht zu): der Betrachter schliesst dann nur ueber seine Bedienung
      imVerlauf = false;
      try { if (rollArt) history.scrollRestoration = rollArt; } catch (g) {}
      rollArt = "";
    }
  }
  function verlaufZu() {
    if (!imVerlauf) return;
    imVerlauf = false;
    try { history.back(); } catch (f) {}
  }
  function ueberspringen(e) {
    if (offen || imVerlauf || springt || !gekennzeichnet()) return;
    springt = e && e.type === "pageshow" ? "geladen" : true;
    try { history.back(); } catch (f) { springt = false; }
    setTimeout(function () { springt = false; }, 1000);   // bleibt der Schritt aus, gilt das naechste "zurueck" wieder dem Besucher
  }
  window.addEventListener("popstate", function () {
    if (springt) {
      // nach dem Neuladen weiss das Skript nicht mehr, dass der Eintrag der Seite ihre Rollposition gerade nicht
      // selbst wiederherstellt (oben): das gilt jetzt wieder
      if (springt === "geladen") { try { history.scrollRestoration = "auto"; } catch (f) {} }
      springt = false;
      return;
    }
    if (rollArt) { try { history.scrollRestoration = rollArt; } catch (f) {} rollArt = ""; }
    if (imVerlauf) { imVerlauf = false; schliessen(); return; }
    ueberspringen();
  });
  window.addEventListener("pageshow", ueberspringen);

  function oeffnen(link) {
    if (offen || imGang) return;
    bauen();
    var raster = link.closest(".zert-raster");
    gruppe = raster ? rahmen.filter(function (a) { return raster.contains(a); }) : [link];
    stelle = Math.max(0, gruppe.indexOf(link));
    offen = true; imGang = true;
    // Das Licht im Rahmen geht aus: solange der Betrachter davorsteht, erfaehrt der Rahmen nicht verlaesslich, dass
    // der Zeiger ihn verlassen hat -- er stuende sonst nach dem Schliessen noch beleuchtet da.
    rahmen.forEach(function (a) { a.classList.remove("ist-im-licht"); });
    imLicht = null;
    v.classList.toggle("ist-auszug", !!link.closest(".zert-breit"));   // der Auszug ist keine Urkunde: ohne Marken und Glas
    seiteHalten(true);                  // vor dem Messen: von hier an steht die Seite
    v.hidden = false;
    raumForm();
    zeigen();
    sperren(true);
    v.focus({ preventScroll: true });
    verlaufAuf();

    var fertig = function () {
      if (!imGang) return;
      imGang = false;
      v.classList.remove("ist-im-flug");
      leisteFaerben(true);
      if (zuDanach) schliessen();
    };
    zuDanach = false;
    if (ruhig.matches) {
      v.classList.add("ist-offen");
      versteckt(link, true);
      v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DAUER_KURZ, easing: "linear" }).onfinish = fertig;
      return;
    }
    var start = vonKarte(link);
    v.classList.add("ist-im-flug");
    void v.offsetWidth;                 // der geschlossene Zustand muss stehen, bevor die Blenden laufen
    v.classList.add("ist-offen");
    versteckt(link, true);
    var flug = teile.blatt.animate(
      start ? [{ transform: start }, { transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }],
      { duration: DAUER, easing: AUS });
    flug.onfinish = fertig;
    flug.oncancel = fertig;
  }

  function schliessen() {
    if (!offen) return;
    if (imGang) { zuDanach = true; return; }   // das Oeffnen laeuft noch: gleich danach
    imGang = true;
    zuDanach = false;
    var link = gruppe[stelle];
    takt(false);
    ladung++;
    verlaufZu();
    leisteFaerben(false);
    var lauf = null;
    var ende = function () {
      v.hidden = true;
      if (lauf) lauf.cancel();          // der gehaltene Endzustand gilt nur bis hierher
      v.classList.remove("ist-offen", "ist-im-flug", "ist-gross", "ist-am-ziehen", "ist-leer");
      versteckt(link, false);
      seiteHalten(false);
      sperren(false);
      offen = false; imGang = false;
      zeiger.clear(); geste = null;
      link.focus({ preventScroll: true });
    };
    if (ruhig.matches) {
      lauf = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DAUER_KURZ, easing: "linear", fill: "forwards" });
      lauf.onfinish = ende;
      return;
    }
    var ziel = vonKarte(link), jetzt = form();
    v.classList.add("ist-im-flug");
    v.classList.remove("ist-offen");
    teile.blatt.style.transition = "none";
    lauf = teile.blatt.animate(
      ziel ? [{ transform: jetzt }, { transform: ziel }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: ziel ? DAUER : DAUER_MITTEL, easing: ziel ? AUS : EIN, fill: "forwards" });
    // Schluss ist, wenn Blatt und Blenden beide angekommen sind (die Blenden laufen im Stylesheet)
    setTimeout(ende, Math.max(ziel ? DAUER : DAUER_MITTEL, DAUER_MITTEL + NACHLAUF) + 20);
  }

  // ---- Blaettern ----
  // Das alte Blatt geht als Abbild in die Richtung, aus der man kommt, das neue rueckt von der anderen Seite
  // nach. Der Rahmen der neuen Urkunde rollt dahinter ins Bild: beim Schliessen kehrt das Blatt dorthin zurueck.
  function blaettern(richtung, vonX) {
    var neu = stelle + richtung;
    if (!offen || imGang || neu < 0 || neu >= gruppe.length) return false;
    var bewegt = !ruhig.matches;
    if (bewegt) {
      var abbild = teile.blatt.cloneNode(true);
      abbild.classList.add("ist-abbild");
      abbild.style.transition = "none";
      teile.buehne.appendChild(abbild);
      var ab = vonX || 0;
      abbild.animate(
        [{ transform: "translateX(" + ab + "px)", opacity: 1 }, { transform: "translateX(" + (ab - richtung * 24) + "px)", opacity: 0 }],
        { duration: DAUER_KURZ, easing: EIN, fill: "forwards" }).onfinish = function () { abbild.remove(); };
    }
    versteckt(gruppe[stelle], false);
    stelle = neu;
    versteckt(gruppe[stelle], true);
    zeigen();
    gruppe[stelle].scrollIntoView({ block: "nearest", inline: "nearest" });
    if (bewegt) {
      teile.blatt.animate(
        [{ transform: "translateX(" + richtung * 24 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: DAUER_MITTEL, easing: AUS });
    }
    return true;
  }

  // ---- Zeiger auf der Buehne: ziehen, wischen, wegziehen, kneifen, tippen ----
  var zeiger = new Map(), geste = null, tipp = null, zoomZeit = 0;
  function abstand(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function zweiZeiger() { var p = []; zeiger.forEach(function (w) { p.push(w); }); return p; }
  function einHand(e) {
    return { art: "", x0: e.clientX, y0: e.clientY, x: x, y: y, zeit: e.timeStamp, aufBlatt: teile.blatt.contains(e.target), dx: 0, dy: 0 };
  }
  function zeigerAb(e) {
    if (imGang || (e.pointerType === "mouse" && e.button !== 0)) return;
    try { teile.buehne.setPointerCapture(e.pointerId); } catch (f) {}
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 1) geste = einHand(e);
    else if (zeiger.size === 2) {
      var p = zweiZeiger();
      geste = { art: "kniff", weite: Math.max(1, abstand(p[0], p[1])), z: z, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2 };
      anwenden(false);   // hat der erste Finger das Blatt schon ein Stueck mitgenommen (wischen, wegziehen), liegt es wieder an seinem Platz
    }
  }
  function zeigerZug(e) {
    var w = zeiger.get(e.pointerId);
    if (!w || !geste) return;
    w.x = e.clientX; w.y = e.clientY;
    if (geste.art === "kniff") {
      var p = zweiZeiger();
      if (p.length < 2) return;
      var mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      // die Mitte der Finger traegt das Blatt, ihr Abstand vergroessert es um diese Mitte
      x += mx - geste.mx; y += my - geste.my;
      geste.mx = mx; geste.my = my;
      vergroessern(geste.z * abstand(p[0], p[1]) / geste.weite, mx, my, false);
      return;
    }
    var dx = e.clientX - geste.x0, dy = e.clientY - geste.y0;
    if (!geste.art) {
      if (Math.hypot(dx, dy) < 6) return;
      // Vergroessert zieht die Hand das Blatt. In ganzer Ansicht blaettert sie quer; laengs nimmt der Finger das
      // Blatt mit und legt es zurueck in die Karte (mit der Maus nicht: dort sind das Kreuz und der Grund nah).
      geste.art = z > 1.001 ? "zug"
        : Math.abs(dx) > Math.abs(dy) ? (gruppe.length > 1 ? "wisch" : "nichts")
        : e.pointerType !== "mouse" ? "weg" : "nichts";
      if (geste.art === "zug") v.classList.add("ist-am-ziehen");
    }
    if (geste.art === "zug") {
      x = geste.x + dx; y = geste.y + dy;
      anwenden(false);
    } else if (geste.art === "wisch") {
      // am Ende der Reihe gibt das Blatt nur wenig nach
      var frei = stelle + (dx < 0 ? 1 : -1) >= 0 && stelle + (dx < 0 ? 1 : -1) < gruppe.length;
      geste.dx = frei ? dx : dx * 0.25;
      teile.blatt.style.transition = "none";
      teile.blatt.style.transform = "translateX(" + geste.dx.toFixed(1) + "px)";
    } else if (geste.art === "weg") {
      geste.dy = dy;
      teile.blatt.style.transition = "none";
      teile.blatt.style.transform = "translateY(" + dy.toFixed(1) + "px)";
    }
  }
  function zeigerAuf(e) {
    if (!zeiger.has(e.pointerId)) return;
    zeiger.delete(e.pointerId);
    var g = geste;
    if (!g) return;
    if (g.art === "kniff") {
      // bleibt ein Finger liegen, traegt er das Blatt von dort weiter
      var rest = zweiZeiger()[0];
      geste = rest ? { art: z > 1.001 ? "zug" : "nichts", x0: rest.x, y0: rest.y, x: x, y: y, zeit: e.timeStamp, aufBlatt: true, dx: 0 } : null;
      return;
    }
    geste = null;
    v.classList.remove("ist-am-ziehen");
    if (e.type === "pointercancel") { anwenden(true); return; }
    if (g.art === "wisch") {
      var schnell = Math.abs(g.dx) / Math.max(1, e.timeStamp - g.zeit) > 0.5;
      if ((Math.abs(g.dx) > 60 || (schnell && Math.abs(g.dx) > 24)) && blaettern(g.dx < 0 ? 1 : -1, g.dx)) return;
      anwenden(true);
      return;
    }
    if (g.art === "weg") {
      // weit genug oder mit Schwung: das Blatt kehrt von dort, wo es losgelassen wurde, in die Karte zurueck
      var flink = Math.abs(g.dy) / Math.max(1, e.timeStamp - g.zeit) > 0.5;
      if (Math.abs(g.dy) > 90 || (flink && Math.abs(g.dy) > 30)) { y = g.dy; schliessen(); }
      else anwenden(true);
      return;
    }
    if (g.art) return;
    // nicht bewegt: ein Tipp
    if (!g.aufBlatt) { schliessen(); return; }
    var doppelt = tipp && e.timeStamp - tipp.zeit < 320 && Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) < 24;
    tipp = { zeit: e.timeStamp, x: e.clientX, y: e.clientY };
    if (e.timeStamp - zoomZeit < 320) return;        // zweiter Klick eines Doppelklicks, der schon geschaltet hat
    // Mit der Maus schaltet ein Klick zwischen ganzer Ansicht (dort zeigt der Zeiger die Lupe) und doppelter Groesse,
    // mit dem Finger der Doppeltipp -- ein einzelner Tipp bleibt ohne Folgen, er ist zu oft ein Versehen.
    if (!doppelt && e.pointerType !== "mouse") return;
    zoomZeit = e.timeStamp; tipp = null;
    vergroessern(z <= 1.001 ? 2 : 1, e.clientX, e.clientY, true);
  }
  function rad(e) {
    var aufBuehne = teile.buehne.contains(e.target);
    // neben der Buehne bleibt Strg + Rad (und das Kneifen auf dem Tastfeld), was es ueberall ist: die
    // Vergroesserung des Browsers
    if (!aufBuehne && (e.ctrlKey || e.metaKey)) return;
    e.preventDefault();                               // die Seite dahinter rollt nicht
    if (!offen || imGang || !aufBuehne) return;
    var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    // Zwei-Finger-Zoom des Tastfelds kommt als Rad mit Strg und kleinen Schritten; ein Mausrad mit Strg (grosse
    // Schritte) soll das Blatt nicht in einem Ruck auf das Mehrfache werfen
    var faktor = Math.exp(Math.max(-0.25, Math.min(0.25, -d * (e.ctrlKey ? 0.01 : 0.002))));
    var stufig = !e.ctrlKey && Math.abs(d) >= 50;     // ein Mausrad rastet: der Schritt bekommt einen kurzen Uebergang
    vergroessern(z * faktor, e.clientX, e.clientY, stufig ? "kurz" : false);
  }

  // ---- Tasten ----
  // Auf window in der Fangphase: vor den Zuhoerern von js/main.js. Angehalten wird ein Tastendruck nur, wenn er
  // hier verbraucht wurde.
  function bedienbar() {
    return Array.prototype.filter.call(v.querySelectorAll("button"), function (k) { return k.offsetParent !== null; });
  }
  function taste(e) {
    if (!offen) return;
    var k = e.key, verbraucht = true;
    if (k === "Escape") schliessen();
    else if (k === "Tab") {
      var b = bedienbar(), erster = b[0], letzter = b[b.length - 1], hier = document.activeElement;
      if (e.shiftKey && (hier === erster || hier === v || !v.contains(hier))) letzter.focus();
      else if (!e.shiftKey && (hier === letzter || !v.contains(hier))) erster.focus();
      else verbraucht = false;
    }
    else if (e.ctrlKey || e.metaKey || e.altKey) verbraucht = false;
    else if (k === "ArrowRight" || k === "ArrowLeft") {
      var r = k === "ArrowRight" ? 1 : -1;
      if (z > 1.001) { x -= r * 80; anwenden("kurz"); } else blaettern(r);
    }
    else if (k === "ArrowDown" || k === "ArrowUp") { if (z > 1.001) { y -= (k === "ArrowDown" ? 1 : -1) * 80; anwenden("kurz"); } }
    else if (k === "PageDown") blaettern(1);
    else if (k === "PageUp") blaettern(-1);
    else if (k === "+" || k === "=") stufe(1);
    else if (k === "-" || k === "_") stufe(-1);
    else if (k === "0") { z = 1; x = 0; y = 0; anwenden(true); }
    else if (k === " " || k === "Home" || k === "End") verbraucht = e.target.tagName !== "BUTTON";   // rollt die Seite nicht
    else verbraucht = false;
    if (verbraucht) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener("keydown", taste, true);
  // Fokus bleibt im Betrachter, auch wo inert fehlt oder ein Skript ihn hinaustraegt
  document.addEventListener("focusin", function (e) {
    if (offen && !imGang && v && !v.contains(e.target)) v.focus({ preventScroll: true });
  });
  var groesseBild = 0;
  window.addEventListener("resize", function () {
    if (!offen || groesseBild) return;
    groesseBild = requestAnimationFrame(function () {
      groesseBild = 0;
      if (!offen) return;
      z = 1; x = 0; y = 0;
      raumForm();
      ordnen();
      anwenden(false);
    });
  });

  // ---- Die Links ----
  rahmen.forEach(function (link) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      oeffnen(link);
    });
  });
})();
