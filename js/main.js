/* JKHD — gemeinsames JavaScript für alle Seiten */

// ---------- Sprache ----------
// Dieselbe Datei bedient die deutschen Seiten und die unter /en/. Welche
// Fassung eines Textes gilt, entscheidet allein das lang-Attribut der Seite —
// es gibt keine Erkennung und keine Weiterleitung.
const IST_EN = document.documentElement.lang === "en";
const T = (de, en) => (IST_EN ? en : de);

// ---------- Navigation ----------
// Unter 1141 px liegen alle Menuepunkte hinter dem Menueknopf, darueber nur das
// Klappfeld (Mathematik, Unternehmen, Partnerzugang, Rechtliches, Darstellung).
// Das Feld schliesst auch wieder: per Escape und beim Klick irgendwo daneben.
// Der Knopf steht im Markup hinter der Navigation; damit Tab nach dem Oeffnen
// ins Menue fuehrt und nicht in den Seiteninhalt, bekommt der erste Punkt den
// Fokus (Vollpruefung 11.10.2026).
// Solange das Menue offen ist, traegt <html> die Klasse menue-offen: unter 1141 px steht die Seite
// dahinter still und die Fragen-Blase ist weg (style.css); --menue-rand ersetzt die Rollleiste, die mit
// overflow:hidden verschwindet, damit nichts springt (am Handy 0). Julian, 01.11.2026.
// Tastatur (Pruefung 30.11.2026): Unter 1141 px bedeckt das offene Menue die Seite -- solange sind alle anderen
// Kinder von <body> inert (Sprunglink, Inhalt, Fusszeile, Blase), Tab bleibt in Kopfzeile und Menue. Vorher lief der
// Fokus nach dem Knopf unsichtbar hinter dem Menue weiter und rollte die Seite bis ans Ende. Ab 1141 px fuehrt Enter
// auf dem Knopf in das Klappfeld (vorher auf „Startseite“ in der Leiste), und das Klappfeld schliesst, sobald der
// Fokus es und den Knopf verlaesst. Offen zeigt der Knopf × (wie „Schliessen“ der Blase), zu ☰.
// Die Schwelle steht wie in style.css in em: 71.3125em = 1141 px bei 16 px Grundschrift; mit groesserer
// Browserschrift schaltet die Kopfzeile frueher auf den Knopf um, statt ueber den Rand zu laufen.
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");

if (navToggle && siteNav) {
  if (!siteNav.id) siteNav.id = "site-nav";
  navToggle.setAttribute("aria-controls", siteNav.id);
  const breit = window.matchMedia("(min-width: 71.3125em)");
  const klappfeld = siteNav.querySelector(".nav-prefs") || siteNav;
  // Die Kopfzeile: das Kind von <body>, in dem das Menue steckt. Was schon inert ist (nicht von hier), bleibt
  // unberuehrt und wird hier auch nie freigegeben.
  let kopf = siteNav;
  while (kopf.parentElement && kopf.parentElement !== document.body) kopf = kopf.parentElement;
  // Unter 1141 px steht die Seite bei offenem Menue (overflow: hidden, style.css). Das haelt den Besucher auf, nicht aber
  // den Browser: bekommt ein Punkt der klebenden Kopfzeile den Fokus, rollt er die Seite, um ihn aus dem Streifen von
  // scroll-padding-top zu holen -- die Kopfzeile bleibt stehen, die Seite wandert (gemessen 01.12.2026: nach 25 Tabs im
  // offenen Menue von 1500 auf 85 px). Solange das Menue offen ist, gilt deshalb die Stelle beim Oeffnen.
  let gesperrt = [], stelle = null;
  const sperren = (an) => {
    gesperrt.forEach((el) => { el.inert = false; });
    gesperrt = an ? [...document.body.children].filter((el) => el !== kopf && el.tagName !== "SCRIPT" && !el.inert) : [];
    gesperrt.forEach((el) => { el.inert = true; });
    stelle = an ? window.scrollY : null;
  };
  window.addEventListener("scroll", () => {
    if (stelle !== null && window.scrollY !== stelle) window.scrollTo(window.scrollX, stelle);
  }, { passive: true });
  const zeigen = (auf, fokus) => {
    siteNav.classList.toggle("open", auf);
    if (auf) document.documentElement.style.setProperty("--menue-rand", (window.innerWidth - document.documentElement.clientWidth) + "px");
    document.documentElement.classList.toggle("menue-offen", auf);
    sperren(auf && !breit.matches);
    navToggle.setAttribute("aria-expanded", String(auf));
    navToggle.setAttribute("aria-label", auf ? T("Menü schließen", "Close menu") : T("Menü öffnen", "Open menu"));
    navToggle.textContent = auf ? "\u00d7" : "\u2630";
    if (auf) siteNav.scrollTop = 0;   // das Handy-Menue (rollt in sich) beginnt oben
    if (auf && fokus) {
      // der erste sichtbare Punkt: unter 1141 px im Menue, ab 1141 px im Klappfeld -- er steht oben im Bild, die Seite
      // braucht dafuer nicht zu rollen
      const erster = [...(breit.matches ? klappfeld : siteNav).querySelectorAll("a[href], button")].find((el) => el.getBoundingClientRect().height > 0);
      if (erster) erster.focus({ preventScroll: true });
    }
  };

  zeigen(false);

  // Die aktuelle Seite im Menue markieren (Farbe per CSS, Bildschirmleser sagen
  // "aktuelle Seite"); der Kontakt-Knopf bleibt ein Knopf.
  const hier = location.pathname.replace(/\/index\.html$/, "/");
  siteNav.querySelectorAll("a[href]:not(.btn)").forEach((a) => {
    const ziel = new URL(a.getAttribute("href"), location.href).pathname.replace(/\/index\.html$/, "/");
    if (ziel === hier) a.setAttribute("aria-current", "page");
  });

  // Wie bei der Fragen-Blase weiter unten: In der Abwaertsphase merken, dass
  // der Klick aus dem Menuebereich kam. Kein stopPropagation — sonst erfaehrt
  // die Fragen-Blase nichts von dem Klick und bliebe nebenher offen stehen.
  let ausMenue = false;
  const merken = () => { ausMenue = true; };
  siteNav.addEventListener("click", merken, true);
  navToggle.addEventListener("click", merken, true);

  // Mit Tastatur geoeffnet (Enter/Leertaste erzeugen einen Klick ohne Mausposition):
  // Fokus auf den ersten Punkt; mit der Maus bleibt der Fokus am Knopf.
  navToggle.addEventListener("click", (e) => {
    zeigen(!siteNav.classList.contains("open"), e.detail === 0);
  });

  // Ein Klick auf einen Menuepunkt schliesst das Feld, auch auf „KI Fragen“ (der
  // Punkt oeffnet danach die Blase, siehe Assistent unten). Bei einem Sprung auf
  // derselben Seite (Anker) bliebe es sonst offen stehen und
  // verdeckte unterhalb von 1141 px genau das Ziel.
  siteNav.addEventListener("click", (e) => {
    if (e.target.closest("a[href], .nav-ki")) zeigen(false);
  });

  document.addEventListener("click", () => {
    if (siteNav.classList.contains("open") && !ausMenue) zeigen(false);
    ausMenue = false;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && siteNav.classList.contains("open")) {
      zeigen(false);
      navToggle.focus({ preventScroll: true });   // der Knopf steht immer im Bild; ohne das rollte die Seite ein Stueck
    }
  });

  // Geht der Fokus hinaus (Tab, Umschalt+Tab, ein Skript), schliesst das Feld; der Fokus bleibt, wo er hinging.
  // Drinnen ist ab 1141 px das Klappfeld mit seinem Knopf, darunter die ganze Kopfzeile (der Rest ist dann inert --
  // hinaus kommt der Fokus nur in Browsern ohne inert).
  document.addEventListener("focusin", (e) => {
    if (!siteNav.classList.contains("open")) return;
    const drin = breit.matches ? klappfeld.contains(e.target) || e.target === navToggle : kopf.contains(e.target);
    if (!drin) zeigen(false);
  });

  // Wechselt die Breite bei offenem Menue (Drehen, Fenster ziehen), wechselt die Sperre mit
  const breiteGewechselt = () => { if (siteNav.classList.contains("open")) sperren(!breit.matches); };
  if (breit.addEventListener) breit.addEventListener("change", breiteGewechselt);
  else if (breit.addListener) breit.addListener(breiteGewechselt);
}

// ---------- Hell/Dunkel ----------
// Das Thema selbst setzt schon das Vorab-Skript im <head>. Hier haengen nur
// die beiden Segmente im Menue dran: merken, umschalten, und der
// Systemeinstellung folgen, solange der Besucher nicht selbst gewaehlt hat.
(function () {
  const SPEICHER = "jkhd-theme";
  const wurzel = document.documentElement;
  const segmente = document.querySelectorAll(".theme-opt");
  const systemDunkel = window.matchMedia("(prefers-color-scheme: dark)");

  const istDunkel = () => wurzel.getAttribute("data-theme") === "dark";

  function anwenden(dunkel) {
    if (dunkel) wurzel.setAttribute("data-theme", "dark");
    else wurzel.removeAttribute("data-theme");

    // Browser-Oberflaeche (Adressleiste auf dem Handy) mitziehen
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dunkel ? "#0b0b0c" : "#f7f6f3");

    // Das Segment, das gerade gilt, steht hervorgehoben da
    segmente.forEach((s) => {
      const an = (s.dataset.themeSet === "dark") === dunkel;
      s.classList.toggle("is-on", an);
      s.setAttribute("aria-pressed", String(an));
    });
  }

  anwenden(istDunkel());

  segmente.forEach((s) => {
    s.addEventListener("click", () => {
      const dunkel = s.dataset.themeSet === "dark";
      anwenden(dunkel);
      try {
        localStorage.setItem(SPEICHER, dunkel ? "dark" : "light");
      } catch (e) {}
    });
  });

  // Ohne eigene Wahl folgt die Seite dem Betriebssystem, auch waehrend sie offen ist
  const beiSystemwechsel = (e) => {
    let gewaehlt = null;
    try {
      gewaehlt = localStorage.getItem(SPEICHER);
    } catch (err) {}
    if (!gewaehlt) anwenden(e.matches);
  };
  if (systemDunkel.addEventListener) systemDunkel.addEventListener("change", beiSystemwechsel);
  else if (systemDunkel.addListener) systemDunkel.addListener(beiSystemwechsel);
})();

// ---------- Footer-Jahr ----------
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- Sprunglink der Fehlerseite ----------
// 404.html steht unter jeder fehlenden Adresse und loest mit <base href="/"> alle Links von der Wurzel aus auf --
// "#main" waere dort die Startseite. Im Markup zeigt ihr Sprunglink deshalb auf "404.html#main" (ohne Skript: dieselbe
// Seite neu, am Inhalt); hier auf die aufgerufene Adresse selbst, dann springt er wie auf jeder Seite ohne Neuladen.
const sprunglink = document.querySelector("base[href]") && document.querySelector("a.skip-link");
if (sprunglink) sprunglink.href = location.pathname + location.search + "#main";

// ---------- Header verdichtet sich beim Scrollen ----------
const siteHeader = document.querySelector(".site-header");
if (siteHeader) {
  const onScroll = () => siteHeader.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

// ---------- Startseite: der Hero fuellt genau den ersten Bildschirm ----------
// Den ersten Wert setzt ein Inline-Skript in index.html direkt hinter der
// Kopfzeile (sonst waere die Seite beim ersten Zeichnen zu hoch). Hier wird
// nur nachgemessen: abgezogen wird, was ueber dem Hero liegt (die Kopfzeile;
// bis 11.10.2026 auch das Band "Im Aufbau"). Abgerundet, damit die Laufleiste
// keine Haarlinie zeigt.
(function () {
  const hero = document.querySelector(".hero-voll");
  if (!hero) return;
  // Gemessen wird am Abschnitt des Universums, wenn der Hero auf dessen Buehne
  // liegt (seit 11.10.2026): die Buehne klebt beim Scrollen unter der Kopfzeile,
  // der Hero mit ihr -- sein eigener Abstand nach oben waere dann falsch
  const mess = hero.closest(".universum") || hero;

  function abzug() {
    const oben = mess.getBoundingClientRect().top + window.scrollY;
    document.documentElement.style.setProperty("--hero-abzug", Math.floor(oben) + "px");
  }

  let geplant = false;
  function spaeter() {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(() => { geplant = false; abzug(); });
  }

  abzug();
  window.addEventListener("resize", spaeter);
  // Die Hoehe der Kopfzeile kann an der Schriftgroesse haengen: reiner Textzoom
  // aendert sie, ohne dass resize feuert. Der Beobachter merkt es trotzdem.
  if (window.ResizeObserver) {
    const wache = new ResizeObserver(spaeter);
    document.querySelectorAll(".site-header").forEach((el) => wache.observe(el));
  } else {
    window.addEventListener("orientationchange", spaeter);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(abzug);
})();

// ---------- Scroll-Reveal: Inhalte gleiten beim Scrollen herein ----------
// Die Ziel-Elemente werden hier markiert, das CSS (.reveal/.in) macht den Rest.
(function () {
  const targets = document.querySelectorAll(
    ".section-head, .page-head, .statement, .kachel, .partner, .step-row, .creed-cell, .founder-card, .cta-panel, .prose, " +
    // „Was wir machen“ (28.11.2026): Kapitelkopf, Kapitelübersicht, Karten, Stufen, Ablauf, Risikosatz
    ".kapitel-kopf, .kapitel-index, .feld, .stufe, .ablauf > li, .risiko-block"
  );
  if (!targets.length) return;

  targets.forEach((el) => el.classList.add("reveal"));

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      // Staffelung je Schub (Loop 2, A4/4.1): was zusammen ins Bild kommt, folgt sich um 70 ms (hoechstens
      // fuenf Stufen); ein Element allein erscheint sofort. Vorher trug jede Kachel und Creed-Zelle ihren
      // festen Versatz aus der Reihenfolge im Raster -- auch wenn sie allein hereinkam.
      let stufe = 0;
      for (const e of entries) {
        // "Sichtbar genug" heisst: 12 % des Elements ODER 120 px davon. Lange Texte
        // (Datenschutz, Impressum: ein einziger .prose-Block von 6.000 px und mehr)
        // erreichen 12 % ihrer eigenen Hoehe in keinem Fenster -- sie blieben sonst
        // fuer immer unsichtbar (so gesehen am 11.10.2026 auf jkhd.de/datenschutz.html).
        if (e.isIntersecting && (e.intersectionRatio >= 0.12 || e.intersectionRect.height >= 120)) {
          e.target.style.transitionDelay = Math.min(stufe++, 5) * 70 + "ms";
          e.target.classList.add("in");
          io.unobserve(e.target);
          // Die Stagger-Verzoegerung gilt nur fuers Einblenden, nicht fuer Hover
          e.target.addEventListener("transitionend", () => {
            e.target.style.transitionDelay = "";
            e.target.classList.add("settled");   // ab jetzt gilt das kurze Hover-Tempo (.kachel.settled)
          }, { once: true });
        }
      }
    },
    // mehrere Schwellen, damit der Beobachter auch bei sehr hohen Elementen meldet,
    // sobald ein paar hundert Pixel im Bild sind (0,02 x 6.000 px = 120 px)
    { threshold: [0, 0.01, 0.02, 0.04, 0.08, 0.12], rootMargin: "0px 0px -40px 0px" }
  );

  targets.forEach((el) => io.observe(el));
})();

// ---------- Assistent: Fragen an die KI, bei Ausfall die haeufigen Fragen ----------
// Die Blase ist ein Chat: Man stellt eine eigene Frage. Die sechs festen Antworten
// (sofort, ohne Server) erscheinen nur, wenn die KI gerade nicht antwortet -- unter
// der Fehlermeldung, bis zur naechsten Frage (Julian 27.09.2026: „die Standardfragen
// nur, wenn die KI gerade nicht mehr geht“). Eine Frage geht an
// unseren eigenen Server (KI_API, JKHD-Partner-Server), und erst der fragt das
// Sprachmodell (OVHcloud AI Endpoints; laut OVH-Vertrag Rechenzentren in der EU, Standort
// nicht waehlbar: Besondere Bedingungen Public Cloud, Anhang 10 Nr. 1 und 7, Stand 18.11.2026;
// die OVH-Doku nennt Gravelines seit 29.10.2026 nicht mehr, README des Servers). Im Browser
// liegt kein Schluessel und laeuft kein fremdes Script; der Server deckelt Zahl
// und Kosten und sperrt Anlagefragen vor und nach dem Modell.
// Was vom Modell kommt, ist fremde Eingabe: Es geht NUR per textContent ins
// Dokument, nie per innerHTML. Nichts davon landet im localStorage oder
// sessionStorage -- der Verlauf lebt nur, solange die Seite offen ist.
// Schnittstelle (README des Servers, Abschnitt KI-Fragen):
//   POST {KI_API}/frage {frage, sprache: "de"|"en", verlauf: [{frage, antwort, sig}]}
//     (Rumpf hoechstens KI_ANFRAGE_BYTES in UTF-8, sonst 400)
//     -> 200 {antwort, art: "ki", ki_generiert: true, sig}
//        200 {antwort, art: "sperre", ki_generiert: false}   feste Antwort des Servers
//        429 {grenze}, 503 {fehler: "aus"}, 502 {fehler: "modell"}, 400 {fehler: "frage"}
(function () {
  if (document.querySelector(".helper")) return;

  // Der Server der Fragen. Die lokale Uebungsumgebung ersetzt genau diesen Text.
  const KI_API = "https://api.jkhd.de";
  const KI_FRAGE_MAX = 500;     // wie KI_FRAGE_MAX auf dem Server
  const KI_VERLAUF_MAX = 3;     // so viele fruehere Paare nimmt der Server hoechstens an
  const KI_ANFRAGE_BYTES = 8192; // wie KI_ANFRAGE_BYTES auf dem Server: groesserer Rumpf -> 400
  const KI_WARTEN_MS = 30000;   // danach gilt der Server als nicht erreichbar (beide Versuche zusammen)

  const FRAGEN_EN = [
    {
      f: "Do you sell the program?",
      a: "No. We build it for ourselves and do not pass it on \u2014 not as software, not as a subscription.",
    },
    {
      f: "Do you manage my money?",
      a: "No, for no one. There are no clients and no client money.",
    },
    {
      f: "Do you give tips on what to buy?",
      a: "No. We tell nobody what to buy or sell \u2014 not even when asked.",
    },
    {
      f: "Can I learn from you?",
      a: "Gladly, in conversation: how to tell chance from real patterns, how to limit losses, what went wrong for us. The recipe itself stays with us.",
    },
    {
      f: "Who is behind it?",
      a: "One founder who is responsible for everything and runs it himself.",
      link: { text: "About the company", href: "company.html" },
    },
    {
      f: "How do I reach you?",
      a: "By e-mail to kontakt@jkhd.de or via the contact page. E-mails are answered by a person.",
      link: { text: "Contact", href: "contact.html" },
    },
  ];

  const FRAGEN_DE = [
    {
      f: "Verkaufen Sie das Programm?",
      a: "Nein. Wir bauen es f\u00fcr uns und geben es nicht weiter \u2014 weder als Software noch als Abo.",
    },
    {
      f: "Verwalten Sie mein Geld?",
      a: "Nein, f\u00fcr niemanden. Es gibt keine Kunden und kein Kundengeld.",
    },
    {
      f: "Geben Sie Tipps, was ich kaufen soll?",
      a: "Nein. Wir sagen niemandem, was er kaufen oder verkaufen soll \u2014 auch nicht auf Nachfrage.",
    },
    {
      f: "Kann ich von Ihnen lernen?",
      a: "Im Austausch gern: wie man Zufall von echten Mustern unterscheidet, wie man Verluste begrenzt, was bei uns schiefgegangen ist. Das Rezept selbst bleibt bei uns.",
    },
    {
      f: "Wer steckt dahinter?",
      a: "Ein Gr\u00fcnder, der alles selbst verantwortet und betreibt.",
      link: { text: "Zum Unternehmen", href: "unternehmen.html" },
    },
    {
      f: "Wie erreiche ich Sie?",
      a: "Per E-Mail an kontakt@jkhd.de oder \u00fcber die Kontaktseite. Auf E-Mails antwortet ein Mensch.",
      link: { text: "Zur Kontaktseite", href: "kontakt.html" },
    },
  ];

  const FRAGEN = IST_EN ? FRAGEN_EN : FRAGEN_DE;

  // Wohin die Fehlertexte verweisen -- relativ wie die Links der festen Antworten
  const KONTAKT = T("kontakt.html", "contact.html");

  // Der KI-Hinweis steht fest direkt ueber dem Eingabefeld (Art. 50 KI-VO): sichtbar
  // immer die Zeile <summary>, der volle Text klappt auf und ist zugleich die
  // Beschreibung des Felds fuer Bildschirmleser. Der Knopf traegt
  // einen eigenen Namen: auf dem Handy ist sein Text ausgeblendet (style.css),
  // und display:none zaehlt fuer den Namen nicht mit.
  // Das Symbol der Blase, auch fuer den Menuepunkt „KI Fragen“ (unten)
  const SYMBOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a8.2 8.2 0 0 1-8.8 8.2 8.6 8.6 0 0 1-3.1-.7L3.5 20.5l1.4-5a8.2 8.2 0 0 1-.9-3.7 8.2 8.2 0 0 1 8.2-8.2h.5a8.2 8.2 0 0 1 7.8 7.8z"/><path d="M10.2 9.6a1.9 1.9 0 0 1 3.7.6c0 1.3-1.9 1.9-1.9 1.9"/><path d="M12 15.4h.01"/></svg>';
  const html = `
    <button class="helper-btn" type="button" aria-expanded="false" aria-controls="helper-panel"
            aria-label="${T("Fragen und KI-Assistent", "Questions and AI assistant")}">
      <span class="helper-btn-icon" aria-hidden="true">${SYMBOL}</span>
      <span class="helper-btn-text">${T("Fragen", "Questions")}</span>
    </button>
    <div class="helper-panel" id="helper-panel" role="dialog" aria-modal="false" tabindex="-1"
         aria-label="${T("Fragen und KI-Assistent", "Questions and AI assistant")}" hidden>
      <div class="helper-head">
        <span class="helper-title" id="helper-titel">${T("KI-Assistent", "AI assistant")}</span>
        <button class="helper-close" type="button" aria-label="${T("Schlie\u00dfen", "Close")}">&times;</button>
      </div>
      <div class="helper-body">
        <div class="helper-log" role="log" aria-live="polite" aria-labelledby="helper-titel"></div>
        <div class="helper-meldung"></div>
        <div class="helper-faq" hidden></div>
      </div>
      <form class="helper-form" novalidate>
        <details class="helper-hinweis">
          <summary>${T("KI-System \u00b7 Llama 3.3 \u00b7 Built with Llama", "AI system \u00b7 Llama 3.3 \u00b7 Built with Llama")}</summary>
          <p id="helper-hinweis">${T(
            "Sie schreiben mit einem KI-System. Die Antworten entstehen automatisch, k\u00f6nnen Fehler enthalten und sind keine Beratung. Bitte geben Sie keine pers\u00f6nlichen Daten ein. Sprachmodell: Llama 3.3 bei OVHcloud (laut OVHcloud in Rechenzentren der EU).",
            "You are writing to an AI system. The answers are generated automatically, may contain errors and are not advice. Please do not enter any personal data. Language model: Llama 3.3 at OVHcloud (in EU data centres, according to OVHcloud)."
          )}</p>
        </details>
        <label class="nur-vorlesen" for="helper-eingabe">${T(
          `Ihre Frage an die KI, h\u00f6chstens ${KI_FRAGE_MAX} Zeichen`,
          `Your question to the AI, at most ${KI_FRAGE_MAX} characters`
        )}</label>
        <textarea class="helper-eingabe" id="helper-eingabe" rows="2" maxlength="${KI_FRAGE_MAX}"
                  autocomplete="off" enterkeyhint="send" aria-describedby="helper-hinweis"
                  placeholder="${T("Ihre Frage \u2026", "Your question \u2026")}"></textarea>
        <div class="helper-zeile">
          <span class="helper-zaehler" aria-hidden="true">0 / ${KI_FRAGE_MAX}</span>
          <button class="helper-senden" type="submit">${T("Senden", "Send")}</button>
        </div>
      </form>
      <div class="helper-foot">
        <span>${T("Per E-Mail", "By e-mail")}</span>
        <a href="mailto:kontakt@jkhd.de">kontakt@jkhd.de</a>
        <a href="mailto:service@jkhd.de">service@jkhd.de</a>
      </div>
    </div>`;

  const wrap = document.createElement("div");
  wrap.className = "helper";
  wrap.innerHTML = html;
  document.body.appendChild(wrap);

  // „KI Fragen“ im Handy-Menue (Julian, 01.11.2026: solange das Menue offen ist, soll die Blase weg sein
  // und dafuer ein Punkt im Menue stehen, der dasselbe tut wie die Blase). Der Punkt kommt vor
  // Impressum/Datenschutz; auf breiten Schirmen blendet style.css ihn aus (.nav-ki), dort bleibt die Blase.
  const navKi = (() => {
    const prefs = document.querySelector(".site-nav .nav-prefs");
    if (!prefs) return null;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nav-ki";
    b.innerHTML = `<span class="nav-ki-icon" aria-hidden="true">${SYMBOL}</span><span>${T("KI Fragen", "AI questions")}</span>`;
    prefs.insertBefore(b, prefs.querySelector(".nav-legal"));
    return b;
  })();

  const btn = wrap.querySelector(".helper-btn");
  const panel = wrap.querySelector(".helper-panel");
  const body = wrap.querySelector(".helper-body");
  const faq = wrap.querySelector(".helper-faq");
  const close = wrap.querySelector(".helper-close");
  const log = wrap.querySelector(".helper-log");
  const meldung = wrap.querySelector(".helper-meldung");
  const form = wrap.querySelector(".helper-form");
  const feld = wrap.querySelector(".helper-eingabe");
  const zaehler = wrap.querySelector(".helper-zaehler");
  const senden = wrap.querySelector(".helper-senden");

  // Adressen, die es wirklich gibt. Nur die werden in einer Antwort markiert und
  // anklickbar (Julian 27.09.2026: \u201ewenn die KI eine Mail nennt, dass man
  // draufdruecken kann"). Eine Adresse, die sich das Modell ausgedacht hat, bleibt
  // Text -- ein Link darauf saehe aus wie eine Zusage, dass dort jemand liest.
  const ADRESSEN = ["kontakt@jkhd.de", "service@jkhd.de", "info@jkhd.de"];
  // Ganze Adresse samt Domain, damit "kontakt@jkhd.de.example.com" nicht als
  // "kontakt@jkhd.de" durchgeht; ein Punkt am Satzende gehoert nicht dazu.
  const ADRESSE_MUSTER = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

  // Haengt text an el an -- als Textknoten, nie als HTML; bekannte Adressen als mailto-Link.
  function mitAdressen(el, text) {
    let pos = 0;
    for (const m of text.matchAll(ADRESSE_MUSTER)) {
      const adresse = m[0].toLowerCase();
      if (!ADRESSEN.includes(adresse)) continue;
      el.append(text.slice(pos, m.index));
      const a = document.createElement("a");
      a.className = "helper-mail";
      a.href = "mailto:" + adresse;
      a.textContent = m[0];
      el.appendChild(a);
      pos = m.index + m[0].length;
    }
    el.append(text.slice(pos));
  }

  // Rollt die Mitte (in niedrigen Fenstern das ganze Feld, siehe style.css) so,
  // dass el oben steht, mit dem Innenabstand des Behaelters darueber. Ueber die
  // Bildschirmlage gerechnet, weil el in beiden Faellen verschieden tief
  // verschachtelt ist; ein Behaelter, der gerade nicht rollt, bleibt stehen.
  function nachOben(el) {
    for (const r of [body, panel]) {
      const abstand = parseFloat(getComputedStyle(r).paddingTop) || 0;
      r.scrollTop += el.getBoundingClientRect().top - r.getBoundingClientRect().top - abstand;
    }
  }

  // Die festen Fragen bauen nur ihren eigenen Teil neu auf -- der Verlauf mit
  // der KI darueber bleibt stehen.
  function liste() {
    faq.innerHTML =
      `<p class="helper-abschnitt">${T("H\u00e4ufige Fragen", "Frequent questions")}</p>` +
      '<ul class="helper-list">' +
      FRAGEN.map((q, i) => `<li><button type="button" data-i="${i}">${q.f}</button></li>`).join("") +
      "</ul>";
  }

  function antwort(i) {
    const q = FRAGEN[i];
    faq.innerHTML =
      '<button class="helper-back" type="button">&larr; ' +
      T("Alle Fragen", "All questions") +
      "</button>" +
      `<p class="helper-q">${q.f}</p>` +
      '<p class="helper-a"></p>' +
      (q.link ? `<a class="helper-link" href="${q.link.href}">${q.link.text}</a>` : "");
    mitAdressen(faq.querySelector(".helper-a"), q.a);
    nachOben(faq);
  }

  // Die festen Fragen erscheinen nur, wenn die KI gerade nicht antwortet: unter
  // der Fehlermeldung, bis zur naechsten Frage.
  function festeFragen(zeigen) {
    faq.hidden = !zeigen;
    if (zeigen) liste();
    else faq.textContent = "";
  }

  // ---- Fragen an die KI ----
  // Gemerkt werden nur Paare, deren Antwort vom Modell kam und die der Server
  // signiert hat: Die gehen beim naechsten Mal als Verlauf mit. Eine erfundene
  // "fruehere Antwort" faellt dort an der Signatur durch.
  const verlauf = [];
  let laeuft = false;

  const FEHLER_LAST = T(
    "Die KI ist gerade ausgelastet. Bitte versuchen Sie es sp\u00e4ter noch einmal \u2014 oder schreiben Sie uns.",
    "The AI is busy right now. Please try again later \u2014 or write to us."
  );
  const FEHLER_AUS = T(
    "KI-Antworten sind gerade ausgeschaltet. Die h\u00e4ufigen Fragen unten gehen weiterhin \u2014 alles andere beantworten wir gern pers\u00f6nlich.",
    "AI answers are switched off right now. The frequent questions below still work \u2014 anything else we are glad to answer personally."
  );
  const FEHLER_FRAGE = T(
    `Diese Frage konnte so nicht gesendet werden. Bitte fassen Sie sie in h\u00f6chstens ${KI_FRAGE_MAX} Zeichen.`,
    `This question could not be sent as it is. Please keep it to at most ${KI_FRAGE_MAX} characters.`
  );
  const FEHLER_WEG = T(
    "Die KI ist gerade nicht erreichbar. Bitte versuchen Sie es sp\u00e4ter noch einmal \u2014 oder schreiben Sie uns.",
    "The AI cannot be reached right now. Please try again later \u2014 or write to us."
  );

  // Der Rumpf einer Anfrage, hoechstens KI_ANFRAGE_BYTES in UTF-8. Drei lange
  // Paare in nicht-lateinischer Schrift (3 Bytes je Zeichen) reissen die
  // Grenze -- dann fallen die aeltesten Paare weg, bis er passt. Die Frage
  // allein passt immer: 500 Zeichen sind auch als \uXXXX hoechstens 3000 Bytes.
  const utf8 = new TextEncoder();
  function rumpfFuer(frage, mitVerlauf) {
    const r = { frage, sprache: IST_EN ? "en" : "de", verlauf: mitVerlauf ? verlauf.slice(-KI_VERLAUF_MAX) : [] };
    while (r.verlauf.length && utf8.encode(JSON.stringify(r)).length > KI_ANFRAGE_BYTES) r.verlauf.shift();
    return r;
  }

  // Ein Aufruf von /frage. Wirft nie: status 0 heisst kein Netz, abgebrochen
  // oder vom Browser verweigert. antwortKoerper liest mit demselben Signal und
  // liefert {} statt zu werfen.
  async function schicken(rumpf, signal) {
    try {
      const r = await fetch(KI_API + "/frage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rumpf),
        signal,
      });
      return { status: r.status, d: await antwortKoerper(r) };
    } catch (e) {
      return { status: 0, d: {} };
    }
  }

  // Ans Ende des Verlaufs rollen. In niedrigen Fenstern rollt statt der Mitte
  // das ganze Feld (siehe style.css) -- dann eben das.
  function ansEnde() {
    body.scrollTop = body.scrollHeight;
    panel.scrollTop = panel.scrollHeight;
  }

  // Ein Eintrag im Verlauf: oben die Marke, darunter der Text -- als Text, nie
  // als HTML. Absaetze entstehen an den Zeilenumbruechen. In Antworten werden
  // unsere Adressen anklickbar (mitAdressen), in der eigenen Frage nicht.
  function eintrag(klasse, marke, text, adressen = false) {
    const el = document.createElement("div");
    el.className = "helper-nachricht " + klasse;
    const m = document.createElement("span");
    m.className = "helper-marke";
    m.textContent = marke;
    el.appendChild(m);
    for (const absatz of text.split("\n")) {
      if (!absatz.trim()) continue;
      const p = document.createElement("p");
      if (adressen) mitAdressen(p, absatz.trim());
      else p.textContent = absatz.trim();
      el.appendChild(p);
    }
    log.appendChild(el);
    ansEnde();
    return el;
  }

  // Die erste Zeile beim ersten Oeffnen: Hier antwortet eine Maschine.
  function begruessen() {
    if (log.firstChild) return;
    const p = document.createElement("p");
    p.className = "helper-system";
    p.textContent = T("Hier antwortet ein KI-System.", "An AI system answers here.");
    log.appendChild(p);
  }

  // Fehler: ein verstaendlicher Satz und der Weg zum Menschen. Steht ausserhalb
  // des Verlaufs, damit Bildschirmleser ihn einmal (als Alarm) vorlesen und
  // nicht zweimal.
  function fehler(text) {
    const p = document.createElement("p");
    p.className = "helper-fehler";
    p.setAttribute("role", "alert");
    p.textContent = text + " ";
    const a = document.createElement("a");
    a.href = KONTAKT;
    a.textContent = T("Zur Kontaktseite", "Contact");
    p.appendChild(a);
    meldung.textContent = "";
    meldung.appendChild(p);
    ansEnde();
  }

  // Das erste Vorkommen eines Worts in den Textknoten eines Elements in einen Link verwandeln
  function verlinken(wurzel, wort, href) {
    const lauf = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
    for (let kn = lauf.nextNode(); kn; kn = lauf.nextNode()) {
      const i = kn.data.indexOf(wort);
      if (i < 0 || kn.parentElement.closest("a")) continue;
      const rest = kn.splitText(i);
      rest.data = rest.data.slice(wort.length);
      const a = document.createElement("a");
      a.href = href;
      a.textContent = wort;
      kn.parentNode.insertBefore(a, rest);
      return true;
    }
    return false;
  }

  function zaehlen() {
    const n = feld.value.length;
    zaehler.textContent = `${n} / ${KI_FRAGE_MAX}`;
    zaehler.classList.toggle("is-knapp", n > KI_FRAGE_MAX - 50);
    // Mitwachsen bis zur Hoechsthoehe aus style.css. Bei geschlossenem Feld
    // gibt es nichts zu messen (scrollHeight waere 0).
    if (panel.hidden) return;
    feld.style.height = "auto";
    feld.style.height = feld.scrollHeight + (feld.offsetHeight - feld.clientHeight) + "px";
  }

  async function fragen() {
    if (laeuft) return;
    const frage = feld.value.trim();
    feld.focus();
    if (!frage) return;
    if (frage.length > KI_FRAGE_MAX) { fehler(FEHLER_FRAGE); return; }

    laeuft = true;
    senden.disabled = true;
    meldung.textContent = "";
    festeFragen(false);
    const frageEl = eintrag("is-frage", T("Ihre Frage", "Your question"), frage);
    feld.value = "";
    zaehlen();
    const schreibt = document.createElement("p");
    schreibt.className = "helper-schreibt";
    schreibt.textContent = T("KI schreibt \u2026", "AI is writing \u2026");
    log.appendChild(schreibt);
    ansEnde();

    // Das Zeitlimit gilt fuer Anfrage UND Antwortkoerper, und fuer beide
    // Versuche zusammen.
    const abbruch = new AbortController();
    const uhr = setTimeout(() => abbruch.abort(), KI_WARTEN_MS);
    const rumpf = rumpfFuer(frage, true);
    let { status, d } = await schicken(rumpf, abbruch.signal);
    // Lehnt der Server den Rumpf trotzdem ab und ging Verlauf mit, dann einmal
    // ohne. Kommt die Frage so durch, lag es am Verlauf -- der faellt dann weg,
    // sonst scheiterte jede weitere Frage genauso. Eine 400 kostet dort nichts:
    // sie faellt vor jeder Grenze und jeder Buchung.
    if (status === 400 && rumpf.verlauf.length) {
      ({ status, d } = await schicken(rumpfFuer(frage, false), abbruch.signal));
      if (status !== 0 && status !== 400) verlauf.length = 0;
    }
    clearTimeout(uhr);
    schreibt.remove();
    laeuft = false;
    senden.disabled = false;

    if (status === 200 && typeof d.antwort === "string" && d.antwort.trim()) {
      // Alles, was nicht ausdruecklich eine Sperre ist, traegt die KI-Marke --
      // im Zweifel lieber einmal zu oft gekennzeichnet.
      const sperre = d.art === "sperre";
      const el = eintrag(
        sperre ? "is-antwort is-sperre" : "is-antwort",
        sperre ? T("Automatische Antwort", "Automatic answer") : T("KI-Antwort", "AI answer"),
        d.antwort,
        true
      );
      el.dataset.kiGeneriert = sperre ? "false" : "true";
      // Die festen Antworten des Servers nennen die Kontaktseite -- hier wird das Wort
      // zum Link (die E-Mail-Adresse ist schon einer)
      if (sperre) verlinken(el, T("Kontaktseite", "contact page"), KONTAKT);
      if (d.art === "ki" && typeof d.sig === "string" && /^[0-9a-f]{64}$/.test(d.sig)) {
        verlauf.push({ frage, antwort: d.antwort, sig: d.sig });
        if (verlauf.length > KI_VERLAUF_MAX) verlauf.shift();
      }
      return;
    }

    // Wie im Vertrag: nur 429 und 503 "aus" haben eigene Saetze, alles andere
    // (auch eine 400, die nach dem Versuch ohne Verlauf bleibt) heisst "nicht
    // erreichbar". FEHLER_FRAGE gilt nur fuer die Pruefung hier im Browser.
    if (status === 429) fehler(FEHLER_LAST);
    else if (status === 503 && d.fehler === "aus") fehler(FEHLER_AUS);
    else fehler(FEHLER_WEG);
    // Die Frage wandert zurueck ins Feld, damit sie nicht neu getippt werden
    // muss -- aber nur, wenn dort inzwischen nichts Neues steht.
    if (!feld.value) {
      frageEl.remove();
      feld.value = frage;
      zaehlen();
    }
    // Die KI antwortet gerade nicht: darunter die festen Fragen, und die
    // Meldung nach oben, damit beides zu sehen ist.
    festeFragen(true);
    nachOben(meldung);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    fragen();
  });

  // Enter sendet, Umschalt+Enter macht eine neue Zeile. Waehrend einer
  // Wortbildung (IME, z. B. Japanisch) gehoert Enter der Eingabehilfe.
  feld.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    fragen();
  });

  feld.addEventListener("input", zaehlen);

  // fokus=false beim Schliessen von aussen: Wer daneben klickt, will dort
  // weiterlesen — dann darf der Knopf den Fokus nicht zurueckreiszen.
  // Das Feld gleitet auf und zu (Loop 2, A4): beim Oeffnen steht es erst unsichtbar im Dokument
  // (hidden weg, Umbruch erzwingen), dann schaltet is-open den Uebergang an. Beim Schliessen
  // faellt hidden erst, wenn der Uebergang zu Ende ist (transitionend, Rueckfall 600 ms) --
  // bei reduzierter Bewegung sofort, da laeuft kein Uebergang.
  let zuTimer = 0;
  const zuEnde = (e) => {
    if (e && (e.target !== panel || e.propertyName !== "opacity")) return;
    panel.removeEventListener("transitionend", zuEnde);
    clearTimeout(zuTimer);
    if (!wrap.classList.contains("is-open")) panel.hidden = true;
  };
  function oeffnen(auf, fokus = true) {
    btn.setAttribute("aria-expanded", String(auf));
    panel.removeEventListener("transitionend", zuEnde);
    clearTimeout(zuTimer);
    if (auf) {
      panel.hidden = false;
      void panel.offsetHeight;
      wrap.classList.add("is-open");
      begruessen();
      zaehlen();
      // Am Rechner gleich ins Eingabefeld. Auf dem Handy wuerde das die Tastatur
      // aufreissen und den halben Chat verdecken -- dort bekommt das Feld selbst
      // den Fokus (Bildschirmleser nennen seinen Namen), getippt wird nach Antippen.
      (matchMedia("(pointer: coarse)").matches ? panel : feld).focus();
    } else {
      wrap.classList.remove("is-open");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) panel.hidden = true;
      else { panel.addEventListener("transitionend", zuEnde); zuTimer = setTimeout(zuEnde, 600); }
      if (fokus) btn.focus();
    }
  }

  btn.addEventListener("click", () => oeffnen(!wrap.classList.contains("is-open")));
  close.addEventListener("click", () => oeffnen(false));
  // Der Menuepunkt: das Menue schliesst sich durch seinen eigenen Zuhoerer waehrend desselben Klicks
  // (Navigation oben); die Blase oeffnet sich einen Takt spaeter -- dann ist sie wieder sichtbar und kann
  // den Fokus nehmen, und der Dokument-Zuhoerer unten (schliesst bei Klick daneben) sieht sie noch zu.
  if (navKi) navKi.addEventListener("click", () => requestAnimationFrame(() => oeffnen(true)));

  // Der angeklickte Knopf verschwindet beim Neuaufbau -- damit die Tastatur
  // nicht im Nichts landet, bekommt der Gegenknopf den Fokus: in der Antwort
  // "Alle Fragen", zurueck in der Liste die Frage, von der man kam.
  let offen = 0;
  faq.addEventListener("click", (e) => {
    const ziel = e.target.closest("button");
    if (!ziel) return;
    if (ziel.classList.contains("helper-back")) {
      liste();
      nachOben(faq);
      const vorher = faq.querySelector(`[data-i="${offen}"]`);
      if (vorher) vorher.focus({ preventScroll: true });
    } else if (ziel.dataset.i) {
      offen = Number(ziel.dataset.i);
      antwort(offen);
      faq.querySelector(".helper-back").focus();
    }
  });

  // Klick irgendwo daneben schliesst das Feld — wie beim Menue oben.
  //
  // Warum nicht einfach wrap.contains(e.target) im Dokument-Zuhoerer: Ein
  // Klick auf eine Frage baut den Inhalt neu auf. Bis der Klick oben am
  // Dokument ankommt, haengt der angeklickte Knopf nicht mehr im Dokument,
  // contains() sagt "war nicht drin" — und das Feld haette sich selbst
  // geschlossen. Deshalb wird in der Abwaertsphase gemerkt, dass der Klick
  // aus dem Feld kam, solange das Ziel noch steht.
  // Gemerkt wird nur, was den sichtbaren Teilen gilt — Knopf und Feld. Nicht
  // dem Behaelter drumherum: Der ist breiter als der Knopf, und sein
  // durchsichtiger Rest soll wie "daneben" wirken, nicht wie "drin".
  let vonInnen = false;
  const ausDerBlase = () => { vonInnen = true; };
  btn.addEventListener("click", ausDerBlase, true);
  panel.addEventListener("click", ausDerBlase, true);

  document.addEventListener("click", () => {
    if (!panel.hidden && !vonInnen) oeffnen(false, false);
    vonInnen = false;
  });

  // Escape waehrend einer Wortbildung bricht nur die ab, nicht das Feld
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !e.isComposing && !panel.hidden) oeffnen(false);
  });

  // Verlaesst der Fokus Knopf und Feld (Tab, Umschalt+Tab), schliesst das Feld; der Fokus bleibt, wo er hinging.
  // Vorher lag er dann unsichtbar hinter dem offenen Feld (Pruefung 30.11.2026: am Handy deckt es fast den ganzen
  // Schirm, am Laptop die Fusszeile).
  document.addEventListener("focusin", (e) => {
    if (wrap.classList.contains("is-open") && !wrap.contains(e.target)) oeffnen(false, false);
  });
})();

// ---------- Partnerzugang: E-Mail + Passwort oder Code -> Anmeldung ----------
// Das Anmeldezeichen lebt nur im Sitzungsspeicher des Tabs: weg, sobald der
// Tab zu ist. Der Server kennt es nur als Hash (siehe README).
const PartnerSitzung = {
  SCHLUESSEL: "jkhd-partner",
  merke(token) { try { sessionStorage.setItem(this.SCHLUESSEL, token); return true; } catch (e) { return false; } },
  lies() { try { return sessionStorage.getItem(this.SCHLUESSEL) || ""; } catch (e) { return ""; } },
  vergiss() { try { sessionStorage.removeItem(this.SCHLUESSEL); } catch (e) {} },
};

// „E-Mail“ bricht in Meldungen nicht am Bindestrich um (Paket 3_4, optik#7; Nachbesserung 02.12.2026): bei 320 px stand
// in der Meldung nach einem falschen Passwort „E-“ am Ende einer Zeile und „Mail“ am Anfang der naechsten. Wie im
// festen Text der Seiten steht das Wort in <span class="kein-umbruch"> -- der Wortlaut bleibt Zeichen fuer Zeichen
// derselbe (textContent unveraendert, kein unsichtbares Zeichen). Nimmt HTML (Meldungen mit Link) und laesst Tags
// unberuehrt; steht davor ein Buchstabe, eine Ziffer oder ein Bindestrich, gehoert die Stelle zu einem anderen Wort.
// Ohne Lookbehind im Muster: den kennt Safari erst ab 16.4, ein Syntaxfehler legte das ganze Skript still.
// Seit Paket 4_1 (05.12.2026) einmal hier fuer Partnerzugang, Kontaktseite und Partnerseite: auf partner.html liefen
// hinweis(), die Passwort-Fehler (textContent) und die Kartentexte noch ohne -- 154 Breiten-Zustaende mit „E-“/„Mail“
// auf zwei Zeilen (Passwortkarte, Erfolg, Grenze; DE und EN, 320 bis 1920 px).
const ohneUmbruch = (html) => String(html).replace(/(<[^>]*>)|[Ee]-[Mm]ail/g, (m, tag, i, ganz) =>
  tag || (i && /[\w-]/.test(ganz[i - 1]) ? m : `<span class="kein-umbruch">${m}</span>`));

// Passwort zeigen/verbergen (Julian 26.09.2026: „manchmal vertippt man sich und will
// wissen wo“). Ein Augen-Knopf rechts im Feld schaltet type password <-> text; die
// Tastatur auf dem Handy bleibt dabei offen (pointerdown ohne Fokuswechsel). Vor jedem
// Absenden wird das Feld wieder verdeckt: Browser erkennen ein Passwort nur an
// type="password" und bieten es sonst nicht zum Speichern an.
const PW_AUGE_PFAD = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const pwAuge = (offen) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PW_AUGE_PFAD}${offen ? '<path d="M3 3l18 18"/>' : ""}</svg>`;
const pwZeigenKnopf = (id) =>
  `<button type="button" class="pw-zeigen" data-pw-zeigen="${id}" aria-controls="${id}" aria-pressed="false" aria-label="${T("Passwort anzeigen", "Show password")}">${pwAuge(false)}</button>`;
function pwSichtbar(knopf, zeigen) {
  const feld = document.getElementById(knopf.dataset.pwZeigen);
  if (!feld) return;
  feld.type = zeigen ? "text" : "password";
  knopf.setAttribute("aria-pressed", String(zeigen));
  knopf.setAttribute("aria-label", zeigen ? T("Passwort verbergen", "Hide password") : T("Passwort anzeigen", "Show password"));
  knopf.innerHTML = pwAuge(zeigen);
}
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest && e.target.closest("[data-pw-zeigen]")) e.preventDefault();
});
document.addEventListener("click", (e) => {
  const knopf = e.target.closest && e.target.closest("[data-pw-zeigen]");
  if (knopf) pwSichtbar(knopf, knopf.getAttribute("aria-pressed") !== "true");
});
document.addEventListener("submit", (e) => {
  e.target.querySelectorAll("[data-pw-zeigen]").forEach((knopf) => pwSichtbar(knopf, false));
}, true);

// Fuer beide Partner-Abschnitte und die Fragen-Blase weiter oben (als
// Funktionsdeklaration dort schon bekannt): den JSON-Koerper einer Antwort
// lesen. Leer oder kaputt ergibt {} -- dann zaehlt der Statuscode allein.
async function antwortKoerper(r) {
  try {
    const d = await r.json();
    return d && typeof d === "object" ? d : {};
  } catch (e) {
    return {};
  }
}

// Zeitlimit fuer Aufrufe an den Server (28.11.2026): AbortSignal.timeout, und wo es fehlt (Safari vor 16, aeltere
// Chrome und Firefox) derselbe Abbruch ueber AbortController + setTimeout. Ganz ohne AbortController geht der Aufruf
// ohne Limit hinaus, wie vorher.
function zeitlimitSignal(ms) {
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
  if (typeof AbortController !== "function") return undefined;
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

// Weiches Rollen beim Absenden (Nachbesserung 02.12.2026). Wer mit Tab auf „Senden“ geht, bekommt den Knopf vom Browser
// weich ins Bild gerollt (scroll-behavior: smooth); drueckte er gleich danach Enter, lief dieses Rollen nach dem Absenden
// weiter und schob das markierte Feld samt Beschriftung und Meldung aus dem Bild (Kontaktseite 1366 x 768: Beschriftung
// bei y -96). Ein neues Rollen loest ein laufendes ab -- ein Rollen um 0 px (scrollIntoView mit „nearest“, wenn alles im
// Bild steht) tut das nicht, auch ein sofortiges Rollen um 1 px hin und zurueck reichte nicht (gemessen).
// seiteRollt: laeuft gerade ein Rollen? Mindestens zwei scroll-Ereignisse kurz hintereinander (je unter 150 ms) seit dem
// letzten scrollend und das letzte juenger als 1 s -- ein Sprung an eine Stelle (ein einzelnes Ereignis) zaehlt nicht;
// Browser ohne scrollend nehmen nur die letzten 150 ms.
const seiteRollt = (() => {
  let zuletzt = -Infinity, ende = -Infinity, folge = 0;
  window.addEventListener("scroll", () => { const t = performance.now(); folge = t - zuletzt < 150 ? folge + 1 : 1; zuletzt = t; }, { passive: true });
  window.addEventListener("scrollend", () => { ende = performance.now(); folge = 0; });
  return () => folge >= 2 && performance.now() - zuletzt < ("onscrollend" in window && zuletzt > ende ? 1000 : 150);
})();
// Ab hier gilt ein Feld als im Bild: unter der klebenden Kopfzeile samt Abstand (scroll-padding-top von html)
const randOben = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
// feldWachen: Steht das Feld beim Absenden ganz im Bild, rollt nichts. Ein schon angestossenes weiches Rollen kann aber
// erst danach anlaufen -- der Browser hat es geplant, aber noch kein Bild davon gezeigt (im kopflosen Chrome unter Last
// kam das erste scroll-Ereignis 0,4 bis ueber 0,5 s nach Enter). Schiebt in den naechsten 2 s ein solches Rollen das Feld
// aus dem Bild, ohne dass jemand
// Rad, Finger, Maus oder Tastatur benutzt hat, holt ein neues Rollen es unter die Kopfzeile zurueck und loest das
// laufende ab. Wer selbst rollt oder tippt, beendet die Wache.
let feldWache = null;
function feldWachen(feld) {
  if (feldWache) feldWache();
  const EINGABEN = ["wheel", "touchstart", "pointerdown", "keydown"];
  const pruefen = () => {
    const r = feld.getBoundingClientRect();
    if (r.top < randOben() - 0.5 || r.bottom > innerHeight + 0.5) { aus(); feld.scrollIntoView({ block: "start" }); }
  };
  const aus = () => {
    clearTimeout(frist);
    window.removeEventListener("scroll", pruefen);
    EINGABEN.forEach((t) => window.removeEventListener(t, aus, true));
    if (feldWache === aus) feldWache = null;
  };
  const frist = setTimeout(aus, 2000);
  window.addEventListener("scroll", pruefen, { passive: true });
  EINGABEN.forEach((t) => window.addEventListener(t, aus, { capture: true, passive: true }));
  feldWache = aus;
}

// 429 {"grenze":"netz"}: aus diesem Netz kamen zu viele Anmeldeversuche. Dann
// kaeme auch ein Code nicht an -- deshalb steht bei diesem Text nie der
// Knopf „Code per E-Mail schicken“.
const NETZ_VOLL = () => T(
  "Von Ihrem Internetanschluss kamen in der letzten Stunde zu viele Anmeldeversuche. Bitte in einer Stunde erneut — auch ein Code käme bis dahin nicht an.",
  "Too many sign-in attempts came from your internet connection in the last hour. Please try again in an hour — until then, a code would not arrive either."
);

// Die Kaesten auf partnerzugang.html (zwei, mit data-modus) und kontakt.html (einer). data-api am .partner-Element nennt den
// Server (https://api.jkhd.de); steht es leer, wird nichts gesendet und der
// Kasten sagt das offen. Schnittstelle (siehe README, Abschnitt Partnerzugang):
//   POST {api}/code   {"email": "..."}                 -> 204, immer (verraet nicht, wer Partner ist);
//                                                        429 {"grenze":"netz"}, wenn das Netz voll ist
//   POST {api}/login  {"email": "...", "code": "..."}  -> 200 {"token": "..."}, 401 bei falschem oder abgelaufenem Code
//   POST {api}/passwort_login {"email": "...", "passwort": "..."}
//                                                     -> 200 {"token": "..."}, 401 {"fehler": "falsch"|"bestaetigen"},
//                                                        429 {"grenze": "netz"|"konto"|"last"}
//   POST {api}/anfrage {name, email, rolle, anliegen, profil, nachricht, sprache}
//                                                     -> 200 {"ok":true}, 429 zu oft, 400 Eingabe
//   Danach geht es auf partner.html; die holt mit dem Zeichen POST {api}/daten.
// Jeder Kasten (.partner) laeuft fuer sich (Partnerzugang ab 28.11.2026: links „Anmelden“, rechts „Zugang
// anfragen“). data-modus="anmelden" bzw. "anfrage" zeigt gleich das jeweilige Formular aus Julians Entwurf; ohne
// data-modus bleibt der Kasten wie auf kontakt.html (zwei Knoepfe, dann ein Schritt nach dem anderen).
// Die Felder tragen feste IDs (partner-mail, partner-passwort, partner-code, anfrage-*): je Seite hoechstens EIN
// Anmelde-Kasten und EIN Fragebogen (heute so: Partnerzugang ein Kasten je Modus, Kontakt ein Kasten ohne Modus).
document.querySelectorAll(".partner").forEach(function (box) {
  const modus = box.dataset.modus || "";
  // koerper ist, wohin der Ablauf zeichnet: der Kasten selbst oder, solange das Fenster offen ist, dessen rechte Seite
  const kastenKoerper = box.querySelector(".partner-koerper");
  let koerper = kastenKoerper;
  const startKnopf = box.querySelector('[data-partner="start"]');
  const anfrageKnopf = box.querySelector('[data-partner="anfrage"]');
  if (!koerper || (!modus && !startKnopf)) return;

  // Wohin der Fragebogen geht: die Anfragen-Adresse der Kontaktseite.
  // Die Partner-Adresse bleibt Angemeldeten vorbehalten.
  const ANFRAGE_AN = "service@jkhd.de";

  // mailto-Koerper: RFC 6068 will CRLF als Zeilenumbruch
  const mailto = (an, betreff, text) =>
    "mailto:" + an + "?subject=" + encodeURIComponent(betreff) + "&body=" + encodeURIComponent(text.replace(/\r?\n/g, "\r\n"));

  const api = (box.dataset.api || "").replace(/\/+$/, "");
  // Mit Zeitlimit (wie der Fragebogen): ohne „Abbrechen“ (Modus „anmelden“) saesse sonst fest, wer auf eine haengende
  // Antwort wartet -- nach Ablauf entsperrt der catch-Zweig das Formular. /code bekommt 30 s: scheitert auf dem
  // Server die Uebergabe an den Versand, schickt er die Mail selbst (SMTP, je Schritt bis 15 s) -- nach 12 s hiesse es
  // sonst „hat nicht geklappt“, waehrend der Code noch unterwegs ist.
  const post = (pfad, daten) =>
    fetch(api + pfad, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten),
                        signal: zeitlimitSignal(pfad === "/code" ? 30000 : 12000) });
  // Schon angemeldet: der Knopf fuehrt ohnehin gleich auf die Partnerseite
  // (siehe start()) -- dann soll er das auch sagen.
  if (startKnopf && api && PartnerSitzung.lies()) startKnopf.textContent = T("Zur Partnerseite", "To the partner page");
  const startHtml = koerper.innerHTML;

  // Kopf des Kastens je Zustand (Loop 29.10.2026, 2.1): im Ruhezustand der lange Absatz, in den
  // Schritten statt des Absatzes eine Zeile mit zwei Balken ("Schritt 1 von 2 . Ihre Adresse"),
  // beim Fragebogen der Titel "Anfrage" -- so steht am Handy das Formular direkt unter dem Titel
  // Im Fenster gelten dieselben Zustaende fuer dessen linke Seite (kopf, titel und rahmen zeigen dann dorthin).
  const kastenKopf = box.querySelector(".partner-kopf");
  const kastenTitel = kastenKopf ? kastenKopf.querySelector("h2, h3") : null;
  let kopf = kastenKopf;
  let titel = kastenTitel;
  let titelText = titel ? titel.textContent : "";
  let rahmen = box;
  function kopfZustand(schritt, titelNeu) {
    if (!kopf || !titel) return;
    rahmen.classList.toggle("is-schritt", !!schritt);
    titel.textContent = titelNeu || titelText;
    let z = kopf.querySelector(".partner-schritt");
    if (!schritt || (!schritt.nr && !schritt.text)) { if (z) z.remove(); return; }
    if (!z) { z = document.createElement("p"); z.className = "partner-schritt"; kopf.appendChild(z); }
    const balken = schritt.nr
      ? `<span class="partner-schritt-balken" aria-hidden="true"><i${schritt.nr >= 1 ? ' class="ist-da"' : ""}></i><i${schritt.nr >= 2 ? ' class="ist-da"' : ""}></i></span>`
      : "";
    // Die Teile um „·“ sind je ein Block (.partner-schritt-teil), der Punkt haengt mit geschuetztem Leerzeichen am
    // ersten Teil: die Zeile bricht zuerst hinter dem Punkt um, ein zu breiter Teil an seinen Leerzeichen, und der
    // Punkt steht nie allein. Ein Wortverbinder (U+2060) hinter jedem Bindestrich haelt „E-Mail“ zusammen -- im
    // schmalen Anmelde-Kasten des Partnerzugangs brach die Zeile sonst in „E-“ / „MAIL“.
    const teile = String(schritt.text).split(" \u00b7 ");
    const html = teile.map((t, i) => `<span class="partner-schritt-teil">${t.replace(/-/g, "-\u2060")}`
      + (i < teile.length - 1 ? "\u00a0\u00b7" : "") + "</span>").join(" ");
    z.innerHTML = balken + `<span>${html}</span>`;
  }

  // Merker „neues Passwort festlegen“ (von „Passwort vergessen?“ oder
  // partnerzugang.html#partner-passwort): nach der Anmeldung geht es dann auf
  // partner.html#neues-passwort. Bewusst nur eine Variable, kein
  // Sitzungsspeicher; „Abbrechen“ nimmt ihn zurueck. Im Anmelde-Kasten des
  // Partnerzugangs gibt es kein „Abbrechen“: dort bleibt ein gesetzter Merker bis
  // zum Neuaufbau des Kastens (harmlos -- die Passwortkarte steht dann oben).
  let neuesPasswort = false;

  const OHNE_SERVER = () => T(
    "Der Partnerzugang wird gerade eingerichtet — es wurde nichts gesendet. Bis dahin erreichen Sie uns unter <a href=\"mailto:kontakt@jkhd.de\">kontakt@jkhd.de</a>.",
    "Partner access is still being set up — nothing was sent. Until then you can reach us at <a href=\"mailto:kontakt@jkhd.de\">kontakt@jkhd.de</a>."
  );

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const hinweis = (text, fehler) =>
    `<p class="partner-hinweis${fehler ? " is-error" : ""}" role="${fehler ? "alert" : "status"}" tabindex="-1">${ohneUmbruch(text)}</p>`;

  // Nach jedem Neuzeichnen bekommt die Tastatur wieder einen Platz: erst das
  // Eingabefeld, sonst der Hinweis, sonst der erste Knopf.
  // Beim ersten Aufbau eines Kastens mit festem Modus bleibt der Fokus, wo er ist -- sonst sprang die Seite
  // schon beim Laden zum Formular.
  let still = false;
  function fokus() {
    if (still) return;
    const ziel = koerper.querySelector("input") || koerper.querySelector(".partner-hinweis") || koerper.querySelector("[data-partner]");
    if (ziel) ziel.focus();
  }

  // Fehler am Feld (Pruefung 30.11.2026, bedienung#3) -- dasselbe Muster wie die Passwortkarte der Partnerseite: jedes
  // betroffene Feld traegt aria-invalid (Rand in Textfarbe, 2 px; style.css), die Meldung steht direkt unter dem ersten
  // davon (role=alert, per aria-describedby mit jedem betroffenen Feld verbunden), der Fokus geht auf dieses Feld, und
  // das Feld samt Beschriftung und Meldung rollt ins Bild. Vorher stand die Meldung unter den Knoepfen -- am Handy auf
  // der Kontaktseite ausserhalb des Bildes (y 1271 bei 812 px Hoehe) -- und kein Feld war markiert. Wer ein markiertes
  // Feld ausfuellt, nimmt dessen Markierung zurueck; ist keins mehr markiert, geht auch die Meldung. Jeder neue Versuch
  // raeumt alles ab. Antworten des Servers bleiben, wo sie waren: in .partner-meldung unter den Knoepfen.
  const FEHLER_ID = (box.id || "partner") + "-fehler";
  const fehlerBeschreibung = (el, ja) => {
    const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== FEHLER_ID);
    if (ja) ids.unshift(FEHLER_ID);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };
  function feldFehlerWeg(form) {
    form.querySelectorAll('[aria-invalid="true"]').forEach((el) => { el.removeAttribute("aria-invalid"); fehlerBeschreibung(el, false); });
    const alt = form.querySelector("#" + FEHLER_ID);
    if (alt) alt.remove();
  }
  function feldFehler(form, felder, text) {
    feldFehlerWeg(form);
    felder.forEach((el) => { el.setAttribute("aria-invalid", "true"); fehlerBeschreibung(el, true); });
    const p = document.createElement("p");
    p.className = "partner-hinweis is-error feld-fehler";
    p.id = FEHLER_ID;
    p.setAttribute("role", "alert");
    p.innerHTML = ohneUmbruch(esc(text));   // derselbe Text wie mit textContent, „E-Mail“ ohne Umbruch (ohneUmbruch oben)
    const feld = felder[0].closest(".field");
    feld.appendChild(p);
    felder[0].focus({ preventScroll: true });
    // Feld, Beschriftung und Meldung ins Bild (Nachbesserung 02.12.2026, Kommentar bei seiteRollt): rollt die Seite gerade,
    // loest ein neues Rollen das laufende ab und bringt das Feld oben unter die Kopfzeile; steht das Feld nicht ganz im
    // Bild, rollt sie so wenig wie noetig (nearest); steht es ganz darin, bleibt sie stehen, und feldWachen faengt ein
    // Rollen ab, das erst danach anlaeuft. („start“ in jedem Fall haette auch gerollt, wenn alles im Bild steht.)
    const r = feld.getBoundingClientRect();
    if (seiteRollt()) feld.scrollIntoView({ block: "start" });
    else if (r.top < randOben() - 0.5 || r.bottom > innerHeight + 0.5) feld.scrollIntoView({ block: "nearest" });
    else feldWachen(feld);
  }
  // einmal je Formular: wer ein markiertes Feld ausfuellt, nimmt dessen Markierung zurueck
  function feldFehlerBeimTippen(form) {
    const pruefen = (e) => {
      const el = e.target;
      if (!el || !el.getAttribute || el.getAttribute("aria-invalid") !== "true" || !String(el.value).trim()) return;
      el.removeAttribute("aria-invalid");
      fehlerBeschreibung(el, false);
      const p = form.querySelector("#" + FEHLER_ID);
      const naechstes = form.querySelector('[aria-invalid="true"]');
      if (!naechstes) { if (p) p.remove(); return; }
      // Die Meldung steht unter dem ersten noch markierten Feld (Nachbesserung 02.12.2026): wer das Feld mit der Meldung
      // ausfuellte, waehrend weiter unten noch Felder markiert waren, sah sie sonst unter einem richtigen Feld stehen.
      // Derselbe Knoten wandert -- gleicher Text, gleiche ID (aria-describedby der uebrigen Felder bleibt gueltig), nicht
      // neu angelegt --; Fokus und Bildlage bleiben. Beim Wandern verliert er role="alert" (Paket 3_4, 02.12.2026): ein
      // Knoten mit dieser Rolle, der neu eingehaengt wird, kann noch einmal angesagt werden -- ob Chrome mit einem
      // Vorleser das tut, laesst sich ohne Vorleser nicht messen. Ohne Rolle ist eine zweite Ansage ausgeschlossen; die
      // Meldung bleibt ueber aria-describedby an jedem markierten Feld hoerbar. Ein neues Absenden mit Fehlern legt wie
      // bisher eine frische Meldung mit role="alert" an (feldFehler).
      const ziel = naechstes.closest(".field");
      if (p && ziel && p.parentNode !== ziel) { p.removeAttribute("role"); ziel.appendChild(p); }
    };
    form.addEventListener("input", pruefen);
    form.addEventListener("change", pruefen);
  }

  // Zeichenzaehler unter dem Textfeld eines Fragebogens (Pruefung 30.11.2026, bedienung+U1), im Muster des Zaehlers im
  // KI-Feld: „n / max“, die letzten 50 Zeichen hervorgehoben (.is-knapp). Vorher schnitt maxlength eingefuegten Text still
  // ab (1600 Zeichen eingefuegt: 1400 bzw. 1500 blieben, mitten im Wort, ohne jede Anzeige). Ueber aria-describedby
  // hoeren auch Vorleser die Grenze.
  const zaehlerHtml = (id, max) => `<span class="feld-zaehler" id="${id}-zaehler">0 / ${max}</span>`;
  function zaehlerAn(feld) {
    const z = feld && document.getElementById(feld.id + "-zaehler");
    const max = feld ? feld.maxLength : 0;
    if (!z || !(max > 0)) return;
    const neu = () => {
      const n = feld.value.length;
      z.textContent = `${n} / ${max}`;
      z.classList.toggle("is-knapp", n > max - 50);
    };
    feld.addEventListener("input", neu);
    neu();
  }

  const aktionen = (haupt, nebenText, nebenAktion) =>
    `<div class="partner-aktionen">
       <button type="submit" class="btn btn-primary">${haupt}</button>
       <button type="button" class="btn btn-ghost" data-partner="${nebenAktion}">${nebenText}</button>
     </div>`;

  // Hinweis + „Text kopieren“ nach einem mailto-Aufruf. Klappt das Kopieren
  // nicht (kein Clipboard, unsicherer Kontext), erscheint der Text selbst zum
  // Markieren. bauen() liefert den Text frisch, falls jemand nach dem ersten
  // Versuch noch ein Feld aendert.
  function kopierHinweis(meldung, textFn, an) {
    meldung.innerHTML =
      hinweis(T(
        `Ihr E-Mail-Programm öffnet sich jetzt mit dem fertigen Text — nur noch senden. Falls sich nichts öffnet: Text kopieren und an ${an} schicken.`,
        `Your e-mail program now opens with the finished text — just send it. If nothing opens: copy the text and send it to ${an}.`
      )) +
      `<button type="button" class="btn btn-ghost btn-sm" data-partner="kopieren">${T("Text kopieren", "Copy text")}</button>`;
    meldung.querySelector('[data-partner="kopieren"]').addEventListener("click", async (ev) => {
      const text = textFn();
      try {
        await navigator.clipboard.writeText(text);
        ev.target.textContent = T("Kopiert", "Copied");
      } catch (err) {
        ev.target.textContent = T("Bitte markieren und kopieren:", "Please select and copy:");
        let feld = meldung.querySelector("textarea");
        if (!feld) {
          feld = document.createElement("textarea");
          feld.readOnly = true;
          feld.rows = 8;
          feld.className = "partner-rohtext";
          meldung.appendChild(feld);
        }
        feld.value = text;
        feld.focus();
        feld.select();
      }
    });
  }

  function zurueck() {
    neuerLauf();
    neuesPasswort = false;
    // Im Fenster: ein Kasten mit festem Modus faengt dort wieder mit seinem Formular an; auf der Kontaktseite fuehren
    // "Zurueck" und "Abbrechen" zu den zwei Knoepfen -- die stehen im Kasten, also schliesst das Fenster.
    if (koerper !== kastenKoerper) { if (modus) anfang(); else fensterZu(); return; }
    if (modus) { if (FENSTER) kasten(); else anfang(); return; }   // Kaesten mit festem Modus: Knopf bzw. Formular
    box.classList.remove("is-anfrage");
    kopfZustand(null);
    koerper.innerHTML = startHtml;
    koerper.querySelector('[data-partner="start"]').addEventListener("click", start);
    const a = koerper.querySelector('[data-partner="anfrage"]');
    if (a) a.addEventListener("click", anfrageSchritt);
    fokus();
  }

  // Ohne Server gibt es kein Formular: Der Knopf zeigt den Hinweis, der
  // Kasten traegt ihn von Anfang an unter dem Einleitungstext.
  function ohneServer() {
    koerper.innerHTML =
      hinweis(OHNE_SERVER()) +
      `<button type="button" class="btn btn-ghost" data-partner="zurueck">${T("Zurück", "Back")}</button>`;
    koerper.querySelector('[data-partner="zurueck"]').addEventListener("click", zurueck);
    fokus();
  }

  function start() {
    if (!api) { ohneServer(); return; }
    // Wer schon angemeldet ist, braucht keinen neuen Code: die Partnerseite
    // prueft das Zeichen und sagt selbst, wenn es abgelaufen ist.
    if (PartnerSitzung.lies()) { window.location.href = "partner.html"; return; }
    mailSchritt();
  }

  // Kaesten mit festem Modus: gleich das Formular, ohne den Zwischenschritt mit zwei Knoepfen. anfang() setzt zuerst
  // den Kopf zurueck (sonst stand nach Code-Anmeldung und Zurueck im Browser noch „Schritt 2 von 2“ da). Der
  // Fragebogen steht immer, auch ohne Server -- dann geht er wie bisher ueber das Mailprogramm. Im Anmelde-Kasten
  // bekommt, wer schon angemeldet ist, wie bisher nur den Weg zur Partnerseite; ohne Server zeigt er nur den Hinweis
  // im Kopf.
  function anfang() {
    kopfZustand(null);
    if (modus === "anfrage") { anfragePanel(); return; }
    if (!api) { koerper.innerHTML = ""; return; }
    if (PartnerSitzung.lies()) {
      koerper.innerHTML = `<a class="btn btn-primary" href="partner.html">${T("Zur Partnerseite", "To the partner page")}</a>`;
      return;
    }
    mailSchritt();
  }

  // Jeder Schritt bekommt eine laufende Nummer: eine Antwort, die erst nach
  // „Abbrechen“ oder „Andere Adresse“ eintrifft, darf den Kasten nicht mehr
  // umbauen. Und waehrend eine Anfrage laeuft, ist der Knopf gesperrt —
  // ein Doppelklick wuerde sonst zwei Codes verbrauchen.
  let lauf = 0;
  function neuerLauf() { return ++lauf; }
  function veraltet(meins) { return meins !== lauf; }
  // Waehrend eine Anfrage laeuft, ist der Senden-Knopf zu — „Abbrechen“
  // bleibt offen, sonst sitzt fest, wer auf eine haengende Antwort wartet.
  // Im Modus „anmelden“ gibt es kein „Abbrechen“ -- dort entsperrt das Zeitlimit von post().
  function gesperrt(form, ja) {
    form.querySelectorAll("button").forEach((b) => {
      if (b.dataset.partner !== "zurueck") b.disabled = ja;
    });
  }

  // Schritt 1: E-Mail-Adresse und, falls festgelegt, Passwort -- EIN Formular
  // mit festem Knopf „Anmelden“. Welcher Weg laeuft, entscheidet erst das
  // Absenden: Passwortfeld leer = Code per E-Mail genau wie bisher, sonst
  // /passwort_login. Ob eine Adresse ein Passwort hat, fragt die Seite nie ab.
  // `status` steht als Hinweis ueber den Feldern (partnerzugang.html#partner-passwort).
  function mailSchritt(status) {
    const meins = neuerLauf();
    // Partnerzugang (Modus „anmelden“, 28.11.2026): Beschriftungen und Knoepfe aus Julians Entwurf; der Kopf des
    // Kastens bleibt stehen. „Passwort vergessen?“ steht seit 29.11.2026 auch hier unter dem Passwortfeld (Julian:
    // „Bau den Knopf ,Passwort vergessen,“) -- Code-Weg mit Merker, danach partner.html#neues-passwort.
    // Das Passwortfeld hat keinen Platzhalter mehr (Pruefung 30.11.2026, bedienung#4): die zwoelf Punkte des Entwurfs
    // sahen aus wie ein gespeichertes Passwort -- in dem Feld, das man fuer den Code leer lassen soll.
    const tafel = modus === "anmelden";
    if (tafel) kopfZustand(null);
    else kopfZustand({ nr: 1, text: T("Schritt 1 von 2 \u00b7 Ihre Adresse", "Step 1 of 2 \u00b7 your address") });
    koerper.innerHTML =
      `<form class="partner-form" method="post" novalidate>
         ${status ? hinweis(status) : ""}
         <div class="field">
           <label for="partner-mail">${tafel ? T("Hinterlegte E-Mail-Adresse", "Registered Email Address") : T("Ihre E-Mail-Adresse", "Your e-mail address")}</label>
           <input id="partner-mail" name="email" type="email" required autocomplete="username" inputmode="email"${tafel ? ` placeholder="${T("name@institution.de", "name@institution.com")}"` : ""}>
         </div>
         <div class="field">
           <label for="partner-passwort">${tafel
             ? T('Passwort <span class="field-zusatz">(optional bei Code-Anmeldung)</span>', 'Password <span class="field-zusatz">(optional for code sign-in)</span>')
             : T("Passwort (falls festgelegt)", "Password (if you set one)")}</label>
           <div class="pw-feld">
             <input id="partner-passwort" type="password" autocomplete="current-password"${tafel ? "" : ' aria-describedby="partner-passwort-hinweis"'}>
             ${pwZeigenKnopf("partner-passwort")}
           </div>
           ${tafel ? "" : `<p class="partner-hinweis" id="partner-passwort-hinweis">${T(
             "Noch kein Passwort? Feld leer lassen — wir schicken Ihnen einen Code. Ein Passwort legen Sie nach der Anmeldung auf Ihrer Partnerseite fest.",
             "No password yet? Leave this field empty — we will send you a code. You can set a password on your partner page after signing in."
           )}</p>`}
           <button type="button" class="partner-textknopf" data-partner="vergessen">${T("Passwort vergessen?", "Forgot password?")}</button>
         </div>
         ${tafel
           ? aktionen(T("Anmelden", "Sign In"), T("Einmalcode anfordern", "Request One-Time Code"), "einmalcode")
           : aktionen(T("Anmelden", "Sign in"), T("Abbrechen", "Cancel"), "zurueck")}
         <div class="partner-meldung"></div>
       </form>`;
    // Der Zuhoerer kommt vor allem anderen: bricht danach etwas ab, schickt
    // der Browser das Formular sonst selbst ab (das Passwortfeld traegt
    // deshalb auch keinen name).
    const form = koerper.querySelector("form");
    form.addEventListener("submit", (e) => { e.preventDefault(); absenden(); });
    const mail = form.querySelector("#partner-mail");
    const passwort = form.querySelector("#partner-passwort");
    const meldung = form.querySelector(".partner-meldung");
    feldFehlerBeimTippen(form);
    const zurueckKnopf = form.querySelector('[data-partner="zurueck"]');
    if (zurueckKnopf) zurueckKnopf.addEventListener("click", zurueck);
    const vergessenKnopf = form.querySelector('[data-partner="vergessen"]');
    if (vergessenKnopf) vergessenKnopf.addEventListener("click", vergessen);
    // „Einmalcode anfordern“ (Modus „anmelden“): der Code-Weg direkt, auch mit ausgefuelltem Passwortfeld. Ein
    // gesetzter Merker (von #partner-passwort oder einem frueheren „Passwort vergessen?“) bleibt stehen -- dann geht es
    // danach zur Passwortkarte.
    const einmalKnopf = form.querySelector('[data-partner="einmalcode"]');
    if (einmalKnopf) {
      einmalKnopf.addEventListener("click", () => {
        const email = adresse();
        if (email) codeAnfordern(email, T("Code wird angefordert …", "Requesting code …"));
      });
    }
    fokus();

    // Die eingetippte Adresse -- oder "" mit der Meldung am Feld (vorher unter den Knoepfen)
    function adresse() {
      const email = mail.value.trim();
      if (mail.checkValidity() && email) { feldFehlerWeg(form); return email; }
      meldung.innerHTML = "";
      feldFehler(form, [mail], T("Bitte eine gültige E-Mail-Adresse angeben.", "Please enter a valid e-mail address."));
      return "";
    }

    // Einen Code anfordern: vom leeren Passwortfeld, vom Knopf „Code per
    // E-Mail schicken“, von „Passwort vergessen?“ oder (Modus „anmelden“) von
    // „Einmalcode anfordern“.
    async function codeAnfordern(email, text) {
      if (!api) { ohneServer(); return; }
      meldung.innerHTML = hinweis(text);
      gesperrt(form, true);
      try {
        const r = await post("/code", { email });
        if (veraltet(meins)) return;
        if (r.status === 429) {
          gesperrt(form, false);
          meldung.innerHTML = hinweis(NETZ_VOLL(), true);
          meldung.querySelector(".partner-hinweis").focus();   // der Knopf, der den Fokus hatte, ist weg
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        codeSchritt(email);
      } catch (err) {
        if (veraltet(meins)) return;
        gesperrt(form, false);
        meldung.innerHTML = hinweis(T("Das hat gerade nicht geklappt. Bitte später erneut versuchen oder an kontakt@jkhd.de schreiben.", "That did not work just now. Please try again later or write to kontakt@jkhd.de."), true);
        meldung.querySelector(".partner-hinweis").focus();
      }
    }

    // Die Anmeldung mit Passwort ging nicht durch: der Hinweis und -- ausser
    // bei vollem Netz -- der Knopf, der fuer die eingetippte Adresse einen
    // Code holt. Von selbst schickt die Seite nie einen Code.
    function ohnePasswort(text, mitCode) {
      gesperrt(form, false);
      // Im Modus „anmelden“ steht „Einmalcode anfordern“ schon im Formular: dort kein zweiter Knopf derselben Art.
      meldung.innerHTML = hinweis(text, true) + (mitCode && !tafel
        ? `<button type="button" class="btn btn-ghost btn-sm" data-partner="code">${T("Code per E-Mail schicken", "Send code by e-mail")}</button>`
        : "");
      const knopf = meldung.querySelector('[data-partner="code"]');
      if (knopf) {
        knopf.addEventListener("click", () => {
          const email = adresse();
          if (email) codeAnfordern(email, T("Code wird angefordert …", "Requesting code …"));
        });
      }
      (knopf || meldung.querySelector(".partner-hinweis")).focus();
    }

    async function absenden() {
      const email = adresse();
      if (!email) return;
      if (!api) { ohneServer(); return; }
      // Nie trimmen: Leerzeichen gehoeren zum Passwort, wie auf dem Server
      const pw = passwort.value;
      if (!pw) {
        codeAnfordern(email, T("Kein Passwort eingegeben — wir schicken Ihnen einen Code …", "No password entered — we are sending you a code …"));
        return;
      }
      meldung.innerHTML = hinweis(T("Wird geprüft …", "Checking …"));
      gesperrt(form, true);
      try {
        const r = await post("/passwort_login", { email, passwort: pw });
        if (veraltet(meins)) return;
        if (r.ok) { angemeldet(await r.json()); return; }
        const d = await antwortKoerper(r);
        if (veraltet(meins)) return;
        if (r.status === 401 && d.fehler === "bestaetigen") {
          ohnePasswort(T(
            "Ihr Passwort stimmt. Zur Sicherheit bitte einmal mit einem Code per E-Mail anmelden — danach gilt es wieder ein halbes Jahr.",
            "Your password is correct. For security, please sign in once with a code by e-mail — after that it is valid for another six months."
          ), true);
        } else if (r.status === 401) {
          ohnePasswort(T(
            "Mit diesem Passwort hat es nicht geklappt: Adresse oder Passwort stimmt nicht, oder für diese Adresse ist noch kein Passwort festgelegt. Mit einem Code per E-Mail kommen Sie immer hinein.",
            "That password did not work: the address or the password is wrong, or no password has been set for this address yet. With a code by e-mail you can always sign in."
          ), true);
          passwort.focus();
          passwort.select();
        } else if (r.status === 429 && d.grenze === "netz") {
          ohnePasswort(NETZ_VOLL(), false);
        } else if (r.status === 429) {
          ohnePasswort(T(
            "Die Anmeldung mit Passwort ist für diese Adresse gerade gesperrt oder der Server ist ausgelastet — mit einem Code per E-Mail kommen Sie sofort hinein.",
            "Signing in with a password is blocked for this address right now, or the server is busy — with a code by e-mail you can sign in right away."
          ), true);
        } else {
          throw new Error(String(r.status));
        }
      } catch (err) {
        if (veraltet(meins)) return;
        // 404 (Server ohne die neue Route), 5xx, Netzfehler: der Code-Weg bleibt
        ohnePasswort(T(
          "Das hat gerade nicht geklappt — mit einem Code per E-Mail kommen Sie sofort hinein.",
          "That did not work just now — with a code by e-mail you can sign in right away."
        ), true);
      }
    }

    // „Passwort vergessen?“: ein Code wie sonst auch -- nur steht danach der
    // Merker, und die Partnerseite zeigt die Passwortkarte ganz oben.
    function vergessen() {
      const email = adresse();
      if (!email) return;
      neuesPasswort = true;
      codeAnfordern(email, T("Code wird angefordert …", "Requesting code …"));
    }
  }

  // Schritt 2: Code aus der E-Mail. Nach „Passwort vergessen?“ sagt ein
  // Zusatzsatz, dass die Code-Mail die richtige ist -- gesucht wird im
  // Postfach sonst nach „Passwort“.
  function codeSchritt(email) {
    const meins = neuerLauf();
    kopfZustand({ nr: 2, text: T("Schritt 2 von 2 \u00b7 Code aus der E-Mail", "Step 2 of 2 \u00b7 code from the e-mail") });
    koerper.innerHTML =
      `<form class="partner-form" novalidate>
         ${hinweis(T(
           "Wenn diese Adresse bei uns als Partner hinterlegt ist, haben wir Ihnen gerade einen Code geschickt. Er gilt zehn Minuten und nur einmal.",
           "If this address is registered with us as a partner, we have just sent you a code. It is valid for ten minutes and can be used once."
         ) + (neuesPasswort ? " " + T(
           `Geben Sie den Code aus der E-Mail „Ihr Code für den JKHD-Partnerzugang“ ein. Danach legen Sie auf Ihrer Partnerseite ein neues Passwort fest; ein bisheriges gilt weiter, bis Sie das tun.`,
           `Enter the code from the e-mail "Ihr Code für den JKHD-Partnerzugang". Then set a new password on your partner page; any previous one stays valid until you do.`
         ) : ""))}
         <div class="field">
           <label for="partner-code">${T("Code aus der E-Mail", "Code from the e-mail")}</label>
           <input id="partner-code" name="code" type="text" required autocomplete="one-time-code" inputmode="numeric" maxlength="12">
         </div>
         ${aktionen(T("Anmelden", "Sign in"), T("Andere Adresse", "Different address"), "mail")}
         <div class="partner-meldung"></div>
       </form>`;
    const form = koerper.querySelector("form");
    const eingabe = form.querySelector("input");
    const meldung = form.querySelector(".partner-meldung");
    form.querySelector('[data-partner="mail"]').addEventListener("click", () => mailSchritt());
    feldFehlerBeimTippen(form);
    fokus();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = eingabe.value.trim();
      if (!code) {
        meldung.innerHTML = "";
        feldFehler(form, [eingabe], T("Bitte den Code eingeben.", "Please enter the code."));
        return;
      }
      feldFehlerWeg(form);
      meldung.innerHTML = hinweis(T("Wird geprüft …", "Checking …"));
      gesperrt(form, true);
      try {
        const r = await post("/login", { email, code });
        if (veraltet(meins)) return;
        if (r.status === 401) {
          gesperrt(form, false);
          meldung.innerHTML = hinweis(T("Der Code ist falsch oder abgelaufen.", "The code is wrong or has expired."), true);
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        angemeldet(await r.json());
      } catch (err) {
        if (veraltet(meins)) return;
        gesperrt(form, false);
        meldung.innerHTML = hinweis(T("Das hat gerade nicht geklappt. Bitte später erneut versuchen oder an kontakt@jkhd.de schreiben.", "That did not work just now. Please try again later or write to kontakt@jkhd.de."), true);
      }
    });
  }

  // Schritt 3: angemeldet — das Zeichen merken, weiter zur Partnerseite
  // (mit dem Merker direkt zur Passwortkarte)
  function angemeldet(daten) {
    const token = daten && typeof daten.token === "string" ? daten.token : "";
    if (!token || !PartnerSitzung.merke(token)) {
      koerper.innerHTML =
        hinweis(!token ? T(
          "Der Server hat kein Anmeldezeichen geschickt. Bitte später erneut versuchen oder an kontakt@jkhd.de schreiben.",
          "The server did not send a sign-in token. Please try again later or write to kontakt@jkhd.de."
        ) : T(
          "Angemeldet — aber Ihr Browser lässt keinen Sitzungsspeicher zu, deshalb kann die Partnerseite so nicht geöffnet werden.",
          "Signed in — but your browser does not allow session storage, so the partner page cannot be opened this way."
        ), true) +
        `<button type="button" class="btn btn-ghost" data-partner="zurueck">${T("Zurück", "Back")}</button>`;
      koerper.querySelector('[data-partner="zurueck"]').addEventListener("click", zurueck);
      fokus();
      return;
    }
    koerper.innerHTML = hinweis(T("Angemeldet — einen Moment …", "Signed in — one moment …"));
    window.location.href = neuesPasswort ? "partner.html#neues-passwort" : "partner.html";
  }

  // Anfrage: ein fester Fragebogen. „Senden“ schickt die Antworten an den
  // Zugang; der leitet sie an service@ weiter und bestaetigt dem Einsender
  // sofort per E-Mail (Julians Wunsch, 24.09.2026). Klappt das nicht — kein
  // Server, kein Netz, Bremse —, oeffnet sich wie bisher das E-Mail-Programm
  // mit dem fertigen Text: niemand verliert, was er geschrieben hat.
  const FRAGEN = () => [
    { id: "name", frage: T("Ihr Name", "Your name"), typ: "text", pflicht: true, auto: "name" },
    { id: "email", frage: T("Ihre E-Mail-Adresse", "Your e-mail address"), typ: "email", pflicht: true, auto: "email" },
    // Die Optionen tragen stabile Schluessel: gesendet wird der Schluessel,
    // angezeigt die uebersetzte Beschriftung. Sonst haetten wir auf der
    // englischen Seite andere Werte als auf der deutschen.
    { id: "rolle", frage: T("Was beschreibt Sie am besten?", "What describes you best?"), typ: "select", pflicht: true,
      optionen: [
        { w: "quant", t: T("Quant / Entwickler", "Quant / developer") },
        { w: "trader", t: T("Trader", "Trader") },
        { w: "firma", t: T("Unternehmen", "Company") },
        { w: "anderes", t: T("Etwas anderes", "Something else") },
      ] },
    { id: "anliegen", frage: T("Worum geht es?", "What is it about?"), typ: "select", pflicht: true,
      optionen: [
        { w: "partnerschaft", t: T("Partnerschaft", "Partnership") },
        { w: "austausch", t: T("Austausch unter Quants", "Exchange among quants") },
        { w: "zugang", t: T("Zugang zum Partnerbereich", "Access to the partner area") },
        { w: "anderes", t: T("Etwas anderes", "Something else") },
      ] },
    { id: "profil", frage: T("Website oder Profil (optional)", "Website or profile (optional)"), typ: "url", pflicht: false, auto: "url" },
    { id: "nachricht", frage: T("Ihre Nachricht", "Your message"), typ: "textarea", pflicht: true },
  ];

  function feldHtml(f) {
    const id = "anfrage-" + f.id;
    const pflicht = f.pflicht ? " required" : "";
    const label = `<label for="${id}">${f.frage}</label>`;
    if (f.typ === "select") {
      return `<div class="field">${label}<select id="${id}" name="${f.id}"${pflicht}>
        <option value="">${T("Bitte wählen", "Please choose")}</option>
        ${f.optionen.map((o) => `<option value="${esc(o.w)}">${esc(o.t)}</option>`).join("")}</select></div>`;
    }
    if (f.typ === "textarea") {
      return `<div class="field">${label}<textarea id="${id}" name="${f.id}" rows="5" maxlength="1500" aria-describedby="${id}-zaehler"${pflicht}></textarea>${zaehlerHtml(id, 1500)}</div>`;
    }
    const auto = f.auto ? ` autocomplete="${f.auto}"` : "";
    return `<div class="field">${label}<input id="${id}" name="${f.id}" type="${f.typ}" maxlength="200"${auto}${pflicht}></div>`;
  }

  function anfrageSchritt() {
    const meins = neuerLauf();
    const fragen = FRAGEN();
    rahmen.classList.add("is-anfrage");
    kopfZustand({ nr: 0, text: "" }, T("Anfrage", "Enquiry"));
    koerper.innerHTML =
      `<form class="partner-form partner-anfrage" novalidate>
         ${hinweis(T(
           "Ein paar Fragen. Wir bestätigen den Eingang sofort per E-Mail und antworten innerhalb von 24 Stunden.",
           "A few questions. We confirm receipt by e-mail right away and answer within 24 hours."
         ))}
         <div class="field-row">${feldHtml(fragen[0])}${feldHtml(fragen[1])}</div>
         <div class="field-row">${feldHtml(fragen[2])}${feldHtml(fragen[3])}</div>
         ${fragen.slice(4).map(feldHtml).join("")}
         ${aktionen(T("Senden", "Send"), T("Abbrechen", "Cancel"), "zurueck")}
         ${hinweis(T(
           `Alle Felder außer „Website oder Profil“ sind Pflicht. Was mit Ihren Angaben passiert, steht in der <a href="datenschutz.html">Datenschutzerklärung</a>.`,
           `All fields except “Website or profile” are required. What happens with your details is set out in the <a href="privacy.html">privacy policy</a>.`
         ))}
         <div class="partner-meldung"></div>
       </form>`;
    const form = koerper.querySelector("form");
    const meldung = form.querySelector(".partner-meldung");
    form.querySelector('[data-partner="zurueck"]').addEventListener("click", zurueck);
    zaehlerAn(form.elements.nachricht);
    feldFehlerBeimTippen(form);
    fokus();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const werte = fragen.map((f) => ({ f, el: form.elements[f.id] }));
      const leer = werte.filter(({ f, el }) => f.pflicht && !el.value.trim()).map(({ el }) => el);
      if (leer.length) {
        meldung.innerHTML = "";
        feldFehler(form, leer, T("Bitte alle Pflichtfelder ausfüllen.", "Please fill in all required fields."));
        return;
      }
      const email = form.elements.email;
      if (!email.checkValidity()) {
        meldung.innerHTML = "";
        feldFehler(form, [email], T("Bitte eine gültige E-Mail-Adresse angeben.", "Please enter a valid e-mail address."));
        return;
      }
      feldFehlerWeg(form);
      const bauen = () => {
        const zeilen = fragen.map((f) => {
          const el = form.elements[f.id];
          // Bei Auswahlfeldern steht im Wert der Schluessel — in die Mail
          // gehoert, was der Besucher gelesen hat.
          const wert = (f.typ === "select" ? (el.selectedOptions[0] || {}).text : el.value).trim() || "—";
          return f.typ === "textarea" ? f.frage + ":\n" + wert : f.frage + ": " + wert;
        });
        return T("Guten Tag,\n\nhier meine Anfrage über www.jkhd.de:\n\n", "Hello,\n\nhere is my enquiry via www.jkhd.de:\n\n")
          + zeilen.join("\n") + "\n";
      };
      const betreff = T("Partneranfrage", "Partner enquiry") + " — " + form.elements.name.value.trim();

      const daten = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        rolle: form.elements.rolle.value.trim(),
        anliegen: form.elements.anliegen.value.trim(),
        profil: form.elements.profil.value.trim(),
        nachricht: form.elements.nachricht.value.trim(),
        sprache: IST_EN ? "en" : "de",
      };
      anfrageSenden(form, meldung, daten, bauen, betreff, meins);
    });
  }

  // Versand eines Fragebogens -- aus anfrageSchritt herausgeloest (28.11.2026), damit der Fragebogen des
  // Partnerzugangs (anfragePanel) denselben Weg nimmt: Server, bei Bremse oder Fehler eine ehrliche Meldung,
  // ohne Server oder Netz das E-Mail-Programm als Rueckfall.
  async function anfrageSenden(form, meldung, daten, bauen, betreff, meins) {
    // Ohne Server bleibt es beim alten Weg: das Mailprogramm des Besuchers.
    if (!api) { perMailprogramm(meldung, bauen, betreff); return; }

    meldung.innerHTML = hinweis(T("Anfrage wird gesendet …", "Sending enquiry …"));
    gesperrt(form, true);
    const text = bauen();
    try {
      const r = await fetch(api + "/anfrage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(daten),
        // Ohne Zeitlimit haengt das Formular, wenn die Antwort ausbleibt (auch ohne AbortSignal.timeout, s. oben).
        // 30 s wie /code: der Server sendet hier zwei Mails nacheinander selbst (SMTP, je Schritt bis 15 s); nach
        // 12 s hiesse es sonst „nicht erreichbar“, und der Rueckfall oeffnete das Mailprogramm, waehrend die Anfrage
        // laengst angekommen ist (Doppelanfrage). Dritte Pruefrunde, 28.11.2026.
        signal: zeitlimitSignal(30000),
      });
      if (veraltet(meins)) return;
      if (r.status === 429) {
        gesperrt(form, false);
        meldung.innerHTML = hinweis(T(
          `Gerade sind zu viele Anfragen unterwegs. Bitte in einer Stunde erneut versuchen — oder direkt an <a href="mailto:${ANFRAGE_AN}">${ANFRAGE_AN}</a> schreiben.`,
          `Too many enquiries are in flight just now. Please try again in an hour — or write directly to <a href="mailto:${ANFRAGE_AN}">${ANFRAGE_AN}</a>.`
        ), true);
        return;
      }
      if (r.status === 400) {
        gesperrt(form, false);
        meldung.innerHTML = hinweis(T(
          "Eine Angabe fehlt oder ist unvollständig — bitte Name, E-Mail-Adresse und Nachricht prüfen.",
          "Something is missing or incomplete — please check name, e-mail address and message."
        ), true);
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      let bestaetigt = true;
      try { bestaetigt = (await r.json()).bestaetigung !== false; } catch (e) {}
      angekommen(daten.email, bestaetigt, text);
    } catch (err) {
      if (veraltet(meins)) return;
      gesperrt(form, false);
      meldung.innerHTML = hinweis(T(
        "Der Zugang ist gerade nicht erreichbar — wir gehen über Ihr E-Mail-Programm, damit Ihr Text nicht verloren geht.",
        "The access is not reachable just now — we will go via your e-mail program so your text is not lost."
      ), true);
      perMailprogramm(meldung, bauen, betreff, true);
    }
  }

  // Partnerzugang (Modus „anfrage“, 28.11.2026): Julians Entwurf „Zugang anfragen“ -- Kategorie, Name und
  // Organisation, geschaeftliche Adresse, Kurzbeschreibung. Der Server kennt diese Felder schon: die Kategorie geht als
  // Rolle (Kapitalbereitsteller -> „firma“, Quant -> „quant“) und als erste Zeile der Nachricht mit, das Anliegen ist
  // immer „Zugang zum Partnerbereich“. Einen Datei-Upload nimmt der Server nicht an -- das Feld des Entwurfs fehlt.
  // Die Kategorie steht seit der Pruefung vom 30.11.2026 (bedienung#6) nicht mehr vorbelegt: erste Option „Bitte wählen“
  // mit dem Wortlaut des Kontakt-Fragebogens (feldHtml), Pflicht wie die Textfelder. Vorher stand „Externer
  // Kapitalbereitsteller“ schon drin, unter dem Satz „Bitte wählen Sie Ihre Kategorie“ -- wer das Feld uebersah, reichte
  // als Kapitalbereitsteller ein.
  const KATEGORIEN = () => [
    { w: "kapital", t: T("Externer Kapitalbereitsteller", "External Capital Provider"), rolle: "firma" },
    { w: "quant", t: T("Professioneller Quant / Researcher", "Professional Quant / Researcher"), rolle: "quant" },
  ];
  function anfragePanel() {
    const meins = neuerLauf();
    const beschr = {
      kategorie: T("Partnerkategorie", "Partner Category"),
      name: T("Name & Organisation / Institution", "Full Name & Organization / Institution"),
      email: T("Geschäftliche E-Mail-Adresse", "Corporate Email Address"),
      nachricht: T("Kurzbeschreibung des Anliegens", "Brief Summary of Inquiry"),
    };
    koerper.innerHTML =
      `<form class="partner-form partner-anfrage" novalidate>
         <div class="field">
           <label for="anfrage-kategorie">${esc(beschr.kategorie)}</label>
           <select id="anfrage-kategorie" name="kategorie" required>
             <option value="">${T("Bitte wählen", "Please choose")}</option>
             ${KATEGORIEN().map((k) => `<option value="${k.w}">${esc(k.t)}</option>`).join("")}
           </select>
         </div>
         <div class="field">
           <label for="anfrage-name">${esc(beschr.name)}</label>
           <input id="anfrage-name" name="name" type="text" maxlength="200" autocomplete="name" required
                  placeholder="${esc(T("Vorname Nachname — Institution / Gesellschaft", "First Last — Institution / Entity"))}">
         </div>
         <div class="field">
           <label for="anfrage-email">${esc(beschr.email)}</label>
           <input id="anfrage-email" name="email" type="email" maxlength="200" autocomplete="email" inputmode="email" required
                  placeholder="${esc(T("kontakt@organisation.de", "contact@organization.com"))}">
         </div>
         <div class="field">
           <label for="anfrage-nachricht">${esc(beschr.nachricht)}</label>
           <textarea id="anfrage-nachricht" name="nachricht" rows="4" maxlength="1400" required aria-describedby="anfrage-nachricht-zaehler"
                     placeholder="${esc(T("Kurze Darstellung des geplanten Allokationsrahmens bzw. Ihres quantitativen Schwerpunkts...", "Concise overview of the intended allocation framework or your quantitative focus..."))}"></textarea>
           ${zaehlerHtml("anfrage-nachricht", 1400)}
         </div>
         <div class="partner-aktionen">
           <button type="submit" class="btn btn-primary">${T("Anfrage einreichen", "Submit Request")}</button>
         </div>
         ${hinweis(T(
           `Was mit Ihren Angaben passiert, steht in der <a href="datenschutz.html">Datenschutzerklärung</a>.`,
           `What happens with your details is set out in the <a href="privacy.html">privacy policy</a>.`
         ))}
         <div class="partner-meldung"></div>
       </form>`;
    const form = koerper.querySelector("form");
    const meldung = form.querySelector(".partner-meldung");
    zaehlerAn(form.elements.nachricht);
    feldFehlerBeimTippen(form);
    fokus();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const el = form.elements;
      const leer = [el.kategorie, el.name, el.email, el.nachricht].filter((x) => !x.value.trim());
      if (leer.length) {
        meldung.innerHTML = "";
        feldFehler(form, leer, T("Bitte alle Pflichtfelder ausfüllen.", "Please fill in all required fields."));
        return;
      }
      if (!el.email.checkValidity()) {
        meldung.innerHTML = "";
        feldFehler(form, [el.email], T("Bitte eine gültige E-Mail-Adresse angeben.", "Please enter a valid e-mail address."));
        return;
      }
      feldFehlerWeg(form);
      const kategorie = () => KATEGORIEN().find((k) => k.w === el.kategorie.value);
      const kat = kategorie();
      // Die Kategorie steht als erste Zeile in der Nachricht -- in der Mail an service@ ist sie so lesbar, auch
      // wo die Rolle „Unternehmen“ heisst. 1400 Zeichen Eingabe + Zeile bleiben unter den 1500 des Servers.
      const nachricht = beschr.kategorie + ": " + kat.t + "\n\n" + el.nachricht.value.trim();
      // bauen() liest ALLE Felder frisch, auch die Kategorie („Text kopieren“ nach dem Rueckfall aufs Mailprogramm,
      // wenn danach noch etwas geaendert wurde).
      const bauen = () =>
        T("Guten Tag,\n\nhier meine Anfrage über www.jkhd.de:\n\n", "Hello,\n\nhere is my enquiry via www.jkhd.de:\n\n")
        + beschr.kategorie + ": " + (kategorie() || { t: "—" }).t + "\n"
        + beschr.name + ": " + el.name.value.trim() + "\n"
        + beschr.email + ": " + el.email.value.trim() + "\n"
        + beschr.nachricht + ":\n" + el.nachricht.value.trim() + "\n";
      const betreff = T("Partneranfrage", "Partner enquiry") + " — " + el.name.value.trim();
      const daten = {
        name: el.name.value.trim(),
        email: el.email.value.trim(),
        rolle: kat.rolle,
        anliegen: "zugang",
        profil: "",
        nachricht,
        sprache: IST_EN ? "en" : "de",
      };
      anfrageSenden(form, meldung, daten, bauen, betreff, meins);
    });
  }

  // Der alte Weg, jetzt nur noch Rueckfall: Mailprogramm oeffnen und den Text
  // zum Kopieren anbieten. `anhaengen` laesst die Fehlermeldung darueber
  // stehen, statt sie zu ueberschreiben.
  function perMailprogramm(meldung, bauen, betreff, anhaengen) {
    const ziel = anhaengen ? document.createElement("div") : meldung;
    kopierHinweis(ziel, bauen, ANFRAGE_AN);
    if (anhaengen) meldung.appendChild(ziel);
    window.location.href = mailto(ANFRAGE_AN, betreff, bauen());
  }

  // Erfolg: die Anfrage liegt beim Zugang. „Unterwegs“ ist die ehrliche
  // Formulierung — der Versand laeuft in einer zweiten Anfrage des Servers und
  // kann noch scheitern, deshalb steht auch der Weg dahinter da.
  // Erfolg. Die Anfrage liegt bei uns — das ist die Aussage, die traegt.
  // Ob die Bestaetigung wirklich rausgegangen ist, sagt der Server mit; sonst
  // stuende hier ein Versprechen, das niemand geprueft hat. Der eigene Text
  // bleibt zum Kopieren stehen, damit auch ohne Bestaetigung nichts verloren
  // ist.
  function angekommen(email, bestaetigt, text) {
    neuerLauf();
    koerper.innerHTML =
      hinweis(T(
        `<b>Ihre Anfrage ist bei uns angekommen.</b> Wir antworten innerhalb von 24 Stunden.`,
        `<b>Your enquiry has arrived.</b> We will answer within 24 hours.`
      )) +
      hinweis(bestaetigt
        ? T(
            `Eine Bestätigung ist an ${esc(email)} unterwegs, Absender ${ANFRAGE_AN}. Ist sie in ein paar Minuten nicht da, sehen Sie bitte im Spam-Ordner nach.`,
            `A confirmation is on its way to ${esc(email)} from ${ANFRAGE_AN}. If it has not arrived in a few minutes, please check your spam folder.`
          )
        : T(
            `Eine Bestätigungs-Mail haben wir dieses Mal nicht geschickt — an diese Adresse ging vor kurzem schon eine. Die Anfrage selbst ist da.`,
            `We did not send a confirmation e-mail this time — one recently went to this address. The enquiry itself has arrived.`
          )) +
      `<div class="partner-aktionen">
         <button type="button" class="btn btn-ghost" data-partner="kopieren">${T("Text kopieren", "Copy text")}</button>
         <button type="button" class="btn btn-ghost" data-partner="zurueck">${T("Zurück", "Back")}</button>
       </div>`;
    koerper.querySelector('[data-partner="zurueck"]').addEventListener("click", zurueck);
    koerper.querySelector('[data-partner="kopieren"]').addEventListener("click", async (ev) => {
      try {
        await navigator.clipboard.writeText(text);
        ev.target.textContent = T("Kopiert", "Copied");
      } catch (e) {
        ev.target.insertAdjacentHTML("afterend",
          `<textarea class="partner-rohtext" rows="8" readonly>${esc(text)}</textarea>`);
        ev.target.remove();
      }
    });
    fokus();
  }

  // Das Fenster: Anmeldung und Anfrage oeffnen sich in einem modalen <dialog> ueber der Seite, einer Doppelseite --
  // links der Kopf des Kastens (Marke, Titel, Text), rechts derselbe Ablauf wie sonst im Kasten. Der Ablauf zeichnet
  // dafuer in die rechte Seite (koerper) und fuehrt seinen Kopf links (kopf, titel, rahmen); beim Schliessen zeigt
  // alles wieder auf den Kasten. Ohne showModal (sehr alte Browser) bleibt es beim Ablauf im Kasten.
  const FENSTER = typeof HTMLDialogElement === "function" && typeof HTMLDialogElement.prototype.showModal === "function";
  let fenster = null, fensterLinks = null, fensterRechts = null, oeffner = null;
  function fensterBauen() {
    fenster = document.createElement("dialog");
    fenster.className = "partner-fenster";
    fenster.setAttribute("aria-labelledby", box.id + "-fenster-titel");
    fenster.innerHTML =
      `<button type="button" class="partner-fenster-zu" aria-label="${T("Schließen", "Close")}">&times;</button>
       <div class="partner-fenster-blatt">
         <div class="partner-fenster-links"></div>
         <div class="partner-fenster-rechts"></div>
       </div>`;
    fensterLinks = fenster.querySelector(".partner-fenster-links");
    fensterRechts = fenster.querySelector(".partner-fenster-rechts");
    fenster.querySelector(".partner-fenster-zu").addEventListener("click", fensterZu);
    // Klick auf die abgedunkelte Seite: Druck und Klick treffen den Dialog selbst (das Blatt fuellt ihn ganz aus).
    // Beide muessen es sein -- wer im Formular Text markiert und draussen loslaesst, schliesst nichts.
    let druckDraussen = false;
    fenster.addEventListener("pointerdown", (e) => { druckDraussen = e.target === fenster; });
    fenster.addEventListener("click", (e) => { if (druckDraussen && e.target === fenster) fensterZu(); druckDraussen = false; });
    // Escape meldet sich mit cancel, bevor der Browser schliesst -- dann schliesst das Fenster gleich selbst und raeumt
    // auf. Das close-Ereignis kommt erst mit dem naechsten Bild (in einem Tab im Hintergrund also spaet); es bleibt als
    // Netz fuer jeden anderen Weg. Einem Fenster, das schon wieder offen ist, raeumt es nichts ab.
    fenster.addEventListener("cancel", fensterZu);
    fenster.addEventListener("close", () => { if (!fenster.open) fensterWeg(); });
    document.body.appendChild(fenster);
  }
  // knopf bekommt beim Schliessen den Fokus zurueck; schritt baut den Ablauf (start, anfrageSchritt, anfang, ...)
  function fensterAuf(knopf, schritt) {
    if (!fenster) fensterBauen();
    if (fenster.open) return;
    oeffner = knopf;
    // Linke Seite: der Kopf des Kastens, frisch kopiert -- ohne dessen IDs, der Titel als h2 mit eigener ID (benennt
    // den Dialog)
    const links = kastenKopf.cloneNode(true);
    links.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    // Den Hinweis ohne Server zeigt rechts der Ablauf selbst -- links waere er doppelt (und eine zweite Ansage)
    links.querySelectorAll(".partner-hinweis").forEach((el) => el.remove());
    const h = document.createElement("h2");
    h.id = box.id + "-fenster-titel";
    h.textContent = kastenTitel ? kastenTitel.textContent : "";
    if (kastenTitel) links.querySelector("h2, h3").replaceWith(h); else links.prepend(h);
    fensterLinks.replaceChildren(links);
    koerper = fensterRechts; kopf = links; titel = h; titelText = h.textContent; rahmen = fenster;
    fenster.classList.remove("is-schritt", "is-anfrage");
    // Die Seite dahinter steht still; der Rand ersetzt die Rollleiste, die mit overflow:hidden geht (wie beim Menue)
    document.documentElement.style.setProperty("--fenster-rand", (window.innerWidth - document.documentElement.clientWidth) + "px");
    document.documentElement.classList.add("partner-fenster-offen");
    fenster.showModal();
    still = true;   // den Fokus setzt das Fenster selbst: aufs erste Feld, auch wenn es ein Auswahlfeld ist
    schritt();
    still = false;
    const ziel = koerper.querySelector("input, select, textarea") || koerper.querySelector(".partner-hinweis") || koerper.querySelector("button, a[href]");
    if (ziel) ziel.focus();
    fensterLinks.parentNode.scrollTop = 0;   // das Blatt rollt in sich; jedes Oeffnen beginnt oben
  }
  // Kreuz, Klick daneben, Escape, "Zurueck" und der Zurueck-Cache: schliessen und sofort aufraeumen -- Seite, Kasten
  // und Fokus stehen gleich wieder, nicht erst beim close-Ereignis
  function fensterZu() {
    if (fenster && fenster.open) fenster.close();
    fensterWeg();
  }
  // Darf zweimal laufen: fensterZu ruft es gleich nach close(), das close-Ereignis kommt erst danach
  function fensterWeg() {
    if (koerper === kastenKoerper) return;
    neuerLauf();           // spaete Antworten bauen nichts mehr um
    neuesPasswort = false;   // wie "Abbrechen": das naechste Oeffnen beginnt frisch
    fensterRechts.replaceChildren();
    fensterLinks.replaceChildren();
    koerper = kastenKoerper; kopf = kastenKopf; titel = kastenTitel; titelText = titel ? titel.textContent : ""; rahmen = box;
    document.documentElement.classList.remove("partner-fenster-offen");
    if (oeffner && oeffner.isConnected) oeffner.focus();
    oeffner = null;
  }
  // Kasten mit festem Modus: unten ein Knopf, der das Fenster oeffnet. Wer schon angemeldet ist, sieht im Kasten den
  // Weg zur Partnerseite (anfang); ohne Server bleibt der Anmelde-Kasten beim Hinweis im Kopf.
  function kasten() {
    const mitKnopf = modus === "anfrage" || (!!api && !PartnerSitzung.lies());
    box.classList.toggle("hat-fenster", mitKnopf);
    if (!mitKnopf) { anfang(); return; }
    kopfZustand(null);
    koerper.innerHTML = `<div class="partner-aktionen"><button type="button" class="btn btn-primary" data-partner="fenster">${
      modus === "anfrage" ? T("Anfrage", "Enquiry") : T("Anmelden", "Sign In")}</button></div>`;
    const knopf = koerper.querySelector('[data-partner="fenster"]');
    knopf.addEventListener("click", () => fensterAuf(knopf, anfang));
  }

  if (modus) {
    still = true;   // erster Aufbau ohne Fokus (siehe fokus())
    if (FENSTER) kasten(); else anfang();
    still = false;
  } else if (FENSTER) {
    // Kontaktseite: dieselben zwei Knoepfe oeffnen das Fenster. Wer angemeldet ist, geht ohne Fenster weiter (start).
    startKnopf.addEventListener("click", () => {
      if (api && PartnerSitzung.lies()) start(); else fensterAuf(startKnopf, start);
    });
    if (anfrageKnopf) anfrageKnopf.addEventListener("click", () => fensterAuf(anfrageKnopf, anfrageSchritt));
  } else {
    startKnopf.addEventListener("click", start);
    if (anfrageKnopf) anfrageKnopf.addEventListener("click", anfrageSchritt);
  }

  // Kommt die Seite aus dem Zurueck-Cache des Browsers, steht sonst noch
  // „Angemeldet — einen Moment …“ oder ein halb ausgefuelltes Formular da.
  // Ausnahme: Der offene Fragebogen eines Kastens mit Modus (kein Versand unterwegs) bleibt mit allem, was darin
  // steht -- er hat kein Passwortfeld, und wer z. B. in die Datenschutzerklaerung geschaut hat, findet seinen Text
  // wieder. Der Anmelde-Kasten baut sich auch neu auf, wenn er „Zur Partnerseite“ zeigt, die Sitzung aber weg ist
  // (auf der Partnerseite abgemeldet, dann Zurueck) -- oder umgekehrt.
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    // Ein offenes Fenster schliesst (das naechste Oeffnen beginnt frisch) -- ausser es haelt den offenen Fragebogen
    // eines Kastens mit Modus, nach derselben Regel wie hier darunter. Danach gilt die Pruefung fuer den Kasten.
    if (fenster && fenster.open) {
      if (modus === "anfrage" && koerper.querySelector("form") && !koerper.querySelector("button:disabled")) return;
      fensterZu();   // sofort aufgeraeumt: die Pruefung darunter gilt dem Kasten
    }
    if (modus === "anfrage" && koerper.querySelector("form") && !koerper.querySelector("button:disabled")) return;
    const sitzungFalsch = modus === "anmelden" && !!api
      && !!koerper.querySelector('a[href="partner.html"]') !== !!PartnerSitzung.lies();
    if (!sitzungFalsch && !koerper.querySelector("form, .partner-hinweis")) return;
    still = !!modus;   // Kaesten mit festem Modus: neu aufbauen ohne Fokus, die Seite bleibt, wo sie war
    zurueck();
    still = false;
  });

  // Solange kein Server angeschlossen ist, steht der Hinweis von Anfang an im
  // Kasten — der Besucher soll es lesen, bevor er etwas eintippt.
  if (!api && modus !== "anfrage") {
    const kopf = box.querySelector(".partner-kopf");
    if (kopf) kopf.insertAdjacentHTML("beforeend", hinweis(OHNE_SERVER()));
  }

  // Von der Partnerseite („Abmelden und Code anfordern“): der Kasten steht
  // gleich offen wie nach „Anmelden“, der Merker ist gesetzt. Die Adresse
  // traegt der Link bewusst nicht mit -- die fuellt das Autofill. Der Anker
  // verschwindet sofort: er heisst wie das Passwortfeld, und der Browser
  // setzte den Fokus sonst dorthin statt auf die Adresse.
  // Nur der Anmelde-Kasten antwortet darauf (auf dem Partnerzugang stehen zwei Kaesten). Die Meldung nennt in beiden
  // Kastenarten „Passwort vergessen?“ (den Knopf hat seit 29.11.2026 auch der Anmelde-Kasten des Partnerzugangs).
  if (modus !== "anfrage" && window.location.hash === "#partner-passwort" && !PartnerSitzung.lies()) {
    neuesPasswort = true;
    history.replaceState(null, "", location.pathname + location.search);
    const offen = () => {
      if (!api) {
        if (!modus) ohneServer();   // Kasten mit Modus: der Hinweis steht schon im Kopf, nicht ein zweites Mal
      } else {
        mailSchritt(T(
          `Neues Passwort festlegen: E-Mail-Adresse eingeben und „Passwort vergessen?“ wählen.`,
          `Set a new password: enter your e-mail address and choose "Forgot password?".`
        ));
      }
    };
    // Mit Fenster steht der Ablauf gleich im offenen Fenster; den Fokus bekommt danach der Knopf, der es sonst oeffnet
    const knopf = modus ? kastenKoerper.querySelector('[data-partner="fenster"]') : startKnopf;
    if (FENSTER && knopf) fensterAuf(knopf, offen); else offen();
  }
});

// ---------- Partnerseite: die Daten und die VIP-Adresse, nur angemeldet ----------
// partner.html traegt .partner-seite[data-api]. Ohne Zeichen im Sitzungs-
// speicher (oder wenn der Server es nicht mehr kennt) sagt die Seite das und
// fuehrt zum Partnerzugang. Die VIP-Adresse kommt NUR vom Server und steht
// verdeckt, bis der Partner sie aufdeckt — im Quelltext der Seite steht sie nie.
//   POST {api}/daten    {"token": "..."} -> 200 {"name", "felder", "vip", "module", "freigaben"} | 401
//   POST {api}/abmelden {"token": "..."} -> 204
// „module“ ist der VIP-Katalog (api-daten/vip.json, pflegt Julian), „freigaben“
// die Modul-IDs, die fuer diesen Partner freigeschaltet sind. Anfordern =
// Auswahl per Haekchen, dann mailto an die VIP-Adresse; an den Server geht nichts.
// Seit 25.09.2026 zusaetzlich (Partner-App): „dateien“ [{id, name, typ, groesse,
// datum, text}] -- Download ueber POST {api}/datei {token, id} -- und „ansicht“
// {begruessung, daten, dateien, module, vip}: was ausgeblendet ist, schickt der
// Server gar nicht erst. VORSCHAU: die Partner-App laedt diese Seite auf
// 127.0.0.1 mit window.JKHD_VORSCHAU = true und schickt die Daten per
// postMessage (nur vom eigenen Ursprung) -- auf www.jkhd.de gibt es das nie.
// Seit 25.09.2026 ausserdem die Passwortkarte: /daten liefert „email“ (wie in
// partner.json) und „passwort“ {gesetzt, seit: "JJJJ-MM-TT"|"", ohne_altes_bis:
// Unix-Sekunden|0}; fehlt „passwort“, gibt es keine Karte.
//   POST {api}/passwort_setzen    {token, passwort, altes_passwort?} -> 200 {ok, passwort} | 400 {fehler} | 401
//                                  | 403 {fehler} | 409 {fehler: "geaendert"} | 429 {grenze}
//   POST {api}/passwort_entfernen {token, altes_passwort?}           -> 200 {entfernt, passwort} | sonst wie oben ohne 400
(function () {
  const seite = document.querySelector(".partner-seite");
  if (!seite) return;
  const api = (seite.dataset.api || "").replace(/\/+$/, "");
  const VORSCHAU = window.JKHD_VORSCHAU === true;
  // Nach „Passwort vergessen?“ kommt der Partner mit #neues-passwort: dann
  // steht die Passwortkarte ganz oben, solange diese Seite offen ist.
  const passwortOben = window.location.hash === "#neues-passwort";

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hinweis = (text, fehler) =>
    `<p class="partner-hinweis${fehler ? " is-error" : ""}" role="${fehler ? "alert" : "status"}" tabindex="-1">${ohneUmbruch(text)}</p>`;
  const post = (pfad, daten) =>
    fetch(api + pfad, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) });

  const mailto = (an, betreff, text) =>
    "mailto:" + an + "?subject=" + encodeURIComponent(betreff) + "&body=" + encodeURIComponent(text.replace(/\r?\n/g, "\r\n"));
  function kopierHinweis(meldung, textFn, an) {
    meldung.innerHTML =
      hinweis(T(
        `Ihr E-Mail-Programm öffnet sich jetzt mit dem fertigen Text — nur noch senden. Falls sich nichts öffnet: Text kopieren und an ${an} schicken.`,
        `Your e-mail program now opens with the finished text — just send it. If nothing opens: copy the text and send it to ${an}.`
      )) +
      `<button type="button" class="btn btn-ghost btn-sm" data-partner="kopieren">${T("Text kopieren", "Copy text")}</button>`;
    meldung.querySelector('[data-partner="kopieren"]').addEventListener("click", async (ev) => {
      const text = textFn();
      try {
        await navigator.clipboard.writeText(text);
        ev.target.textContent = T("Kopiert", "Copied");
      } catch (err) {
        ev.target.textContent = T("Bitte markieren und kopieren:", "Please select and copy:");
        let feld = meldung.querySelector("textarea");
        if (!feld) {
          feld = document.createElement("textarea");
          feld.readOnly = true;
          feld.rows = 8;
          feld.className = "partner-rohtext";
          meldung.appendChild(feld);
        }
        feld.value = text;
        feld.focus();
        feld.select();
      }
    });
  }

  // Verdeckt = nur die Domain bleibt lesbar; die Laenge des Namensteils verraet nichts.
  const verdeckt = (adresse) => "••••••" + (adresse.includes("@") ? adresse.slice(adresse.indexOf("@")) : "");

  function nichtAngemeldet(text) {
    seite.innerHTML =
      `<div class="partner-karte">
         <span class="kachel-label">${T("Nur für Partner", "Partners only")}</span>
         <h2 tabindex="-1">${T("Nicht angemeldet", "Not signed in")}</h2>
         <p>${text || T(
           "Diese Seite zeigt Partnern von JKHD, was bei uns zu ihnen hinterlegt ist. Melden Sie sich über den Partnerzugang an.",
           "This page shows JKHD partners what we hold about them. Sign in via partner access."
         )}</p>
         <a class="btn btn-primary" href="${T("partnerzugang.html#partner", "partner-access.html#partner")}">${T("Zum Partnerzugang", "To partner access")}</a>
       </div>`;
    const kopf = seite.querySelector("h2");
    if (kopf) kopf.focus();
  }

  function abgelaufen() {
    PartnerSitzung.vergiss();
    nichtAngemeldet(T("Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an.", "Your sign-in has expired. Please sign in again."));
  }

  // Die goldene Krone ueber jedem VIP-Kaestchen (Julians Wunsch); Inline-SVG,
  // Farbe kommt aus --gold.
  const KRONE = '<svg class="vip-krone" viewBox="0 0 32 24" aria-hidden="true" focusable="false">'
    + '<path d="M3 19 1.5 5.5 10 11.5 16 2.5 22 11.5 30.5 5.5 29 19Z"/>'
    + '<rect x="3" y="20" width="26" height="3" rx="1"/>'
    + '<circle cx="1.5" cy="5.5" r="1.5"/><circle cx="16" cy="2.5" r="1.6"/><circle cx="30.5" cy="5.5" r="1.5"/>'
    + '</svg>';

  // Ein Modul des VIP-Katalogs: freigeschaltet (mit Link), auf Anfrage
  // (auswaehlbar) oder bald.
  // Ohne VIP-Adresse (Ansicht „vip“ aus) gibt es weder den Hinweis auf sie noch
  // Haekchen zum Anfordern -- angefordert wird ja per Mail an genau diese Adresse.
  function modulHtml(m, frei, vip) {
    const lage = m.status === "bald" ? "bald" : (frei.has(m.id) ? "frei" : "anfrage");
    const kurz = T(m.kurz || "", m.kurz_en || m.kurz || "");
    const status = { frei: T("Freigeschaltet", "Unlocked"), bald: T("Bald", "Soon"), anfrage: T("Auf Anfrage", "On request") }[lage];
    const aktion = lage === "frei"
      ? (m.link
          ? `<a class="btn btn-ghost btn-sm" href="${esc(m.link)}" rel="noopener">${T("Öffnen", "Open")}</a>`
          : (vip ? `<span class="modul-hinweis">${ohneUmbruch(T("Zugang per E-Mail an die VIP-Adresse unten.", "Access by e-mail to the VIP address below."))}</span>` : ""))
      : (lage === "anfrage" && vip)
        ? `<label class="modul-wahl"><input type="checkbox" name="modul" value="${esc(m.id)}"> ${T("Auswählen", "Select")}</label>`
        : "";
    return `<div class="modul is-${lage}">
         <div class="modul-kopf">
           <span class="modul-name">${esc(m.name)}</span>
           ${m.neu ? `<span class="modul-neu">${T("Neu", "New")}</span>` : ""}
           <span class="modul-status">${status}</span>
         </div>
         ${kurz ? `<p>${esc(kurz)}</p>` : ""}
         ${aktion}
       </div>`;
  }

  // 1234567 -> "1,2 MB"
  const groesse = (b) => {
    const n = Number(b) || 0;
    const zahl = (x) => x.toLocaleString(IST_EN ? "en-GB" : "de-DE", { maximumFractionDigits: 1 });
    return n >= 1048576 ? zahl(n / 1048576) + " MB" : n >= 1024 ? zahl(n / 1024) + " KB" : n + " B";
  };

  function dateienHtml(dateien) {
    return `<section class="partner-karte partner-dateien" aria-labelledby="dateien-titel">
         <span class="kachel-label">${T("Für Sie hinterlegt", "Stored for you")}</span>
         <h2 id="dateien-titel">${T("Dateien", "Files")}</h2>
         <ul class="dateien">
           ${dateien.map((d) => `<li class="datei">
             <div class="datei-kopf">
               <span class="datei-typ">${esc(d.typ || "")}</span>
               <span class="datei-name">${esc(d.name)}</span>
             </div>
             ${d.text ? `<p>${esc(d.text)}</p>` : ""}
             <div class="datei-fuss">
               <span class="datei-info">${groesse(d.groesse)}${d.datum ? " · " + esc(d.datum) : ""}</span>
               <button type="button" class="btn btn-ghost btn-sm" data-datei="${esc(d.id)}">${T("Herunterladen", "Download")}</button>
             </div>
           </li>`).join("")}
         </ul>
         <div class="partner-meldung" data-dateien-meldung></div>
       </section>`;
  }

  // Eingebaute Browser von Apps (Instagram, Facebook, TikTok ...) laden keine Datei herunter,
  // die die Seite selbst bereitstellt (Blob) -- es passiert einfach nichts (gemeldet: Instagram
  // auf Android, 26.09.2026). Dann sagt die Seite das, statt still „Lädt …“ zu zeigen.
  // Name der App, "" fuer einen anderen eingebauten Browser (Android-WebView), sonst null.
  function appBrowser() {
    const ua = navigator.userAgent || "";
    const apps = [[/Instagram/i, "Instagram"], [/FBAN|FBAV|FB_IAB|FBIOS/, "Facebook"], [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"],
      [/Snapchat/i, "Snapchat"], [/LinkedInApp/i, "LinkedIn"], [/Pinterest/i, "Pinterest"], [/\bLine\//, "LINE"], [/MicroMessenger/i, "WeChat"]];
    for (const [muster, name] of apps) if (muster.test(ua)) return name;
    return /; wv\)/.test(ua) ? "" : null;
  }

  // Download: mit dem Anmeldezeichen holen, als Datei speichern. Der Name kommt
  // aus der Liste (nicht aus einem Kopf der Antwort -- den liest fetch quer
  // ueber Herkunftsgrenzen ohnehin nicht).
  async function herunterladen(knopf, datei, meldung) {
    if (VORSCHAU) {
      meldung.innerHTML = hinweis(T("Vorschau: Herunterladen kann nur der Partner selbst.", "Preview: only the partner can download."));
      return;
    }
    const app = appBrowser();
    if (app !== null) {
      meldung.innerHTML = hinweis(T(
        `Im ${app ? app + "-Browser" : "eingebauten Browser dieser App"} lassen sich keine Dateien herunterladen. Bitte öffnen Sie diese Seite in Chrome oder Safari – über das Menü oben rechts (⋮ oder …) „Im Browser öffnen“ – und melden Sie sich dort einmal neu an.`,
        `Files cannot be downloaded in the ${app ? app + " browser" : "built-in browser of this app"}. Please open this page in Chrome or Safari – via the menu at the top right (⋮ or …) “Open in browser” – and sign in there once more.`
      ), true);
      meldung.querySelector(".partner-hinweis").focus();
      return;
    }
    const token = PartnerSitzung.lies();
    const text = knopf.textContent;
    knopf.disabled = true;
    knopf.textContent = T("Lädt …", "Loading …");
    try {
      const r = await post("/datei", { token, id: datei.id });
      if (r.status === 401) {
        abgelaufen();
        return;
      }
      if (r.status === 404) {
        // Die Datei ist nicht mehr fuer ihn da (entfernt oder ausgeblendet): Liste neu holen statt „spaeter nochmal“.
        await laden();
        const m = seite.querySelector("[data-dateien-meldung]");
        const text = T("Diese Datei ist nicht mehr für Sie hinterlegt. Die Liste wurde aktualisiert.",
                       "This file is no longer available to you. The list has been updated.");
        if (m) m.innerHTML = hinweis(text, true);
        else seite.insertAdjacentHTML("afterbegin", hinweis(text, true));
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = datei.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      meldung.innerHTML = "";
    } catch (err) {
      meldung.innerHTML = hinweis(T("Die Datei ließ sich gerade nicht laden. Bitte später noch einmal versuchen.", "The file could not be loaded just now. Please try again later."), true);
    } finally {
      knopf.disabled = false;
      knopf.textContent = text;
    }
  }

  // ---- Passwort ----
  // Dieselben Regeln prueft der Server (JKHD-Partner-Server, api/index.php):
  // erst NFC, nie trimmen, Laenge in Codepunkten. Die Liste steht klein
  // geschrieben. Die Seite prueft nur vorab, massgeblich ist der Server.
  const PASSWORT_ZU_EINFACH = new Set((
    "passwort123 passwort1234 passwort12345 password123 password1234 password12345 1234567890 12345678910 " +
    "0123456789 0987654321 qwertz1234 qwertzuiop qwerty1234 qwertyuiop 1q2w3e4r5t asdfghjkl1 abcdefghij " +
    "jkhd123456 jkhdjkhd12 partner123 partner1234 willkommen1 willkommen123 hallo12345 geheim1234 sommer2026"
  ).split(" "));

  // "" = in Ordnung, sonst der Fehlercode, den auch der Server schicken wuerde.
  // gleich_adresse prueft der Server gegen den Anmeldeschluessel, die Seite
  // nur gegen die Adresse aus /daten.
  function passwortRegel(pw, email) {
    const n = pw.normalize("NFC");
    const zeichen = [...n];
    if (zeichen.length < 10) return "zu_kurz";
    if (zeichen.length > 128) return "zu_lang";
    if (/^\s*$/u.test(n) || zeichen.every((z) => z === zeichen[0]) || PASSWORT_ZU_EINFACH.has(n.toLowerCase())) return "zu_einfach";
    if (email && n.toLowerCase() === email.toLowerCase()) return "gleich_adresse";
    return "";
  }

  const PASSWORT_TEXT = {
    zu_kurz: T("Bitte mindestens 10 Zeichen.", "Please use at least 10 characters."),
    zu_lang: T("Höchstens 128 Zeichen.", "At most 128 characters."),
    zu_einfach: T("Dieses Passwort ist zu leicht zu erraten — bitte ein anderes.", "This password is too easy to guess — please choose another one."),
    gleich_adresse: T("Bitte nicht Ihre E-Mail-Adresse als Passwort.", "Please do not use your e-mail address as the password."),
    ungueltig: T("Dieses Passwort enthält Zeichen, die wir nicht verarbeiten können.", "This password contains characters we cannot process."),
  };

  // 429 der Passwort-Wege: welche Grenze voll ist, sagt der Koerper
  const PASSWORT_GRENZE = {
    konto: T("Zu viele falsche Versuche — bitte in einer Stunde erneut oder mit einem Code per E-Mail anmelden.", "Too many wrong attempts — please try again in an hour or sign in with a code by e-mail."),
    aenderung: T("Zu viele Änderungen in der letzten Stunde — bitte später erneut.", "Too many changes in the last hour — please try again later."),
    last: T("Der Server ist gerade ausgelastet — bitte gleich noch einmal.", "The server is busy right now — please try again in a moment."),
    netz: NETZ_VOLL(),
  };

  // 1790000000 -> "14:05"; "2026-09-25" -> "25.09.2026" (EN "25/09/2026").
  // Das Datum wird zerlegt statt geparst: new Date("2026-09-25") ist UTC und
  // waere westlich von Greenwich schon der Vortag.
  const uhrzeit = (sek) => new Date(sek * 1000).toLocaleTimeString(IST_EN ? "en-GB" : "de-DE", { hour: "2-digit", minute: "2-digit" });
  const tag = (iso) => {
    const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return t ? (IST_EN ? `${t[3]}/${t[2]}/${t[1]}` : `${t[3]}.${t[2]}.${t[1]}`) : "";
  };

  // Ein Passwortfeld ohne name. Der Fehlertext darunter ist von Anfang an per
  // aria-describedby verbunden und bleibt unsichtbar, solange er leer ist.
  const passwortFeld = (id, label, auto, regel) => `<div class="field">
       <label for="${id}">${label}</label>
       <input id="${id}" type="password" autocomplete="${auto}" autocapitalize="off" spellcheck="false" aria-describedby="${regel ? id + "-regel " : ""}${id}-fehler">
       ${regel ? `<p class="partner-hinweis" id="${id}-regel">${regel}</p>` : ""}
       <p class="partner-hinweis is-error feld-fehler" id="${id}-fehler" role="alert"></p>
     </div>`;

  // Laeuft ohne_altes_bis ab, zeichnet sich die Karte selbst neu.
  let passwortUhr = 0;

  // Zeichnet die Passwortkarte an die Stelle von `alt` -- immer als neues
  // Element mit neuem Formular: erst wenn das alte aus dem Dokument
  // verschwindet, bietet der Browser an, das Passwort zu speichern.
  // `meldung` (fertiges hinweis()-HTML) steht unter der Ueberschrift und
  // bekommt den Fokus. Drei Zustaende: A kein Passwort, frisch per Code
  // angemeldet (festlegen); B kein Passwort, Fenster zu (erst neu mit Code
  // anmelden); C Passwort gesetzt (aendern/entfernen, ausserhalb des
  // Fensters nur mit dem bisherigen).
  function passwortKarte(alt, stand, email, meldung) {
    clearTimeout(passwortUhr);
    const fokusDrin = alt.contains(document.activeElement);
    const bis = Number(stand.ohne_altes_bis) || 0;
    // Wie lange das Fenster ohne altes Passwort noch offen ist, sagt der Server
    // als Restzeit (ohne_altes_rest). Gemessen wird ab Empfang mit der Uhr
    // dieses Browsers, nie gegen dessen Datum: eine vorgehende Uhr schloesse das
    // Fenster sonst vorzeitig oder nie (Pruefung 25.09.2026). ohne_altes_bis ist
    // nur fuer „bis HH:MM Uhr“. Die Frist reist mit `stand` in jedes Neuzeichnen.
    if (stand.frist === undefined) {
      const rest = stand.ohne_altes_rest !== undefined
        ? Number(stand.ohne_altes_rest) || 0
        : Math.max(0, bis - Date.now() / 1000);   // Server ohne Restzeit (alte Fassung)
      stand = { ...stand, frist: rest > 0 ? Date.now() + rest * 1000 : 0 };
    }
    const frisch = stand.frist > Date.now();
    const gesetzt = stand.gesetzt === true;
    const seit = tag(typeof stand.seit === "string" ? stand.seit : "");

    let text;
    if (gesetzt) {
      text = (seit ? T(`Ihr Passwort ist festgelegt (seit ${seit}).`, `Your password is set (since ${seit}).`) : T("Ihr Passwort ist festgelegt.", "Your password is set."))
        + (frisch ? " " + T(`Bis ${uhrzeit(bis)} Uhr können Sie ohne das bisherige Passwort ein neues festlegen.`, `Until ${uhrzeit(bis)} you can set a new one without the previous password.`) : "");
    } else if (frisch) {
      text = T(
        `Sie melden sich zurzeit mit einem Code per E-Mail an. Mit einem Passwort geht es künftig ohne Code. Festlegen können Sie es bis ${uhrzeit(bis)} Uhr.`,
        `You currently sign in with a code by e-mail. With a password you will not need a code in future. You can set it until ${uhrzeit(bis)}.`
      );
    } else {
      text = T(
        "Sie melden sich mit einem Code per E-Mail an. Ein Passwort legen Sie direkt nach einer Anmeldung mit Code fest.",
        "You sign in with a code by e-mail. You set a password right after signing in with a code."
      );
    }

    const karte = document.createElement("section");
    karte.className = "partner-karte partner-passwort";
    karte.setAttribute("aria-labelledby", "passwort-titel");
    karte.innerHTML =
      `<span class="kachel-label">${T("Anmeldung", "Sign-in")}</span>
       <h2 id="passwort-titel" tabindex="-1">${T("Passwort", "Password")}</h2>
       ${meldung || ""}
       <p>${ohneUmbruch(text)}</p>` +
      (gesetzt || frisch
        ? `<form class="partner-form" method="post" novalidate>
             <div class="field">
               <label for="passwort-adresse">${T("Ihre Anmeldeadresse", "Your sign-in address")}</label>
               <input id="passwort-adresse" type="email" autocomplete="username" readonly value="${esc(email)}">
             </div>
             ${gesetzt && !frisch ? passwortFeld("passwort-alt", T("Bisheriges Passwort", "Current password"), "current-password", "") : ""}
             ${passwortFeld("passwort-neu", T("Neues Passwort", "New password"), "new-password",
               T("Mindestens 10 Zeichen — am einfachsten ein Satz aus vier Wörtern.", "At least 10 characters — easiest is a sentence of four words."))}
             <button type="button" class="partner-textknopf" data-passwort="anzeigen" aria-pressed="false">${T("Passwörter anzeigen", "Show passwords")}</button>
             <div class="partner-aktionen">
               <button type="submit" class="btn btn-primary">${gesetzt ? T("Passwort ändern", "Change password") : T("Passwort festlegen", "Set password")}</button>
               ${gesetzt ? `<button type="button" class="btn btn-ghost" data-passwort="entfernen">${T("Passwort entfernen", "Remove password")}</button>` : ""}
             </div>
             <div class="partner-meldung"></div>
           </form>`
        : `<div class="partner-aktionen">
             <button type="button" class="btn btn-ghost" data-passwort="code">${T("Abmelden und Code anfordern", "Sign out and request a code")}</button>
           </div>
           <div class="partner-meldung"></div>`);
    // Wie im Anmeldekasten: der submit-Zuhoerer haengt vor allem anderen
    const form = karte.querySelector("form");
    if (form) form.addEventListener("submit", (e) => { e.preventDefault(); festlegen(); });

    const knopf = (name) => karte.querySelector(`[data-passwort="${name}"]`);
    const ausgang = karte.querySelector(".partner-meldung");
    const bisher = karte.querySelector("#passwort-alt");
    const neu = karte.querySelector("#passwort-neu");
    const anzeigen = knopf("anzeigen");

    const zeigen = (ja) => {
      karte.querySelectorAll("#passwort-alt, #passwort-neu").forEach((f) => { f.type = ja ? "text" : "password"; });
      if (anzeigen) anzeigen.setAttribute("aria-pressed", String(ja));
    };
    if (anzeigen) anzeigen.addEventListener("click", () => zeigen(anzeigen.getAttribute("aria-pressed") !== "true"));

    function feldFehler(feld, fehlertext) {
      feld.setAttribute("aria-invalid", "true");
      // derselbe Text wie mit textContent, „E-Mail“ ohne Umbruch (ohneUmbruch oben)
      karte.querySelector(`#${feld.id}-fehler`).innerHTML = ohneUmbruch(esc(fehlertext));
      feld.focus();
    }
    // Vor jedem Versuch: alte Fehler weg, alle Felder wieder verdeckt (ein
    // Feld, das beim Senden Klartext zeigt, erkennen manche Passwortmanager nicht)
    function neuerVersuch() {
      karte.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));
      karte.querySelectorAll(".feld-fehler").forEach((p) => { p.textContent = ""; });
      ausgang.innerHTML = "";
      zeigen(false);
    }
    const bisherFehlt = () => {
      if (!bisher || bisher.value) return false;
      feldFehler(bisher, T("Bitte Ihr bisheriges Passwort eingeben.", "Please enter your current password."));
      return true;
    };
    // In der Vorschau der Partner-App bleiben alle Knoepfe ohne Wirkung -- nie ein fetch
    const vorschau = () => {
      ausgang.innerHTML = hinweis(T("Vorschau: Sein Passwort verwaltet nur der Partner selbst.", "Preview: only the partner manages their own password."));
    };

    function festlegen() {
      neuerVersuch();
      if (VORSCHAU) { vorschau(); return; }
      if (bisherFehlt()) return;
      const regel = passwortRegel(neu.value, email);
      if (regel) { feldFehler(neu, PASSWORT_TEXT[regel]); return; }
      const daten = { passwort: neu.value };
      if (bisher) daten.altes_passwort = bisher.value;
      senden("/passwort_setzen", daten, () => T(
        "Ihr Passwort ist festgelegt. Ab jetzt melden Sie sich mit E-Mail-Adresse und Passwort an; ein Code per E-Mail geht weiterhin. Andere Anmeldungen wurden beendet, eine Bestätigung ist per E-Mail unterwegs.",
        "Your password is set. From now on you sign in with your e-mail address and password; a code by e-mail still works. Other sign-ins have been ended, and a confirmation is on its way by e-mail."
      ));
    }

    // „Passwort entfernen“: erst die Rueckfrage in der Karte, dann senden
    const entfernen = knopf("entfernen");
    if (entfernen) {
      entfernen.addEventListener("click", () => {
        neuerVersuch();
        if (VORSCHAU) { vorschau(); return; }
        if (bisherFehlt()) return;
        ausgang.innerHTML =
          hinweis(T("Passwort wirklich entfernen? Danach melden Sie sich wieder mit einem Code an.", "Really remove your password? After that you sign in with a code again.")) +
          `<div class="partner-aktionen">
             <button type="button" class="btn btn-primary btn-sm" data-passwort="ja">${T("Entfernen", "Remove")}</button>
             <button type="button" class="btn btn-ghost btn-sm" data-passwort="nein">${T("Abbrechen", "Cancel")}</button>
           </div>`;
        knopf("nein").addEventListener("click", () => { ausgang.innerHTML = ""; entfernen.focus(); });
        knopf("ja").addEventListener("click", () => {
          neuerVersuch();
          if (bisherFehlt()) return;
          senden("/passwort_entfernen", bisher ? { altes_passwort: bisher.value } : {}, (d) => d.entfernt === false
            ? T("Es war kein Passwort mehr festgelegt. Sie melden sich mit einem Code per E-Mail an.", "No password was set any more. You sign in with a code by e-mail.")
            : T("Ihr Passwort ist entfernt. Sie melden sich jetzt wieder mit einem Code per E-Mail an. Eine Bestätigung ist per E-Mail unterwegs.",
                "Your password has been removed. You now sign in with a code by e-mail again. A confirmation is on its way by e-mail."));
        });
        ausgang.querySelector(".partner-hinweis").focus();
      });
    }

    // Zustand B: abmelden wie mit dem Knopf unten, dann zum Anmeldekasten --
    // dort steht der Merker schon, der Code fuehrt zurueck zu dieser Karte.
    const code = knopf("code");
    if (code) {
      code.addEventListener("click", async () => {
        if (VORSCHAU) { vorschau(); return; }
        await abmelden();
        window.location.href = T("partnerzugang.html#partner-passwort", "partner-access.html#partner-passwort");
      });
    }

    // Senden. Erfolg zeichnet die Karte neu; bei einem Fehler bleibt das
    // Formular samt Inhalt stehen. 403 (Fenster zu) und 409 (anderswo
    // geaendert): der Stand auf dem Server ist ein anderer -- neu laden.
    // Solange eine Anfrage laeuft, zeichnet die Uhr nicht neu: die Antwort
    // ginge sonst verloren, auch ein Erfolg in der letzten Sekunde.
    let unterwegs = false;
    async function senden(pfad, daten, erfolg) {
      ausgang.innerHTML = hinweis(T("Einen Moment …", "One moment …"));
      const knoepfe = [...form.querySelectorAll("button")];
      knoepfe.forEach((b) => { b.disabled = true; });
      unterwegs = true;
      const freigeben = () => {
        unterwegs = false;
        knoepfe.forEach((b) => { b.disabled = false; });
        ausgang.innerHTML = "";
      };
      const fehlschlag = (fehlertext) => {
        freigeben();
        ausgang.innerHTML = hinweis(fehlertext, true);
        ausgang.querySelector(".partner-hinweis").focus();
      };
      try {
        const r = await post(pfad, { token: PartnerSitzung.lies(), ...daten });
        if (!karte.isConnected) return;
        if (r.status === 401) { abgelaufen(); return; }
        const d = await antwortKoerper(r);
        if (!karte.isConnected) return;
        if (r.ok) {
          if (d.passwort && typeof d.passwort === "object") passwortKarte(karte, d.passwort, email, hinweis(erfolg(d)));
          else await passwortNeuLaden(erfolg(d));
          return;
        }
        // Nur eigene Texte: ein unbekannter Code faellt auf den allgemeinen zurueck
        const eigen = (tabelle, schluessel) => (Object.prototype.hasOwnProperty.call(tabelle, schluessel) ? tabelle[schluessel] : "");
        if (r.status === 400) {
          freigeben();
          feldFehler(neu, eigen(PASSWORT_TEXT, d.fehler) || PASSWORT_TEXT.ungueltig);
          return;
        }
        if (r.status === 403 && d.fehler === "altes_passwort_falsch" && bisher) {
          freigeben();
          feldFehler(bisher, T("Das bisherige Passwort stimmt nicht.", "The current password is not correct."));
          return;
        }
        if (r.status === 403 || r.status === 409) {
          await passwortNeuLaden(r.status === 409
            ? T("Ihr Passwort wurde inzwischen an anderer Stelle geändert. Die Karte zeigt jetzt den aktuellen Stand.",
                "Your password was changed elsewhere in the meantime. The card now shows the current state.")
            : T("Die Zeit nach der Anmeldung mit Code ist abgelaufen. Die Karte zeigt jetzt, wie es weitergeht.",
                "The time after signing in with a code has run out. The card now shows how to continue."));
          return;
        }
        if (r.status === 429 && eigen(PASSWORT_GRENZE, d.grenze)) { fehlschlag(eigen(PASSWORT_GRENZE, d.grenze)); return; }
        throw new Error(String(r.status));
      } catch (err) {
        if (karte.isConnected) fehlschlag(T("Das hat gerade nicht geklappt. Bitte später erneut versuchen.", "That did not work just now. Please try again later."));
      }
    }

    alt.replaceWith(karte);
    if (meldung) karte.querySelector(".partner-hinweis").focus();
    else if (fokusDrin) karte.querySelector("h2").focus();
    if (frisch) {
      // Laeuft gerade eine Anfrage, fragt die Uhr eine Sekunde spaeter nach;
      // zeichnet deren Antwort die Karte neu, raeumt das die Uhr mit ab.
      const ablauf = () => {
        if (!karte.isConnected) return;
        if (unterwegs) passwortUhr = setTimeout(ablauf, 1000);
        else passwortKarte(karte, stand, email, "");
      };
      // Gekappt, weil setTimeout mit 32 Bit rechnet: eine unsinnig lange
      // Restzeit liefe sonst sofort ab und zeichnete die Karte endlos neu.
      passwortUhr = setTimeout(ablauf, Math.min(stand.frist - Date.now() + 1000, 2147483647));
    }
  }

  // Nach 403/409 oder einer unerwarteten Erfolgsantwort: alles neu holen wie
  // nach einer entfernten Datei, dann den Hinweis in die neue Karte.
  async function passwortNeuLaden(text) {
    await laden();
    const m = seite.querySelector(".partner-passwort .partner-meldung");
    if (!m) return;
    m.innerHTML = hinweis(text);
    m.firstElementChild.focus();
  }

  function zeige(daten) {
    const ansicht = daten.ansicht && typeof daten.ansicht === "object" ? daten.ansicht : {};
    const gruss = typeof ansicht.begruessung === "string" ? ansicht.begruessung.trim() : "";
    const felder = ansicht.daten === false ? [] : (Array.isArray(daten.felder) ? daten.felder : []);
    const vip = ansicht.vip === false ? "" : (typeof daten.vip === "string" ? daten.vip : "");
    const module = ansicht.module === false ? [] : (Array.isArray(daten.module) ? daten.module : []).filter((m) => m && typeof m.id === "string" && typeof m.name === "string");
    const dateien = ansicht.dateien === false ? [] : (Array.isArray(daten.dateien) ? daten.dateien : []).filter((d) => d && typeof d.id === "string" && typeof d.name === "string");
    const frei = new Set(Array.isArray(daten.freigaben) ? daten.freigaben : []);
    const waehlbar = vip !== "" && module.some((m) => !frei.has(m.id) && m.status !== "bald");
    // Ist alles ausgeblendet und nichts hinterlegt, sieht der Partner trotzdem eine Karte statt einer leeren Seite.
    const leer = !gruss && ansicht.daten === false && !dateien.length && !module.length && !vip;
    // Die Passwortkarte: hier nur ihr Platz, passwortKarte() zeichnet sie
    // gleich darauf hinein. Normal nach Begruessung und Daten, sonst ganz oben.
    const passwort = daten.passwort && typeof daten.passwort === "object" ? daten.passwort : null;
    const passwortPlatz = passwort ? `<section class="partner-karte partner-passwort"></section>` : "";
    seite.innerHTML =
      (passwortOben ? passwortPlatz : "") +
      (leer ? `<div class="partner-karte">
         <span class="kachel-label">${T("Angemeldet", "Signed in")}</span>
         ${daten.name ? `<h2>${esc(daten.name)}</h2>` : ""}
         <p>${T("Zurzeit ist hier nichts für Sie hinterlegt. Sobald etwas bereitliegt, erscheint es auf dieser Seite.",
                "Nothing is stored for you here at the moment. As soon as something is ready, it will appear on this page.")}</p>
       </div>` : "") +
      (gruss ? `<div class="partner-karte partner-gruss">
         <span class="kachel-label">${T("Willkommen", "Welcome")}</span>
         <p>${esc(gruss)}</p>
       </div>` : "") +
      (ansicht.daten === false ? "" : `<div class="partner-karte partner-daten">
         <span class="kachel-label">${T("Ihre Daten bei JKHD", "Your data at JKHD")}</span>
         <h2>${esc(daten.name || "")}</h2>
         <dl>${felder.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.wert)}</dd>`).join("")}</dl>
       </div>`) +
      (passwortOben ? "" : passwortPlatz) +
      (dateien.length ? dateienHtml(dateien) : "") +
      (module.length ? `<section class="partner-karte vip-bereich" aria-labelledby="vip-bereich-titel">
         ${KRONE}
         <span class="kachel-label">VIP</span>
         <h2 id="vip-bereich-titel">${T("Zugänge", "Access")}</h2>
         <p>${ohneUmbruch(waehlbar ? T(
           "Was für Sie freigeschaltet ist — und was Sie anfordern können. Auswählen und „Auswahl anfordern\“: Ihr E-Mail-Programm öffnet sich mit dem fertigen Text.",
           "What is unlocked for you — and what you can request. Select and press \"Request selection\": your e-mail program opens with the finished text."
         ) : T("Was für Sie freigeschaltet ist.", "What is unlocked for you."))}</p>
         <form class="module" novalidate>
           ${module.map((m) => modulHtml(m, frei, vip)).join("")}
           ${waehlbar ? `<div class="partner-aktionen">
             <button type="submit" class="btn btn-primary" data-partner="anfordern" disabled>${T("Auswahl anfordern", "Request selection")}</button>
             <span class="partner-hinweis modul-zaehler" aria-live="polite"></span>
           </div>
           <div class="partner-meldung"></div>` : ""}
         </form>
       </section>` : "") +
      (vip ? `<section class="vip" aria-labelledby="vip-titel">
         ${KRONE}
         <span class="vip-label" id="vip-titel">${T("VIP-E-Mail-Adresse", "VIP e-mail address")}</span>
         <p>${T(
           "Nur für Partner — bitte nicht weitergeben. Nachrichten von Unbekannten werden dort nicht beantwortet.",
           "Partners only — please do not pass it on. Messages from unknown senders are not answered there."
         )}</p>
         <div class="vip-adresse">
           <span class="vip-wert is-verdeckt" data-vip>${esc(verdeckt(vip))}</span>
           <button type="button" class="btn btn-ghost btn-sm" data-partner="aufdecken">${T("Aufdecken", "Reveal")}</button>
         </div>
       </section>` : "") +
      `<div class="partner-aktionen">
         <button type="button" class="btn btn-ghost" data-partner="abmelden">${T("Abmelden", "Sign out")}</button>
       </div>`;

    // Auswahl anfordern: Haekchen zaehlen, dann mailto an die VIP-Adresse
    const form = seite.querySelector("form.module");
    const anfordern = seite.querySelector('[data-partner="anfordern"]');
    if (form && anfordern) {
      const zaehler = form.querySelector(".modul-zaehler");
      const gewaehlt = () => [...form.querySelectorAll('input[name="modul"]:checked')].map((i) => i.value);
      form.addEventListener("change", () => {
        const k = gewaehlt().length;
        anfordern.disabled = k === 0;
        zaehler.textContent = k ? T(`${k} ausgewählt`, `${k} selected`) : "";
      });
      const bauen = () => {
        const namen = module.filter((m) => gewaehlt().includes(m.id)).map((m) => "- " + m.name);
        return T("Guten Tag,\n\nich möchte Zugang zu folgenden Modulen anfordern:\n\n", "Hello,\n\nI would like to request access to the following modules:\n\n")
          + namen.join("\n") + "\n\n" + T("Viele Grüße\n", "Kind regards\n") + (daten.name || "") + "\n";
      };
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!gewaehlt().length) return;
        const betreff = T("Zugang anfordern", "Access request") + " — " + (daten.name || "");
        kopierHinweis(form.querySelector(".partner-meldung"), bauen, vip);
        anfordern.disabled = true;
        setTimeout(() => { anfordern.disabled = gewaehlt().length === 0; }, 2000);
        window.location.href = mailto(vip, betreff, bauen());
      });
    }

    const dateiMeldung = seite.querySelector("[data-dateien-meldung]");
    seite.querySelectorAll("[data-datei]").forEach((k) => {
      const datei = dateien.find((d) => d.id === k.dataset.datei);
      if (datei) k.addEventListener("click", () => herunterladen(k, datei, dateiMeldung));
    });

    const wert = seite.querySelector("[data-vip]");
    const knopf = seite.querySelector('[data-partner="aufdecken"]');
    if (wert && knopf) {
      let offen = false;
      knopf.addEventListener("click", () => {
        offen = !offen;
        wert.classList.toggle("is-verdeckt", !offen);
        wert.innerHTML = offen ? `<a href="mailto:${esc(vip)}">${esc(vip)}</a>` : esc(verdeckt(vip));
        knopf.textContent = offen ? T("Verdecken", "Hide") : T("Aufdecken", "Reveal");   // Beschriftung wechselt, daher kein aria-pressed
      });
    }
    seite.querySelector('[data-partner="abmelden"]').addEventListener("click", abmelden);

    if (passwort) passwortKarte(seite.querySelector(".partner-passwort"), passwort, typeof daten.email === "string" ? daten.email : "", "");
    // Einmal nach „Passwort vergessen?“: Fokus auf die Karte, dann den Anker
    // weg -- neu geladen zeigt die Seite wieder die gewohnte Reihenfolge.
    if (window.location.hash === "#neues-passwort") {
      const kopf = seite.querySelector("#passwort-titel");
      if (kopf) kopf.focus();
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  async function abmelden() {
    if (VORSCHAU) return;   // in der Vorschau gibt es keine Sitzung
    const token = PartnerSitzung.lies();
    PartnerSitzung.vergiss();
    if (api && token) {
      try { await post("/abmelden", { token }); } catch (e) { /* lokal ist es weg, das zaehlt */ }
    }
    nichtAngemeldet(T("Sie sind abgemeldet.", "You are signed out."));
  }

  async function laden() {
    const token = PartnerSitzung.lies();
    if (!api || !token) { nichtAngemeldet(); return; }
    seite.innerHTML = hinweis(T("Wird geladen …", "Loading …"));
    try {
      const r = await post("/daten", { token });
      if (r.status === 401) {
        abgelaufen();
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      zeige(await r.json());
    } catch (err) {
      seite.innerHTML =
        hinweis(T(
          "Das hat gerade nicht geklappt. Bitte die Seite neu laden oder später erneut versuchen.",
          "That did not work just now. Please reload the page or try again later."
        ), true) +
        `<div class="partner-aktionen">
           <button type="button" class="btn btn-ghost" data-partner="abmelden">${T("Neu anmelden", "Sign in again")}</button>
         </div>`;
      seite.querySelector('[data-partner="abmelden"]').addEventListener("click", abmelden);
    }
  }

  if (VORSCHAU) {
    // Nur Daten aus dem eigenen Fenster (der Partner-App) -- nie von einer fremden Herkunft.
    seite.innerHTML = hinweis(T("Vorschau wird geladen …", "Loading preview …"));
    window.addEventListener("message", (ev) => {
      if (ev.origin !== window.location.origin || !ev.data || ev.data.typ !== "jkhd-vorschau") return;
      zeige(ev.data.daten || {});
    });
    if (window.parent !== window) window.parent.postMessage({ typ: "jkhd-vorschau-bereit" }, window.location.origin);
    return;
  }
  laden();
  // Aus dem Zurueck-Cache: die Sitzung neu pruefen, die Adresse ist dann wieder verdeckt
  window.addEventListener("pageshow", (e) => { if (e.persisted) laden(); });
})();
