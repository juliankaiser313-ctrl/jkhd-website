// ---------- Kino: der Ablauf ----------
// Verbindet die Seite mit dem Kino: misst den Scrollweg durch den Abschnitt #universum (die
// Buehne klebt dabei, wie bei js/universum.js), blendet den Hero aus, wenn seine Punkte
// uebernehmen, ruft je Bild die Szenen in ihrer Reihenfolge und legt die Uebergaenge fest.
//
// Die Reise (p2 = Anteil nach dem Vorspann; Zeiten in js/kino/bahn.js, aus js/universum.js):
//   Vorspann     der Hero wird zu Punkten, die sich in die Milchstrasse drehen (vorspann.js)
//   0,00-0,70    die Milchstrasse waechst, hinein, der Flug an Planeten vorbei zur Erde
//                (raum.js: Himmel, Sterne, Nebel -- planeten.js -- erde.js)
//   0,70-0,80    die Erde dreht sich nach Europa, Zoom durch die Wolken auf die Lichter einer Stadt
//   um 0,80      die Lichter werden unscharf und zu den Lichtern der Serverschraenke
//   0,80-0,955   Rechenzentrum, Rechner, Platine, Formeln, Zeichen (halle.js, schirm.js)
//   0,955-1      Licht aus, der Spruch (steht dann noch eine gute Bildschirmhoehe)
// Bei "reduzierter Bewegung" steht ein einzelnes Bild (der Rechner mit dem Zeichen) unter dem Hero.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || !K.kern || K.ablaufDa) return;
  K.ablaufDa = true;
  const clamp = K.clamp, stueck = K.stueck, misch = K.misch;

  const VORSPANN_BUEHNEN = 2.5;   // Scrollweg des Vorspanns in Buehnenhoehen (wie js/universum.js)
  const wurzel = document.documentElement;
  const englisch = (wurzel.lang || "de").toLowerCase().startsWith("en");
  const SPRUCH = englisch ? "Nowhere and yet everywhere." : "Nirgends und doch überall.";

  let abschnitt, buehne, leinwand, hero, uebergang, spruch;
  let kleben = 0, vorspann = 0, zugabe = 0;
  const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)");

  function messen() {
    kleben = parseFloat(getComputedStyle(buehne).top) || 0;
    const weg = abschnitt.offsetHeight - buehne.offsetHeight;
    const H = buehne.offsetHeight;
    vorspann = hero && weg > 0 && !K.still ? clamp((VORSPANN_BUEHNEN * H) / weg, 0, 0.2) : 0;
    zugabe = weg > 0 && !K.still ? clamp((1.1 * H) / weg, 0, 0.2) : 0;
  }
  // Fortschritt durch den Abschnitt: von wo die Buehne unter der Kopfzeile anhaftet, bis sie wieder losgeht
  K.zielFortschritt = function () {
    if (K.entw && K.entw.p !== undefined) return K.entw.p;
    const r = abschnitt.getBoundingClientRect();
    const vorlauf = uebergang ? uebergang.offsetHeight : 0;
    const weg = abschnitt.offsetHeight - vorlauf - buehne.offsetHeight;
    if (weg <= 0) return 1;
    return clamp((kleben - r.top - vorlauf) / weg, 0, 1);
  };
  // im Vorspann folgt das Bild dem Scrollen noch weicher als danach
  K.folgeRate = (p) => (vorspann > 0 ? misch(4, 6, stueck(p, vorspann, vorspann * 1.4)) : 6);

  // Der Hero blendet ueber den Anfang des Vorspanns aus (die Leinwand zeigt dort schon dieselben Punkte)
  // Die Sichtbarkeit des Heros hat EINEN Schreiber: heroSetzen. Auch der Vorspann nimmt ihn
  // (K.heroSetzen), wenn er den Hero stehen laesst, solange seine Kopie noch nicht gezeichnet werden
  // kann -- schriebe er selbst ins Dokument, wuesste diese Stelle nichts davon, und der Hero bliebe
  // mitten im Film stehen.
  let heroZuletzt = -1;
  function heroSetzen(a) {
    if (!hero) return;
    a = Math.round(clamp(a, 0, 1) * 1000) / 1000;
    if (a === heroZuletzt) return;
    heroZuletzt = a;
    hero.style.opacity = a >= 1 ? "" : String(a);
    hero.classList.toggle("ist-weg", a <= 0);
  }
  K.heroSetzen = heroSetzen;
  function heroZeigen(v) { heroSetzen(1 - stueck(v, 0.02, 0.14)); }
  // Kopfzeile und Fragen-Blase tragen ueber dem All die Nacht-Toene (css: html.ist-im-all)
  function kopfImAll(an) { if (wurzel.classList.contains("ist-im-all") !== an) wurzel.classList.toggle("ist-im-all", an); }

  function szene(name) { const s = K[name]; return s && s.zeichne && K.bereite(s) ? s : null; }

  // ---- Ein Bild ----
  K.ablauf = function (z) {
    const B = z.B, H = z.H;
    let p = z.p;
    const ohne = z.still || (vorspann <= 0 && zugabe <= 0);
    let v = ohne ? 1 : clamp(p / vorspann, 0, 1);
    let p2 = ohne ? p : clamp((p - vorspann) / Math.max(0.01, 1 - vorspann - zugabe), 0, 1);
    if (K.entw) {   // Entwicklung: feste Stelle der Reise
      if (K.entw.p2 !== undefined) { p2 = K.entw.p2; v = K.entw.v !== undefined ? K.entw.v : 1; }
      else if (K.entw.v !== undefined) { v = K.entw.v; p2 = 0; }
    }
    // (ab wann die Kopfzeile die Nacht-Toene traegt, sagt der Vorspann: sobald unter ihr Nacht ist)
    if (!z.still) { heroZeigen(v); kopfImAll(!ohne && v >= ((K.vorspann && K.vorspann.kopfAb) || 0.3)); }

    const s = K.bahn.stand(p2, v, B, H);
    s.t = z.t; s.dt = z.dt; s.still = z.still;
    const Z = K.bahn.Z;
    const nur = K.entw && K.entw.szene;   // Entwicklung: nur eine Szene zeichnen
    K.postZurueck();
    const post = K.post;

    // --- der Raum: Himmel, Planeten, Erde ---
    const raumAn = s.auftauchen > 0 && s.halle < 1;
    if (raumAn) {
      K.zeichneIn(K.bild, [0, 0, 0, 1]);
      K.mischart("aus");
      let t;
      if ((!nur || nur === "raum") && (t = szene("raum"))) t.zeichne(s);
      if ((!nur || nur === "vorspann" || nur === "raum") && v < 1 && (t = szene("vorspann")) && t.zeichne) t.zeichne(s);
      if ((!nur || nur === "planeten") && (t = szene("planeten"))) t.zeichne(s);
      if ((!nur || nur === "erde") && (t = szene("erde"))) t.zeichne(s);
    } else if (!s.halle) {
      K.zeichneIn(K.bild, [0, 0, 0, 1]);
    }
    // --- das Rechenzentrum mit dem Rechner (teuer: kleineres Bild, wird hochgerechnet) ---
    let quelle = K.bild;
    if (s.halle > 0) {
      const t = (!nur || nur === "halle") && szene("halle");
      K.zeichneIn(K.klein, [0, 0, 0, 1]);
      K.mischart("aus");
      if (t) t.zeichne(s);
      if (s.halle < 1 && raumAn) { K.mischeBilder(K.bild, K.klein, s.halle, K.bild2); quelle = K.bild2; }
      else quelle = K.klein;
    }
    // --- der Schnitt von den Lichtern der Stadt auf die Lichter der Schraenke: unscharf stellen ---
    // (hinaus, ueberblenden, wieder herein -- die Stellen stehen in js/kino/bahn.js)
    const unscharf = stueck(s.L, Z.UNSCHARF_VON, Z.UNSCHARF_BIS) * (1 - stueck(s.L, Z.SCHARF_VON, Z.SCHARF_BIS));
    post.unschaerfe = Math.max(post.unschaerfe, unscharf * Math.min(B, H) * Z.UNSCHARF_WEIT);

    // --- der Grund: im Vorspann geht die Farbe des Heros ins Schwarz ---
    const vs = K.vorspann;
    if (v < 1 && vs && vs.bereit && vs.grund) {
      post.grund = vs.grund;
      post.grundAnteil = 1 - stueck(v, 0.1, 0.5);
    }
    // --- das Ende: Licht aus (vom Rand her, die Mitte zuletzt), dann der Spruch ---
    const dunkel = stueck(p2, Z.DUNKEL_VON, Z.DUNKEL_BIS);
    if (dunkel > 0 && !z.still) {
      post.vignette = misch(post.vignette, 1, stueck(dunkel, 0, 0.6));
      post.schwarz = stueck(dunkel, 0.35, 1);
    }
    // (entwickelt der Vorspann dieses Bild selbst -- solange er das Papier als Licht legt --, sagt
    // er es mit entwickelt(s); dann entfaellt die Entwicklung hier, sonst liefe sie doppelt)
    const selbst = v < 1 && vs && vs.bereit && vs.ueber && vs.entwickelt && vs.entwickelt(s) === true && (!nur || nur === "vorspann" || nur === "raum");
    if (!selbst) K.entwickeln(quelle, z.t);
    // --- ueber dem fertigen Bild: die Punkte des Heros, solange sie Tinte auf Papier sind ---
    if (v < 1 && vs && vs.bereit && vs.ueber && (!nur || nur === "vorspann" || nur === "raum")) {
      K.zeichneIn(null);
      vs.ueber(s);
      K.mischart("aus");
    }
    if (spruch) {
      const a = z.still ? 0 : stueck(p2, Z.SPRUCH_VON, Z.SPRUCH_BIS);
      const text = a <= 0 ? "0" : a.toFixed(3);
      if (spruch.style.opacity !== text) {
        spruch.style.opacity = text;
        spruch.style.letterSpacing = (0.04 + 0.03 * (1 - a)).toFixed(4) + "em";
      }
    }
    K.letzter = s;
  };

  // Szenen einrichten, eine nach der anderen, wenn der Browser Luft hat (in der Reihenfolge des Auftritts)
  // (der Monitor vor der Halle: sein Einrichten ist kurz, und seine Schriften laden dann schon,
  // waehrend die Halle ihre Programme uebersetzt)
  const REIHE = ["vorspann", "raum", "planeten", "erde", "schirm", "halle"];
  let wartetSeit = 0;
  function vorbereiten() {
    if (K.aus) return;
    const offen = REIHE.map((n) => K[n]).find((s) => s && !s.bereit && !s.kaputt);
    if (!offen) return;
    // Eine Szene nach der anderen laesst uebersetzen: solange die Galaxie noch in Arbeit ist (sie
    // wird zuerst gebraucht) oder die Grafikkarte noch fuer eine fruehere Szene uebersetzt, warten
    // die spaeteren mit ihren Bestellungen -- hoechstens zehn Sekunden. Sonst stuende das, was zuerst
    // gebraucht wird, hinter dem an, was zuletzt kommt. (Der Monitor bestellt nichts, er wartet nicht.
    // Wer frueher bei einer Szene ankommt, loest ihr Einrichten ohnehin sofort aus: szene() oben.)
    const galaxie = K.raum && K.raum.galaxie;
    const besetzt = (K.schlangeLeer && !K.schlangeLeer()) || (galaxie && galaxie.offen && K.raum.bereit && galaxie.offen() > 0);
    if (offen !== K.vorspann && offen !== K.raum && offen !== K.schirm && besetzt) {
      if (!wartetSeit) wartetSeit = performance.now();
      if (performance.now() - wartetSeit < 10000) { setTimeout(vorbereiten, 120); return; }
    }
    wartetSeit = 0;
    const weiter = () => { K.bereite(offen); vorbereiten(); };
    if (window.requestIdleCallback) window.requestIdleCallback(weiter, { timeout: 1200 }); else setTimeout(weiter, 120);
  }

  function einrichten() {
    K.still = reduziert.matches;
    abschnitt.classList.toggle("ist-still", K.still);
    heroZeigen(0);
    messen();
    K.groesseAnpassen();
    if (K.still) {
      K.anhalten();
      kopfImAll(false);
      // ein stehendes Bild: der Rechner mit dem Zeichen
      K.setze(0.95, 0);
      K.zeichneJetzt(true);
    }
  }

  // Start: liefert false, wenn das Kino nicht laufen kann (dann uebernimmt js/universum.js)
  K.los = function () {
    abschnitt = document.getElementById("universum");
    if (!abschnitt) return false;
    buehne = abschnitt.querySelector(".universum-buehne");
    leinwand = abschnitt.querySelector(".universum-leinwand");
    hero = abschnitt.querySelector(".universum-hero");
    uebergang = abschnitt.querySelector(".universum-uebergang");
    if (!buehne || !leinwand || !K.einrichten(leinwand)) return false;
    // die beiden Szenen des Anfangs muessen stehen, sonst lieber die gezeichnete Fassung (js/universum.js)
    for (const n of ["raum", "vorspann"]) {
      if (K[n] && !K.bereite(K[n])) return false;
    }
    // der Spruch am Ende ist echte Schrift ueber der Leinwand (scharf in jeder Groesse); er steht
    // auch in der Fusszeile, hier ist er Bild (aria-hidden)
    spruch = document.createElement("p");
    spruch.className = "universum-schluss";
    spruch.setAttribute("aria-hidden", "true");
    spruch.textContent = SPRUCH;
    spruch.style.opacity = "0";
    buehne.appendChild(spruch);

    abschnitt.classList.add("ist-aktiv", "ist-kino");
    einrichten();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (K.vorspann && K.vorspann.schriftenDa) K.vorspann.schriftenDa(); if (K.still) K.zeichneJetzt(true); });
    }
    new IntersectionObserver((eintraege) => {
      if (eintraege.some((e) => e.isIntersecting)) K.starten();
      else { K.anhalten(); kopfImAll(false); }
    }).observe(abschnitt);
    document.addEventListener("visibilitychange", () => { if (document.hidden) K.anhalten(); else if (istImBild()) K.starten(); });
    window.addEventListener("resize", () => {
      messen();
      K.groesseAnpassen();
      if (K.vorspann && K.vorspann.groesse && K.vorspann.bereit) K.vorspann.groesse();
      if (K.still) K.zeichneJetzt(true);
    });
    if (reduziert.addEventListener) reduziert.addEventListener("change", einrichten);
    K.nachVerlust = () => { if (K.still) K.zeichneJetzt(true); else if (istImBild()) K.starten(); vorbereiten(); };
    vorbereiten();
    return true;
  };
  function istImBild() {
    const r = abschnitt.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }
})();
