// ---------- Kapitelschiene: das Zeichen als Massstab am Rand der langen Seiten ----------
// Auf langen Seiten zeigt eine schmale Leiste, wo man liest. Sie ist aus dem Zeichen gebaut, auf die
// Seite gelegt: je Kapitel ein Teilstrich, drei Striche stehen 2 : 3 : 2 wie die drei Balken und
// wandern mit der Lesestelle, und bis zur Lesestelle steht der Massstab in Tinte -- er fuellt sich
// mit dem Scrollen, ein kleiner Zeiger steht an der Lesestelle.
//
// Woher die Kapitel kommen: aus der Seite selbst, nie aus dieser Datei.
//   Textseiten      der Seitenkopf (h1, Ziel #main) und jeder Abschnitt <section id> direkt in <main>
//                   mit einer h2; die Ziffer ist die, die das Kapitel selbst traegt (.kapitel-nr)
//   Bildlauf-Seiten je Bild ein Strich; Anzahl, Scrollstellen und das Bild im Blick nennt der Motor
//                   (window.JKHDBildlauf: anzahl, stelle(i), lage(), beiBild), Name und Ziffer stehen
//                   im Text des Bildes (#bild-N). Steht der Bildlauf als Liste (reduzierte Bewegung),
//                   sind seine Texte gewoehnliche Kapitel.
// Jeder Strich ist ein echter Link auf die vorhandene Sprungmarke; sein Name fuer Vorleseprogramme ist
// die Ueberschrift des Kapitels, wie sie auf der Seite steht. Sichtbar sind nur Striche und die
// Ziffern, die die Seite ihren Kapiteln selbst gibt -- gezaehlt wird hier nichts.
//
// Zwei Formen (css/schiene.css): wo der linke Seitenrand breit genug ist, die stehende Leiste
// darin, mit eigener Luft zu Fensterkante und Text; sonst ein Massstab auf der Unterkante der
// Kopfzeile (gleichmaessige Feinteilung, die Kapitel als hoehere Striche, die Lesestelle als ein
// Balken in Tinte) -- dort nur Anzeige, keine Bedienung. Auf den Bildlauf-Seiten entfaellt diese
// schmale Form: dort zeigt der Zaehler der Tafel die Stelle schon.
//
// Rad, Finger und Tasten bleiben, wie der Browser sie kennt: hier wird nur gelesen, wo die Seite steht.
// Ein Sprung ueber mehr als zwei Fensterhoehen ist ein Schnitt, kein Gleiten -- sonst liefe ein ganzer
// Film im Schnellgang durch (mit der Blende von window.JKHDZeichen.schnitt, wenn es sie gibt).
// Jeder Sprung steht in der Adresse und im Verlauf wie ein Link auf eine Sprungmarke: "Zurueck"
// fuehrt an die Stelle, von der er ausging. Sonst wird nichts gespeichert und nichts geladen.
// Nach aussen: window.JKHDSchiene.neu() liest Kapitel und Stellen neu (fuer Skripte, die die Seite
// umbauen).
(function () {
  "use strict";
  if (!window.requestAnimationFrame || !window.matchMedia || !document.querySelector) return;
  if (window.JKHDSchiene) return;   // zweimal eingebunden: einmal genuegt
  const wurzel = document.documentElement;
  const EN = (wurzel.lang || "").toLowerCase().indexOf("en") === 0;
  const T = (de, en) => (EN ? en : de);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const glatt = (t) => t * t * (3 - 2 * t);
  const ruhigMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const grobMQ = window.matchMedia("(pointer: coarse)");
  // Text einer Ueberschrift, wie er auf der Seite steht: Zeilenumbrueche des Quelltexts und
  // bedingte Trennstellen sind kein Wortlaut
  const wortlaut = (el) => (el ? el.textContent.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim() : "");

  const MIN_KAPITEL = 3;      // darunter braucht eine Seite keinen Massstab
  const MIN_HOEHEN = 3;       // ... und unter drei Fensterhoehen auch nicht
  // Jeder Strich ist ein Ziel von mindestens 44 px, fuer jeden Zeiger: die Teilung ist 45 px (ein
  // Fuenftel davon, die Feinteilung, bleibt ein ganzer Bildpunkt). Reicht das Fenster dafuer nicht,
  // steht statt der Leiste der Massstab auf der Kopfzeile.
  const TEILUNG = 45, LUFT = 24;
  const FEIN = 8;             // Feinteilung des Massstabs auf der Kopfzeile, in ganzen Bildpunkten
  const ANLAUF = 0.45;        // Anteil der Fensterhoehe, ueber den die drei Striche zum naechsten Kapitel gleiten
  const ABGANG = 0.25;
  // Die stehende Leiste braucht Luft auf beiden Seiten: ihre Flaeche (34 px) mindestens 16 px von
  // der Fensterkante und 38 px vom Text. Bei 48 px Rand laesen sich ihre Balken sonst als
  // Gedankenstriche vor den Zeilen und ihre Ziffern als Zeilennummern des Textes.
  const RAND_MIN = 88, FLAECHE = 34, ABSTAND_MIN = 38, ABSTAND_MAX = 56;        // Bildlauf: ist das letzte Bild so weit gegangen, gehoert das Fenster dem Schlussbild

  let nav = null, leiste = null;
  let art = "", ziele = [], halte = [], ende = 0, fenster = 0, teilung = TEILUNG;
  let striche = [], marken = [], leisteStand = null, leisteBreite = 0, jetzt = -1, lang = false, geplant = false, zeiger = -1, mitteZuletzt = -1;
  let kern = 1, unten = 0, fuss = Infinity, weg = false, wachBis = 0;

  // ---- Die Kapitel aus der Seite lesen ----
  function bildlauf() {
    const B = window.JKHDBildlauf;
    const abschnitt = document.querySelector(".bildlauf");
    if (!B || !abschnitt || typeof B.stelle !== "function" || !(B.anzahl >= 1)) return null;
    // ohne Bewegung steht der Bildlauf als Liste: dann gelten seine Texte als Kapitel einer Textseite
    if (!abschnitt.classList.contains("ist-aktiv") || abschnitt.classList.contains("ist-still")) return null;
    return B;
  }
  // Die Ziffer, die ein Kapitel selbst traegt -- nie eine gezaehlte: stuende neben den Ziffern der
  // Seite eine zweite Zaehlung, meinte dieselbe Zahl zweierlei. Textseiten haben dafuer einen
  // eigenen Platz (.kapitel-nr); sonst gilt die zweistellige Zahl, mit der die Kennzeile des
  // Kapitels beginnt. Wo keine Zahl steht (auch nicht, wo die Seite "//" setzt: das ist keine
  // Nummer), bleibt der Strich ohne Ziffer -- sein Name kommt aus der Ueberschrift.
  function ziffer(platz, kennzeile) {
    if (platz) {
      const t = wortlaut(platz);
      return /^\d\d$/.test(t) ? t : "";
    }
    const m = /^(\d\d)(?!\d)/.exec(wortlaut(kennzeile));
    return m ? m[1] : "";
  }
  function zieleLesen() {
    const liste = [];
    const main = document.querySelector("main");
    if (!main) return liste;
    const B = bildlauf();
    const texte = Array.from(document.querySelectorAll(".bildlauf-text"));
    if (B) {
      art = "bild";
      for (let i = 0; i < B.anzahl; i++) {
        const el = document.getElementById("bild-" + i) || texte[i];
        if (!el) return [];
        liste.push({ el, id: "bild-" + i, name: wortlaut(el.querySelector("h1, h2")), nr: ziffer(null, el.querySelector(".kicker")), kopf: i === 0 });
      }
      return liste;
    }
    art = "text";
    const h1 = main.querySelector("h1");
    if (main.id && h1) liste.push({ el: main, id: main.id, name: wortlaut(h1), nr: ziffer(null, (h1.parentNode || main).querySelector(".kicker")), kopf: true });
    const teile = texte.length && texte.every((el) => el.id)
      ? texte.filter((el) => !el.querySelector("h1"))
      : Array.from(main.children).filter((el) => el.tagName === "SECTION" && el.id && el.querySelector("h2"));
    for (const el of teile) {
      liste.push({ el, id: el.id, name: wortlaut(el.querySelector("h2")), nr: ziffer(el.querySelector(".kapitel-nr"), el.querySelector(".kicker")), kopf: false });
    }
    return liste;
  }

  // ---- Bauen ----
  function adresse(id) {
    // mit <base> zeigte "#id" auf eine andere Seite
    return (document.querySelector("base[href]") ? location.pathname + location.search : "") + "#" + id;
  }
  function bauen() {
    const main = document.querySelector("main");
    // Traegt die Seite schon ein Verzeichnis dieses Namens (das Kapitelverzeichnis im Seitenkopf),
    // waere die Leiste eine zweite Landmarke gleichen Namens: dann ist sie nur die Liste ihrer
    // Spruenge, ohne eigene Landmarke.
    const name = T("Kapitel dieser Seite", "Chapters on this page");
    const doppelt = Array.from(document.querySelectorAll("nav[aria-label]")).some((el) => el.getAttribute("aria-label") === name);
    // Dann ist die Leiste nur das Bild des Verzeichnisses fuer Auge und Maus: dieselben Spruenge
    // stehen dort schon fuer Tastatur und Vorleseprogramm, eine zweite Liste ohne Landmarke
    // zwischen Inhalt und Fusszeile waere nur eine unerklaerte Wiederholung.
    nav = document.createElement(doppelt ? "div" : "nav");
    nav.className = "schiene";
    if (doppelt) nav.setAttribute("aria-hidden", "true");
    else nav.setAttribute("aria-label", name);
    nav.dataset.art = art;
    const skala = document.createElement("ol");
    skala.className = "schiene-skala";
    skala.setAttribute("role", "list");   // ohne Aufzaehlungszeichen gaebe Safari die Liste sonst nicht als Liste aus
    striche = [];
    ziele.forEach((z, i) => {
      const li = document.createElement("li");
      li.className = "schiene-teil";
      const a = document.createElement("a");
      a.className = "schiene-sprung";
      a.href = adresse(z.id);
      a.setAttribute("aria-label", z.name);
      a.innerHTML = '<span class="schiene-strich" aria-hidden="true"></span><span class="schiene-wahl" aria-hidden="true"></span><span class="schiene-nr" aria-hidden="true"></span>';
      a.lastChild.textContent = z.nr;
      if (doppelt) a.tabIndex = -1;
      a.addEventListener("click", (e) => springen(e, i));
      li.appendChild(a);
      skala.appendChild(li);
      striche.push({ el: li, a, l: -1, k: -1, gelesen: false });
    });
    // der Endstrich: das Ende der Seite, kein Ziel
    const schluss = document.createElement("li");
    schluss.className = "schiene-teil schiene-ende";
    schluss.setAttribute("aria-hidden", "true");
    schluss.innerHTML = '<span class="schiene-strich"></span>';
    skala.appendChild(schluss);
    striche.push({ el: schluss, a: null, l: -1, k: -1, gelesen: false });
    const stand = document.createElement("span");
    stand.className = "schiene-stand";
    stand.setAttribute("aria-hidden", "true");
    // der Zeiger: eine kleine Spitze an der Lesestelle, auf der freien Seite der Leiste
    const zeigerStrich = document.createElement("span");
    zeigerStrich.className = "schiene-zeiger";
    zeigerStrich.setAttribute("aria-hidden", "true");
    nav.appendChild(skala);
    nav.appendChild(stand);
    nav.appendChild(zeigerStrich);
    // hinter dem Inhalt: wer mit der Tastatur liest, kommt erst durch die Seite und dann zur Leiste
    main.insertAdjacentElement("afterend", nav);

    // die schmale Form: in der Kopfzeile, damit sie mit ihr steht und ueber keinem Text liegt. Je
    // Kapitel ein hoeherer Strich, ein Endstrich fuer das Ende der Seite, und ein Balken in Tinte
    // fuer die Lesestelle (die Feinteilung zeichnet css als Hintergrund)
    const kopf = document.querySelector(".site-header");
    marken = [];
    if (kopf) {
      leiste = document.createElement("div");
      leiste.className = "schiene-leiste";
      leiste.setAttribute("aria-hidden", "true");
      for (let j = 0; j <= ziele.length; j++) {
        const strich = document.createElement("i");
        leiste.appendChild(strich);
        marken.push({ el: strich });
      }
      leisteStand = document.createElement("b");
      leiste.appendChild(leisteStand);
      // als letztes Kind der Kopfzeile: daran erkennt js/zeichen.js, dass hier der Stand steht
      kopf.appendChild(leiste);
    }
  }
  function abbauen() {
    if (nav && nav.parentNode) nav.parentNode.removeChild(nav);
    if (leiste && leiste.parentNode) leiste.parentNode.removeChild(leiste);
    nav = leiste = leisteStand = null;
    striche = [];
    marken = [];
    jetzt = zeiger = -1;
    weg = false;
  }

  // ---- Messen: wo jedes Kapitel landet, wie hoch die Leiste sein darf ----
  function messen() {
    if (!nav) return;
    fenster = window.innerHeight;
    ende = Math.max(0, wurzel.scrollHeight - fenster);
    const B = art === "bild" ? bildlauf() : null;
    const polster = parseFloat(getComputedStyle(wurzel).scrollPaddingTop) || 0;
    halte = ziele.map((z, i) => {
      if (B) return B.stelle(i);
      if (z.kopf) return 0;
      // dieselbe Stelle, an der der Browser das Sprungziel ausrichtet
      const rand = parseFloat(getComputedStyle(z.el).scrollMarginTop) || 0;
      return z.el.getBoundingClientRect().top + window.scrollY - polster - rand;
    });
    for (let i = 0; i < halte.length; i++) halte[i] = clamp(Math.round(halte[i]), i ? halte[i - 1] : 0, ende);
    lang = wurzel.scrollHeight >= MIN_HOEHEN * fenster;

    // die stehende Leiste: ist das Fenster zu niedrig, in Schritten von 5 px enger (die Feinteilung
    // ist ein Fuenftel und bleibt so auf ganzen Bildpunkten); reicht auch das nicht, bleibt sie weg
    const kopf = parseFloat(getComputedStyle(wurzel).getPropertyValue("--header-h")) || 74;
    const zahl = striche.length;
    teilung = Math.floor(Math.min(TEILUNG, (fenster - kopf - 2 * LUFT) / (zahl - 1)) / 5) * 5;
    // Steht im Bildlauf die Tafel ueber dem Text (schmale Buehne), liegen ihre Schnittmarken im
    // Seitenrand: dort uebernimmt die Teilung auf der Kopfzeile
    const buehne = B ? document.querySelector(".bildlauf-buehne") : null;
    const gestapelt = !!buehne && getComputedStyle(buehne).getPropertyValue("--tafel-art").trim() === "stapel";
    // Der freie Rand: bis zur Kante, an der der Inhalt beginnt (Textspalten und die Texte des
    // Bildlaufs; die Leinwand der Tafeln ist so breit wie das Fenster und zaehlt nicht)
    let spalte = Infinity;
    document.querySelectorAll("main .container, .bildlauf-texte").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) spalte = Math.min(spalte, r.left + (parseFloat(getComputedStyle(el).paddingLeft) || 0));
    });
    if (!isFinite(spalte)) spalte = 0;
    nav.hidden = gestapelt || spalte < RAND_MIN || !(lang && teilung >= TEILUNG);
    // ... und ebenso, wo Rand oder Fenster fuer die stehende Leiste nicht reichen
    if (leiste) leiste.classList.toggle("ist-ersatz", nav.hidden);
    // Die Leiste gehoert zur Textspalte: ihre Flaeche endet 38 bis 56 px vor ihr (die Haelfte des
    // freien Randes), so steht sie bei jeder Breite gleich zum Text und nie an der Scheibe
    const abstand = clamp(Math.round((spalte - FLAECHE) / 2), ABSTAND_MIN, ABSTAND_MAX);
    const fusszeile = document.querySelector(".site-footer");
    const hoehe = (zahl - 1) * teilung;
    const oben = Math.round(kopf + Math.max(LUFT, (fenster - kopf - hoehe) / 2));
    // Die Flaeche eines Strichs: mit Ziffern reicht sie 28 px ueber ihn (Platz der Ziffer); traegt
    // kein Kapitel der Seite eine, liegt der Strich in ihrer Mitte
    const ueber = ziele.some((z) => z.nr) ? teilung - (teilung >= TEILUNG ? 12 : 6) : Math.floor(teilung / 2);
    nav.style.setProperty("--sch-s", teilung + "px");
    nav.style.setProperty("--sch-ueber", ueber + "px");
    nav.style.setProperty("--sch-zahl", String(zahl));
    nav.style.setProperty("--sch-links", Math.max(0, Math.round(spalte - abstand - 16 - FLAECHE)) + "px");
    nav.style.setProperty("--sch-oben", oben + "px");
    // fuer die Schlussbilder (zeichnen): wo die Leiste im Fenster endet, wo die Fusszeile auf der Seite beginnt
    unten = oben + hoehe;
    fuss = fusszeile ? fusszeile.getBoundingClientRect().top + window.scrollY : Infinity;

    // Der Massstab auf der Kopfzeile: so breit wie die Spalte der Kopfzeile (Zeichen bis Menue), auf
    // ein Vielfaches der Feinteilung gekuerzt und mittig gestellt, damit an beiden Enden ein Strich
    // steht. Die Kapitelstriche sitzen auf dem naechsten Strich der Feinteilung -- sonst stuenden
    // zwei Striche einen oder zwei Bildpunkte nebeneinander, und der Massstab saehe verrutscht aus.
    if (leiste && leiste.parentNode) {
      leiste.hidden = art === "bild" || !lang || ende <= 0;
      const kasten = leiste.parentNode.querySelector(".container") || leiste.parentNode;
      const r = kasten.getBoundingClientRect();
      const st = getComputedStyle(kasten);
      const links = r.left + (parseFloat(st.paddingLeft) || 0);
      const innen = r.width - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0);
      const schritte = Math.max(1, Math.floor((innen - 1) / FEIN));
      leisteBreite = schritte * FEIN;
      leiste.style.left = Math.round(links - leiste.parentNode.getBoundingClientRect().left + (innen - 1 - leisteBreite) / 2) + "px";
      leiste.style.width = leisteBreite + 1 + "px";
      marken.forEach((m, j) => {
        const anteil = j < ziele.length ? halte[j] / Math.max(1, ende) : 1;
        m.el.style.setProperty("--x", Math.round(anteil * schritte) * FEIN + "px");
      });
    }
    zeichnen();
  }

  // ---- Zeichnen: Stand und Strichlaengen aus der Scrollstelle ----
  function setzen(s, l, k) {
    if (l !== s.l) { s.l = l; s.el.style.setProperty("--l", String(l)); }
    if (k !== s.k) { s.k = k; s.el.style.setProperty("--k", String(k)); }
  }
  function zeichnen() {
    geplant = false;
    if (!nav || !lang) return;
    const n = ziele.length;               // Kapitel 0..n-1, der Endstrich ist n
    const y = clamp(window.scrollY, 0, ende);
    // in welchem Kapitel die Seite steht, und wie weit darin
    let i = 0;
    while (i + 1 < n && halte[i + 1] <= y) i++;
    const bis = i + 1 < n ? halte[i + 1] : ende;
    const weg0 = bis - halte[i];
    const lage = i + (weg0 > 0 ? clamp((y - halte[i]) / weg0, 0, 1) : 0);
    // Die drei langen Striche ruhen auf dem Kapitel: die meiste Zeit stehen sie 2 : 3 : 2, als das
    // Zeichen. Zum naechsten gleiten sie erst, wenn dessen Ueberschrift die Fenstermitte erreicht,
    // und stehen dort, wenn sie oben ankommt -- im letzten Kapitel bleiben sie stehen
    let mitte = i;
    const B = art === "bild" ? bildlauf() : null;
    if (B && typeof B.lage === "function") {
      // Im Bildlauf weiss der Motor, welches Bild im Blick steht: die Striche wechseln mit dem Bild,
      // nicht vor ihm. Er zieht es dem Scrollen etwas nach -- so lange wird weitergezeichnet, auch
      // ueber Strecken, auf denen ein Bild steht und sich die Lage nicht aendert (sonst verpasste
      // die Leiste, was danach kommt). Hinter dem letzten Bild zaehlt er weiter bis zum Schlussbild.
      mitte = clamp(Number(B.lage()) || 0, 0, n);
      if (Math.abs(mitte - mitteZuletzt) > 0.0005 || performance.now() < wachBis) planen();
    } else if (i + 1 < n && weg0 > 0) {
      const anlauf = Math.min(weg0, fenster * ANLAUF);
      mitte = i + glatt(clamp((y - (bis - anlauf)) / anlauf, 0, 1));
      // ohne Bewegung wechseln sie in einem Schritt
      if (ruhigMQ.matches) mitte = Math.round(mitte);
    }
    mitteZuletzt = mitte;
    // Das Zeichen bleibt ganz: am Seitenkopf ruhen die drei Balken auf den ersten drei Strichen,
    // am Ende auf den letzten drei -- sonst stuenden dort nur zwei, und der erste Blick auf jede
    // Seite zeigte ein halbes Zeichen. Wo gelesen wird, sagen Zeiger, Tinte und aria-current:
    // die folgen der wahren Stelle.
    kern = clamp(mitte, 1, n - 1);
    // Laenge 1/3, 2/3, 1 im Abstand 2 / 1 / 0 Kapitel vom mittleren Balken: in Ruhe stehen die drei
    // 2 : 3 : 2; die Tinte traegt, was naeher als zwei Kapitel an ihm steht
    const balken = (d) => [Math.round(((8 + 16 * Math.max(0, 1 - d / 2)) / 24) * 1000) / 1000, Math.round(clamp(2 - d, 0, 1) * 100) / 100];
    for (let j = 0; j <= n; j++) {
      const [l, k] = balken(Math.abs(j - kern));
      setzen(striche[j], l, k);
      // was ueber der Lesestelle liegt, steht in Tinte
      const gelesen = j <= lage;
      if (gelesen !== striche[j].gelesen) { striche[j].gelesen = gelesen; striche[j].el.classList.toggle("ist-gelesen", gelesen); }
    }
    // der Balken des Massstabs auf der Kopfzeile: die Lesestelle, stetig wie das Rollen, auf ganzen
    // Bildpunkten (ein halber zeichnete ihn unscharf)
    if (leiste && !leiste.hidden && leisteStand) {
      const p = String(Math.round((ende > 0 ? y / ende : 0) * leisteBreite));
      if (p !== leiste.dataset.p) { leiste.dataset.p = p; leisteStand.style.setProperty("--p", p + "px"); }
    }
    const stand = Math.round(lage * teilung);
    if (stand !== zeiger) { zeiger = stand; nav.style.setProperty("--sch-zeiger", stand + "px"); }
    const da = clamp(Math.round(mitte), 0, n - 1);
    if (da !== jetzt) {
      if (jetzt >= 0 && striche[jetzt] && striche[jetzt].a) striche[jetzt].a.removeAttribute("aria-current");
      striche[da].a.setAttribute("aria-current", "location");
      jetzt = da;
    }
    // Schlussbilder bleiben ruhig: geht im Bildlauf das letzte Bild, oder reicht die Fusszeile in die
    // Hoehe der Leiste, blendet sie aus (css: .ist-weg) -- Kopf- und Fusszeile tragen das Zeichen dort
    // schon. Auf dem Rueckweg ist sie wieder da.
    const fort = (B ? mitte > n - 1 + ABGANG : false) || fuss - y < unten + LUFT;
    if (fort !== weg) { weg = fort; nav.classList.toggle("ist-weg", weg); }
  }
  function planen() {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(zeichnen);
  }

  // ---- Springen ----
  // Die Seite gleitet von sich aus (scroll-behavior im Stylesheet). Fuer einen Sprung ohne Gleiten
  // gilt kurz der Wert am Element; der Stil wird sofort gerechnet, weil der Browser das vor einem
  // Sprung nach ganz oben nicht von selbst tut -- er glitte sonst doch.
  function ohneGleiten(tun) {
    const vorher = wurzel.style.scrollBehavior;
    wurzel.style.scrollBehavior = "auto";
    void getComputedStyle(wurzel).scrollBehavior;
    tun();
    // erst im uebernaechsten Bild zuruecksetzen: der Sprung des Browsers beginnt nach dem Klick
    requestAnimationFrame(() => requestAnimationFrame(() => { wurzel.style.scrollBehavior = vorher; }));
  }
  function sofort(y) {
    try { window.scrollTo({ top: y, behavior: "instant" }); }
    catch (fehler) { ohneGleiten(() => window.scrollTo(0, y)); }   // Browser, die "instant" nicht kennen
  }
  // Zeigt die Adresse auf diese Sprungmarke?
  function inAdresse(id) {
    try { return decodeURIComponent(location.hash.slice(1)) === id; } catch (fehler) { return false; }
  }
  // Der Eintrag im Verlauf entsteht vor dem Sprung, wie bei jedem Link auf eine Sprungmarke: nur so
  // merkt sich der Browser fuer "Zurueck" die Stelle, von der der Sprung ausging (nach dem Sprung
  // eingetragen, fuehrte "Zurueck" nirgendwohin). Zeigt die Adresse schon dorthin, bleibt es bei
  // dem einen Eintrag. Gibt zurueck, ob die Adresse jetzt auf die Marke zeigt.
  function eintragen(id) {
    if (inAdresse(id)) return true;
    try { history.pushState(null, "", adresse(id)); } catch (fehler) { return false; }
    return inAdresse(id);
  }
  // Wartet, bis die Seite an der Stelle steht, und tut dann den Rest. Jeder Sprung traegt eine Marke:
  // ein neuer loest den alten ab, und wer inzwischen selbst rollt, behaelt die Seite -- dann
  // geschieht nichts mehr.
  let unterwegs = 0;
  function ankommen(marke, ziel, dann) {
    const schluss = performance.now() + 2000;
    let ruhe = 0;
    (function schauen() {
      if (marke !== unterwegs || performance.now() > schluss) return;
      ruhe = Math.abs(window.scrollY - ziel) <= 2 ? ruhe + 1 : 0;
      if (ruhe >= 2) { dann(); return; }
      requestAnimationFrame(schauen);
    })();
  }
  // Im Bildlauf zieht der Motor das Bild dem Scrollen nach: nach einem Schnitt liefe er noch durch die
  // Bilder dazwischen. Bis das Zielbild steht, bleibt die Buehne deshalb ausgeblendet (120 ms aus,
  // 120 ms ein, wie die Blende der Seite).
  let aufdecken = null;
  function verdecken() {
    if (aufdecken) aufdecken();
    const buehne = document.querySelector(".bildlauf-buehne");
    if (!buehne || !buehne.animate) return;
    const aus = buehne.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-in", fill: "forwards" });
    const spaetestens = setTimeout(() => { if (aufdecken) aufdecken(); }, 2500);   // nie laenger verdeckt
    aufdecken = () => {
      aufdecken = null;
      clearTimeout(spaetestens);
      const von = Number(getComputedStyle(buehne).opacity) || 0;
      buehne.animate([{ opacity: von }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      aus.cancel();
    };
  }
  // Der Motor hoert auf die Sprungmarke eines Bildes in der Adresse und stellt das Bild dann ohne
  // Nachlauf hin -- derselbe Weg wie beim Laden mit #bild-N. Ein Eintrag von hier (pushState) meldet
  // sich der Seite aber nicht: die Nachricht dazu kommt deshalb von hier. So ist der Schnitt in zwei
  // Blenden vorbei, statt zu warten, bis der Motor durch die Bilder dazwischen gelaufen ist.
  function adresseMelden(alt) {
    try { window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL: alt, newURL: location.href })); }
    catch (fehler) { /* dann zieht der Motor das Bild nach; die Buehne wartet darauf (bildSteht) */ }
  }
  function bildSteht(marke, i, dann) {
    const schluss = performance.now() + 900;   // laenger bleibt die Buehne fuer kein Bild verdeckt
    (function schauen() {
      if (marke !== unterwegs) return;
      const B = bildlauf();
      const lage = B && typeof B.lage === "function" ? Number(B.lage()) : i;
      if (Math.abs(lage - i) < 0.02 || performance.now() > schluss) { dann(); return; }
      requestAnimationFrame(schauen);
    })();
  }
  const loslassen = () => { unterwegs++; if (aufdecken) aufdecken(); };
  // Nach einem Sprung liest ein Vorleseprogramm dort weiter, wo er hinfuehrt -- wie nach jedem Link
  // auf eine Sprungmarke. Der Text eines Bildes ist erst sichtbar, wenn der Motor es zeigt.
  function fokusAuf(marke, el) {
    const schluss = performance.now() + 2000;
    (function schauen() {
      if (marke !== unterwegs) return;
      if (getComputedStyle(el).visibility === "hidden" && performance.now() < schluss) { requestAnimationFrame(schauen); return; }
      const eigen = el.hasAttribute("tabindex");
      const zurueck = () => { if (!eigen) el.removeAttribute("tabindex"); el.classList.remove("schiene-ziel"); };
      if (!eigen) el.setAttribute("tabindex", "-1");
      el.classList.add("schiene-ziel");
      el.focus({ preventScroll: true });
      if (document.activeElement === el) el.addEventListener("blur", zurueck, { once: true });
      else zurueck();
    })();
  }
  function springen(e, i) {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    messen();
    const ziel = halte[i];
    const id = ziele[i].id;
    const weit = Math.abs(ziel - window.scrollY) > 2 * fenster;
    const Z = window.JKHDZeichen;
    const blende = weit && Z && typeof Z.schnitt === "function";
    // Der Schnitt faehrt nie genau nach ganz oben (siehe ohneGleiten): er endet einen Bildpunkt
    // darunter, den letzten nimmt der Schritt danach
    const schnittZiel = Math.max(1, ziel);
    if (art === "text") {
      // Steht die Seite am Ziel, bekommt das Kapitel den Fokus (und behaelt ihn bis zum naechsten
      // Verlassen): der Browser setzt bei einer Sprungmarke nur die Lesestelle, der Fokus bliebe auf
      // der Seite selbst -- das naechste Tab finge sonst wieder oben an
      const marke = ++unterwegs;
      const landen = () => fokusAuf(marke, ziele[i].el);
      // nah: der Sprung des Browsers, wie ueberall auf der Seite; weit: derselbe Sprung ohne Gleiten
      if (!blende) {
        if (weit) ohneGleiten(() => {});
        ankommen(marke, ziel, landen);
        return;
      }
      // mit Blende: erst der Eintrag im Verlauf, dann der Schnitt, dann die Sprungmarke -- die Seite
      // steht dann schon dort, der Browser setzt nur noch die Lesestelle wie bei jedem Sprung
      e.preventDefault();
      const eingetragen = eintragen(id);
      Z.schnitt(schnittZiel);
      ankommen(marke, schnittZiel, () => {
        ohneGleiten(() => {
          if (eingetragen) location.replace(adresse(id));
          else location.hash = "#" + id;
        });
        ankommen(marke, ziel, landen);
      });
      return;
    }
    // Bildlauf: die Sprungmarke eines Bildes liegt auf der klebenden Buehne, der Browser faende
    // die Stelle nicht -- sie kommt vom Motor. Adresse und Verlauf fuehrt die Leiste deshalb selbst,
    // wie der Browser es bei einer Sprungmarke taete.
    e.preventDefault();
    const marke = ++unterwegs;
    const el = ziele[i].el;
    // Auch der Eintrag, von dem der Sprung ausgeht, nennt sein Bild: "Zurueck" ist dann ebenfalls
    // ein Schnitt zu diesem Bild (der Motor stellt es hin) -- sonst rollte der Browser auf dem
    // Rueckweg im Schnellgang durch den Film.
    const B = bildlauf();
    if (B && typeof B.lage === "function") {
      const hier = "bild-" + clamp(Math.round(Number(B.lage()) || 0), 0, ziele.length - 1);
      if (hier !== id && !inAdresse(hier)) { try { history.replaceState(history.state, "", adresse(hier)); } catch (fehler) {} }
    }
    const alt = location.href;
    const eingetragen = eintragen(id);
    if (!weit) {
      window.scrollTo(0, ziel);
      ankommen(marke, ziel, () => fokusAuf(marke, el));
      return;
    }
    verdecken();
    const steht = () => {
      if (window.scrollY !== ziel) sofort(ziel);
      if (eingetragen) adresseMelden(alt);
      bildSteht(marke, i, () => { if (aufdecken) aufdecken(); fokusAuf(marke, el); });
    };
    if (blende) { Z.schnitt(schnittZiel); ankommen(marke, schnittZiel, steht); }
    // ohne die Blende der Seite: erst ist die Buehne aus, dann springt die Seite
    else setTimeout(() => { if (marke === unterwegs) { sofort(ziel); ankommen(marke, ziel, steht); } }, 120);
  }

  // ---- Einrichten ----
  let gemeldet = null;
  function einrichten() {
    const neu = zieleLesen();
    // der Motor sagt Bescheid, wenn das Bild wechselt (er zeigt es mit etwas Nachlauf)
    const B = window.JKHDBildlauf;
    if (B && B !== gemeldet && typeof B.beiBild === "function") { gemeldet = B; B.beiBild(planen); }
    const gleich = nav && nav.dataset.art === art && neu.length === ziele.length && neu.every((z, i) => z.el === ziele[i].el);
    if (!gleich) {
      abbauen();
      ziele = neu;
      if (ziele.filter((z) => !z.kopf).length < MIN_KAPITEL || ziele.some((z) => !z.name)) { ziele = []; return; }
      bauen();
      messen();
      // Reihenfolge des Auftritts: der mittlere der drei Balken fuehrt, die Nachbarn folgen
      const fuehrt = Math.round(kern);
      striche.forEach((s, j) => s.el.style.setProperty("--v", String(Math.min(3, Math.abs(j - fuehrt)))));
      requestAnimationFrame(() => {
        if (nav) nav.classList.add("ist-da");
        if (leiste) leiste.classList.add("ist-da");
      });
      return;
    }
    messen();
  }

  function start() {
    einrichten();
    // (im Bildlauf wird nach dem letzten Scrollen noch anderthalb Sekunden mitgelesen: Nachlauf des Motors)
    window.addEventListener("scroll", () => { wachBis = performance.now() + 1500; planen(); }, { passive: true });
    let wartet = 0;
    const neuMessen = () => { if (wartet) return; wartet = requestAnimationFrame(() => { wartet = 0; einrichten(); }); };
    window.addEventListener("resize", neuMessen);
    window.addEventListener("load", neuMessen);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(neuMessen);
    if (window.ResizeObserver) new ResizeObserver(neuMessen).observe(document.body);
    // ohne Bewegung stellt der Bildlauf auf die Liste um: danach neu lesen
    if (ruhigMQ.addEventListener) ruhigMQ.addEventListener("change", () => setTimeout(neuMessen, 0));
    if (grobMQ.addEventListener) grobMQ.addEventListener("change", neuMessen);
    // "Zurueck" und "Vor" im Bildlauf: nennt der Eintrag ein Bild, steht die Seite sofort dort --
    // der Browser rollte sonst weich an die gemerkte Stelle, also im Schnellgang durch den Film.
    // Der Motor hoert danach dieselbe Adresse und stellt das Bild ohne Nachlauf hin.
    window.addEventListener("popstate", () => {
      if (art !== "bild" || !nav || !bildlauf()) return;
      const m = /^#bild-(\d+)$/.exec(location.hash || "");
      if (!m || Number(m[1]) >= ziele.length) return;
      loslassen();
      messen();
      ohneGleiten(() => sofort(halte[Number(m[1])]));
    });
    // wer nach einem Sprung selbst rollt, wird nicht zurueckgeholt (nur zuhoeren, nichts aufhalten)
    ["wheel", "touchstart", "keydown"].forEach((art) => window.addEventListener(art, loslassen, { passive: true }));
    // fuer die Motoren der Seite: nach einem Umbau die Kapitel und ihre Stellen neu lesen
    window.JKHDSchiene.neu = neuMessen;
  }
  window.JKHDSchiene = { neu: function () {} };
  // die Motoren der Seite (js/bildlauf.js) stehen hinter dieser Datei: erst starten, wenn alle da sind
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
