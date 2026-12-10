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
  // (bleibt: der Hero ist nur des Auftakts wegen unsichtbar -- dann bleibt er Inhalt der Seite, fuer
  // Vorleseprogramme und Tastatur, statt wie mitten im Film ganz zu verschwinden)
  let heroZuletzt = -1, heroWeg = false;
  function heroSetzen(a, bleibt) {
    if (!hero) return;
    a = Math.round(clamp(a, 0, 1) * 1000) / 1000;
    const weg = a <= 0 && !bleibt;
    // (ein Tausendstel sieht niemand, aber der Browser legt die Flaeche des Heros damit schon an: sonst
    // tut er es erst, wenn der Hero ueber seine Kopie blendet, und haelt dort ein Bild lang auf)
    if (bleibt && a < 0.001) a = 0.001;
    if (a === heroZuletzt && weg === heroWeg) return;
    heroZuletzt = a;
    heroWeg = weg;
    // (solange der Auftakt nicht vorbei ist, haelt das Stylesheet den Hero unsichtbar: dann steht auch
    // die volle Deckkraft ausdruecklich im Stil)
    hero.style.opacity = a >= 1 && !A ? "" : String(a);
    hero.classList.toggle("ist-weg", weg);
  }
  K.heroSetzen = heroSetzen;
  function heroZeigen(v, bleibt) { heroSetzen(1 - stueck(v, 0.02, 0.14), bleibt); }
  // Kopfzeile und Fragen-Blase tragen ueber dem All die Nacht-Toene (css: html.ist-im-all)
  function kopfImAll(an) { if (wurzel.classList.contains("ist-im-all") !== an) wurzel.classList.toggle("ist-im-all", an); }
  // Im Auftakt kommt das Papier von oben zurueck: unter der Kopfzeile liegt es schon, wenn unten rechts
  // unter der Fragen-Blase noch Nacht ist. Zoege die Blase mit der Kopfzeile um, stuende sie im hellen
  // Design eine Weile in ihren Tages-Toenen auf Schwarz -- ein dunkler Kasten, dessen Rand im Dunkel
  // verschwindet. Solange der Auftakt das Bild fuehrt und unter ihr noch Nacht ist, behaelt sie darum
  // die Nacht-Toene fuer sich (css: .nachtfarben, dieselben Werte wie html.ist-im-all).
  // Ab welcher Stelle des Vorspanns unter ihr Nacht ist, haengt vom Format ab (auf einem niedrigen
  // Schirm reicht der Hero bis an sie heran, und das Papier erreicht sie eher): der Vorspann rechnet
  // es fuer ihren Ort aus (nachtAb). AUF_BLASE gilt, solange sich das nicht sagen laesst.
  const AUF_BLASE = 0.12;
  let blase = null, blaseNacht = false, blaseAb = AUF_BLASE, blaseFuer = "";
  function blaseImAll(an) {
    if (an === blaseNacht) return;
    if (!blase) blase = document.querySelector(".helper");
    if (!blase) return;
    blaseNacht = an;
    blase.classList.toggle("nachtfarben", an);
  }
  // (gemessen wird einmal je Bildgroesse, nicht mit jedem Bild)
  function blaseStelle(B, H) {
    const fuer = B + "x" + H;
    if (fuer === blaseFuer) return blaseAb;
    blaseAb = AUF_BLASE;
    const vs = K.vorspann;
    if (!blase) blase = document.querySelector(".helper");
    const knopf = blase && (blase.querySelector(".helper-btn") || blase);
    if (!knopf || !leinwand || !vs || !vs.nachtAb) return blaseAb;
    const r = knopf.getBoundingClientRect(), l = leinwand.getBoundingClientRect();
    if (r.width <= 0) return blaseAb;
    blaseFuer = fuer;
    blaseAb = vs.nachtAb((r.left + r.right) / 2 - l.left, (r.top + r.bottom) / 2 - l.top);
    return blaseAb;
  }

  // ---- Der Auftakt ----
  // Beim Oeffnen der Seite laeuft der Vorspann einmal rueckwaerts, nach der Uhr statt nach dem
  // Scrollweg: auf der schwarzen Buehne gehen Punkte auf, immer mehr, als Scheibe, die sich dreht; dann
  // drehen sie sich aus der Scheibe an ihre Plaetze -- Ueberschrift, Zeichen, Knoepfe, Raster --, und
  // zuletzt blendet der echte Hero ueber seine Kopie. Es sind die Punkte, die der Vorspann aus dem Hero
  // abgetastet hat: das letzte Bild IST deshalb der Hero, auf den Bildpunkt, und die Uebergabe an ihn
  // ist nicht zu sehen.
  // Gerechnet wird mit der Stelle des Vorspanns (v): die Uhr liefert eine, der Scrollweg die andere,
  // die groessere gilt. Wer waehrend des Auftakts rollt, bekommt also einfach den Film von dort an, wo
  // er ist; nichts haelt das Scrollen auf. Der Raum wird im Auftakt nicht gezeichnet (seine Galaxie
  // ist dann vielleicht noch nicht fertig): nur die Punkte des Vorspanns auf Schwarz.
  // Ob und wann er beginnen darf und dass er auf jedem Weg endet, regelt js/universum-start.js
  // (K.auftakt): hier beginnt er mit dem ersten Bild, das der Vorspann zeichnen kann.
  const AUFTAKT_DAUER = 2.8;                            // Sekunden vom ersten Bild der Punkte bis zum fertigen Hero
  // Vom Sichtbarwerden der Seite bis zum fertigen Hero vergehen hoechstens 3,9 Sekunden: kommt das
  // erste Bild spaet, laeuft der Auftakt entsprechend rascher, aber nie kuerzer als AUF_KUERZESTENS.
  // Gerechnet wird mit einem knapperen Ziel, damit auch das gemeldete Ende in den 3,9 Sekunden liegt:
  // die Uhr des Auftakts darf der wirklichen Zeit um AUF_NACHLAUF nachlaufen (siehe auftaktSchritt),
  // und anderthalb Zehntel bleiben Luft fuer das Bild vor dem Beginn und das, mit dem das Ende gemeldet wird
  const AUF_NACHLAUF = 0.1;
  const AUF_SPAETESTENS = 3.9 - 0.15 - AUF_NACHLAUF, AUF_KUERZESTENS = 2.0;
  // Der Gang: bis AUF_LOS (Sekunden) steht der Vorspann an der Stelle AUF_STELLEN[0] -- alle Punkte
  // sind in der Scheibe; sie gehen in dieser Zeit auf, und die Scheibe dreht sich (vorspann.js). Von da
  // an laeuft er in einem Zug zurueck bis AUF_STELLEN[1], wo der echte Hero ganz deckt: erst zuegig,
  // zum Ende hin ruhiger (AUF_BOGEN). Damit loesen sich die ersten Punkte nach gut 0,7 Sekunden aus der
  // Scheibe, die Ueberschrift steht nach 2,0, die Knoepfe nach knapp 2,3, und von da an blendet der
  // echte Hero ueber seine Kopie. Weich an- und auslaufen laesst jeden Punkt sein eigener Flug.
  const AUF_LOS = 0.5, AUF_STELLEN = [0.88, 0.02], AUF_BOGEN = 1.21;
  const AUF_AUSKLANG = 0.35;                            // uebernimmt das Scrollen, klingt der Auftakt in dieser Zeit aus (Sekunden)
  let A = null;                // der Auftakt der Seite, solange er aussteht oder laeuft
  let aufWartet = false;       // das erste Bild der Punkte steht noch aus: die Buehne bleibt schwarz
  let aufSeit = -1;            // so lange (ms) war die Seite sichtbar, als der Vorspann zeichnen konnte (-1: noch nicht)
  let aufZeit = -1, aufAb = 0, aufTempo = 1;            // Zeit im Auftakt (-1: er laeuft nicht), sein Beginn (ms), sein Tempo
  let aufAnteil = 0;           // 1 = der Auftakt bestimmt das Bild, 0 = der Film wie beim Scrollen
  let schriftenDa = !(document.fonts && document.fonts.ready);
  function auftaktStelle(t) {
    const u = clamp((t - AUF_LOS) / (AUFTAKT_DAUER - AUF_LOS), 0, 1);
    return misch(AUF_STELLEN[1], AUF_STELLEN[0], Math.pow(1 - u, AUF_BOGEN));
  }
  // Ein Schritt je Bild: liefert die Zeit im Auftakt (Sekunden) oder -1, solange er nicht laeuft
  function auftaktSchritt(z) {
    if (!A) return -1;
    // Entwicklung: K.entw.auftakt haelt den Auftakt an einer festen Stelle (Sekunden)
    const fest = K.entw ? K.entw.auftakt : undefined;
    if (aufWartet) {
      // Das erste Bild: der Vorspann kann zeichnen, und zwar den Hero in seinen echten Schriften. Bis
      // dahin kommt mit jedem Bild ein Stueck dessen voran, was die Galaxie noch einzurichten hat (ein
      // groesseres als sonst: auf der schwarzen Buehne bewegt sich nichts, was dabei stocken koennte).
      const vs = K.vorspann;
      if (K.raum && K.raum.bereit) K.raum.galaxie.schub(12);
      if (!(schriftenDa && vs && vs.bereit && vs.steht && vs.steht())) return -1;
      if (aufSeit < 0) {
        // Dies ist das erste Bild, das der Vorspann zeichnen kann: jetzt entscheidet sich, ob der Auftakt
        // noch kommt (beginn liefert, wie lange die Seite schon sichtbar ist). Gezeichnet wird es vorab
        // und ungesehen -- einmal alles, was der Auftakt zeichnen wird, danach ist die Buehne wieder
        // schwarz: die Grafikkarte richtet ein Programm erst beim ersten Gebrauch ganz ein, und das haelt
        // ein Bild lang auf. Besser hier, vor dem ersten Punkt, als mitten in der Bewegung.
        aufSeit = fest === undefined ? A.beginn() : 0;
        if (aufSeit < 0) return -1;
        aufAb = performance.now();
        const s = K.bahn.stand(0, 0.3, z.B, z.H);
        s.t = z.t; s.dt = z.dt; s.still = false; s.auftakt = 1; s.auftaktZeit = AUFTAKT_DAUER;
        K.postZurueck();
        K.zeichneIn(K.bild, [0, 0, 0, 1]);
        K.mischart("aus");
        vs.zeichne(s);
        vs.entwickelt(s);
        vs.ueber(s);
        return -1;
      }
      // Mit dem naechsten Bild laeuft die Uhr (was das Bild vorab gekostet hat, zaehlt zur Wartezeit)
      const jetzt = performance.now();
      aufTempo = AUFTAKT_DAUER / clamp(AUF_SPAETESTENS - (aufSeit + jetzt - aufAb) / 1000, AUF_KUERZESTENS, AUFTAKT_DAUER);
      aufAb = jetzt;
      aufWartet = false;
      aufZeit = 0;
      aufAnteil = 1;
      return fest === undefined ? 0 : fest;
    }
    if (fest !== undefined) return fest;
    // Die Uhr ist die der Bilder (gleichmaessig, auch wenn ein Bild einmal spaeter gerechnet wird); der
    // wirklichen Zeit laeuft sie hoechstens um AUF_NACHLAUF nach
    aufZeit = Math.max(aufZeit + z.dt * aufTempo, ((performance.now() - aufAb) / 1000 - AUF_NACHLAUF) * aufTempo);
    if (aufZeit >= AUFTAKT_DAUER) { A.ende("punkte"); return -1; }
    return aufZeit;
  }
  // Der Auftakt ist vorbei (auf welchem Weg auch immer, js/universum-start.js ruft dies): der Hero
  // steht sofort wieder so, wie es der Scrollweg verlangt
  function auftaktVorbei() {
    A = null;
    aufWartet = false;
    aufZeit = -1;
    aufAnteil = 0;
    heroZuletzt = -1;
    heroZeigen(K.still || vorspann <= 0 ? 0 : clamp(K.zielFortschritt() / vorspann, 0, 1));
    blaseImAll(false);
  }
  // (solange er wartet oder laeuft, wird jedes Bild gezeichnet, auch wenn niemand rollt)
  K.jedesBild = () => aufWartet || aufZeit >= 0;
  // Solange die Buehne schwarz auf das erste Bild der Punkte wartet, draengt ein eigener Takt, dichter
  // als der der Bilder: mit jedem Schlag kommt ein Stueck dessen voran, was die Galaxie noch
  // einzurichten hat, und der Hero wird schon abgetastet, waehrend ihre Sterne noch entstehen (die
  // braucht erst der zweite Schritt des Abtastens). Wann die Punkte kommen, haengt so an dem, was die
  // Grafikkarte braucht, und nicht daran, wie oft gerade ein Bild kommt -- auf einem ausgelasteten
  // Geraet waeren das leicht einige Zehntel. Jeder Schlag ist kurz, die Seite bleibt dabei frei.
  function auftaktDraengen() {
    if (!A || !aufWartet || aufSeit >= 0 || K.aus) return;
    const vs = K.vorspann, raum = K.raum;
    if (raum && raum.bereit) raum.galaxie.schub(8);
    // (Abgetastet wird in einem Augenblick, in dem die Grafikkarte gerade nichts uebersetzt: das
    // Abtasten holt sich vom Browser eine eigene kleine Zeichenflaeche, und solange die Karte
    // beschaeftigt ist, wartet die Seite darauf mit. Scheitert es, meldet es das naechste Bild auf dem
    // gewohnten Weg.)
    try { if (schriftenDa && vs && vs.bereit && vs.vorab && K.uebersetztNichts()) vs.vorab(); } catch (e) {}
    setTimeout(auftaktDraengen, 4);
  }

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
    // --- der Auftakt: seine Stelle des Vorspanns kommt von der Uhr; die groessere gilt ---
    const auf = z.still ? -1 : auftaktSchritt(z);
    if (aufWartet) {
      // vor dem ersten Bild der Punkte: die Buehne ist schwarz, der Hero unsichtbar, die Kopfzeile traegt die Nacht
      heroSetzen(0, true);
      kopfImAll(true);
      K.zeichneIn(null, [0, 0, 0, 1]);
      return;
    }
    const fuehrt = auf >= 0 && auftaktStelle(auf) > v;
    if (fuehrt) v = auftaktStelle(auf);
    // (uebernimmt das Scrollen mitten im Auftakt, klingt er weich aus; kehrt es um, kommt er wieder)
    if (auf >= 0) aufAnteil = clamp(aufAnteil + ((fuehrt ? 1 : -1) * z.dt) / AUF_AUSKLANG, 0, 1);
    // (ab wann die Kopfzeile die Nacht-Toene traegt, sagt der Vorspann: sobald unter ihr Nacht ist)
    if (!z.still) { heroZeigen(v, fuehrt); kopfImAll(!ohne && v >= ((K.vorspann && K.vorspann.kopfAb) || 0.3)); }
    blaseImAll(fuehrt && v > blaseStelle(B, H));

    const s = K.bahn.stand(p2, v, B, H);
    s.t = z.t; s.dt = z.dt; s.still = z.still;
    // (fuer den Vorspann: wie weit der Auftakt das Bild bestimmt, 0..1, und seine Zeit in Sekunden)
    s.auftakt = K.glatt(aufAnteil); s.auftaktZeit = auf >= 0 ? auf : AUFTAKT_DAUER;
    const Z = K.bahn.Z;
    const nur = K.entw && K.entw.szene;   // Entwicklung: nur eine Szene zeichnen
    K.postZurueck();
    const post = K.post;

    // --- der Raum: Himmel, Planeten, Erde ---
    const raumAn = s.auftauchen > 0 && s.halle < 1;
    if (s.auftakt > 0 && K.vorspann && K.vorspann.bereit) {
      // Im Auftakt stehen nur die Punkte des Vorspanns auf Schwarz. Klingt er aus, weil das Scrollen
      // uebernommen hat, blendet dahinter ein, was der Film an dieser Stelle zeigt: gezeichnet wie
      // sonst, dann auf seinen Anteil abgedunkelt, darueber die Punkte.
      K.zeichneIn(K.bild, [0, 0, 0, 1]);
      K.mischart("aus");
      if (s.auftakt < 1) {
        let t;
        if (!raumAn) { if (K.raum && K.raum.bereit) K.raum.galaxie.lichtZeichnen(s); }
        else for (const n of ["raum", "planeten", "erde"]) if ((t = szene(n))) t.zeichne(s);
        K.kopiere(K.bild, K.bild2, "aus", 1 - s.auftakt);
        K.kopiere(K.bild2, K.bild, "aus", 1);
      }
      K.vorspann.zeichne(s);
    } else if (raumAn) {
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
  let wartetSeit = 0, reiheLaeuft = false;
  function vorbereiten() {
    reiheLaeuft = false;
    if (K.aus) return;
    const offen = REIHE.map((n) => K[n]).find((s) => s && !s.bereit && !s.kaputt);
    if (!offen) return;
    // (von hier an fuehrt jeder Weg wieder hierher, bis nichts mehr offen ist)
    reiheLaeuft = true;
    // Solange der Auftakt wartet oder laeuft, wird nichts Weiteres eingerichtet: das Einrichten einer
    // Szene haelt die Seite einen Augenblick an, und der fiele mitten in die Bewegung der Punkte. (Die
    // beiden Szenen des Anfangs stehen schon; wer in dieser Zeit weit rollt, loest das Einrichten der
    // Szene, bei der er ankommt, wie immer selbst aus.)
    if ((aufWartet || aufZeit >= 0) && offen !== K.vorspann && offen !== K.raum) { setTimeout(vorbereiten, 120); return; }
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
  // Die Szenen der spaeteren Reise werden hinter dem Anfang geladen (js/universum-start.js): laeuft das
  // Kino dann schon und war beim Start nichts mehr einzurichten, ruht die Reihe oben. Kommt eine Szene
  // an, meldet der Start es hier, und die Reihe geht weiter. (Vor dem Start gibt es noch keine
  // Zeichenflaeche: dann beginnt die Reihe ohnehin erst mit ihm.)
  let gestartet = false;
  K.szenenDa = () => { if (gestartet && !reiheLaeuft) vorbereiten(); };

  function einrichten() {
    K.still = reduziert.matches;
    abschnitt.classList.toggle("ist-still", K.still);
    // (bei reduzierter Bewegung gibt es keinen Auftakt; steht er noch aus, bleibt der Hero unsichtbar)
    if (K.still && A) A.ende("ruhig");
    if (aufWartet) heroSetzen(0, true); else heroZeigen(0);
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
    // der Auftakt der Seite, wenn er noch aussteht
    A = K.auftakt && !K.auftakt.aus ? K.auftakt : null;
    if (A) {
      aufWartet = true;
      A.beiEnde = auftaktVorbei;
      // (geht die Zeichenflaeche verloren, zeichnet niemand mehr: dann steht der Hero selbst)
      leinwand.addEventListener("webglcontextlost", () => { if (A) A.ende("fehler"); });
    } else if (!K.auftakt) {
      // (laeuft das Kino ohne js/universum-start.js -- auf einer Entwicklungsseite --, gibt es keinen
      // Auftakt und niemanden, der ihn beendet: dann darf das Stylesheet den Hero nicht unsichtbar halten)
      abschnitt.classList.add("auftakt-aus");
    }
    einrichten();
    if (aufWartet) auftaktDraengen();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { schriftenDa = true; if (K.vorspann && K.vorspann.schriftenDa) K.vorspann.schriftenDa(); if (K.still) K.zeichneJetzt(true); });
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
    gestartet = true;
    vorbereiten();
    return true;
  };
  function istImBild() {
    const r = abschnitt.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }
})();
