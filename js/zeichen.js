/* JKHD -- das Zeichen als Werkzeug (zu css/feinschliff.css)

   Laeuft nach js/main.js auf jeder Seite und fuegt nur hinzu: nichts hier ist noetig, damit die
   Seite funktioniert. Alles steckt in einer Funktion (keine Namen im globalen Raum); nach
   aussen gibt es ein Objekt, window.JKHDZeichen.
   Nichts wird gespeichert, nichts geladen: Zustand lebt im Speicher der offenen Seite oder,
   fuer den Sprachwechsel, einen Augenblick lang in der Adresse. */
(function () {
  "use strict";

  var doc = document;
  var wurzel = doc.documentElement;
  var haupt = doc.querySelector("main");
  var mqRuhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqFein = window.matchMedia("(hover: hover) and (pointer: fine)");

  // Bewegung, die ein Skript treibt, schaltet die Regel im Stylesheet nicht ab: jede fragt hier
  function ruhig() { return mqRuhig.matches; }
  function fein() { return mqFein.matches; }

  // ---------- Der erste Bildschirm ----------
  // Was beim Laden schon im Bild steht, blendet kurz ein (css: html.kommt-an stellt die Dauer um).
  // Die Klasse faellt, sobald der erste Schub unterwegs ist -- zwei gezeichnete Bilder und etwas
  // Luft; was danach beim Rollen kommt, nimmt wieder die lange Dauer. In einem Tab im Hintergrund
  // wird nichts gezeichnet, dort wartet die Klasse, bis er sichtbar ist.
  if (!ruhig()) {
    wurzel.classList.add("kommt-an");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        setTimeout(function () { wurzel.classList.remove("kommt-an"); }, 400);
      });
    });
  }

  // Kommt die Seite hinter den drei Blenden des Seitenwechsels hervor, sind die Blenden ihr Auftritt:
  // der Seitenkopf steht dann schon (css: html.steht-schon), statt in den Blenden noch einmal fuer
  // sich anzukommen. Solange der Uebergang laeuft, haelt das Stylesheet den Kopf selbst still; die
  // Klasse haelt es fuer den Rest der Seite fest. Der Browser meldet den Uebergang mit dem ersten
  // Bild der Seite -- laeuft dieses Skript erst danach, sagt es die Abfrage am Wurzelelement.
  var stehtSchon = function () { wurzel.classList.add("steht-schon"); };
  try {
    if (wurzel.matches(":active-view-transition")) stehtSchon();
  } catch (fehler) {}
  window.addEventListener("pagereveal", function (e) { if (e.viewTransition) stehtSchon(); });

  // Lief js/main.js nicht (es legt die Fragen-Blase immer an), setzt auch niemand .in: was die
  // Klasse .reveal im Markup traegt, bliebe unsichtbar.
  if (!doc.querySelector(".helper")) {
    Array.prototype.forEach.call(doc.querySelectorAll(".reveal"), function (el) { el.classList.add("in"); });
  }

  // ---------- Lesestand ----------
  // Die Haarlinie unter der Kopfzeile ist so lang, wie die Seite gelesen ist. Ein Wert je
  // gezeichnetem Bild, gesetzt an der Kopfzeile (der Wert vererbt sich nicht: nur sie und ihre
  // Linie rechnen neu). Wo die Kapitelschiene steht, zeigt sie den Stand -- js/schiene.js haengt
  // ihre Teilung als letztes Kind in die Kopfzeile; dann wird hier nichts gesetzt (css blendet
  // die Linie dort aus).
  var kopf = doc.querySelector(".site-header");
  if (kopf) {
    var standGeplant = false;
    var standGesetzt = false;
    var stand = function () {
      standGeplant = false;
      var letztes = kopf.lastElementChild;
      if (letztes && letztes.classList.contains("schiene-leiste") && !letztes.hidden) {
        if (standGesetzt) { standGesetzt = false; kopf.style.removeProperty("--lesestand"); }
        return;
      }
      var weg = wurzel.scrollHeight - window.innerHeight;
      var p = weg > 0 ? Math.min(1, Math.max(0, window.scrollY / weg)) : 0;
      standGesetzt = true;
      kopf.style.setProperty("--lesestand", p.toFixed(4));
    };
    var standPlanen = function () {
      if (standGeplant) return;
      standGeplant = true;
      requestAnimationFrame(stand);
    };
    window.addEventListener("scroll", standPlanen, { passive: true });
    window.addEventListener("resize", standPlanen);
    window.addEventListener("load", standPlanen);
    standPlanen();
  }

  // ---------- Lichtkante ----------
  // Ein Zuhoerer fuer den Zeiger, je gezeichnetem Bild hoechstens eine Runde: jedes Blatt in
  // Reichweite erfaehrt, wo der Zeiger in ihm steht (--lx, --ly), und zeigt dort seine Haarlinie
  // in Tinte (--lo). Nur mit feinem Zeiger, nicht bei reduzierter Bewegung. Gemessen werden nur
  // Blaetter, die im Bild oder knapp daneben liegen; erst alle Masse lesen, dann schreiben.
  if ("IntersectionObserver" in window) {
    var BLAETTER = ".kachel, .feld, .founder-card, .cta-panel, .partner-karte, .about-facts, .vorbehalt, " +
      ".fs-box, .fs-inhalt, .modul, .datei";
    var REICHWEITE = 260;
    var nah = new Set();
    var hell = new Set();
    var zx = 0, zy = 0, zeigerDa = false, lichtGeplant = false;

    var dunkeln = function (el) {
      if (hell.delete(el)) el.style.removeProperty("--lo");
    };
    var wache = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (e.isIntersecting) nah.add(e.target);
        else { nah.delete(e.target); dunkeln(e.target); }
      });
    }, { rootMargin: REICHWEITE + "px" });
    var sammeln = function (von) {
      Array.prototype.forEach.call(von.querySelectorAll(BLAETTER), function (el) { wache.observe(el); });
    };

    var leuchten = function () {
      lichtGeplant = false;
      if (!zeigerDa || !fein() || ruhig()) {
        hell.forEach(function (el) { el.style.removeProperty("--lo"); });
        hell.clear();
        return;
      }
      var treffer = [];
      nah.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var dx = zx < r.left ? r.left - zx : zx > r.right ? zx - r.right : 0;
        var dy = zy < r.top ? r.top - zy : zy > r.bottom ? zy - r.bottom : 0;
        if (dx * dx + dy * dy < REICHWEITE * REICHWEITE) treffer.push([el, zx - r.left, zy - r.top]);
        else if (hell.has(el)) treffer.push([el, null, null]);
      });
      treffer.forEach(function (t) {
        if (t[1] === null) { dunkeln(t[0]); return; }
        t[0].style.setProperty("--lx", t[1].toFixed(1) + "px");
        t[0].style.setProperty("--ly", t[2].toFixed(1) + "px");
        if (!hell.has(t[0])) { hell.add(t[0]); t[0].style.setProperty("--lo", "1"); }
      });
    };
    var lichtPlanen = function () {
      if (lichtGeplant) return;
      lichtGeplant = true;
      requestAnimationFrame(leuchten);
    };

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      zx = e.clientX;
      zy = e.clientY;
      zeigerDa = true;
      lichtPlanen();
    }, { passive: true });
    // rollt die Seite unter dem stehenden Zeiger, wandern die Blaetter: neu messen
    window.addEventListener("scroll", function () { if (zeigerDa) lichtPlanen(); }, { passive: true });
    wurzel.addEventListener("pointerleave", function () { zeigerDa = false; lichtPlanen(); });
    window.addEventListener("blur", function () { zeigerDa = false; lichtPlanen(); });

    sammeln(doc);
    // die Partnerseite zeichnet js/main.js spaeter und immer wieder neu: ihre Blaetter nachmelden
    var partnerseite = doc.querySelector(".partner-seite");
    if (partnerseite && "MutationObserver" in window) {
      new MutationObserver(function () { sammeln(partnerseite); }).observe(partnerseite, { childList: true, subtree: true });
    }
  }

  // ---------- Warten ----------
  // Die Hinweise der Partner-Kaesten setzt js/main.js als Text; wer wartet, endet auf drei Punkte
  // (ein Zeichen). Diese Zeilen bekommen die Klasse .wartet (css: drei Balken im Takt davor). Der
  // Satz selbst bleibt, wie er ist.
  var kaesten = doc.querySelectorAll(".partner, .partner-seite");
  if (kaesten.length && "MutationObserver" in window) {
    var wartenGeplant = false;
    var warten = function () {
      wartenGeplant = false;
      Array.prototype.forEach.call(doc.querySelectorAll('.partner-hinweis[role="status"]'), function (p) {
        p.classList.toggle("wartet", /\u2026\s*$/.test(p.textContent));
      });
    };
    var wartenWache = new MutationObserver(function () {
      if (wartenGeplant) return;
      wartenGeplant = true;
      requestAnimationFrame(warten);
    });
    Array.prototype.forEach.call(kaesten, function (k) {
      wartenWache.observe(k, { childList: true, subtree: true, characterData: true });
    });
    warten();
  }

  // ---------- Hell/Dunkel in drei Blenden ----------
  // Den Wechsel selbst macht js/main.js (und nur es merkt die Wahl). Damit der Browser vorher das
  // alte Bild festhalten kann, wird der Klick auf das Segment hier ganz oben abgefangen und im
  // Ansichtsuebergang unveraendert neu ausgeloest: bei js/main.js kommt genau ein Klick an, seine
  // Zuhoerer fuer den Klick daneben sehen ihn wie jeden anderen. Ohne Ansichtsuebergaenge, bei
  // reduzierter Bewegung und fuer das Segment, das schon gilt, geschieht hier nichts.
  var blendet = false;
  window.addEventListener("click", function (e) {
    if (blendet) return;   // der neu ausgeloeste Klick (und jeder weitere, solange die Blenden laufen) geht durch
    var ziel = e.target && e.target.closest ? e.target.closest(".theme-opt") : null;
    if (!ziel || ziel.classList.contains("is-on")) return;
    if (!doc.startViewTransition || ruhig()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    blendet = true;
    var geliefert = false;
    var liefern = function () {
      if (geliefert) return;
      geliefert = true;
      ziel.click();
    };
    var fertig = function () {
      liefern();
      blendet = false;
      wurzel.classList.remove("blendet-um");
    };
    wurzel.classList.add("blendet-um");
    try {
      doc.startViewTransition(liefern).finished.then(fertig, fertig);
    } catch (fehler) {
      fertig();
    }
  }, true);

  // ---------- Seitenwechsel aus dem offenen Menue ----------
  // Ein Klick auf einen Menuepunkt schliesst das Menue (js/main.js), es blendet 0,16 s aus -- kommt
  // die neue Seite in dieser Zeit, hielte der Browser das halb ausgeblendete Menue als Bild der
  // alten Seite fest. Fuer einen Verweis, der die Seite wirklich verlaesst, bleibt das Menue deshalb
  // einen Augenblick unveraendert offen stehen (css: html.menue-geht): das Bild der alten Seite
  // zeigt ein ganzes Menue, die Blenden wischen es weg. Das gilt fuer jeden solchen Verweis, auch
  // einen neben dem Menue (der Klick daneben schliesst es ebenso), und nur, wo der Browser
  // Seitenwechsel ueberhaupt zeichnet -- sonst schliesst das Menue sofort.
  // Der Zuhoerer laeuft vor denen von js/main.js und haelt den Klick nicht auf.
  var zeichnetWechsel = "CSSViewTransitionRule" in window;
  var menueZeit = 0;
  var gewaehlt = null;   // der angetippte Verweis: er steht gedrueckt, solange das Menue gehalten wird
  var menueFrei = function () {
    clearTimeout(menueZeit);
    wurzel.classList.remove("menue-geht");
    if (gewaehlt) { gewaehlt.classList.remove("ist-gewaehlt"); gewaehlt = null; }
  };
  // Verlaesst dieser Klick die Seite? Nicht: neuer Tab oder neues Fenster (Zusatztaste, Mitteltaste,
  // target), Herunterladen, andere Herkunft (auch mailto:), ein Anker auf derselben Seite.
  var verlaesst = function (a, e) {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.hasAttribute("download") || typeof a.href !== "string") return false;
    var fenster = (a.getAttribute("target") || "").toLowerCase();
    if (fenster && fenster !== "_self") return false;
    var ziel;
    try { ziel = new URL(a.href, location.href); } catch (fehler) { return false; }
    if (ziel.origin !== location.origin) return false;
    return ziel.pathname !== location.pathname || ziel.search !== location.search;
  };
  window.addEventListener("click", function (e) {
    if (!zeichnetWechsel || ruhig() || !wurzel.classList.contains("menue-offen")) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || !verlaesst(a, e)) return;
    if (gewaehlt && gewaehlt !== a) gewaehlt.classList.remove("ist-gewaehlt");
    gewaehlt = a;
    a.classList.add("ist-gewaehlt");
    wurzel.classList.add("menue-geht");
    clearTimeout(menueZeit);
    menueZeit = setTimeout(menueFrei, 400);
  }, true);

  // Der Browser meldet, dass er gleich das Bild der alten Seite festhaelt (pageswap). Steht das Menue
  // dafuer offen, bleibt es so, bis das Bild gemacht ist. Sonst gilt fuer Menue und Blase sofort der
  // Endzustand (css: html.menue-still) -- ein Uebergang, der gerade laeuft, stuende sonst halb im Bild.
  // Bricht der Browser einen Seitenwechsel ab (Fenster verdeckt, Seite zu langsam), weist er die
  // Versprechen des Uebergangs zurueck. Niemand wartet auf sie -- hier werden sie angenommen, damit
  // daraus keine Fehlermeldung in der Konsole wird. Der Wechsel selbst ist dann ein gewoehnlicher.
  var still = function () {};
  var annehmen = function (e) {
    var u = e && e.viewTransition;
    if (!u) return;
    if (u.ready && u.ready.catch) u.ready.catch(still);
    if (u.finished && u.finished.catch) u.finished.catch(still);
  };
  window.addEventListener("pagereveal", annehmen);
  window.addEventListener("pageswap", function (e) {
    annehmen(e);
    if (!e.viewTransition) return;
    if (wurzel.classList.contains("menue-geht")) clearTimeout(menueZeit);
    else wurzel.classList.add("menue-still");
  });
  // Die verlassene Seite bleibt im Speicher des Browsers (Zurueck holt sie, wie sie war): sie wird
  // mit geschlossenem Menue abgelegt und nimmt ihre Uebergaenge wieder auf, wenn sie zurueckkommt.
  window.addEventListener("pagehide", function () {
    wurzel.classList.add("menue-still");
    menueFrei();
  });
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    menueFrei();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wurzel.classList.remove("menue-still"); });
    });
  });

  // ---------- Sprachwechsel an derselben Stelle ----------
  // Der Sprachschalter ist ein Link auf dieselbe Seite in der anderen Sprache. Wer mitten in einer
  // Seite wechselt, landete sonst oben. Beide Fassungen sind gleich gebaut: der Link bekommt die
  // Stelle mit auf den Weg -- die wievielte Marke (Abschnitt mit Anker oder Zwischentitel) gerade
  // gelesen wird und wie viele es gibt --, die andere Seite rollt beim Ankommen dorthin und nimmt
  // die Angabe wieder aus der Adresse. Auf den Bildlauf-Seiten ist es der Anker des Bilds.
  // Nichts wird gemerkt; stimmt die Zahl der Marken nicht, bleibt die Seite oben.
  var marken = function () {
    return haupt ? Array.prototype.slice.call(haupt.querySelectorAll("section[id], h2")) : [];
  };
  var lesestelle = function () {
    if (window.scrollY < 120) return "";
    if (haupt && haupt.querySelector(".universum.ist-aktiv:not(.ist-still)")) return "";
    if (haupt && haupt.querySelector(".bildlauf.ist-aktiv:not(.ist-still)")) {
      var lauf = window.JKHDBildlauf;
      var bild = lauf && typeof lauf.lage === "function" ? Math.round(lauf.lage()) : 0;
      return bild > 0 ? "#bild-" + bild : "";
    }
    var liste = marken();
    var grenze = window.innerHeight * 0.4;
    var treffer = -1;
    for (var i = 0; i < liste.length; i++) {
      var r = liste[i].getBoundingClientRect();
      if ((r.width || r.height) && r.top <= grenze) treffer = i;
    }
    return treffer < 0 ? "" : "#stelle-" + treffer + "-" + liste.length;
  };
  Array.prototype.forEach.call(doc.querySelectorAll(".lang-switch a[hreflang]"), function (a) {
    var adresse = (a.getAttribute("href") || "").split("#")[0];
    var mitgeben = function () { a.setAttribute("href", adresse + lesestelle()); };
    ["pointerdown", "keydown", "contextmenu", "click"].forEach(function (art) {
      a.addEventListener(art, mitgeben, true);
    });
  });
  (function () {
    var m = /^#stelle-(\d+)-(\d+)$/.exec(location.hash);
    if (!m) return;
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (fehler) {}
    var liste = marken();
    var marke = liste.length === Number(m[2]) ? liste[Number(m[1])] : null;
    if (!marke) return;
    // ein Block, der noch einblendet, traegt den Versatz dafuer selbst (Regel der Grundschicht)
    var ziel = marke.closest(".reveal") || marke;
    var hin = function () { ziel.scrollIntoView({ block: "start", behavior: "instant" }); };
    hin();
    var gelandet = window.scrollY;
    // mit den Schriften kann sich die Hoehe darueber aendern: einmal nachfassen, wenn noch niemand gerollt hat
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () { if (Math.abs(window.scrollY - gelandet) < 4) hin(); });
    }
  })();

  // ---------- Schnitt ----------
  // Ein Sprung ueber mehr als zwei Fensterhoehen ist ein Schnitt, keine Fahrt: das weiche Rollen
  // der Seite fuehre sonst im Zeitraffer durch 30 000 px Film. Der Inhalt blendet 120 ms aus, die
  // Seite springt, er blendet ein. Kurze Wege rollen weich wie jeder Anker. Solange das Menue
  // offen ist, haelt js/main.js die Seite fest -- der Sprung wartet, bis es zu ist.
  var schnittLauf = null;
  var springen = function (y) {
    var vorher = wurzel.style.scrollBehavior;
    wurzel.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    wurzel.style.scrollBehavior = vorher;
  };
  function schnitt(y) {
    y = Math.max(0, Math.round(Number(y) || 0));
    if (wurzel.classList.contains("menue-offen")) {
      var versuche = 0;
      var spaeter = function () {
        if (!wurzel.classList.contains("menue-offen")) schnitt(y);
        else if (++versuche < 40) requestAnimationFrame(spaeter);
      };
      requestAnimationFrame(spaeter);
      return;
    }
    if (schnittLauf) { schnittLauf.cancel(); schnittLauf = null; }
    var weit = Math.abs(y - window.scrollY) > 2 * window.innerHeight;
    if (ruhig() || !haupt || !haupt.animate) { springen(y); return; }
    if (!weit) { window.scrollTo({ top: y, behavior: "smooth" }); return; }
    var aus = haupt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-in", fill: "forwards" });
    schnittLauf = aus;
    aus.onfinish = function () {
      springen(y);
      var ein = haupt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      aus.cancel();
      schnittLauf = ein;
      ein.onfinish = function () { if (schnittLauf === ein) schnittLauf = null; };
    };
  }

  // ---------- Das Zeichen als Bauteil ----------
  // Drei Balken, 2 : 3 : 2, in der Schriftgroesse des Ortes (css: .zb). takt: sie schlagen (Warten),
  // liegend: auf der Seite liegend (wie im Menueknopf). Fuer Vorleser ist es Schmuck.
  function balken(el, opt) {
    opt = opt || {};
    var z = doc.createElement("span");
    z.className = "zb" + (opt.takt ? " zb-takt" : "") + (opt.liegend ? " zb-liegend" : "") + (opt.klasse ? " " + opt.klasse : "");
    z.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 3; i++) z.appendChild(doc.createElement("i"));
    if (el) el.appendChild(z);
    return z;
  }

  // ---------- Die Zeichen in der Fusszeile ----------
  // Der Adler wird zum Knopf: ein Druck zeigt fuenf Sekunden lang "Folgt in Kuerze" auf dem Zeichen (css:
  // .marke-platz.zeigt); ein weiterer Druck beginnt die fuenf Sekunden neu. Der Hinweis steht in einer Statuszeile,
  // die schon beim Laden da ist -- so sagen Vorleser ihn an. Ohne Skript bleibt der Adler ein Bild; die beiden
  // anderen Zeichen sind gewoehnliche Verweise im Markup.
  var adler = doc.querySelector(".footer-marken > .marke-adler");   // nur ein noch nicht eingepackter Adler
  if (adler && adler.parentNode) {
    var platz = doc.createElement("span");
    var knopf = doc.createElement("button");
    var hinweis = doc.createElement("span");
    var hinweisText = /^en\b/i.test(wurzel.lang) ? "Coming soon" : "Folgt in K\u00fcrze";
    var hinweisUhr = 0, hinweisLeeren = 0;
    platz.className = "marke-platz";
    knopf.type = "button";
    knopf.className = "marke-feld";
    knopf.setAttribute("aria-label", adler.getAttribute("aria-label") || "");
    hinweis.className = "marke-hinweis";
    hinweis.setAttribute("role", "status");
    adler.parentNode.insertBefore(platz, adler);
    platz.appendChild(knopf);
    platz.appendChild(hinweis);
    knopf.appendChild(adler);
    adler.removeAttribute("role");
    adler.removeAttribute("aria-label");
    adler.setAttribute("aria-hidden", "true");
    adler.setAttribute("focusable", "false");
    knopf.addEventListener("click", function () {
      clearTimeout(hinweisUhr);
      clearTimeout(hinweisLeeren);
      hinweis.textContent = hinweisText;
      platz.classList.add("zeigt");
      hinweisUhr = setTimeout(function () {
        platz.classList.remove("zeigt");
        // erst nach dem Ausblenden leeren, sonst verschwindet das Wort vor der Blende
        hinweisLeeren = setTimeout(function () { hinweis.textContent = ""; }, 300);
      }, 5000);
    });
  }

  window.JKHDZeichen = { ruhig: ruhig, fein: fein, schnitt: schnitt, balken: balken };
})();
