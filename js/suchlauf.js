// ---------- Suchlauf: die Fehlerseite sucht wirklich ----------
// 404.html sagt "Unser System hat gesucht". Hier sucht es: die aufgerufene Adresse wird mit den
// Seiten verglichen, die es gibt -- mit ihren Dateinamen in beiden Sprachen, mit alten Adressen
// und mit den Woertern ihrer Titel. Das Zeichen misst dabei: jeder Vergleich ist ein Teilstrich
// auf der Messlinie, die drei Balken stehen auf den drei besten Werten, der mittlere auf dem
// besten. Was nahe genug liegt, wird darunter als Blatt angeboten.
// Nichts ist gespielt: die Werte kommen aus dem Vergleich, die Titel aus dem Register
// (assets/register.*.json, aus den Seiten erzeugt), die Adresse ist die des Besuchers.
// Es wird nie weitergeleitet, auch nicht bei voller Uebereinstimmung -- eine Fehlerseite, die
// von selbst umzieht, verwirrt Besucher und Suchmaschinen.
// Laeuft nur hier, holt nur das Register vom eigenen Server, speichert nichts. Fehlt das
// Register oder ein Baustein des Browsers, bleibt die Seite, wie sie ohne Skript ist.
(function () {
  "use strict";

  var halter = document.querySelector(".suchlauf");
  if (!halter) return;
  var wurzel = document.documentElement;
  // Die Seite haelt dem Geraet vom ersten Bild an seinen Platz frei. Kann hier nicht gesucht
  // werden, gibt sie ihn zurueck (suchlauf-aus; dasselbe tut 404.html, wenn diese Datei nicht laedt).
  if (!window.fetch || !window.requestAnimationFrame || !"".normalize) {
    wurzel.classList.add("suchlauf-aus");
    return;
  }

  // die Sprache hat das Vorab-Skript der Seite schon bestimmt (nur nach der Adresse: unter /en/ englisch)
  var EN = wurzel.classList.contains("suchlauf-en");
  var RUHIG = !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var spalte = document.querySelector(".hero-404 .hero-inner");
  var knoepfe = spalte ? spalte.querySelector(".hero-actions") : null;

  // Englisch tragen die englischen Zeilen den Ton (css/suchlauf.css); die deutschen Zeilen
  // blendet das Stylesheet dort aus. Dann steht auch im Dokument, was man sieht, in der Folge, in
  // der man es sieht -- so liest es ein Vorleseprogramm, so geht die Tab-Taste: der englische
  // Knopf zuerst und als der gefuellte (die beiden tauschen ihre Klassen, nicht ihr Aussehen im
  // Stylesheet). Der erste englische Satz steht als Titel da und ist dann auch die Ueberschrift
  // der Seite: die deutsche ist ausgeblendet, ohne sie haette die Seite keine.
  if (EN && knoepfe) {
    var knopfEn = knoepfe.querySelector('a[hreflang="en"]'), knopfDe = knoepfe.firstElementChild;
    if (knopfEn && knopfDe && knopfEn !== knopfDe) {
      knoepfe.insertBefore(knopfEn, knopfDe);
      if (knopfDe.classList.contains("btn-primary") && knopfEn.classList.contains("btn-ghost")) {
        knopfDe.classList.remove("btn-primary");
        knopfDe.classList.add("btn-ghost");
        knopfEn.classList.remove("btn-ghost");
        knopfEn.classList.add("btn-primary");
      }
    }
    var titelsatz = spalte.querySelector(".hero-sub[lang=\"en\"] .titelsatz");
    if (titelsatz) {
      titelsatz.setAttribute("role", "heading");
      titelsatz.setAttribute("aria-level", "1");
    }
  }

  // Auf einer Seite, die es nicht gibt, ist kein Menuepunkt "die aktuelle Seite". js/main.js
  // vergleicht die Menueziele mit der aufgerufenen Adresse und markiert unter /en/pruefung.html
  // den Punkt der deutschen Seite.
  [].forEach.call(document.querySelectorAll(".site-nav a[aria-current]"), function (a) {
    a.removeAttribute("aria-current");
  });

  // Die Knoepfe und das Kleingedruckte am Fuss erscheinen erst, wenn die Suche entschieden ist:
  // einmal und an ihrem endgueltigen Platz, statt unter dem Geraet zu stehen und dann vom
  // Ergebnis weggeschoben zu werden. Das Stylesheet haelt sie von sich aus eine Sekunde zurueck
  // (das gilt auch, wenn dieses Skript ausfaellt). Stehen sie noch nicht da, uebernimmt das
  // Skript: es haelt sie (suchlauf-haelt) und gibt sie frei (suchlauf-frei) -- spaetestens
  // anderthalb Sekunden nach seinem Start, denn der Weg zur Startseite soll nie lange fehlen.
  var haelt = !!knoepfe && getComputedStyle(knoepfe).visibility === "hidden";
  var frist = null;
  function freigeben() {
    clearTimeout(frist);
    if (!haelt) return;
    haelt = false;
    wurzel.classList.add("suchlauf-frei");
  }
  if (haelt) {
    wurzel.classList.add("suchlauf-haelt");
    frist = setTimeout(freigeben, 1500);
  }
  // Was sichtbare Knoepfe verschiebt, wartet, solange der Zeiger auf einem von ihnen steht:
  // sonst traefe der Klick, der dem Knopf galt, das Blatt, das eben an seine Stelle gerueckt ist.
  function inRuhe(tun) {
    var knopf = !haelt && knoepfe ? knoepfe.querySelector("a:hover") : null;
    if (!knopf) { tun(); return; }
    knopf.addEventListener("pointerleave", function weiter() {
      knopf.removeEventListener("pointerleave", weiter);
      inRuhe(tun);
    });
  }

  // ---------- Vergleich ----------

  var SCHWELLE = 0.6;   // ab diesem Wert gilt eine Seite als nah genug, um sie anzubieten

  // Dateinamen der Sprachpaare, deutsch zu englisch. Seiten, die in beiden Sprachen gleich
  // heissen, brauchen keinen Eintrag. Wer eine Seite umbenennt oder ein Paar anlegt, zieht
  // diese Liste mit; ein fehlender Eintrag kostet nur einen Vergleich.
  var PAARE = {
    "was-wir-machen": "what-we-do", "pruefung": "testing", "sicherheit": "security",
    "mathematik": "mathematics", "mathematik-grundlagen": "mathematics-basics",
    "unternehmen": "company", "zertifikate": "certificates",
    "partnerzugang": "partner-access", "kontakt": "contact", "impressum": "imprint",
    "datenschutz": "privacy"
  };
  // Alte Adressen, die heute nur noch weiterleiten, mit dem deutschen Namen ihres Ziels
  var FRUEHER = {
    "ansatz": "system", "projekte": "system", "technologie": "system",
    "leistungen": "was-wir-machen", "ueber": "unternehmen"
  };

  // Klein, ohne Akzente, Umlaute wie ihre Umschrift: mit Umlaut, mit "ue" und mit blossem "u"
  // geschrieben ist es derselbe Name. Weiche Trennstellen aus den Titeln fallen weg.
  function glatt(s) {
    return String(s).toLowerCase().replace(/\u00ad/g, "").replace(/\u00df/g, "ss")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/([aou])e/g, "$1");
  }
  function woerter(s) { return glatt(s).split(/[^a-z0-9]+/).filter(Boolean); }
  function kern(s) { return woerter(s).join("").slice(0, 48); }

  // Editierabstand nach Damerau und Levenshtein: Einfuegen, Loeschen, Ersetzen und das
  // Vertauschen zweier Nachbarn kosten je einen Schritt ("simulatoin" ist einen Schritt entfernt).
  function abstand(a, b) {
    var n = a.length, m = b.length, i, j, k, w, davor = null, vor = [], jetzt;
    if (!n) return m;
    if (!m) return n;
    for (j = 0; j <= m; j++) vor[j] = j;
    for (i = 1; i <= n; i++) {
      jetzt = [i];
      for (j = 1; j <= m; j++) {
        k = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        w = Math.min(vor[j] + 1, jetzt[j - 1] + 1, vor[j - 1] + k);
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          w = Math.min(w, davor[j - 2] + 1);
        }
        jetzt[j] = w;
      }
      davor = vor;
      vor = jetzt;
    }
    return vor[m];
  }
  // 1 = gleich, 0 = nichts gemeinsam
  function naehe(a, b) {
    var l = Math.max(a.length, b.length);
    return l ? 1 - abstand(a, b) / l : 0;
  }
  // Ein Name: Naehe nach Editierabstand. Unter fuenf Zeichen macht ein einziger Buchstabe ein
  // anderes Wort ("user" ist nicht "ueber"): dort reicht Naehe allein nie bis zur Schwelle.
  // Dazu zwei Faelle, in denen die fehlenden Zeichen wenig sagen: das eine beginnt mit dem anderen
  // ("mathe" und "mathematik", "pruefungen" und "pruefung"; ein abweichendes Schlusszeichen darf
  // sein), oder es endet mit ihm ("zugang" und "partnerzugang").
  function namensnaehe(frage, name) {
    var w = naehe(frage, name);
    var kurz = frage.length <= name.length ? frage : name;
    var lang = kurz === frage ? name : frage;
    var gleich = 0;
    if (kurz.length < 5 && w < 1) w = Math.min(w, 0.5);
    while (gleich < kurz.length && kurz.charCodeAt(gleich) === lang.charCodeAt(gleich)) gleich++;
    if ((gleich === kurz.length && gleich >= 3) || (gleich === kurz.length - 1 && gleich >= 4)) {
      w = Math.max(w, 0.6 + 0.4 * gleich / lang.length);
    } else if (kurz.length >= 5 && lang.length > kurz.length && lang.lastIndexOf(kurz) === lang.length - kurz.length) {
      w = Math.max(w, 0.5 + 0.4 * kurz.length / lang.length);
    }
    return w;
  }
  // Ein Titel, auf zwei Wegen. Wort fuer Wort: jedes Wort der Adresse sucht sein naechstes Wort
  // im Titel (ab fuenf Zeichen darf ein Tippfehler sein, kurze Woerter muessen genau stimmen --
  // "gold" ist nicht "Geld"); ein Wort, das in mehreren Titeln steht, sagt weniger darueber,
  // welche Seite gemeint war, und zaehlt entsprechend weniger. Wie viel die Woerter zusammen
  // gelten, haengt daran, wie viele Buchstaben sie decken: ein Artikel oder ein Fuerwort steht
  // in jedem Satz und ist kein Hinweis auf eine Seite -- erst acht gedeckte Buchstaben zaehlen
  // voll, ein einzelnes Wort unter sechs reicht nie bis zur Schwelle. Und im Ganzen: die Adresse
  // gegen die Zeile ueber dem Titel und gegen den Titel, jeweils zusammengeschrieben. Ein Titel
  // erreicht hoechstens 0,9 -- der Name einer Seite wiegt mehr als ihre Ueberschrift.
  function titelnaehe(frage, titel, haeufigkeit) {
    var summe = 0, gedeckt = 0, ganz = 0;
    frage.woerter.forEach(function (f) {
      var beste = 0;
      titel.woerter.forEach(function (t) {
        var w = f === t ? 1 : (f.length > 4 && t.length > 4 ? naehe(f, t) : 0);
        if (w >= 0.8) beste = Math.max(beste, w / Math.sqrt(haeufigkeit[t] || 1));
      });
      if (beste) gedeckt += f.length;
      summe += beste;
    });
    if (frage.ganz) titel.ganz.forEach(function (t) { ganz = Math.max(ganz, naehe(frage.ganz, t)); });
    return 0.9 * Math.max(frage.woerter.length ? summe / frage.woerter.length * Math.min(1, gedeckt / 8) : 0, ganz);
  }

  // Die Adresse, wie sie getippt wurde: lesbar statt mit Prozentzeichen, ohne unsichtbare
  // Steuerzeichen (sie koennten die Zeile umdrehen oder verstecken).
  function adresseLesen() {
    var pfad = location.pathname;
    try { pfad = decodeURIComponent(pfad); } catch (e) { /* kaputte Kodierung: so zeigen, wie sie kam */ }
    return pfad.replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "");
  }
  // Gezeigt werden hoechstens n Zeichen: Anfang und Ende bleiben stehen -- am Ende steht der
  // Name, um den es geht --, die Mitte ersetzt ein Auslassungszeichen. Verglichen wird die ganze
  // Adresse. z ist die Adresse Zeichen fuer Zeichen, damit kein Zeichenpaar zerrissen wird.
  function kuerzen(z, n) {
    var vorn = Math.round(n * 0.375);
    return z.length > n ? z.slice(0, vorn).join("") + "\u2026" + z.slice(vorn + 1 - n).join("") : z.join("");
  }

  // Wonach gesucht wird: die Abschnitte der Adresse ohne den Sprachordner, ohne Endung und ohne
  // die Verzeichnisdatei. Der letzte Abschnitt zaehlt voll, die davor etwas weniger.
  function frageLesen(pfad) {
    var teile = pfad.split("/").filter(Boolean);
    if (teile.length > 1 && /^en$/i.test(teile[0])) teile.shift();
    teile = teile.map(function (t) { return t.replace(/\.[a-z0-9]{2,5}$/i, ""); });
    if (teile.length > 1 && /^index$/i.test(teile[teile.length - 1])) teile.pop();
    teile = teile.slice(-3);
    return {
      namen: teile.map(function (t, i) { return { kern: kern(t), gewicht: i === teile.length - 1 ? 1 : 0.9 }; })
        .filter(function (t) { return t.kern; }),
      woerter: woerter(teile.join(" ")).slice(0, 12),
      ganz: teile.length ? kern(teile[teile.length - 1]) : ""
    };
  }

  // Aus dem Register werden Seiten und Proben: je Seite ihr Name, der Name ihres Zwillings in
  // der anderen Sprache, ihre alten Adressen und ihr Titel (Zeile ueber dem Titel und Titel).
  // Der Name des Zwillings zaehlt neun Zehntel: wer "security" tippt, meint die Seite Sicherheit;
  // eine zufaellige Aehnlichkeit ueber die Sprachgrenze ("leistung" und "testing") soll nicht reichen.
  // Gelesen wird jede Liste des Registers, deren Eintraege Datei und Titel haben: zuerst
  // "seiten" (die Folge der Hauptnavigation), danach jede weitere -- auch Seiten abseits der
  // Navigation gibt es, und "kein Treffer" soll nur heissen, was stimmt. Jede Datei zaehlt einmal.
  function vorbereiten(daten) {
    var seiten = [], proben = [], haeufigkeit = {}, bekannt = {};
    var englisch = {}, listen = [];
    Object.keys(PAARE).forEach(function (de) { englisch[PAARE[de]] = de; });
    if (daten && typeof daten === "object") {
      if (Array.isArray(daten.seiten)) listen.push(daten.seiten);
      Object.keys(daten).forEach(function (k) {
        if (k !== "seiten" && Array.isArray(daten[k])) listen.push(daten[k]);
      });
    }
    listen.forEach(function (liste) {
      liste.forEach(function (s) {
        // nur Seiten der eigenen Website, als Pfad ab der Wurzel
        if (!s || typeof s.datei !== "string" || typeof s.h1 !== "string" || !s.h1) return;
        if (!/^(en\/)?[a-z0-9][a-z0-9-]*\.html$/.test(s.datei) || bekannt[s.datei]) return;
        bekannt[s.datei] = 1;
        var en = /^en\//.test(s.datei);
        var name = s.datei.replace(/^en\//, "").replace(/\.html$/, "");
        var deutsch = en ? (englisch[name] || name) : name;
        var zwilling = en ? (englisch[name] || "") : (PAARE[name] || "");
        var kicker = typeof s.kicker === "string" ? s.kicker : "";
        var seite = { datei: s.datei, en: en, kicker: kicker, h1: s.h1, name: typeof s.name === "string" ? s.name : "", wert: 0, strich: null };
        var titel = { woerter: woerter(kicker + " " + s.h1), ganz: [kern(kicker), kern(s.h1)].filter(Boolean) };
        var gesehen = {};
        titel.woerter.forEach(function (t) {
          if (!gesehen[t]) { gesehen[t] = 1; haeufigkeit[t] = (haeufigkeit[t] || 0) + 1; }
        });
        var nr = seiten.push(seite) - 1;
        proben.push({ seite: nr, name: kern(name) });
        if (zwilling) proben.push({ seite: nr, name: kern(zwilling), gewicht: 0.9 });
        Object.keys(FRUEHER).forEach(function (alt) {
          if (FRUEHER[alt] === deutsch) proben.push({ seite: nr, name: kern(alt) });
        });
        proben.push({ seite: nr, titel: titel });
      });
    });
    return { seiten: seiten, proben: proben, haeufigkeit: haeufigkeit };
  }

  // Eine Probe messen: die Adresse gegen einen Namen oder gegen einen Titel
  function messen(frage, probe, haeufigkeit) {
    var w = 0;
    if (probe.titel) return titelnaehe(frage, probe.titel, haeufigkeit);
    frage.namen.forEach(function (f) { w = Math.max(w, f.gewicht * namensnaehe(f.kern, probe.name)); });
    return w * (probe.gewicht || 1);
  }

  // ---------- Ende Vergleich ----------

  function neu(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text != null) e.textContent = text;
    return e;
  }
  // ungerade Zahl von Bildpunkten: steht mittig auf der 1 px starken Messlinie, ohne halbe Punkte
  function ungerade(w, halb) { return 1 + 2 * Math.round(Math.max(0, Math.min(1, w)) * halb); }

  // Volle Hoehe eines Balkens, eines Teilstrichs und des Teilstrichs eines Treffers. Das Stylesheet
  // bestimmt sie je nach Schirm (auf dem Handy kleiner); hier stehen nur die Werte, falls es fehlt.
  var BALKEN = 85, STRICH = 41, STRICH_NAH = 41;
  function masseLesen() {
    var stil = getComputedStyle(geraet);
    function lies(name, sonst) {
      var v = parseFloat(stil.getPropertyValue(name));
      return v > 2 ? Math.round(v) : sonst;
    }
    BALKEN = lies("--balken", 85);
    STRICH = lies("--strich", 41);
    STRICH_NAH = lies("--strich-nah", STRICH);
  }

  // Das Geraet steht sofort: die Adresse des Besuchers, darunter die Messlinie mit dem Zeichen,
  // dessen Balken noch flach auf der Linie liegen. Die Adresse ist fremde Eingabe: sie steht nur
  // als Text in dieser einen Zeile -- nie als Markup, nie in einem Attribut, einem Linkziel oder
  // einer Anfrage.
  var pfad = adresseLesen();
  var frage = frageLesen(pfad);
  var glieder = Array.from(pfad);
  var zeile = neu("p", "suchlauf-adresse", kuerzen(glieder, 64));
  zeile.setAttribute("translate", "no");
  zeile.lang = "";   // keine Sprache: kein Trennen, kein Vorlesen mit deutscher Aussprache
  var geraet = neu("div", "suchlauf-geraet");
  geraet.setAttribute("aria-hidden", "true");
  var spuren = [neu("span", "suchlauf-spur suchlauf-spur-links"), neu("span", "suchlauf-spur suchlauf-spur-rechts")];
  var zeichen = neu("span", "suchlauf-zeichen");
  var balken = [neu("span", "ist-flach"), neu("span", "ist-flach"), neu("span", "ist-flach")];
  balken.forEach(function (b) { zeichen.appendChild(b); });
  geraet.appendChild(spuren[0]);
  geraet.appendChild(zeichen);
  geraet.appendChild(spuren[1]);
  // die Meldung fuer Vorleseprogramme steht schon leer da, damit ihr spaeterer Text angesagt wird
  var meldung = neu("p", "nur-vorlesen");
  meldung.setAttribute("role", "status");
  if (EN) meldung.lang = "en";
  halter.appendChild(zeile);
  halter.appendChild(geraet);
  halter.appendChild(meldung);
  masseLesen();
  // Die Zeile fasst zwei Zeilen (das Stylesheet schneidet danach am Ende ab). Auf schmalen
  // Schirmen und mit breiten Schriftzeichen sind das weniger als 64 Zeichen: dann faellt aus der
  // Mitte weiter heraus, bis das Ende der Adresse wieder zu sehen ist.
  function einpassen() {
    var n = Math.min(glieder.length, 64);
    if (!zeile.isConnected) return;
    zeile.textContent = kuerzen(glieder, n);
    while (n > 16 && zeile.scrollHeight > zeile.clientHeight + 1) {
      n -= 2;
      zeile.textContent = kuerzen(glieder, n);
    }
  }
  einpassen();
  window.addEventListener("resize", einpassen);
  var beginn = performance.now();

  // Ein Balken: ein Umriss in seiner Hoehe; unter drei Bildpunkten liegt er als Strich auf der Linie.
  function stellen(b, h) {
    b.style.setProperty("--h", h + "px");
    b.classList.toggle("ist-flach", h < 3);
  }

  // Warten: bleibt das Register aus, schlagen die drei Balken in fester Phase zwischen ganzer
  // und zwei Fuenfteln ihrer Hoehe, 2 zu 3 zu 2 -- die Mitte zuerst, die aeusseren 70 ms spaeter
  // (das besorgt der Uebergang im Stylesheet). Bei reduzierter Bewegung liegen sie still.
  var schlag = null, oben = false;
  function schlagen() {
    oben = !oben;
    stellen(balken[0], oben ? 9 : 3);
    stellen(balken[1], oben ? 13 : 5);
    stellen(balken[2], oben ? 9 : 3);
    schlag = setTimeout(schlagen, 700);
  }
  var warten = RUHIG ? null : setTimeout(function () {
    geraet.classList.add("wartet");
    schlagen();
  }, 400);
  function wartenEnde() {
    clearTimeout(warten);
    clearTimeout(schlag);
    geraet.classList.remove("wartet");
  }

  // Ohne Register keine Suche: das Geraet tritt ab, sein Platz schliesst sich, und die Seite
  // steht da wie ohne Skript.
  function aus() {
    wartenEnde();
    inRuhe(function () {
      var leeren = function () {
        while (halter.firstChild) halter.removeChild(halter.firstChild);
        halter.style.maxHeight = "";
        freigeben();
      };
      if (RUHIG) {
        wurzel.classList.add("suchlauf-aus");
        leeren();
        return;
      }
      // von der jetzigen Hoehe auf null: so gleitet, was darunter steht, statt zu springen
      halter.style.maxHeight = halter.offsetHeight + "px";
      void halter.offsetHeight;
      wurzel.classList.add("suchlauf-aus");
      halter.style.maxHeight = "0px";
      setTimeout(leeren, 400);
    });
  }

  // Das Register: eine Datei vom eigenen Server, nur hier geholt. Nach vier Sekunden ohne
  // Antwort gilt es als ausgefallen.
  var stopp = window.AbortController ? new AbortController() : null;
  var entschieden = false;
  var grenze = setTimeout(function () {
    if (stopp) stopp.abort();
    if (!entschieden) { entschieden = true; aus(); }
  }, 4000);
  fetch("/assets/register." + (EN ? "en" : "de") + ".json", { credentials: "same-origin", signal: stopp ? stopp.signal : undefined })
    .then(function (antwort) {
      if (!antwort.ok) throw new Error("kein Register");
      return antwort.json();
    })
    .then(function (daten) {
      if (entschieden) return;
      var lage = vorbereiten(daten);
      if (!lage.seiten.length) throw new Error("leeres Register");
      entschieden = true;
      clearTimeout(grenze);
      wartenEnde();
      suchen(lage);
    })
    .catch(function () {
      if (entschieden) return;
      entschieden = true;
      clearTimeout(grenze);
      aus();
    });

  function suchen(lage) {
    var seiten = lage.seiten, proben = lage.proben, n = proben.length;
    // Die Proben verteilen sich auf beide Seiten des Zeichens, der Lauf geht von links nach
    // rechts durch das Geraet. Jede Seite hat gleich viele Plaetze, gezaehlt von ihrem Endstrich
    // nach innen; der erste Platz ist der Endstrich selbst. Bei ungerader Zahl bleibt rechts
    // dieser eine Platz ohne Probe -- so stehen beide Haelften spiegelgleich um das Zeichen.
    var haelfte = Math.ceil(n / 2);
    geraet.classList.toggle("ist-gerade", n % 2 === 0);
    var striche = proben.map(function (p, i) {
      var s = neu("span");
      spuren[i < haelfte ? 0 : 1].appendChild(s);
      return s;
    });

    // Der Abstand der Teilstriche richtet sich nach der Breite einer Spur: ganze Bildpunkte,
    // hoechstens 12, und so, dass alle Striche Platz haben.
    // Dreht sich das Handy, gelten vielleicht andere Masse: dann stehen Balken und Striche neu.
    var werte = [], ende = false;
    function takten() {
      var platz = spuren[0].clientWidth;
      if (platz) geraet.style.setProperty("--takt", Math.max(2, Math.min(12, Math.floor((platz - 1) / Math.max(1, haelfte - 1)))) + "px");
    }
    takten();
    window.addEventListener("resize", function () {
      takten();
      masseLesen();
      werte.forEach(function (w, i) { strichStellen(i); });
      zeigen();
    });

    function rang() {
      return seiten.map(function (s, i) { return i; })
        .sort(function (a, b) { return seiten[b].wert - seiten[a].wert || a - b; });
    }
    // Die drei besten Werte auf die Balken: der beste in die Mitte, der zweite links, der dritte
    // rechts. Tinte traegt die Mitte, wenn der beste Wert die Schwelle erreicht; die aeusseren
    // nur zusammen, wenn beide sie erreichen -- zwei gefuellte Balken nebeneinander waeren nicht
    // mehr das Zeichen. Ein zweiter Treffer allein bleibt Umriss ueber der Schwelle und wird
    // trotzdem als Blatt angeboten.
    // Am Ende steht das Zeichen in seiner Form, auch wenn nichts nah war: die Umrisse nie
    // niedriger als 2 zu 3 zu 2, die Mitte bei knapp der halben Hoehe: hoeher als breit, so liest
    // das Ende als Zeichen und nicht als drei leere Kaestchen. Die Schwelle (0,6) erreicht diese
    // Mindestform nie; darueber stehen die Umrisse in ihrem gemessenen Wert.
    var BODEN = [0.3, 0.45, 0.3];
    function zeigen() {
      var r = rang(), w = [0, 0, 0];
      [1, 0, 2].forEach(function (platz, k) { w[platz] = r[k] === undefined ? 0 : seiten[r[k]].wert; });
      var aussen = w[0] >= SCHWELLE && w[2] >= SCHWELLE;
      balken.forEach(function (b, platz) {
        stellen(b, ungerade(ende ? Math.max(w[platz], BODEN[platz]) : w[platz], (BALKEN - 1) / 2));
        b.classList.toggle("ist-nah", platz === 1 ? w[1] >= SCHWELLE : aussen);
      });
      return r;
    }
    function strichStellen(i) {
      var voll = striche[i].classList.contains("ist-nah") ? STRICH_NAH : STRICH;
      striche[i].style.setProperty("--h", (ungerade(werte[i], (voll - 3) / 2) + 2) + "px");
    }
    function probe(i) {
      var p = proben[i], s = seiten[p.seite];
      var w = messen(frage, p, lage.haeufigkeit);
      werte[i] = w;
      strichStellen(i);
      striche[i].classList.add("ist-da");
      // die Seite merkt sich ihre beste Probe
      if (!s.strich || w > s.wert) { s.wert = w; s.strich = striche[i]; }
    }
    function fertig() {
      ende = true;
      var r = zeigen();
      var treffer = r.slice(0, 3).filter(function (i) { return seiten[i].wert >= SCHWELLE; });
      // der Strich eines Treffers steht in Tinte und in voller Hoehe
      treffer.forEach(function (i) {
        seiten[i].strich.classList.add("ist-nah");
        strichStellen(striche.indexOf(seiten[i].strich));
      });
      clearTimeout(frist);
      if (treffer.length) auslegen(treffer.map(function (i) { return seiten[i]; }));
      else freigeben();
      meldung.textContent = (EN ? "Similar pages: " : "Ähnliche Seiten: ") + treffer.length;
    }

    if (RUHIG) {
      for (var i = 0; i < n; i++) probe(i);
      fertig();
      return;
    }
    // Der Lauf: jede Probe wird in dem Augenblick gerechnet, in dem ihr Teilstrich erscheint.
    // Er beginnt, sobald das Geraet eingeblendet ist (eine Drittelsekunde nach dem Aufbau), und
    // dauert je nach Zahl der Proben eine Drittel- bis zwei Drittelsekunden.
    var dauer = Math.max(320, Math.min(640, n * 13)), start = null, stand = 0;
    function schritt(jetzt) {
      if (start === null) start = jetzt;
      var soll = Math.min(n, Math.floor((jetzt - start) / dauer * n) + 1);
      while (stand < soll) probe(stand++);
      if (stand < n) {
        zeigen();
        requestAnimationFrame(schritt);
      } else {
        fertig();
      }
    }
    setTimeout(function () { requestAnimationFrame(schritt); }, Math.max(0, 320 - (performance.now() - beginn)));
  }

  function zahl(w) {
    var t = w.toFixed(2);
    return EN ? t : t.replace(".", ",");
  }

  // Was ein Blatt zeigt: den Titel der Seite und die Zeile darueber. Ein Titel ueber 60 Zeichen
  // ist ein ganzer Satz, und zwei solche Saetze untereinander laesen sich wie eine Aussage, die
  // so auf keiner Seite steht. Dann steht stattdessen, wie die Hauptnavigation die Seite nennt,
  // und eine Zeile, die nur das wiederholt, entfaellt -- dieselbe Regel wie im Abspann der
  // Startseite. Der Name wird gelesen, nicht getippt: aus dem Register (Schluessel "name", die
  // Beschriftung der Hauptnavigation in der Sprache der Seite); fehlt er dort, deutsch aus dem
  // Menue dieser Seite, englisch aus der Zeile ueber dem Titel, die ihn hinter dem Doppelstrich
  // nennt (das Menue dieser Seite ist deutsch). Findet sich keiner, bleibt der Titel.
  var menue = null;
  function menuename(datei) {
    if (!menue) {
      menue = {};
      [].forEach.call(document.querySelectorAll(".site-nav a[href]"), function (a) {
        var ziel = a.getAttribute("href"), name = a.textContent.replace(/\s+/g, " ").trim();
        if (name && !menue[ziel]) menue[ziel] = name;
      });
    }
    return menue[datei] || "";
  }
  function ohneStrich(zeile) { return zeile.replace(/^[\/\s]+/, ""); }
  function benennen(s) {
    var titel = s.h1, zeile = s.kicker, name;
    if (titel.replace(/\u00ad/g, "").length > 60) {
      name = s.name || (s.en ? "" : menuename(s.datei)) || (/^\/\//.test(zeile) ? ohneStrich(zeile) : "");
      if (name) {
        titel = name;
        if (ohneStrich(zeile).toLowerCase() === name.toLowerCase()) zeile = "";
      }
    }
    return { titel: titel, zeile: zeile };
  }

  // Die Treffer als Blaetter: das beste gross, die anderen kleiner darunter. Danach, wenn das
  // Feld aufgeklappt ist, kommen die Knoepfe.
  function auslegen(treffer) {
    var feld = neu("nav", "suchlauf-treffer");
    feld.setAttribute("aria-label", EN ? "Similar pages" : "Ähnliche Seiten");
    if (EN) feld.lang = "en";   // die Seite selbst ist deutsch ausgezeichnet
    var fach = neu("div", "suchlauf-fach");
    var liste = neu("ul");
    treffer.forEach(function (s) {
      var li = neu("li");
      var b = benennen(s);
      var a = neu("a", "suchlauf-blatt" + (b.zeile ? "" : " ohne-kicker"));
      a.href = "/" + s.datei;
      // die Sprache des Ziels, wo sie von der des Feldes abweicht
      if (s.en) a.hreflang = "en";
      if (s.en !== EN) a.lang = s.en ? "en" : "de";
      var kopf = neu("span", "suchlauf-kopf");
      var wert = neu("span", "suchlauf-wert", zahl(s.wert));
      wert.setAttribute("aria-hidden", "true");
      kopf.appendChild(wert);
      if (b.zeile) kopf.appendChild(neu("span", "suchlauf-kicker", b.zeile));
      a.appendChild(kopf);
      // ein Leerzeichen zwischen Zeile und Titel: so heisst der Link vorgelesen und kopiert richtig
      a.appendChild(document.createTextNode(" "));
      a.appendChild(neu("span", "suchlauf-titel", b.titel));
      li.appendChild(a);
      liste.appendChild(li);
    });
    fach.appendChild(liste);
    feld.appendChild(fach);
    halter.insertBefore(feld, meldung);
    inRuhe(function () {
      // erst einhaengen, dann oeffnen: so hat der Uebergang einen Anfang
      void feld.offsetHeight;
      feld.classList.add("ist-offen");
      if (RUHIG) {
        feld.classList.add("ist-fertig");
        return;
      }
      // die Knoepfe folgen, wenn das Feld so gut wie offen ist
      setTimeout(freigeben, 240);
      // offen darf nichts mehr beschnitten werden (Fokusrahmen, Schatten beim Anheben)
      setTimeout(function () { feld.classList.add("ist-fertig"); }, 700);
    });
  }
})();
