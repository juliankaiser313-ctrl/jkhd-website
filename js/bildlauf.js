// ---------- Bildlauf: eine Seite als Folge lebender Tafeln beim Scrollen ----------
// Der Motor fuer system.html, pruefung.html und sicherheit.html (deutsch und englisch).
//
// Die Seite: ein Abschnitt <section class="bildlauf" id="bildlauf" data-bilder="...">
// mit einer klebenden Buehne (.bildlauf-buehne), darin die Leinwand und je Bild ein Text
// (.bildlauf-text, der erste mit der Ueberschrift der Seite). Die Bilder selbst stehen in
// js/bilder-<name>.js und melden sich als Fabrik unter window.JKHDBilder.<name> an; sie
// bekommen von hier einen Werkzeugkasten `k` und liefern je Bild eine Zeichenfunktion
// (t, zeit, A, s): t ist der Aufbau 0..1 mit dem Scrollen, zeit die Uhr des Bildes in
// Sekunden, A die Zeichenflaeche, s der Stand im Ablauf (siehe "Uhr und Akte"). Ohne
// JavaScript stehen die Texte als Liste untereinander, bei "reduzierter Bewegung"
// ebenso, mit dem Titelbild als stiller Tafel darueber.
//
// Die Tafel: Das Bild schwebt nicht frei ueber dem Text, es sitzt in einer gerahmten
// Tafel mit Passermarken, einer Kopfleiste mit der Nummer des Bildes und (auf breiten
// Schirmen) einer Fussleiste. Auf breiten Schirmen steht der Text links und die Tafel
// rechts, darunter die Tafel ueber dem Text; welche Anordnung gilt, sagt der Stil
// (css/bildlauf.css, Eigenschaft --tafel-art), nicht dieses Skript. Der Rahmen
// bleibt zwischen zwei Bildern stehen, nur sein Inhalt wandert nach oben weiter -- wie
// ein Filmstreifen, der hinter einem Fenster um ein Bild weiterrueckt.
//
// Die Ebenen eines Bildes, von hinten nach vorn:
//   1. Grund      Tafelflaeche, Korn, Punktraster, Leisten; einmal gezeichnet und
//                 aufgehoben (neu nur bei anderer Groesse oder anderem Farbschema)
//   2. Flaechen   was die Bilder fuellen (Balken, Kaestchen): direkt auf die Leinwand,
//                 Flaechen leuchten nicht
//   3. Daten      Striche, Punkte und Marken auf einer eigenen Ebene; aus ihr entsteht
//                 durch blosses Verkleinern und Vergroessern bei Nacht ein Glimmen in zwei
//                 Stufen, bei Tag ein weicher Tintenschatten (kein Weichzeichner-Filter:
//                 der kostet auf Handys ein Vielfaches)
//   4. Etiketten  alle Woerter, ruhig gesetzt: Tinte oder Grau, nie Farbe. Wo ein Bild
//                 roten oder gruenen Text verlangt, steht davor eine kleine Lampe (rot
//                 eckig, gruen rund); Linien unter einem Wort sind ausgespart, kein
//                 Etikett verlaesst die Tafel
//   5. Rahmen     Haarlinie, Passermarken, Nummer
// Die Bilddateien zeichnen auf "ctx": Das ist hier ein Stift, der jeden
// Zeichenbefehl auf die richtige Ebene legt, Strichstaerken nach ihrer Rolle setzt,
// gerade Linien auf das Raster der Geraetepunkte rueckt und die Zeichnung auf die
// Groesse der Tafel bringt (die Bilder sind fuer eine kleine Flaeche entworfen).
//
// Der Scrollweg ist in Einheiten von je etwa einer Bildschirmhoehe geteilt (die Fabrik
// nennt je Bild seine Laenge). Jedes Bild rueckt von unten in die Tafel (SCHUB), baut
// sich auf (AUFBAU) und steht dann, bis das naechste es nach oben hinausschiebt; der
// Text schiebt sich im selben Takt. Am Ende (ENDE Einheiten) loest sich der Rahmen,
// Punkte steigen von unterhalb der Buehne auf und werden zum Zeichen der Startseite
// (Balken, JKHD, Strich, Quant Systems, Just Know How to Dominate.); danach steht es
// eine Bildschirmhoehe lang (zugabe).
//
// Nach aussen: window.JKHDBildlauf (fuer die Kapitelschiene und den Sprachwechsel), die
// Sprungmarken #bild-0 ... an den Texten und, an der Leinwand, data-qualitaet und
// data-zeichenzeit (was der Regler gerade misst).
(function () {
  const abschnitt = document.querySelector(".bildlauf[data-bilder]");
  if (!abschnitt) return;
  const fabrik = (window.JKHDBilder || {})[abschnitt.dataset.bilder];
  if (!fabrik) return;
  const buehne = abschnitt.querySelector(".bildlauf-buehne");
  const leinwand = abschnitt.querySelector(".bildlauf-leinwand");
  const ctx = leinwand.getContext("2d");
  if (!ctx) return;
  const texte = Array.from(abschnitt.querySelectorAll(".bildlauf-text"));
  const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)");
  const EN = (document.documentElement.lang || "").toLowerCase().startsWith("en");
  const T = (de, en) => (EN ? en : de);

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
  const glatt = (t) => t * t * (3 - 2 * t);
  const stueck = (p, von, bis) => glatt(clamp((p - von) / (bis - von), 0, 1));
  const misch = (a, b, t) => a + (b - a) * t;
  const dreieck = (u) => { const f = u - Math.floor(u); return f < 0.5 ? f * 2 : 2 - f * 2; };   // 0..1..0

  // ---- Die Ebenen hinter der sichtbaren Leinwand ----
  function ebeneNeu() { const c = document.createElement("canvas"); return { c, g: c.getContext("2d") }; }
  const daten = ebeneNeu();      // Striche und Marken, in voller Schaerfe
  const halbe = ebeneNeu();      // dieselbe Ebene in halber, ...
  const viertel = ebeneNeu();    // ... Viertel- und ...
  const achtel = ebeneNeu();     // ... Achtelgroesse: daraus das Glimmen und der Tintenschatten
  const grund = ebeneNeu();      // die Tafel ohne Inhalt
  const schatten = ebeneNeu();   // der Schatten der Tafel in neun Stuecken (nur hell)
  const dctx = daten.g;
  if (!dctx) return;

  // ---- Farben und Schriften aus dem Stil der Seite (hell oder dunkel) ----
  // F bekommen die Bilder (an Ort und Stelle aktualisiert, sie halten es fest), FA nimmt
  // der Motor fuer Rahmen, Grund und Etiketten.
  const F = {};
  const FA = {};
  function rgb(farbe) {
    const g = achtel.g;
    g.fillStyle = "#000";
    g.fillStyle = farbe;
    const v = String(g.fillStyle);
    if (v.charAt(0) === "#") return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    const m = v.match(/[\d.]+/g) || [0, 0, 0];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  const mitDeckung = (c, a) => "rgba(" + c[0] + ", " + c[1] + ", " + c[2] + ", " + a + ")";
  // Eine Schattenangabe des Stils ("0 2px 4px Farbe, 0 14px 32px Farbe") in ihre Lagen zerlegt
  function schattenLesen(angabe) {
    const lagen = [];
    for (const teil of angabe.split(/,(?![^(]*\))/)) {
      if (teil.indexOf("inset") >= 0) continue;
      const farbe = (teil.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/i) || [""])[0];
      const zahlen = teil.replace(farbe, "").match(/-?[\d.]+/g) || [];
      if (farbe && zahlen.length >= 2) lagen.push({ x: Number(zahlen[0]), y: Number(zahlen[1]), r: Number(zahlen[2]) || 0, farbe });
    }
    return lagen;
  }
  const SCHRIFT = new Map();     // Schriftangabe eines Etiketts -> { font, px }
  function farbenLesen() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, sonst) => (cs.getPropertyValue(name) || "").replace(/\s+/g, " ").trim() || sonst;
    const tinte = v("--text", "#101012"), papier = v("--bg", "#f7f6f3");
    const t = rgb(tinte), pp = rgb(papier);
    const dunkel = pp[0] * 0.299 + pp[1] * 0.587 + pp[2] * 0.114 < 128;
    // Die Tafel ist ein Blatt wie jede Karte der Seite (Flaeche mit Licht von oben, Haarlinie,
    // Schatten) und traegt deren Druckmarken; fehlen diese Angaben im Stil, gelten die der Grundschicht.
    const tafel = v("--panel", "#fdfcfa");
    Object.assign(FA, {
      dunkel,
      papier,
      papierWeg: mitDeckung(pp, 0),
      tafel,
      oben: v("--blatt-oben", tafel),
      unten: v("--blatt-unten", tafel),
      tinte,
      matt: v("--muted", "#605f5b"),
      linie: v("--line", v("--border", "#e2dfd8")),
      linie2: v("--border-2", "#a9a69e"),
      marke: v("--marke", v("--border-2", "#a9a69e")),
      rot: v("--vip", "#b3261e"),
      gruen: v("--ok", "#2e7d4f"),
      naht: mitDeckung(t, 0.5),
      punkt: mitDeckung(t, dunkel ? 0.3 : 0.26),
      kante: "rgba(255, 255, 255, 0.08)",
      rahmen: dunkel ? v("--border-2", "#46464a") : v("--border-2", "#a9a69e"),
      schatten: schattenLesen(v("--schatten-hebt", v("--shadow-2", ""))),
      t,
      serif: v("--serif", "Georgia, serif"),
      monoSeite: v("--mono", "Consolas, monospace"),
    });
    farbStand++;
    // Die Bilder zeichnen Nebensachen in den Randfarben der Seite. Auf der Tafel sind die
    // kaum zu sehen (Kontrast 1,2 bis 2,3): hier stehen dafuer zwei Stufen der Tinte.
    // "grund" ist fuer die Bilder die Farbe der Tafel; der Stift radiert damit (siehe dort).
    Object.assign(F, {
      grund: FA.unten,
      tinte,
      matt: FA.matt,
      rand: mitDeckung(t, dunkel ? 0.22 : 0.18),
      rand2: mitDeckung(t, dunkel ? 0.46 : 0.42),
      rot: FA.rot,
      gruen: FA.gruen,
      // Die Schrift der Instrumente: die Mono-Schrift des Geraets vor der der Seite (deren Angabe
      // faellt auf Geraeten ohne ihre erste Wahl auf eine Schreibmaschinenschrift zurueck); der
      // Stil der Buehne nennt die Reihe (--tafel-mono)
      mono: ((getComputedStyle(abschnitt).getPropertyValue("--tafel-mono") || "").replace(/\s+/g, " ").trim()) || v("--mono", "Consolas, monospace"),
      sans: v("--sans", "system-ui, sans-serif"),
    });
    SCHRIFT.clear();
  }
  const mono = (px, gewicht) => `${gewicht || 500} ${px}px ${F.mono}`;
  const sans = (px, gewicht) => `${gewicht || 600} ${px}px ${F.sans}`;
  const monoSeite = (px) => `500 ${px}px ${FA.monoSeite}`;   // wie die Kopfzeile der Seite (fuer das Zeichen am Ende)
  // Die Beschriftungen der Bilder (k.mono) rasten auf die Skala der Seite ein (Label 11,
  // Caption 13, Klein 15, Text 17). Die Bilder nennen 10 bis 14 px: auf einer kleinen
  // Tafel bleibt es dabei, auf einer grossen steht alles eine Stufe hoeher.
  const SCHRIFT_REIHE = [11, 13, 15, 17];
  const einrasten = (px) => SCHRIFT_REIHE.reduce((best, s) => {
    const d = Math.abs(s - px), db = Math.abs(best - px);
    return d < db || (d === db && s > best) ? s : best;   // bei Gleichstand die groessere Stufe
  }, SCHRIFT_REIHE[0]);
  // ... und wo die Woerter eines Bildes auf einer schmalen Tafel sonst aneinanderstiessen oder
  // ueber den Rand liefen, stehen alle seine Etiketten um denselben kleinen Anteil enger
  // (schriftEng, aus dem Probelauf des Bildes).
  let schriftFaktor = 1, schriftEng = 1;
  function monoBild(px, gewicht) {
    const gr = Math.round(einrasten(px * schriftFaktor) * schriftEng * 10) / 10;
    const s = mono(gr, gewicht);
    if (!SCHRIFT.has(s)) SCHRIFT.set(s, { font: s, px: gr });
    return s;
  }
  // Eine Schriftangabe, die nicht aus k.mono kommt, gilt in den Massen des Bildes
  function schriftVon(font, sx) {
    const bekannt = SCHRIFT.get(font);
    if (bekannt) return bekannt;
    const m = /(\d+(?:\.\d+)?)px/.exec(font);
    const px = (m ? Number(m[1]) : 12) * sx;
    return { font: m ? font.replace(m[0], px.toFixed(2) + "px") : font, px };
  }
  const BREITEN = new Map();
  function breite(font, s) {
    const key = font + "\n" + s;
    let w = BREITEN.get(key);
    if (w === undefined) {
      if (BREITEN.size > 900) BREITEN.clear();   // Zaehler in den Bildern erzeugen laufend neue Texte
      ctx.font = font;
      w = ctx.measureText(s).width;
      BREITEN.set(key, w);
    }
    return w;
  }

  // ---- Groesse und Anordnung ----
  let B = 0, H = 0, dpr = 1, klein = false;
  let stufe = 3;                 // Guete 3..0, vom Regler in der Schleife gesetzt
  let art = "stapel";            // "seite" = Text links, Tafel rechts; "stapel" = Tafel ueber dem Text; "still"
  let TAFELN = [];               // je Bild das Rechteck der Tafel auf der Buehne
  let RAUM = [];                 // je Bild: Massstab und Zeichenflaeche
  let BAU = { kompakt: false, breit: false, kopf: 0, fuss: 0, ix: 20 };
  let textHoehen = [];
  let grundDa = false, schattenDa = false;
  let LUFT = 24;                 // zwischen Tafel und Text (auf einer niedrigen Buehne weniger)
  // Darunter gibt es fuer ein Bild keine Tafel: der Text geht vor. (Auf dem kleinsten Handy laesst
  // ein langer englischer Text sonst gerade ein Bild ohne Tafel, waehrend alle anderen eine haben;
  // eine schmale stille Tafel haelt den Takt der Folge besser als ein Loch.)
  const MIND = 72;
  const rund = (v) => Math.round(v * dpr) / dpr;   // auf ganze Geraetepunkte
  let masse = "";                // woran sich zeigt, ob sich an der Anordnung etwas geaendert hat
  function groesseAnpassen(zwang) {
    const r = leinwand.getBoundingClientRect();
    const b = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const d = Math.min(window.devicePixelRatio || 1, stufe >= 2 ? 2 : stufe === 1 ? 1.5 : 1);
    if (b !== B || h !== H || d !== dpr) {
      B = b; H = h; dpr = d;
      leinwand.width = Math.round(B * dpr);
      leinwand.height = Math.round(H * dpr);
      const w = leinwand.width, hh = leinwand.height;
      daten.c.width = w; daten.c.height = hh;
      halbe.c.width = Math.ceil(w / 2); halbe.c.height = Math.ceil(hh / 2);
      viertel.c.width = Math.ceil(w / 4); viertel.c.height = Math.ceil(hh / 4);
      achtel.c.width = Math.ceil(w / 8); achtel.c.height = Math.ceil(hh / 8);
      schattenDa = false;
    }
    klein = B < 700;
    textHoehen = texte.map((el) => el.offsetHeight || 160);
    const alt = RAUM;
    geometrie();
    zugabeMessen();
    // Dieselben Tafeln wie zuvor: Grund, Probelaeufe und Gemerktes gelten weiter (die Buehne meldet
    // sich oft, ohne dass sich etwas geaendert hat)
    const neu = dpr + "|" + B + "|" + H + "|" + art + "|" + BAU.kopf + "|" + BAU.fuss + "|" + TAFELN.map((t) => t.x + "," + t.y + "," + t.b + "," + t.h).join(";");
    if (neu === masse && !zwang && alt.length === RAUM.length) { RAUM = alt; return; }
    masse = neu;
    grundDa = false;
    teilchen = null;
    merk.clear();
    BREITEN.clear();
    UMBRUCH.clear();
    for (const karte of KITSATZ) karte.clear();
  }
  function geometrie() {
    const n = ZEICHNER.length;
    const cs = getComputedStyle(buehne);
    const wert = (name) => (cs.getPropertyValue(name) || "").trim();
    const box = texte[0] ? texte[0].parentElement : null;
    art = reduziert.matches ? "still" : wert("--tafel-art") === "seite" ? "seite" : "stapel";
    TAFELN = [];
    if (art === "seite" && box) {
      // Text links, Tafel rechts: die Spalte des Textes setzt der Stil, die Tafel nimmt den Rest
      // bis zum selben Rand. Unten rechts bleibt Platz fuer den Knopf der Fragen-Blase.
      const lr = leinwand.getBoundingClientRect(), tr = box.getBoundingClientRect();
      const rand = Math.max(16, tr.left - lr.left);
      const x = rund(tr.right - lr.left + (parseFloat(wert("--tafel-steg")) || 64));
      const b = rund(Math.max(160, B - x - rand));
      const kurz = H < 560;
      // eine breite Tafel im Format 4:3; eine schmale fast quadratisch, wie die Bilder es vom Handy kennen
      const format = clamp(misch(0.95, 0.75, (b - 400) / 320), 0.75, 0.95);
      const h = rund(Math.max(96, Math.min(kurz ? H - 96 : H - 160, b * format)));
      const y = rund(kurz ? 16 : (H - h) / 2);
      for (let i = 0; i < n; i++) TAFELN.push({ x, y, b, h });
    } else if (art === "still") {
      const rand = B < 600 ? 20 : 48;
      const y = rund(B < 600 ? 20 : 32);
      const b = rund(Math.min(B - 2 * rand, 960)), h = rund(Math.max(96, H - y - 8));
      for (let i = 0; i < n; i++) TAFELN.push({ x: rand, y, b, h });
    } else {
      // Tafel ueber dem Text: so breit wie der Textblock eingerueckt ist, so hoch, wie der
      // Text des Bildes Platz laesst (sein Abstand vom unteren Rand steht im Stil: dort
      // sitzt auf schmalen Schirmen der Knopf der Fragen-Blase)
      const links = texte[0] ? parseFloat(getComputedStyle(texte[0]).left) : NaN;
      const rand = rund(links > 0 ? links : klein ? 20 : 48);
      const unten = (box && parseFloat(getComputedStyle(box).bottom)) || 56;
      const eng = H < 600;     // kleines Handy: jeder Punkt Hoehe gehoert der Tafel
      const oben = rund(eng ? 12 : rand < 32 ? 20 : 32);
      LUFT = eng ? 16 : 24;
      for (let i = 0; i < n; i++) {
        const h = H - (textHoehen[i] || 200) - unten - LUFT - oben;
        TAFELN.push({ x: rand, y: oben, b: rund(Math.max(120, B - 2 * rand)), h: h < MIND ? 0 : rund(h) });
      }
    }
    // Der Bau gilt fuer alle Tafeln einer Seite (sonst spraengen die Leisten von Bild zu Bild):
    // ist eine Tafel niedrig, haben alle keine Leisten. Die dichte Form der Zeichnung (k.kompakt,
    // hoechstens zwei Etiketten) entscheidet dagegen jede Tafel fuer sich (raumVon): eine hohe
    // Tafel zeigt ihre Woerter, auch wenn eine andere derselben Seite niedrig ist.
    let hmin = Infinity;
    for (const t of TAFELN) if (t.h > 0) hmin = Math.min(hmin, t.h);
    const breit = TAFELN[0].b >= 600;
    const kompakt = hmin < 200;
    BAU = {
      kompakt,
      breit,
      kopf: kompakt ? 0 : breit ? 28 : 24,
      fuss: kompakt || art === "stapel" || !breit ? 0 : 28,
      ix: breit ? 24 : 20,     // Einzug der Nummer in der Kopfleiste
    };
    RAUM = TAFELN.map((t, i) => raumVon(t, i));
  }
  // Die Bilder sind fuer eine Leinwand von etwa 390 Punkten Breite entworfen, mit 20 Punkten
  // Rand um ihre Flaeche (ihre Fassung fuer kleine Schirme: kurze Woerter, dichte Anordnung).
  // Auf einer grossen Tafel zeichnen sie in denselben Massen und werden als Ganzes vergroessert;
  // die Schrift der Etiketten waechst nicht mit, sie bleibt auf der Skala der Seite.
  const RX = 20, RY = 14;        // Rand der Flaeche A in der Zeichenflaeche, in den Massen des Bildes
  function raumVon(t, i) {
    const pb = t.b, ph = Math.max(0, t.h - BAU.kopf - BAU.fuss);
    // Auf der schmalen Tafel eines Handys zaehlt jeder Punkt Breite: dort ist der Rand schmaler,
    // sonst stehen die Woerter zu dicht.
    const rx = pb < 480 ? 12 : RX;
    let z = clamp(Math.min(pb / (440 + 2 * rx), ph / (330 + 2 * RY)), 1, 1.6);
    const braucht = Math.max(120, HOEHE[i] || 0);  // so hoch muss die Flaeche in den Massen des Bildes sein
    if (ph / z - 2 * RY < braucht) z = ph / (braucht + 2 * RY);
    if (pb / z - 2 * rx < 280) z = Math.min(z, pb / (280 + 2 * rx));   // und so breit
    z = Math.max(0.2, z);
    return {
      z,
      s: z < 1 ? Math.max(0.7, z) : z < 1.08 ? 1 : z < 1.35 ? 1.15 : 1.3,   // Strichstaerke
      pb, ph,
      Bv: pb / z, Hv: ph / z,
      A: { x: rx, y: RY, b: pb / z - 2 * rx, h: ph / z - 2 * RY },
      schrift: pb < 480 ? 1 : pb < 900 ? 1.2 : 1.4,   // Stufe der Etiketten: 11/13, 13/15 oder 15/17 px
      pad: BAU.breit ? 10 : 5,
      stumm: ph < 110,                             // auf einer winzigen Tafel nur die Zeichnung (und hoechstens der Haken, siehe kitSetzen)
      kompakt: t.h < 200,                          // die dichte Form, je Tafel
    };
  }

  // ---- Der Stift: was die Bilder als ctx bekommen ----
  // Er nimmt die Zeichenbefehle der Bilder an, rechnet sie aus den Massen des Bildes in die
  // der Leinwand um und legt sie auf die richtige Ebene. Der Zustand (Farbe, Staerke,
  // Deckkraft, Verschiebung) steht hier und nicht im Kontext, damit beide Ebenen denselben
  // sehen; nur die Schnittmaske (clip) liegt in den Kontexten selbst.
  const st = { sx: 1, tx: 0, ty: 0, ss: "#000", fs: "#000", lw: 1, cap: "butt", join: "round", alpha: 1, dash: null, font: "10px sans-serif", align: "left", basis: "alphabetic" };
  const stapel = [];
  const pf = [];                 // der laufende Pfad als Zahlenreihe (Befehl, Werte ...)
  let nurLinien = true;          // der Pfad besteht nur aus moveTo/lineTo
  let gruppe = null;             // das Bild, das gerade zeichnet
  let fremd = false;             // ein Bild hat sich eine Ebene direkt geholt (k.ebene)
  let dStrich = false;           // die Daten-Ebene traegt gerade ein Strichmuster
  let probe = null;              // Probelauf: nichts zeichnen, nur merken, wie weit das Bild reicht
  const LEER = [];
  const DUENN = 9;               // gefuellte Rechtecke bis zu dieser Dicke gelten als Strich
  const PUNKT = 16;              // gefuellte Formen bis zu dieser Groesse als Marke
  function eigen() {
    if (!fremd) return;
    fremd = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // Strichstaerke nach Rolle: Haarlinie (bleibt ein Punkt), Kurve und Zeichen (2 Punkte mal
  // Massstab), kraeftig; Signalfarbe immer duenner als Tinte -- Farbe ist Lampe und Marke,
  // nicht Flaeche
  function strich() {
    const roh = st.lw, s = gruppe ? gruppe.raum.s : 1;
    if (st.ss === F.rot || st.ss === F.gruen) return clamp(roh, 1, 1.5) * Math.min(s, 1.15);
    if (roh <= 1.05) return 1;
    if (roh < 1.9) return roh * 1.3333 * s;
    return Math.min(3.6, roh * 1.5 * s);
  }
  function pfadAuf(c) {
    c.beginPath();
    for (let i = 0; i < pf.length;) {
      switch (pf[i]) {
        case 0: c.moveTo(pf[i + 1], pf[i + 2]); i += 3; break;
        case 1: c.lineTo(pf[i + 1], pf[i + 2]); i += 3; break;
        case 2: c.arc(pf[i + 1], pf[i + 2], pf[i + 3], pf[i + 4], pf[i + 5], pf[i + 6] === 1); i += 7; break;
        case 3: c.rect(pf[i + 1], pf[i + 2], pf[i + 3], pf[i + 4]); i += 5; break;
        case 4: c.closePath(); i += 1; break;
        case 5: c.quadraticCurveTo(pf[i + 1], pf[i + 2], pf[i + 3], pf[i + 4]); i += 5; break;
        default: c.bezierCurveTo(pf[i + 1], pf[i + 2], pf[i + 3], pf[i + 4], pf[i + 5], pf[i + 6]); i += 7;
      }
    }
  }
  // Besteht der Pfad nur aus waagrechten und senkrechten Stuecken?
  function gerade() {
    const n = pf.length;
    if (!nurLinien || n < 6 || n > 240) return false;
    for (let i = 3; i < n; i += 3) {
      if (pf[i] === 0) continue;
      if (Math.abs(pf[i + 1] - pf[i - 2]) > 0.01 && Math.abs(pf[i + 2] - pf[i - 1]) > 0.01) return false;
    }
    return true;
  }
  // ... dann liegt jeder Strich genau auf den Geraetepunkten (sonst verteilt sich eine
  // Haarlinie auf zwei Reihen und wird grau und weich)
  function pfadGerade(c, wd) {
    const hf = wd & 1 ? 0.5 : 0, n = pf.length;
    c.beginPath();
    for (let i = 0; i < n; i += 3) {
      const x = pf[i + 1], y = pf[i + 2];
      let waag = false, senk = false;
      if (pf[i] === 1) { if (Math.abs(pf[i - 1] - y) <= 0.01) waag = true; else senk = true; }
      if (i + 3 < n && pf[i + 3] === 1) { if (Math.abs(pf[i + 5] - y) <= 0.01) waag = true; else senk = true; }
      const X = (senk ? Math.round(x * dpr - hf) + hf : Math.round(x * dpr)) / dpr;
      const Y = (waag ? Math.round(y * dpr - hf) + hf : Math.round(y * dpr)) / dpr;
      if (pf[i] === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    }
  }
  // (die Zeichnung allein, ohne Etiketten, steht in z0: ein Bild ohne Woerter wird nach ihr ausgerichtet)
  function mass(x0, y0, x1, y1) {
    const z = probe.z0;
    if (x0 < z[0]) z[0] = x0;
    if (y0 < z[1]) z[1] = y0;
    if (x1 > z[2]) z[2] = x1;
    if (y1 > z[3]) z[3] = y1;
    massMit(x0, y0, x1, y1);
  }
  function massMit(x0, y0, x1, y1) {
    if (x0 < probe.x0) probe.x0 = x0;
    if (y0 < probe.y0) probe.y0 = y0;
    if (x1 > probe.x1) probe.x1 = x1;
    if (y1 > probe.y1) probe.y1 = y1;
  }
  function pfadGroesse(messen) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const p2 = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    for (let i = 0; i < pf.length;) {
      switch (pf[i]) {
        case 0: case 1: p2(pf[i + 1], pf[i + 2]); i += 3; break;
        case 2: p2(pf[i + 1] - pf[i + 3], pf[i + 2] - pf[i + 3]); p2(pf[i + 1] + pf[i + 3], pf[i + 2] + pf[i + 3]); i += 7; break;
        case 3: p2(pf[i + 1], pf[i + 2]); p2(pf[i + 1] + pf[i + 3], pf[i + 2] + pf[i + 4]); i += 5; break;
        case 4: i += 1; break;
        case 5: p2(pf[i + 1], pf[i + 2]); p2(pf[i + 3], pf[i + 4]); i += 5; break;
        default: p2(pf[i + 1], pf[i + 2]); p2(pf[i + 3], pf[i + 4]); p2(pf[i + 5], pf[i + 6]); i += 7;
      }
    }
    if (messen && x1 >= x0) mass(x0, y0, x1, y1);
    return Math.max(x1 - x0, y1 - y0);
  }
  function strichSetzen(w) {
    dctx.globalAlpha = st.alpha;
    dctx.strokeStyle = st.ss;
    dctx.lineWidth = w;
    dctx.lineCap = st.cap;
    dctx.lineJoin = st.join;
    if (st.dash) { dctx.setLineDash(st.dash.map((v) => v * st.sx)); dStrich = true; }
    else if (dStrich) { dctx.setLineDash(LEER); dStrich = false; }
  }
  // Mit der Farbe der Tafel fuellt ein Bild, um etwas darunter zu verdecken: Hier wird an der
  // Stelle die Daten-Ebene ausradiert, dann bleibt der Grund mit Korn und Raster zu sehen.
  function radieren(fuellen) {
    dctx.globalCompositeOperation = "destination-out";
    dctx.globalAlpha = st.alpha;
    dctx.fillStyle = "#000";
    fuellen();
    dctx.globalCompositeOperation = "source-over";
  }
  const stift = {
    canvas: leinwand,
    save() {
      stapel.push({ sx: st.sx, tx: st.tx, ty: st.ty, ss: st.ss, fs: st.fs, lw: st.lw, cap: st.cap, join: st.join, alpha: st.alpha, dash: st.dash, font: st.font, align: st.align, basis: st.basis });
      if (probe) return;
      eigen(); dctx.save(); ctx.save();
    },
    restore() {
      const s = stapel.pop();
      if (!s) return;
      Object.assign(st, s);
      if (probe) return;
      eigen(); dctx.restore(); ctx.restore();
    },
    translate(x, y) { st.tx += x * st.sx; st.ty += y * st.sx; },
    scale(a) { st.sx *= a; },
    beginPath() { pf.length = 0; nurLinien = true; },
    moveTo(x, y) { pf.push(0, x * st.sx + st.tx, y * st.sx + st.ty); },
    lineTo(x, y) { pf.push(1, x * st.sx + st.tx, y * st.sx + st.ty); },
    arc(x, y, r, a0, a1, gegen) { nurLinien = false; pf.push(2, x * st.sx + st.tx, y * st.sx + st.ty, r * st.sx, a0, a1, gegen ? 1 : 0); },
    rect(x, y, w, h) { nurLinien = false; pf.push(3, x * st.sx + st.tx, y * st.sx + st.ty, w * st.sx, h * st.sx); },
    closePath() { nurLinien = false; pf.push(4); },
    quadraticCurveTo(a, b, x, y) { nurLinien = false; pf.push(5, a * st.sx + st.tx, b * st.sx + st.ty, x * st.sx + st.tx, y * st.sx + st.ty); },
    bezierCurveTo(a, b, c, d, x, y) { nurLinien = false; pf.push(6, a * st.sx + st.tx, b * st.sx + st.ty, c * st.sx + st.tx, d * st.sx + st.ty, x * st.sx + st.tx, y * st.sx + st.ty); },
    stroke() {
      if (!(st.alpha > 0) || !pf.length) return;
      if (probe) { pfadGroesse(true); return; }
      eigen();
      const w = strich();
      if (gerade()) {
        const wd = Math.max(1, Math.round(w * dpr));
        strichSetzen(wd / dpr);
        pfadGerade(dctx, wd);
      } else {
        strichSetzen(w);
        pfadAuf(dctx);
      }
      dctx.stroke();
    },
    fill() {
      if (!(st.alpha > 0) || !pf.length) return;
      if (probe) { pfadGroesse(true); return; }
      eigen();
      if (st.fs === F.grund) { pfadAuf(dctx); radieren(() => dctx.fill()); return; }
      const c = pfadGroesse() <= PUNKT ? dctx : ctx;
      pfadAuf(c);
      c.globalAlpha = st.alpha;
      c.fillStyle = st.fs;
      c.fill();
    },
    clip() { if (probe) return; eigen(); pfadAuf(dctx); dctx.clip(); pfadAuf(ctx); ctx.clip(); },
    fillRect(x, y, w, h) {
      if (!(st.alpha > 0)) return;
      let X = x * st.sx + st.tx, Y = y * st.sx + st.ty, W = w * st.sx, Hh = h * st.sx;
      if (W < 0) { X += W; W = -W; }
      if (Hh < 0) { Y += Hh; Hh = -Hh; }
      if (!(W > 0) || !(Hh > 0)) return;
      if (probe) { mass(X, Y, X + W, Y + Hh); return; }
      eigen();
      const x0 = Math.round(X * dpr) / dpr, y0 = Math.round(Y * dpr) / dpr;
      const ww = Math.max(1 / dpr, Math.round((X + W) * dpr) / dpr - x0), hh = Math.max(1 / dpr, Math.round((Y + Hh) * dpr) / dpr - y0);
      if (st.fs === F.grund) { radieren(() => dctx.fillRect(x0, y0, ww, hh)); return; }
      const c = Math.min(W, Hh) <= DUENN ? dctx : ctx;
      c.globalAlpha = st.alpha;
      c.fillStyle = st.fs;
      c.fillRect(x0, y0, ww, hh);
      // gemerkt fuer die Etiketten: auf einer deckenden Flaeche waere Tinte nicht zu lesen
      if (gruppe && st.alpha >= 0.6 && st.fs !== F.rand && st.fs !== F.rand2 && Math.min(ww, hh) > 4) gruppe.flaechen.push(x0 - gruppe.ox, y0 - gruppe.oy, x0 + ww - gruppe.ox, y0 + hh - gruppe.oy);
    },
    strokeRect(x, y, w, h) {
      if (!(st.alpha > 0)) return;
      if (probe) {
        const a0 = Math.min(x, x + w) * st.sx + st.tx, b0 = Math.min(y, y + h) * st.sx + st.ty, a1 = Math.max(x, x + w) * st.sx + st.tx, b1 = Math.max(y, y + h) * st.sx + st.ty;
        mass(a0, b0, a1, b1);
        // ein kleiner Kasten ist ein Zeichen (Zettel, Feld): kein ruhendes Etikett soll auf ihm liegen
        if (a1 - a0 <= 36 && b1 - b0 <= 36 && st.alpha > 0.3) probe.kaesten.push(a0, b0, a1, b1, probe.mal);
        return;
      }
      eigen();
      // ein Kasten ist Geraet, keine Kurve: er waechst mit dem Massstab, aber ohne den Zuschlag der Kurven
      const roh = st.lw, farbig = st.ss === F.rot || st.ss === F.gruen;
      const wr = roh <= 1.05 ? 1 : farbig ? Math.min(roh, 1.5) : Math.min(2.4, roh * (gruppe ? gruppe.raum.s : 1));
      const wd = Math.max(1, Math.round(wr * dpr)), hf = wd & 1 ? 0.5 : 0;
      const sn = (v) => (Math.round(v * dpr - hf) + hf) / dpr;
      const x0 = sn(x * st.sx + st.tx), y0 = sn(y * st.sx + st.ty), x1 = sn((x + w) * st.sx + st.tx), y1 = sn((y + h) * st.sx + st.ty);
      strichSetzen(wd / dpr);
      dctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      // gemerkt fuer die Etiketten: ein Wort in einem Kasten gehoert zu ihm
      if (gruppe) gruppe.rahmen.push(Math.min(x0, x1) - gruppe.ox, Math.min(y0, y1) - gruppe.oy, Math.max(x0, x1) - gruppe.ox, Math.max(y0, y1) - gruppe.oy, st.ss === F.rot ? 2 : st.ss === F.gruen ? 3 : 0);
    },
    clearRect(x, y, w, h) { if (probe) return; eigen(); dctx.clearRect(x * st.sx + st.tx, y * st.sx + st.ty, w * st.sx, h * st.sx); },
    setLineDash(a) { st.dash = a && a.length ? a.slice() : null; },
    getLineDash() { return st.dash ? st.dash.slice() : []; },
    measureText(s) {
      const f = schriftVon(st.font, st.sx);
      s = String(s);
      const w = gesetzt.size ? gesetzt.get(f.font + "\n" + s) : undefined;
      return { width: (w !== undefined ? w : breite(f.font, s)) / st.sx };
    },
    fillText(s, x, y) { etikettNeu(s, x, y, st.font, st.fs, st.align, st.basis, 2); },
    strokeText() {},
    get globalAlpha() { return st.alpha; },
    // wie der echte Kontext: Werte ausserhalb 0..1 gelten nicht (die Bilder teilen nach dem Malen wieder durch ihren Faktor)
    set globalAlpha(v) { if (v >= 0 && v <= 1) st.alpha = v; else if (v > 1 && v < 1.000001) st.alpha = 1; },
    get strokeStyle() { return st.ss; }, set strokeStyle(v) { st.ss = v; },
    get fillStyle() { return st.fs; }, set fillStyle(v) { st.fs = v; },
    get lineWidth() { return st.lw; }, set lineWidth(v) { if (v > 0) st.lw = v; },
    get lineCap() { return st.cap; }, set lineCap(v) { st.cap = v; },
    get lineJoin() { return st.join; }, set lineJoin(v) { st.join = v; },
    get font() { return st.font; }, set font(v) { st.font = v; },
    get textAlign() { return st.align; }, set textAlign(v) { st.align = v; },
    get textBaseline() { return st.basis; }, set textBaseline(v) { st.basis = v; },
    get globalCompositeOperation() { return "source-over"; }, set globalCompositeOperation(v) {},
  };

  // ---- Die Etiketten ----
  // text(), textHalten() und textFrei() der Bilder malen nicht sofort: Sie melden ein
  // Etikett an. Gesetzt wird es nach dem Bild -- in der Tafel gehalten, mit Lampe statt
  // Farbe, die Daten-Ebene darunter ausgespart -- und gezeichnet zuletzt, scharf ueber allem.
  const etiketten = [];
  const merk = new Map();        // je Etikett: wo es im letzten Bild stand und ob es wandert
  const NORM = new Map();        // Text -> Schluessel ohne Ziffern (Zaehler behalten ihr Etikett)
  const zaehl = new Map();       // wie oft derselbe Text in diesem Bild schon kam
  const gesetzt = new Map();     // Schrift und Text -> Breite, wie das Etikett wirklich gesetzt ist
  const KLEINER = new Map();     // Schriftangabe in anderer Groesse
  const LAMPE = 7, LAMPE_PLATZ = 14;
  let bildNr = 0;
  function imRahmen(g, x, y) {
    const r = g.rahmen;
    for (let i = 0; i < r.length; i += 5) {
      if (x >= r[i] - 2 && x <= r[i + 2] + 2 && y >= r[i + 1] - 2 && y <= r[i + 3] + 6) return i;
    }
    return -1;
  }
  // Steht auf der Zeile eines Etiketts zwischen x0 und x1 schon etwas -- ein Etikett dieses Bildes
  // oder ein Kasten?
  function imWeg(g, x0, x1, y, px) {
    for (let n = g.von; n < etiketten.length; n++) {
      const v = etiketten[n];
      if (Math.abs(v.y - y) > px * 0.7 || !(v.a > 0.3)) continue;
      const l = v.lage === "right" ? v.x - v.w - v.vor : v.lage === "center" ? v.x - (v.w + v.vor) / 2 : v.x;
      if (l < x1 && l + v.w + v.vor > x0 - 4) return true;
    }
    const r = g.rahmen;
    for (let i = 0; i < r.length; i += 5) {
      if (r[i] < x1 && r[i + 2] > x0 - 2 && r[i + 1] < y + px * 0.4 && r[i + 3] > y - px * 0.9) return true;
    }
    return false;
  }
  const UMBRUCH = new Map();     // Schrift, Platz und Text -> Zeilen (ein Etikett bricht in jedem Bild gleich um)
  function umbrechen(s, font, platz) {
    const key = font + "\n" + Math.round(platz * 2) + "\n" + s;
    let zeilen = UMBRUCH.get(key);
    if (zeilen) return zeilen;
    if (UMBRUCH.size > 300) UMBRUCH.clear();
    zeilen = [];
    const woerter = s.split(" ");
    let z = "";
    for (const wort of woerter) {
      const probeZeile = z ? z + " " + wort : wort;
      if (z && breite(font, probeZeile) > platz) { zeilen.push(z); z = wort; } else z = probeZeile;
    }
    if (z) zeilen.push(z);
    // Zwei Zeilen: so teilen, dass beide etwa gleich lang sind -- kein einzelnes Wort allein in der zweiten
    if (zeilen.length === 2 && woerter.length > 2) {
      let best = Infinity, wo = 0;
      for (let i = 1; i < woerter.length; i++) {
        const a = breite(font, woerter.slice(0, i).join(" ")), b = breite(font, woerter.slice(i).join(" "));
        if (a <= platz && b <= platz && Math.max(a, b) < best) { best = Math.max(a, b); wo = i; }
      }
      if (wo) zeilen = [woerter.slice(0, wo).join(" "), woerter.slice(wo).join(" ")];
    }
    UMBRUCH.set(key, zeilen);
    return zeilen;
  }
  function kleiner(font, faktor) {
    const key = font + "@" + faktor.toFixed(2);
    let f = KLEINER.get(key);
    if (!f) {
      if (KLEINER.size > 200) KLEINER.clear();
      f = font.replace(/(\d+(?:\.\d+)?)px/, (m, px) => (Number(px) * faktor).toFixed(2) + "px");
      KLEINER.set(key, f);
    }
    return f;
  }
  // Ein Etikett anmelden. Schon hier steht fest, wie breit es gesetzt wird (ein langes ruhendes
  // Etikett bricht am Rand der Tafel in zwei Zeilen um): Die Bilder messen ihre Texte gleich
  // nach dem Schreiben, um einen Haken dahinter zu setzen -- sie bekommen die gesetzte Breite.
  function etikettNeu(s, x, y, font, farbe, lage, basis, weise) {
    const g = gruppe;
    if (!g || s === null || s === undefined || !(st.alpha > 0.004)) return;
    s = String(s);
    if (!s) return;
    const f = schriftVon(font, st.sx);
    lage = lage || "left"; basis = basis || "alphabetic";
    if (probe) {
      // im Probelauf zaehlt das Etikett mit seiner Groesse in den Massen des Bildes
      const w = breite(f.font, s) / probe.z, px = f.px / probe.z, X = x * st.sx + st.tx, Y = y * st.sx + st.ty;
      const xl = lage === "right" ? X - w : lage === "center" ? X - w / 2 : X;
      const yo = basis === "middle" ? Y - px * 0.5 : basis === "top" ? Y : Y - px * 0.8;
      massMit(xl, yo, xl + w, yo + px * 1.1);
      const mal = zaehl.get(s) || 0;
      zaehl.set(s, mal + 1);
      probe.liste.push({ key: s.replace(/[0-9]+/g, "#") + "|" + mal, x: X, y: yo, w, px, lage, vor: weise !== 2 && (farbe === F.rot || farbe === F.gruen) ? LAMPE_PLATZ / probe.z : 0, nach: 0, mal: probe.mal, fest: true });
      return;
    }
    const R = g.raum, X = x * st.sx + st.tx - g.ox, Y = y * st.sx + st.ty - g.oy;
    const rolle = farbe === F.rot ? 2 : farbe === F.gruen ? 3 : farbe === F.tinte ? 0 : 1;   // 0 Tinte, 1 Grau, 2 Stoerung, 3 frei
    // wandert das Etikett, und in welcher Richtung? (gemerkt ueber die Bilder hinweg; ein
    // Zaehler im Text aendert den Schluessel nicht)
    let norm = NORM.get(s);
    if (norm === undefined) { if (NORM.size > 600) NORM.clear(); norm = s.replace(/[0-9]+/g, "#"); NORM.set(s, norm); }
    const grundKey = g.i + "|" + norm;
    const mal = zaehl.get(grundKey) || 0;
    zaehl.set(grundKey, mal + 1);
    const key = grundKey + "|" + mal;
    let m = merk.get(key), neu = false;
    if (!m) { m = { x: X, y: Y, quer: false, hoch: false, bild: bildNr }; merk.set(key, m); neu = true; }
    else {
      if (m.bild >= bildNr - 2) {
        if (Math.abs(X - m.x) > 0.05) m.quer = true;
        if (Math.abs(Y - m.y) > 0.05) m.hoch = true;
      }
      m.x = X; m.y = Y; m.bild = bildNr;
    }
    const kasten = imRahmen(g, X, Y);
    // Lampe statt Farbe; mehrere farbige Zeilen untereinander sind ein Satz mit einer Lampe;
    // in einem Kasten derselben Farbe ist der Kasten die Lampe
    let lampeArt = 0, forts = false, vor = 0;
    const v = etiketten.length > g.von ? etiketten[etiketten.length - 1] : null;
    // Steht das Etikett als naechste Zeile genau unter dem vorigen, und ist das umbrochen? Dann
    // rueckt es um dessen zusaetzliche Zeilen tiefer, statt auf ihnen zu liegen.
    const gestapelt = !!v && v.lage === lage && Math.abs(v.x - X) < 0.75 && Y - v.y > 2 && Y - v.y < v.px * 2.4;
    const schub = gestapelt ? v.schub + (v.zeilen ? (v.zeilen.length - 1) * Math.round(v.px * 1.25) : 0) : 0;
    // ... und musste das vorige nach links ruecken, um in der Tafel zu bleiben, beginnt dieses an
    // derselben Kante (zwei Zeilen eines Satzes mit zwei linken Raendern sind keiner)
    const dx = gestapelt && lage === "left" && kasten < 0 && !m.quer && v.kasten < 0 && !v.m.quer ? Math.min(0, v.dx + Math.min(0, R.pb - R.pad - v.w - v.vor - (v.x + v.dx))) : 0;
    if (rolle >= 2 && weise !== 2 && !(kasten >= 0 && g.rahmen[kasten + 4] === rolle)) {
      if (v && (v.lampe || v.forts) && v.rolle === rolle && v.lage === lage && Math.abs(v.x - X) < 0.75 && Y - v.y > 2 && Y - v.y < f.px * 2.4) {
        forts = true;
        vor = lage === "left" ? LAMPE_PLATZ : 0;
      } else {
        lampeArt = rolle;
        vor = LAMPE_PLATZ;
      }
    }
    let w = breite(f.font, s), zeilen = null, skal = 1;
    const frei = m.quer || kasten >= 0;
    if (kasten >= 0) {
      // in einem Kasten: passt der Text nicht hinein, wird er so viel kleiner gesetzt
      const r = g.rahmen, kb = r[kasten + 2] - r[kasten];
      const platz = lage === "left" ? r[kasten + 2] - 6 - X - vor : lage === "right" ? X - r[kasten] - 6 - vor : kb - 10 - vor;
      if (w > platz && platz > 12) { skal = Math.max(0.72, platz / w); w *= skal; }
    } else if (!frei && !R.stumm) {
      const pad = R.pad, pb = R.pb;
      // folgt dem Etikett ein Haken oder Kreuz (aus dem Probelauf bekannt), braucht der seinen Platz mit
      const nach = lage === "left" && R.nach ? (R.nach.get(norm + "|" + mal) || 0) * R.z : 0;
      const platz = (lage === "left" ? pb - pad - X - dx : lage === "right" ? X - pad : 2 * Math.min(X - pad, pb - pad - X)) - vor - nach;
      if (w > platz + 1) {   // (ein Punkt Spiel, wie im Probelauf)
        // am Platz umbrechen, wenn zwei Zeilen reichen; sonst rueckt das Etikett spaeter als Ganzes
        // in die Tafel (und bricht nur um, wenn es breiter ist als sie)
        const ziel = platz >= Math.max(110, w * 0.52) ? platz : w > pb - 2 * pad - vor ? pb - 2 * pad - vor : 0;
        if (ziel > 0) zeilen = umbrechen(s, f.font, ziel);
        else if (lage === "left" && platz >= 44 && imWeg(g, pb - pad - nach - w - vor, X + dx, Y, f.px)) {
          // Geschoben laege das Etikett auf dem, was links von ihm steht (ein Wort, ein Zeichen):
          // dann zwei Zeilen an seinem Platz, wenn beide dort hineinpassen
          zeilen = umbrechen(s, f.font, platz);
          if (zeilen.length !== 2 || Math.max(breite(f.font, zeilen[0]), breite(f.font, zeilen[1])) > platz) zeilen = null;
        }
        if (zeilen && zeilen.length > 1) { w = 0; for (const z of zeilen) w = Math.max(w, breite(f.font, z)); } else zeilen = null;
      }
    }
    if (zeilen || skal !== 1) gesetzt.set(f.font + "\n" + s, w);
    etiketten.push({
      s, font: skal !== 1 ? kleiner(f.font, skal) : f.font, px: f.px * skal, x: X, y: Y, rolle, lage, basis, a: st.alpha, weise,
      m, neu, kasten, lampe: lampeArt, forts, vor, zeilen, w, schub, dx, loch: false, tx: 0, ty: 0, lx: 0, ly: 0, zh: 0, ganz: 0, oben: 0,
    });
  }
  function text(s, x, y, font, farbe, lage, basis) { etikettNeu(s, x, y, font, farbe, lage, basis, 0); }
  // Jedes Etikett bleibt in der Tafel ("Halten" gilt fuer alle)
  function textHalten(s, x, y, font, farbe, lage, basis) { etikettNeu(s, x, y, font, farbe, lage, basis, 0); }
  // ... und "frei" raeumt einen ganzen Kasten hinter dem Wort statt nur seinen Umriss
  function textFrei(s, x, y, font, farbe, lage, basis) { etikettNeu(s, x, y, font, farbe, lage, basis, 1); }
  // Liegt das Rechteck auf einer deckenden Flaeche des Bildes? Gibt deren Stelle in der Liste, sonst -1.
  function aufFlaeche(g, x0, y0, x1, y1) {
    const f = g.flaechen;
    for (let i = 0; i < f.length; i += 4) {
      if (Math.min(x1, f[i + 2]) - Math.max(x0, f[i]) >= 3 && Math.min(y1, f[i + 3]) - Math.max(y0, f[i + 1]) >= 3) return i;
    }
    return -1;
  }
  // Die Etiketten eines Bildes an ihren Platz setzen
  function etikettenSetzen(g) {
    const R = g.raum, pb = R.pb, ph = R.ph, pad = R.pad;
    for (let n = g.von; n < g.bis; n++) {
      const L = etiketten[n];
      if (R.stumm) { L.a = 0; continue; }
      const px = L.px, m = L.m;
      // Was wandert oder in einem Kasten sitzt, wird in dieser Richtung nicht festgehalten: es
      // kommt und geht mit seiner Sache und verblasst am Rand der Tafel. Alles andere bleibt in
      // der Tafel.
      const freiX = m.quer || L.kasten >= 0, freiY = m.hoch || L.kasten >= 0;
      const auf = L.basis === "middle" ? px * 0.5 : L.basis === "top" ? 0 : px * 0.8;
      const hoch = px * 1.2, zh = Math.round(px * 1.25);   // Folgezeilen dicht an ihrer ersten: sie gehoeren zusammen
      const gesamt = L.w + L.vor;
      const ganz = L.zeilen ? (L.zeilen.length - 1) * zh + hoch : hoch;
      let links = L.lage === "right" ? L.x - gesamt : L.lage === "center" ? L.x - gesamt / 2 : L.x + L.dx;
      let oben = L.y + L.schub - auf;
      const rausX = Math.max(-links, links + gesamt - pb, 0), rausY = Math.max(-oben, oben + hoch - ph, 0);
      if (freiX) { if (rausX > 0) L.a *= 1 - clamp(rausX / 16, 0, 1); }
      else links = clamp(links, pad, Math.max(pad, pb - pad - gesamt));
      if (freiY) { if (rausY > 0) L.a *= 1 - clamp(rausY / 16, 0, 1); }
      else oben = clamp(oben, pad - 2, Math.max(pad - 2, ph - pad + 2 - ganz));
      // beim allerersten Mal ist noch nicht bekannt, ob es wandert: ein Bild lang unsichtbar,
      // statt einmal am Rand aufzublitzen
      if (L.neu && (rausX > 0 || rausY > 0)) L.a = 0;
      // Tinte auf einer deckenden Flaeche: ein ruhendes Etikett rueckt daneben, sonst wird die
      // Flaeche unter ihm ausgespart
      let f = aufFlaeche(g, links, oben + px * 0.1, links + gesamt, oben + px * 0.85 + (ganz - hoch));
      if (f >= 0) {
        if (!freiX && !freiY) {
          const nachLinks = g.flaechen[f] - 6 - gesamt, nachRechts = g.flaechen[f + 2] + 6;
          const wahl = links - nachLinks <= nachRechts - links ? [nachLinks, nachRechts] : [nachRechts, nachLinks];
          for (const x of wahl) {
            if (x >= pad && x + gesamt <= pb - pad && aufFlaeche(g, x, oben + px * 0.1, x + gesamt, oben + px * 0.85 + (ganz - hoch)) < 0) { links = x; f = -1; break; }
          }
        }
        if (f >= 0) L.loch = true;
      }
      L.zh = zh; L.ganz = ganz; L.oben = oben;
      L.lx = links; L.ly = oben + auf - (L.basis === "middle" ? 0 : px * 0.34);   // Mitte der Lampe
      L.tx = links + L.vor; L.ty = oben + auf;
    }
    if (merk.size > 400) { for (const [key, m] of merk) if (m.bild < bildNr - 900) merk.delete(key); }
  }
  function zeileX(L, z) {
    if (L.lage === "left") return L.tx;
    const b = breite(L.font, z);
    return L.lage === "right" ? L.tx + L.w - b : L.tx + (L.w - b) / 2;
  }
  // Unter einem Etikett ist die Daten-Ebene ausgespart (keine Linie laeuft durch ein Wort);
  // die Lampen kommen auf die Daten-Ebene, sie duerfen bei Nacht glimmen
  function etikettenUnterlegen(g) {
    if (g.bis <= g.von) return;
    // wo ein Etikett auf einer deckenden Flaeche liegt, kommt der Grund der Tafel zurueck
    for (let n = g.von; n < g.bis; n++) {
      const L = etiketten[n];
      if (!L.loch || !(L.a > 0.5) || !tafelJetzt) continue;
      const x = rund(g.ox + L.lx - 4), y = rund(g.oy + L.oben - 2), b = rund(L.w + L.vor + 8), h = rund(L.ganz + 4);
      ctx.save();
      ctx.beginPath(); ctx.rect(g.fx, g.fy, g.fb, g.fh); ctx.clip();
      ctx.drawImage(grund.c, (x - tafelJetzt.x) * dpr, (y - tafelJetzt.y) * dpr, b * dpr, h * dpr, x, y, b, h);
      ctx.restore();
    }
    dctx.save();
    dctx.beginPath(); dctx.rect(g.fx, g.fy, g.fb, g.fh); dctx.clip();
    dctx.globalCompositeOperation = "destination-out";
    dctx.fillStyle = "#000"; dctx.strokeStyle = "#000";
    dctx.lineJoin = "round"; dctx.lineWidth = 6;
    dctx.textAlign = "left";
    for (let n = g.von; n < g.bis; n++) {
      const L = etiketten[n];
      if (!(L.a > 0.01)) continue;
      dctx.globalAlpha = Math.min(1, L.a * 1.5);
      if (L.weise === 1) { dctx.fillRect(g.ox + L.tx - 4, g.oy + L.oben - 3, L.w + 8, L.ganz + 4); continue; }
      dctx.font = L.font; dctx.textBaseline = L.basis;
      if (L.zeilen) { for (let j = 0; j < L.zeilen.length; j++) dctx.strokeText(L.zeilen[j], g.ox + zeileX(L, L.zeilen[j]), g.oy + L.ty + j * L.zh); }
      else dctx.strokeText(L.s, g.ox + L.tx, g.oy + L.ty);
    }
    dctx.globalCompositeOperation = "source-over";
    for (let n = g.von; n < g.bis; n++) {
      const L = etiketten[n];
      if (!L.lampe || !(L.a > 0.01)) continue;
      lampeMalen(g.ox + L.lx, g.oy + L.ly, L.lampe, L.a);
    }
    dctx.restore();
  }
  // Die Lampe: rot eckig = Haken, Bruch, abgewiesen; gruen rund = bewiesen. Die Form sagt es
  // noch einmal, fuer alle, die Rot und Gruen nicht trennen.
  function lampeMalen(x, y, welche, a) {
    dctx.globalAlpha = a;
    if (welche === 2) {
      dctx.fillStyle = FA.rot;
      dctx.fillRect(Math.round(x * dpr) / dpr, Math.round((y - LAMPE / 2) * dpr) / dpr, LAMPE, LAMPE);
    } else {
      dctx.fillStyle = FA.gruen;
      dctx.beginPath(); dctx.arc(x + LAMPE / 2, y, LAMPE / 2, 0, Math.PI * 2); dctx.fill();
    }
  }
  function etikettenZeichnen(g) {
    if (g.bis <= g.von) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(g.fx, g.fy, g.fb, g.fh); ctx.clip();
    ctx.textAlign = "left";
    for (let n = g.von; n < g.bis; n++) {
      const L = etiketten[n];
      if (!(L.a > 0.01)) continue;
      ctx.globalAlpha = L.a;
      ctx.fillStyle = L.rolle === 1 ? FA.matt : FA.tinte;
      ctx.font = L.font; ctx.textBaseline = L.basis;
      if (L.zeilen) { for (let j = 0; j < L.zeilen.length; j++) ctx.fillText(L.zeilen[j], g.ox + zeileX(L, L.zeilen[j]), g.oy + L.ty + j * L.zh); }
      else ctx.fillText(L.s, g.ox + L.tx, g.oy + L.ty);
    }
    ctx.restore();
  }

  // ---- Zeichenhilfen fuer die Bilder ----
  function haken(x, y, gr, farbe, a) {
    if (probe) probe.marken.push({ x: x * st.sx + st.tx, y: y * st.sx + st.ty, gr: gr * st.sx, mal: probe.mal });
    stift.save();
    stift.globalAlpha *= a;
    stift.strokeStyle = farbe;
    stift.lineWidth = Math.max(1.5, gr * 0.14);
    stift.lineCap = "round";
    stift.lineJoin = "round";
    stift.beginPath();
    stift.moveTo(x - gr * 0.45, y + gr * 0.02);
    stift.lineTo(x - gr * 0.12, y + gr * 0.36);
    stift.lineTo(x + gr * 0.48, y - gr * 0.36);
    stift.stroke();
    stift.restore();
  }
  function kreuz(x, y, gr, farbe, a) {
    if (probe) probe.marken.push({ x: x * st.sx + st.tx, y: y * st.sx + st.ty, gr: gr * st.sx, mal: probe.mal });
    stift.save();
    stift.globalAlpha *= a;
    stift.strokeStyle = farbe;
    stift.lineWidth = Math.max(1.5, gr * 0.14);
    stift.lineCap = "round";
    stift.beginPath();
    stift.moveTo(x - gr * 0.4, y - gr * 0.4);
    stift.lineTo(x + gr * 0.4, y + gr * 0.4);
    stift.moveTo(x + gr * 0.4, y - gr * 0.4);
    stift.lineTo(x - gr * 0.4, y + gr * 0.4);
    stift.stroke();
    stift.restore();
  }
  // Eine Kursreihe aus Zufall (feste Saat), die sich ohne Sprung wiederholt: der
  // Gang endet, wo er begann -- so kann sie endlos durchs Bild laufen
  function reiheRund(saat, n) {
    const z = zufall(saat);
    const w = [0];
    for (let i = 1; i < n; i++) w.push(w[i - 1] + (z() - 0.5));
    const ende = w[n - 1];
    for (let i = 0; i < n; i++) w[i] -= (ende * i) / (n - 1);
    return normiert(w);
  }
  function normiert(w) {
    let lo = Infinity, hi = -Infinity;
    for (const v of w) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return w.map((v) => 0.12 + ((v - lo) / (hi - lo || 1)) * 0.76);
  }
  // Dieselben Schritte in zerstoerter Reihenfolge: kein Zusammenhang mehr, aber
  // ebenfalls rund (die Summe der Schritte bleibt null)
  function zerstoertRund(w, saat) {
    const z = zufall(saat);
    const schritte = [];
    for (let i = 1; i < w.length; i++) schritte.push(w[i] - w[i - 1]);
    for (let i = schritte.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); const t = schritte[i]; schritte[i] = schritte[j]; schritte[j] = t; }
    const aus = [w[0]];
    for (const s of schritte) aus.push(aus[aus.length - 1] + s);
    return normiert(aus);
  }
  // Eine Reihe mit Drift (eingebauter Effekt), nicht rund
  function reiheDrift(saat, n, drift) {
    const z = zufall(saat);
    const w = [0];
    for (let i = 1; i < n; i++) w.push(w[i - 1] + (z() - 0.5) + drift);
    return normiert(w);
  }
  // Wert einer runden Reihe an einer Bruchstelle (linear dazwischen)
  function wert(w, s) {
    const n = w.length;
    let i = Math.floor(s);
    const f = s - i;
    i = ((i % n) + n) % n;
    return w[i] + (w[(i + 1) % n] - w[i]) * f;
  }
  // Eine Linie aus `anzahl` Werten einer runden Reihe ab Stelle `ab`, ueber die Breite b;
  // `anteil` (0..1) zeichnet nur den Anfang (fuer den Aufbau)
  function linieRund(w, ab, anzahl, x0, y0, b, h, anteil, farbe, staerke) {
    const n = Math.max(2, Math.floor(anzahl * anteil));
    stift.strokeStyle = farbe;
    stift.lineWidth = staerke || 1.5;   // Rolle Kurve
    stift.lineJoin = "round";
    stift.beginPath();
    for (let i = 0; i < n; i++) {
      const x = x0 + (i / (anzahl - 1)) * b, y = y0 + h - wert(w, ab + i) * h;
      if (i === 0) stift.moveTo(x, y); else stift.lineTo(x, y);
    }
    stift.stroke();
  }
  function linie(w, x0, y0, b, h, anteil, farbe, staerke) {
    const n = Math.max(2, Math.min(w.length, Math.floor(w.length * anteil)));
    stift.strokeStyle = farbe;
    stift.lineWidth = staerke || 1.5;   // Rolle Kurve
    stift.lineJoin = "round";
    stift.beginPath();
    for (let i = 0; i < n; i++) {
      const x = x0 + (i / (w.length - 1)) * b, y = y0 + h - w[i] * h;
      if (i === 0) stift.moveTo(x, y); else stift.lineTo(x, y);
    }
    stift.stroke();
  }
  // Die Form eines Herzschlags ueber eine Periode (ph 0..1): Hoehe -1..0,25
  function puls(ph) {
    if (ph < 0.12) return -(ph / 0.12);
    if (ph < 0.24) return -(1 - (ph - 0.12) / 0.12);
    if (ph < 0.3) return 0.25 * ((ph - 0.24) / 0.06);
    if (ph < 0.36) return 0.25 * (1 - (ph - 0.3) / 0.06);
    return 0;
  }
  // Ein Vorhaengeschloss, `offen` 0..1 hebt den Buegel
  function schloss(cx, cy, gr, offen, farbe) {
    stift.save();
    stift.translate(cx, cy);
    stift.strokeStyle = farbe; stift.fillStyle = farbe; stift.lineWidth = Math.max(1.5, gr * 0.09); stift.lineCap = "round";
    const r = gr / 2;
    stift.fillRect(-r * 0.8, -r * 0.1, r * 1.6, r * 1.1);
    const hub = -offen * r * 0.45;
    stift.beginPath();
    stift.moveTo(-r * 0.45, -r * 0.1 + hub);
    stift.lineTo(-r * 0.45, -r * 0.5 + hub);
    stift.arc(0, -r * 0.5 + hub, r * 0.45, Math.PI, 0);
    stift.lineTo(r * 0.45, -r * 0.1 + (offen > 0.02 ? hub + r * 0.2 : 0));
    stift.stroke();
    stift.restore();
  }
  // Eine Ebene direkt, in den Massen des Bildes: "daten" glimmt (Striche, Marken), "kontext"
  // nicht (Flaechen). Nach dem naechsten Befehl an den Stift gilt die Verschiebung nicht mehr:
  // dann neu holen.
  function ebene(name) {
    if (probe) return achtel.g;   // im Probelauf wird nichts gezeichnet: eine Ebene, die niemand sieht
    const c = name === "kontext" ? ctx : dctx;
    fremd = true;
    ctx.setTransform(dpr * st.sx, 0, 0, dpr * st.sx, st.tx * dpr, st.ty * dpr);
    dctx.setTransform(dpr * st.sx, 0, 0, dpr * st.sx, st.tx * dpr, st.ty * dpr);
    return c;
  }

  // Der Werkzeugkasten fuer die Bilder. B und H sind die Tafel in den Massen des Bildes und
  // werden vor jedem Bild gesetzt; klein gilt immer (jede Tafel ist eine kleine Flaeche: die
  // kurzen Woerter, die dichte Anordnung), kompakt sagt, dass die Tafel keine Leisten hat,
  // s ist der Massstab der Strichstaerken.
  const k = { ctx: stift, F, T, text, textHalten, textFrei, haken, kreuz, linie, linieRund, reiheRund, zerstoertRund, reiheDrift, wert, puls, schloss, ebene, mono: monoBild, sans, stueck, clamp, glatt, misch, dreieck, zufall, B: 0, H: 0, klein: true, kompakt: false, s: 1, probe: false, still: false };

  // ---------- Der Instrumentenkasten ----------
  // Bauteile, aus denen die Bilder aller drei Seiten ihre Tafeln setzen: dieselben Kerzen,
  // Achsen, Leitern, Lampen und Etiketten ueberall. Jedes Teil haelt sich an eine Sprache:
  //   Tinte, 2 Punkte           das Gemessene (Kurs, Zustand, Fluss); glimmt bei Nacht, druckt bei Tag
  //   Tinte 45 %, 1,25 Punkte   Bezug, Mittel, die andere Seite
  //   Haarlinie                 Raster, Achse, Teilstrich; immer auf ganzen Geraetepunkten
  //   hohl / gefuellt           gestiegen / gefallen; offen / erledigt; Kauf / Verkauf
  //   gestrichelt               gedacht, noch nicht verbunden
  //   Schraffur 45 Grad         zaehlt nicht, gesperrt
  //   rote eckige Lampe         Haken, Bruch, abgewiesen
  //   gruene runde Lampe        bewiesen, frei
  //   hohler Ring               offen, noch nicht gelaufen
  //   gefuellte Marke           der laufende Wert an einer Achse
  // Farbe ist Lampe, nie Schrift und nie Flaeche. Flaechen (Waermebild, Balken, Schraffur,
  // Achsen) liegen auf der Leinwand und leuchten nicht; Striche und Marken liegen auf der
  // Daten-Ebene. Skalen sind relativ (Index ab 100, Stufen, t): keine Waehrung, keine Namen
  // echter Maerkte, keine Zeitangaben mit Zahlen, nichts, was wie ein Ergebnis aussieht.
  //
  // Masse: Rechtecke R = { x, y, b, h } und alle Orte stehen in den Massen des Bildes (wie A).
  // Die Teile selbst (Schrift, Lampen, Teilstriche, Marken) haben feste Groessen in echten
  // Bildpunkten; k.px(n) rechnet n echte Punkte in die Masse des Bildes um. Jedes Teil nimmt
  // die Deckkraft des Stifts (ctx.globalAlpha) mit und gibt seinen Stand zurueck: dasselbe
  // Objekt bei jedem Aufruf, mit x(...) und y(...) zum Anlegen eigener Marken und Etiketten.
  // Niedrige Flaechen (und jede Tafel unter 200 Punkten Hoehe, k.kompakt) bekommen die dichte
  // Form: keine Achsenzahlen, kein Volumen, hoechstens zwei Etiketten.
  //
  // Daten (einmal beim Laden der Bilddatei bauen, nicht in der Zeichenfunktion):
  //   k.markt({ saat, n, mikro, knoten, lang, rund, tick, skala })
  //       Erfundene Kursreihe mit echter Textur: Schwankung in Haufen, dicke Raender, seltene
  //       Spruenge, Kurse auf einem Raster. n Balken zu je mikro Schritten; knoten
  //       [[Balken, Indexpunkte ueber 100], ...] legt fest, wo die Geschichte hin muss; rund
  //       (Vorgabe) schliesst die Reihe, sie laeuft dann endlos ohne Sprung. Liefert
  //       { n, M, mid, O, H, L, C, V, sig, spanne, bei(lauf), mittel(len), band(len),
  //         abstand(len), stop(len, faktor), tief() } -- alles Float32Array, Index = Balken.
  //   k.reihe(werte, { rund })
  //       Eine eigene Wertereihe (ein Wert je Balken) in der Form, die k.kurs zeichnet.
  //   k.buch({ saat, stufen, ereignisse, periode })
  //       Ein kleines lebendes Orderbuch (Ankuenfte, Streichungen, Marktauftraege; 20 Schritte
  //       je Sekunde). bis(schritt) stellt es auf einen Schritt (auch rueckwaerts: dann von
  //       vorn); danach gelten bb, ba (beste Stufen), mitte, menge(preis), schief() (Ueberhang
  //       der obersten drei Stufen, -1..1), gross / grossMenge (der gestellte grosse Auftrag
  //       aus ereignisse [{ bei, dauer, stufe, menge, seite }], je periode Schritte einmal).
  // Flaechen und Achsen:
  //   k.gitter(R, { nx, ny, rahmen, a })     Haarlinien-Raster, nx Spalten und ny Zeilen
  //   k.achsen(R, { lo, hi, seite, ziel, zahlen, gitter, plus, einheit, meiden })
  //       Werteachse an R ("r" oder "l"): schoene Schritte (1, 2, 5), hoechstens fuenf Zahlen,
  //       Teilstriche 5 Punkte nach aussen; braucht neben R k.px(52) Platz. Stand: y(wert).
  //   k.schraffur(R, { a, abstand, rahmen }) 45 Grad, jede fuenfte Linie: zaehlt nicht
  //   k.marke(text, x, y, { anker, hohl })   gefuellte Marke mit Ziffern in Papierfarbe
  //   k.lampe(x, y, "stoer" | "frei" | "offen")
  // Instrumente:
  //   k.kurs(R, markt, { art, lauf, sicht, t, achse, volumen, kopf, marke, flaeche, mittel,
  //                      band, stop, zweite, lo, hi, zukunft, kompakt })
  //       Kurs als "kerzen" (hohl = gestiegen, gefuellt = gefallen), "linie" oder "stufe";
  //       lauf = Stelle des Kopfes in Balken (z. B. 40 + zeit * 2), sicht = sichtbare Balken,
  //       t = Aufbau 0..1. Neues kommt bei 86 % der Breite herein, rechts davon ist Zukunft.
  //       Stand: x(balken), y(wert), kopfX, kopfY, wert, lo, hi.
  //   k.waerme(R, buch, { lauf, zeilen, mitte, drucke })
  //       Tiefe des Buchs ueber die Zeit als Waermebild in einer Farbe (Dichte = Menge), darauf
  //       die Mitte als Stufenlinie und jeder Handel als Kreis (hohl = Kauf). lauf = Schritte
  //       (Vorgabe: Uhr des Bildes mal 20). Stand: x(schritt), y(preis), zh (Zeilenhoehe).
  //   k.leiter(R, buch, { an, stufen, lampe })
  //       Die Leiter des Buchs jetzt: Verkaufsauftraege oben (gefuellt), Kaufauftraege unten
  //       (hohl), die besten Stufen in voller Tinte; an = Stand eines Waermebilds: dann stehen
  //       die Stufen auf dessen Zeilen. Stand: y(preis), ende(preis).
  //   k.band(R, buch, { an, lauf })          Laufband der Abschluesse, verblasst mit dem Alter
  //   k.spur(R, punkte, { von, bis, kopf, stufen, fenster })
  //       Zustandsspur: punkte = [zeit, stufe, zeit, stufe, ...]; eckige Linie von von bis kopf,
  //       fenster [[von, bis], ...] schraffiert. Stand: x(zeit), y(stufe).
  //   k.puls(R, { zeit, takt, fenster, steht })
  //       Herzschlag mit umlaufendem Schreibkopf und Nachleuchten; steht = [von, bis]: dort
  //       laeuft die Linie flach. (k.puls(zahl) gibt die Form eines Schlags.)
  //   k.kette(R, glieder, { puls, senkrecht, nummern })
  //       Kontakte in Reihe; glieder = [{ zu: 0..1, lampe }, ...] oder Zahlen; puls = Stelle
  //       0..Anzahl eines Impulses, der nur geschlossene Kontakte passiert. Stand: x(i), y(i).
  //   k.matrix(R, zellen, { spalten, abtast })
  //       Pruef-Feld: je Zelle 0 leer (gestrichelt, schraffiert), 1 offen (Ring), 2 rot,
  //       3 gruen; +4 = war zuerst rot (rote Kante links). Die Zellen sind quadratisch und
  //       liegen oben links in R. Stand: x(i), y(i), b, h (was das Feld wirklich belegt).
  //   k.vert(R, klassen, { quer, max, marke })   Verteilung als Balken (quer: nach rechts)
  //   k.mass(R, wert, { lo, hi, anschlag, fuellung, zeiger, marken, ziel })
  //       Liegendes Mass: ein Band von lo bis hi, gefuellt bis wert, darueber ein Zeiger; der
  //       Anschlag ist ein fester Riegel, jenseits davon ist das Band schraffiert. Teilstriche
  //       ohne Zahlen. Stand: x(wert), y.
  //   k.fluss(weg, marken, { hohl, gestrichelt, bis, fein, a })
  //       Ein Weg [x, y, x, y, ...] als Linie (gestrichelt: gedacht, nicht verbunden; bis 0..1:
  //       nur der Anfang) und Marken an den Anteilen 0..1 seiner Laenge (hohl: noch ohne
  //       Gewicht). Stand: x(anteil), y(anteil).
  //   k.feder(ziel, { omega, zeta })         ein Wert, der seinem Ziel wie an einer Feder folgt
  // Woerter:
  //   k.etikett(text, x, y, { art, anker, basis, lampe, zu, a, rang, breite, grund })
  //       art "name" (Mono, Versalien, gesperrt), "skala" (Mono, grau), "anmerkung" (Manrope),
  //       "marginalie" (Playfair kursiv: der eine Satz zum Haken), "register" (Mono, Ziffern in
  //       Tinte, Woerter grau). anker "l" | "m" | "r", basis "m" | "o" | "u"; lampe "stoer" |
  //       "frei" | "offen" davor; zu = [x, y]: Hinweislinie dorthin. Etiketten bleiben in der
  //       Tafel, weichen einander aus und stehen scharf ueber allem.
  //   k.fuss(text, { lampe, a })             Registerzeile in der Fussleiste (falsch, wenn die
  //                                          Tafel keine hat: dann als Etikett setzen); a = Deckung
  //   k.haar(x0, y0, x1, y1, a) | k.haar(R, a)   Haarlinie (oder Umriss von R), die nicht glimmt
  //   k.etikettMass(text, art)               { b, h }: wie gross das Etikett gesetzt wird, in den
  //                                          Massen des Bildes
  //   k.px(n)                                n echte Bildpunkte in den Massen des Bildes
  // Ablauf:
  //   k.ab(s, akt, dauer, verzug)   wie weit Akt 1 (Gang) oder 2 (Haken) eingesetzt hat, 0..1,
  //                                 mit der Zeit und in beide Richtungen
  //   k.akt(s, n)                   Stelle 0..n im Scrollweg von Gang und Haken (fuer Listen,
  //                                 die Schritt fuer Schritt durchlaufen); ohne n: 0..1
  //   s.rein, s.raus                der Schub 0..1: wie weit das Bild hereingerueckt / hinausgeschoben ist
  //   k.probe, k.still              wahr im Probelauf (es wird nur gemessen) / in der stillen Tafel
  //   fest: [...] (von der Fabrik)  true = das Bild bleibt, wo es zeichnet, statt mittig gerueckt zu werden
  let kitZeit = 0, kitDt = 0, kitStill = false, kitNr = 0, farbStand = 0;
  const KIT = new Map();         // Stand je Bild und Aufruf: Wertebereiche, die nachziehen, Federn, Zwischenbilder
  const zf = () => (probe ? probe.z * st.sx : st.sx);       // echte Bildpunkte je Mass des Bildes
  const KX = (x) => x * st.sx + st.tx, KY = (y) => y * st.sx + st.ty;
  const dp = (v) => Math.round(v * dpr) / dpr;               // auf ganze Geraetepunkte
  const haar = () => Math.max(1, Math.round(dpr)) / dpr;
  const strichS = () => (gruppe && gruppe.raum ? gruppe.raum.s : 1);
  const dichtJetzt = () => (gruppe && gruppe.raum ? gruppe.raum.kompakt : BAU.kompakt);   // die dichte Form dieser Tafel
  function kitStand(typ, form) {
    const key = ((gruppe ? gruppe.i : 0) * 64 + typ) * 4096 + kitNr++;
    let s = KIT.get(key);
    if (!s) { s = { neu: true }; if (form) Object.assign(s, form); KIT.set(key, s); }
    return s;
  }
  // Ein Wert zieht seinem Ziel nach (Zeitkonstante in Sekunden) und springt nie; im Probelauf
  // und im stehenden Bild gilt das Ziel
  function nachziehen(s, feld, ziel, tau) {
    if (probe) return ziel;
    const v = s[feld];
    if (v === undefined || kitStill || !(kitDt > 0)) { s[feld] = ziel; return ziel; }
    return (s[feld] = v + (ziel - v) * (1 - Math.exp(-kitDt / tau)));
  }
  function kitAn() {
    eigen();
    if (dStrich) { dctx.setLineDash(LEER); dStrich = false; }
  }
  function waag(c, x0, x1, y, h1) { const X0 = dp(x0); c.fillRect(X0, dp(y - h1 / 2), Math.max(h1, dp(x1) - X0), h1); }
  function senk(c, x, y0, y1, h1) { const Y0 = dp(y0); c.fillRect(dp(x - h1 / 2), Y0, h1, Math.max(h1, dp(y1) - Y0)); }
  const px = (n) => n / zf();
  // Zahl als Text, mit Komma auf deutschen Seiten und echtem Minus
  function zahlText(v, stellen, plus) {
    let s = Math.abs(v).toFixed(stellen);
    if (!EN) s = s.replace(".", ",");
    return (v < 0 && Number(s.replace(",", ".")) !== 0 ? "\u2212" : plus && v > 0 ? "+" : "") + s;
  }
  const schoen = (roh) => { const pz = Math.pow(10, Math.floor(Math.log10(roh))); const f = roh / pz; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pz; };

  // ---- Erfundene Kurse ----
  function gauss(z) { let u = 0; while (u === 0) u = z(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * z()); }
  // Student-t mit sechs Freiheitsgraden, auf Varianz eins gebracht: dickere Raender als die Glockenkurve
  function tVert(z) {
    const g = gauss(z);
    let s = 0;
    for (let i = 0; i < 6; i++) { const x = gauss(z); s += x * x; }
    return (g / Math.sqrt(s / 6)) * 0.8164966;
  }
  function markt(o) {
    o = o || {};
    const n = Math.max(16, Math.round(o.n || 400)), M = Math.max(1, Math.round(o.mikro || 6)), N = n * M;
    const z = zufall(o.saat || 1);
    // Die Schwankung haengt an ihrer eigenen Vergangenheit und reagiert auf Verluste staerker:
    // ruhige und stuermische Strecken wechseln, wie in echten Kursen
    const al = o.lang ? 0.06 : 0.08, ga = 0.06, be = o.lang ? 0.9 : 0.86, om = 1 - (al + ga / 2 + be);
    const tick = o.tick || 0.01, skala = o.skala || 0.02, rundlauf = o.rund !== false;
    const p = new Float32Array(N + 1), sg = new Float32Array(N + 1);
    let h = 1;
    const schritt = () => {
      let e = Math.sqrt(h) * clamp(tVert(z), -3.5, 3.5);
      if (z() < 1 / 400) e += (3 + 2 * z()) * (z() < 0.5 ? 1 : -1);
      h = Math.min(9, om + (al + (e < 0 ? ga : 0)) * e * e + be * h);
      return e;
    };
    for (let i = 0; i < 80; i++) schritt();
    sg[0] = Math.sqrt(h);
    for (let i = 1; i <= N; i++) { sg[i] = Math.sqrt(h); p[i] = p[i - 1] + schritt(); }
    // Knoten: Die Schritte behalten ihre Textur, je Strecke rueckt eine gerade Korrektur den
    // Gang genau durch die Knoten. Derselbe Griff schliesst die Reihe (Ende = Anfang).
    const kn = [];
    if (o.knoten) for (const q of o.knoten) kn.push([clamp(Math.round(q[0]), 0, n) * M, q[1] / skala]);
    kn.sort((a, b) => a[0] - b[0]);
    if (!kn.length || kn[0][0] > 0) kn.unshift([0, 0]);
    if (rundlauf) { if (kn[kn.length - 1][0] === N) kn[kn.length - 1][1] = kn[0][1]; else kn.push([N, kn[0][1]]); }
    const roh = p.slice();
    for (let s = 0; s < kn.length; s++) {
      const ia = kn[s][0], ea = kn[s][1] - roh[ia];
      const ib = s + 1 < kn.length ? kn[s + 1][0] : N, eb = s + 1 < kn.length ? kn[s + 1][1] - roh[ib] : ea;
      for (let i = ia; i <= ib; i++) p[i] = roh[i] + ea + (ib > ia ? ((eb - ea) * (i - ia)) / (ib - ia) : 0);
    }
    const mid = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) mid[i] = Math.round((100 + p[i] * skala) / tick) * tick;
    const O = new Float32Array(n), Hh = new Float32Array(n), L = new Float32Array(n), C = new Float32Array(n), V = new Float32Array(n), sig = new Float32Array(n);
    const spanne = new Uint8Array(n);
    for (let b = 0; b < n; b++) {
      let hi = -Infinity, lo = Infinity, gang = 0;
      for (let j = 0; j <= M; j++) {
        const v = mid[b * M + j];
        if (v > hi) hi = v;
        if (v < lo) lo = v;
        if (j > 0) gang += Math.abs(p[b * M + j] - p[b * M + j - 1]);
      }
      O[b] = mid[b * M]; C[b] = mid[b * M + M]; Hh[b] = hi; L[b] = lo;
      const s2 = sg[b * M + M];
      sig[b] = s2;
      // Umsatz schwillt mit der Bewegung; die Spanne oeffnet sich, wenn es stuermt
      V[b] = (0.35 + (gang / M) * 0.5 + s2 * s2 * 0.25) * Math.exp(0.35 * gauss(z));
      spanne[b] = Math.max(1, Math.round(0.8 * s2));
    }
    const lager = new Map();
    const m = { n, M, tick, rund: rundlauf, mid, O, H: Hh, L, C, V, sig, spanne };
    const stelle = (i) => (rundlauf ? ((i % n) + n) % n : clamp(i, 0, n - 1));
    // der Kurs an einer Stelle zwischen den Balken (lauf in Balken, mit Bruchteil)
    m.bei = (lauf) => { const i = Math.floor(lauf * M); return mid[rundlauf ? ((i % N) + N) % N : clamp(i, 0, N)]; };
    // gleitendes Mittel, das dem Kurs nachlaeuft (Laenge in Balken)
    m.mittel = (len) => {
      let w = lager.get("m" + len);
      if (w) return w;
      w = new Float32Array(n);
      const a = 2 / (len + 1);
      let v = C[0];
      for (let r = rundlauf ? 0 : 1; r < 2; r++) for (let i = 0; i < n; i++) { v += a * (C[i] - v); w[i] = v; }
      lager.set("m" + len, w);
      return w;
    };
    // Mittel und Streuung ueber ein Fenster: { m, s }
    m.band = (len) => {
      let w = lager.get("b" + len);
      if (w) return w;
      w = { m: new Float32Array(n), s: new Float32Array(n) };
      for (let i = 0; i < n; i++) {
        let su = 0, qu = 0, an = 0;
        for (let j = 0; j < len; j++) {
          if (!rundlauf && i - j < 0) break;
          const v = C[stelle(i - j)];
          su += v; qu += v * v; an++;
        }
        const mi = su / an;
        w.m[i] = mi; w.s[i] = Math.sqrt(Math.max(1e-10, qu / an - mi * mi));
      }
      lager.set("b" + len, w);
      return w;
    };
    // Abstand vom Mittel in Streuungen
    m.abstand = (len) => {
      let w = lager.get("a" + len);
      if (w) return w;
      const b = m.band(len);
      w = new Float32Array(n);
      for (let i = 0; i < n; i++) w[i] = (C[i] - b.m[i]) / Math.max(tick, b.s[i]);
      lager.set("a" + len, w);
      return w;
    };
    // ein Stop, der hinter dem Kurs herlaeuft (faktor mal mittlere Spanne der Balken) und nach einem Bruch neu ansetzt
    m.stop = (len, faktor) => {
      const key = "s" + len + "|" + faktor;
      let w = lager.get(key);
      if (w) return w;
      w = new Float32Array(n);
      const a = 2 / (len + 1);
      let r = Hh[0] - L[0], s = C[0] - faktor * r;
      for (let lauf = rundlauf ? 0 : 1; lauf < 2; lauf++) {
        for (let i = 0; i < n; i++) {
          r += a * (Hh[i] - L[i] - r);
          const neu = C[i] - faktor * Math.max(tick, r);
          s = C[i] < s ? neu : Math.max(s, neu);
          w[i] = s;
        }
      }
      lager.set(key, w);
      return w;
    };
    // Rueckgang vom bisherigen Hoechststand (null oder darunter)
    m.tief = () => {
      let w = lager.get("t");
      if (w) return w;
      w = new Float32Array(n);
      let hoch = C[0];
      for (let i = 0; i < n; i++) { if (C[i] > hoch) hoch = C[i]; w[i] = C[i] - hoch; }
      lager.set("t", w);
      return w;
    };
    return m;
  }

  // Eine eigene Wertereihe (z. B. der Abstand vom Mittel) in der Form, die k.kurs zeichnet
  function reihe(werte, o) {
    const n = werte.length, rundlauf = !(o && o.rund === false);
    const mid = new Float32Array(n + 1), O = new Float32Array(n), Hh = new Float32Array(n), L = new Float32Array(n), C = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      C[i] = werte[i];
      O[i] = i > 0 ? werte[i - 1] : rundlauf ? werte[n - 1] : werte[0];
      Hh[i] = Math.max(O[i], C[i]); L[i] = Math.min(O[i], C[i]);
      mid[i] = O[i];
    }
    mid[n] = C[n - 1];
    return { n, M: 1, tick: (o && o.tick) || 0.01, rund: rundlauf, mid, O, H: Hh, L, C, V: new Float32Array(n), sig: new Float32Array(n), spanne: new Uint8Array(n) };
  }

  // ---- Ein kleines Orderbuch ----
  // Niemand in diesem Buch ist klug: Auftraege kommen an (nahe der Mitte oefter), werden
  // gestrichen, Marktauftraege essen die besten Stufen. Daraus entstehen Schlangen, die sich
  // leeren, eine Mitte, die in Stufen wandert, und ein Buckel an Tiefe ein paar Stufen entfernt.
  function buch(o) {
    o = o || {};
    const ST = clamp(Math.round(o.stufen || 16), 4, 24), SP = 200, ZE = 64, G = 4096, MITTE = G >> 1, DR = 256, VORLAUF = 220;
    const E = o.ereignisse || null, PER = o.periode || 220, saat = o.saat || 8;
    const LAM = new Float32Array(ST);
    for (let j = 0; j < ST; j++) LAM[j] = 0.5 * Math.pow(j + 1, 0.6) * Math.exp(-j / 4);
    const m = new Float32Array(G);
    const b = {
      stufen: ST, SP, ZE, schritt: -1, bb: MITTE - 1, ba: MITTE + 1, mitte: MITTE, zeile: MITTE, gross: 0, grossMenge: 0,
      spur: new Float32Array(SP), hist: new Float32Array(SP * ZE), hz: new Int16Array(SP),
      dS: new Int32Array(DR), dP: new Float32Array(DR), dG: new Float32Array(DR), dV: new Uint8Array(DR), dn: 0,
      n: 0,
    };
    let z = null, bb = 0, ba = 0, zl = 0, n = 0, grossSeite = 0;
    function anfang() {
      z = zufall(saat);
      m.fill(0);
      bb = MITTE - 1; ba = MITTE + 1; zl = MITTE; n = 0;
      b.dn = 0; b.gross = 0; b.grossMenge = 0; grossSeite = 0;
      for (let j = 0; j < ST; j++) { m[bb - j] = 20 + Math.floor(z() * 50); m[ba + j] = 20 + Math.floor(z() * 50); }
    }
    function einSchritt() {
      n++;
      for (let j = 0; j < ST; j++) {
        const lam = LAM[j];
        if (z() < lam) m[bb - j] += 1 + Math.floor(z() * 6);
        if (z() < lam) m[ba + j] += 1 + Math.floor(z() * 6);
      }
      // weit weg von der Mitte liegt wenig, aber nicht nichts
      for (let j = ST; j < ST + 14; j++) {
        if (z() < 0.05) m[bb - j] += 2 + Math.floor(z() * 8);
        if (z() < 0.05) m[ba + j] += 2 + Math.floor(z() * 8);
      }
      for (let pr = bb - ST - 16; pr <= ba + ST + 16; pr++) {
        const v = m[pr];
        if (v > 0) { const weg = Math.floor(v * 0.14 * z()); if (weg > 0) m[pr] = v - weg; }
      }
      // der gestellte grosse Auftrag: erscheint, zieht den Fluss von sich weg und ist fort, bevor der Kurs ihn erreicht
      if (E && n > VORLAUF) {
        const ph = (n - VORLAUF) % PER;
        for (const e of E) {
          if (ph === e.bei && !b.gross) { grossSeite = e.seite < 0 ? -1 : 1; b.gross = grossSeite > 0 ? ba + (e.stufe || 5) : bb - (e.stufe || 5); b.grossMenge = e.menge || 260; b.grossBis = n + (e.dauer || 45); }
        }
        if (b.gross && (n >= b.grossBis || (grossSeite > 0 ? ba >= b.gross - 1 : bb <= b.gross + 1))) { b.gross = 0; b.grossMenge = 0; grossSeite = 0; }
      }
      let schief = 0.5 + clamp(((bb + ba) / 2 - MITTE) / 1600, -0.2, 0.2);
      if (b.gross) schief += grossSeite > 0 ? 0.18 : -0.18;
      if (z() < 0.55) {
        let gr = 2 + Math.floor(-Math.log(1 - z()) * 9);
        const verkauf = z() < schief, gesamt = gr;
        let preis = verkauf ? bb : ba;
        while (gr > 0) {
          const pr = verkauf ? bb : ba, da = m[pr], nimm = Math.min(da, gr);
          preis = pr;
          m[pr] = da - nimm; gr -= nimm;
          if (da - nimm <= 0) { if (verkauf) bb--; else ba++; }
          if (ba - bb > 6) break;
        }
        const d = b.dn % DR;
        b.dS[d] = n; b.dP[d] = preis; b.dG[d] = gesamt; b.dV[d] = verkauf ? 1 : 0;
        b.dn++;
      }
      let w = 0;
      while (m[bb] <= 0 && w++ < 40) bb--;
      w = 0;
      while (m[ba] <= 0 && w++ < 40) ba++;
      if (ba - bb > 1 && z() < 0.6) {
        if (z() < 0.5) { bb++; m[bb] = 4 + Math.floor(z() * 14); } else { ba--; m[ba] = 4 + Math.floor(z() * 14); }
      }
      const mid = (bb + ba) / 2;
      if (mid - zl > 7) zl++; else if (mid - zl < -7) zl--;
      const c = n % SP;
      b.spur[c] = mid; b.hz[c] = zl;
      for (let r = 0, i = c * ZE; r < ZE; r++, i++) {
        const pr = zl + ZE / 2 - r;
        b.hist[i] = pr > bb && pr < ba ? 0 : m[pr] + (pr === b.gross ? b.grossMenge : 0);
      }
    }
    // auf einen Schritt stellen: derselbe Schritt gibt auf jedem Geraet dasselbe Buch
    b.bis = (s) => {
      const ziel = VORLAUF + clamp(Math.floor(s), 0, 400000);
      if (z === null || ziel < n) anfang();
      while (n < ziel) einSchritt();
      b.n = n; b.schritt = n - VORLAUF; b.bb = bb; b.ba = ba; b.mitte = (bb + ba) / 2; b.zeile = zl;
      return b;
    };
    b.menge = (preis) => (preis > bb && preis < ba ? 0 : m[preis] + (preis === b.gross ? b.grossMenge : 0));
    b.schief = () => {
      let g = 0, br = 0;
      for (let j = 0; j < 3; j++) { g += m[bb - j]; br += m[ba + j]; }
      return g + br > 0 ? (g - br) / (g + br) : 0;
    };
    b.bis(0);
    return b;
  }

  // ---- Raster, Achse, Schraffur ----
  function gitter(R, o) {
    o = o || {};
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return; }
    kitAn();
    const h1 = haar(), nx = o.nx || 0, ny = o.ny || 0;
    ctx.globalAlpha = st.alpha * (o.a === undefined ? 0.12 : o.a);
    ctx.fillStyle = FA.tinte;
    for (let i = 1; i < nx; i++) senk(ctx, X + (W * i) / nx, Y, Y + Hh, h1);
    for (let i = 1; i < ny; i++) waag(ctx, X, X + W, Y + (Hh * i) / ny, h1);
    if (o.rahmen) {
      ctx.globalAlpha = st.alpha * 0.24;
      waag(ctx, X, X + W, Y + h1 / 2, h1); waag(ctx, X, X + W, Y + Hh - h1 / 2, h1);
      senk(ctx, X + h1 / 2, Y, Y + Hh, h1); senk(ctx, X + W - h1 / 2, Y, Y + Hh, h1);
    }
    ctx.globalAlpha = 1;
  }
  const ACHSE = { y(v) { return this.ry + ((this.hi - v) / (this.hi - this.lo || 1)) * this.rh; } };
  // Die Zahlen einer Achse: je Schritt einmal gesetzt und aufgehoben
  function achsText(S, v, schritt, o) {
    if (S.schritt !== schritt || !S.txt) { S.schritt = schritt; S.txt = new Map(); }
    const nr = Math.round(v / schritt);
    let s = S.txt.get(nr);
    if (s === undefined) {
      s = zahlText(nr * schritt, schritt >= 1 ? 0 : schritt >= 0.1 ? 1 : 2, o && o.plus) + ((o && o.einheit) || "");
      S.txt.set(nr, s);
    }
    return s;
  }
  // X, Y, W, Hh in echten Punkten auf der Leinwand; meidenY: dort steht eine Marke, die Zahl daneben entfaellt
  function achseMalen(S, X, Y, W, Hh, lo, hi, o, meidenY) {
    const h1 = haar(), links = o && o.seite === "l", zahlen = !(o && o.zahlen === false), linien = !(o && o.gitter === false);
    const schritt = schoen((hi - lo) / ((o && o.ziel) || 4));
    const xa = links ? X : X + W, aus = links ? -1 : 1;
    ctx.fillStyle = FA.tinte;
    ctx.font = mono(11, 500);
    ctx.textBaseline = "middle";
    ctx.textAlign = links ? "right" : "left";
    let anzahl = 0;
    for (let v = Math.ceil(lo / schritt - 1e-6) * schritt; v <= hi + schritt * 1e-6 && anzahl < 9; v += schritt, anzahl++) {
      const y = Y + ((hi - v) / (hi - lo)) * Hh;
      if (y < Y - 0.5 || y > Y + Hh + 0.5) continue;
      if (linien) { ctx.globalAlpha = st.alpha * 0.1; waag(ctx, X, X + W, y, h1); }
      ctx.globalAlpha = st.alpha * 0.45;
      waag(ctx, links ? xa - 5 : xa, links ? xa : xa + 5, y, h1);
      if (zahlen && !(meidenY !== undefined && Math.abs(y - meidenY) < 13) && y > Y + 5 && y < Y + Hh - 5) {
        ctx.globalAlpha = st.alpha;
        ctx.fillStyle = FA.matt;
        ctx.fillText(achsText(S, v, schritt, o), dp(xa + aus * 10), dp(y) + 0.5 / dpr);
        ctx.fillStyle = FA.tinte;
      }
    }
    ctx.globalAlpha = st.alpha * 0.3;
    senk(ctx, xa, Y, Y + Hh, h1);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }
  function achsen(R, o) {
    o = o || {};
    const S = kitStand(1, ACHSE);
    S.lo = o.lo; S.hi = o.hi; S.ry = R.y; S.rh = R.h;
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const kompakt = o.kompakt !== undefined ? o.kompakt : dichtJetzt() || Hh < 90;
    achseMalen(S, X, Y, W, Hh, o.lo, o.hi, kompakt ? Object.assign({}, o, { zahlen: false }) : o, o.meiden === undefined ? undefined : KY(o.meiden));
    S.neu = false;
    return S;
  }
  // 45 Grad, eine Linie alle fuenf Punkte: zaehlt nicht, gesperrt. Die Linien haengen am
  // Rechteck (kein Fuellmuster: das bliebe beim Weiterruecken des Bildes an der Leinwand kleben).
  function schraffurMalen(c, X, Y, W, Hh, a, abstand) {
    if (!(W > 0.5) || !(Hh > 0.5)) return;
    c.save();
    c.beginPath(); c.rect(dp(X), dp(Y), dp(X + W) - dp(X), dp(Y + Hh) - dp(Y)); c.clip();
    c.beginPath();
    for (let d = -Hh; d < W; d += abstand) { c.moveTo(X + d, Y + Hh); c.lineTo(X + d + Hh, Y); }
    c.globalAlpha = a;
    c.strokeStyle = FA.tinte;
    c.lineWidth = 1;
    c.lineCap = "butt";
    c.stroke();
    c.restore();
  }
  function schraffur(R, o) {
    o = o || {};
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return; }
    kitAn();
    schraffurMalen(ctx, X, Y, W, Hh, st.alpha * (o.a === undefined ? 0.35 : o.a), o.abstand || 5);
    if (o.rahmen) {
      const h1 = haar();
      ctx.globalAlpha = st.alpha * 0.45; ctx.fillStyle = FA.tinte;
      waag(ctx, X, X + W, Y + h1 / 2, h1); waag(ctx, X, X + W, Y + Hh - h1 / 2, h1);
      senk(ctx, X + h1 / 2, Y, Y + Hh, h1); senk(ctx, X + W - h1 / 2, Y, Y + Hh, h1);
      ctx.globalAlpha = 1;
    }
  }
  // Lampe an einer Stelle in echten Punkten (Mitte): 2 rot eckig, 3 gruen rund, 4 hohler Ring
  function lampeAn(c, x, y, welche, a) {
    c.globalAlpha = a;
    if (welche === 2) {
      c.fillStyle = FA.rot;
      c.fillRect(dp(x - LAMPE / 2), dp(y - LAMPE / 2), LAMPE, LAMPE);
    } else if (welche === 3) {
      c.fillStyle = FA.gruen;
      c.beginPath(); c.arc(x, y, LAMPE / 2, 0, Math.PI * 2); c.fill();
    } else {
      c.strokeStyle = FA.tinte; c.lineWidth = 1.25;
      c.beginPath(); c.arc(x, y, LAMPE / 2 - 0.6, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  const lampenArt = (welche) => (welche === "stoer" ? 2 : welche === "offen" ? 4 : welche ? 3 : 0);

  // ---- Der Kurs ----
  const KURS = {
    x(i) {
      let d = i - this.i0;
      if (this.rund) { d = ((d % this.n) + this.n) % this.n; if (d > this.n / 2) d -= this.n; }
      return this.rx + ((this.sicht + d - this.fr) * this.abst - this.abst / 2) / this.f;
    },
    y(v) { return this.ry + ((this.hi - v) / (this.hi - this.lo || 1)) * this.hk; },
  };
  // eine Reihe (Werte je Balken) als Linie ueber die sichtbaren Balken 0..kmax-1
  function reihePfad(c, w, S, X, Y, Hk, kmax, stufe) {
    const lo = S.lo, sp = S.hi - S.lo || 1, n = S.n;
    let erster = true, yv = 0;
    for (let j = 0; j < kmax; j++) {
      let i = S.i0 - S.sicht + 1 + j;
      if (S.rund) i = ((i % n) + n) % n; else if (i < 0 || i >= n) continue;
      const x = X + (j + 1 - S.fr) * S.abst - S.abst / 2, y = Y + ((S.hi - w[i]) / sp) * Hk;
      if (erster) { c.moveTo(x, y); erster = false; } else { if (stufe) c.lineTo(x, yv); c.lineTo(x, y); }
      yv = y;
    }
    return lo;
  }
  function kurs(R, m, o) {
    o = o || {};
    const S = kitStand(2, KURS), f = zf(), s = strichS();
    const Wp = R.b * f, Hp = R.h * f;
    const kompakt = o.kompakt !== undefined ? o.kompakt : dichtJetzt() || Hp < 96;
    const zukunft = o.zukunft !== undefined ? o.zukunft : 0.14;
    let art = o.art || "kerzen";
    let sicht = clamp(Math.round(o.sicht || (Wp * (1 - zukunft)) / (art === "kerzen" ? 7.5 : 4)), 8, m.n - 2);
    let abst = (Wp * (1 - zukunft)) / sicht;
    if (art === "kerzen" && abst < 5) { sicht = clamp(Math.floor((Wp * (1 - zukunft)) / 5), 8, m.n - 2); abst = (Wp * (1 - zukunft)) / sicht; }
    const mitVol = (o.volumen !== undefined ? o.volumen : art === "kerzen") && !kompakt && Hp >= 170;
    const volH = mitVol ? Math.round(clamp(Hp * 0.16, 18, 46)) : 0, Hk = Hp - volH - (volH ? 10 : 0);
    const lauf = o.lauf === undefined ? m.n - 0.0001 : o.lauf;
    const i0 = Math.floor(lauf), fr = lauf - i0, n = m.n, M = m.M;
    const stelle = (i) => (m.rund ? ((i % n) + n) % n : i);
    // der entstehende Balken: so viele seiner Schritte sind schon gelaufen
    const mi = clamp(Math.ceil(fr * M), 1, M), ib = stelle(i0), da = ib >= 0 && ib < n;
    const jetzt = da ? m.mid[ib * M + mi] : m.C[n - 1];
    // Wertebereich der sichtbaren Balken; er zieht nach, statt zu springen
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < sicht; j++) {
      const i = stelle(i0 - sicht + 1 + j);
      if (i < 0 || i >= n) continue;
      if (j === sicht - 1) {
        for (let q = 0; q <= mi; q++) { const v = m.mid[i * M + q]; if (v < lo) lo = v; if (v > hi) hi = v; }
      } else if (art === "kerzen") { if (m.L[i] < lo) lo = m.L[i]; if (m.H[i] > hi) hi = m.H[i]; } else { const v = m.C[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (o.band) { const bd = m.band(o.band.len || 40), kk = o.band.k || 2; if (bd.m[i] - kk * bd.s[i] < lo) lo = bd.m[i] - kk * bd.s[i]; if (bd.m[i] + kk * bd.s[i] > hi) hi = bd.m[i] + kk * bd.s[i]; }
      if (o.zweite) { const v = o.zweite[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    }
    if (!(hi > lo)) { lo = jetzt - m.tick * 5; hi = jetzt + m.tick * 5; }
    const luft = (hi - lo) * 0.1 + m.tick * 2;
    lo = o.lo !== undefined ? o.lo : nachziehen(S, "loZ", lo - luft, 0.25);
    hi = o.hi !== undefined ? o.hi : nachziehen(S, "hiZ", hi + luft, 0.25);
    S.rx = R.x; S.ry = R.y; S.f = f; S.abst = abst; S.fr = fr; S.i0 = i0; S.sicht = sicht; S.n = n; S.rund = m.rund; S.hk = Hk / f; S.lo = lo; S.hi = hi;
    S.wert = jetzt; S.kopfX = S.x(i0); S.kopfY = S.y(jetzt); S.kerzen = art === "kerzen";
    const X = KX(R.x), Y = KY(R.y);
    if (probe) { mass(X, Y, X + R.b * st.sx, Y + R.h * st.sx); return S; }
    kitAn();
    const h1 = haar(), A0 = st.alpha, t = o.t === undefined ? 1 : clamp(o.t, 0, 1);
    const kmax = t >= 1 ? sicht : Math.floor(t * sicht), sp = hi - lo;
    const yk = Y + ((hi - jetzt) / sp) * Hk, xk = X + (sicht - fr) * abst - abst / 2;
    const mitAchse = o.achse !== false && !kompakt;
    const mitKopf = o.kopf !== false && t >= 1 && da;
    // 1. Was nicht leuchtet: Achse und Raster, Umsatz, Flaeche unter der Linie
    if (mitAchse) achseMalen(S, X, Y, Wp, Hk, lo, hi, o.achsen, mitKopf && o.marke !== false ? yk : undefined);
    ctx.fillStyle = FA.tinte;
    ctx.globalAlpha = A0 * 0.3;
    waag(ctx, X, X + Wp, Y + Hp - h1 / 2, h1);
    const wickD = Math.max(1, Math.round(dpr));
    let bkD = Math.max(wickD + 2, Math.round(abst * 0.62 * dpr));
    if ((bkD - wickD) & 1) bkD--;
    const bk = bkD / dpr;
    ctx.save(); dctx.save();
    ctx.beginPath(); ctx.rect(X, Y - 6, Wp, Hp + 6); ctx.clip();
    dctx.beginPath(); dctx.rect(X, Y - 6, Wp, Hk + 8); dctx.clip();   // Kurven bleiben im Kursfeld, nicht im Streifen des Umsatzes
    if (volH) {
      let vmax = 0;
      for (let j = 0; j < sicht; j++) { const i = stelle(i0 - sicht + 1 + j); if (i >= 0 && i < n && m.V[i] > vmax) vmax = m.V[i]; }
      vmax = nachziehen(S, "vmax", vmax, 0.4) || 1;
      ctx.globalAlpha = A0 * 0.38;
      for (let j = 0; j < kmax; j++) {
        const i = stelle(i0 - sicht + 1 + j);
        if (i < 0 || i >= n) continue;
        const vh = Math.max(h1, dp(Math.min(1, m.V[i] / vmax) * volH * (j === sicht - 1 ? fr : 1)));
        ctx.fillRect(dp(X + (j + 1 - fr) * abst - abst / 2 - bk / 2), dp(Y + Hp - h1) - vh, bk, vh);
      }
    }
    if (o.band) {
      const bd = m.band(o.band.len || 40), kk = o.band.k || 2;
      ctx.beginPath();
      for (let j = 0; j < kmax; j++) { const i = stelle(i0 - sicht + 1 + j); if (i < 0 || i >= n) continue; const x = X + (j + 1 - fr) * abst - abst / 2, y = Y + ((hi - bd.m[i] - kk * bd.s[i]) / sp) * Hk; if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      for (let j = kmax - 1; j >= 0; j--) { const i = stelle(i0 - sicht + 1 + j); if (i < 0 || i >= n) continue; ctx.lineTo(X + (j + 1 - fr) * abst - abst / 2, Y + ((hi - bd.m[i] + kk * bd.s[i]) / sp) * Hk); }
      ctx.closePath();
      ctx.globalAlpha = A0 * (FA.dunkel ? 0.09 : 0.055);
      ctx.fill();
    }
    // 2. Was leuchtet: Kerzen oder Linie, darueber die Mittel
    dctx.fillStyle = FA.tinte; dctx.strokeStyle = FA.tinte;
    dctx.globalAlpha = A0;
    if (art === "kerzen") {
      for (let j = 0; j < kmax; j++) {
        const i = stelle(i0 - sicht + 1 + j);
        if (i < 0 || i >= n) continue;
        let op = m.O[i], cl = m.C[i], ho = m.H[i], ti = m.L[i];
        if (j === sicht - 1) {
          ho = -Infinity; ti = Infinity;
          for (let q = 0; q <= mi; q++) { const v = m.mid[i * M + q]; if (v > ho) ho = v; if (v < ti) ti = v; }
          cl = m.mid[i * M + mi];
        }
        const xl = dp(X + (j + 1 - fr) * abst - abst / 2 - bk / 2), xd = xl + (bk - h1) / 2;
        const yo = dp(Y + ((hi - Math.max(op, cl)) / sp) * Hk), yu = Math.max(yo + h1, dp(Y + ((hi - Math.min(op, cl)) / sp) * Hk));
        const yh = Math.min(yo, dp(Y + ((hi - ho) / sp) * Hk)), yt = Math.max(yu, dp(Y + ((hi - ti) / sp) * Hk));
        if (cl >= op) {
          // gestiegen: hohl
          if (yo > yh) dctx.fillRect(xd, yh, h1, yo - yh);
          if (yt > yu) dctx.fillRect(xd, yu, h1, yt - yu);
          dctx.fillRect(xl, yo, bk, yu - yo);
          if (yu - yo > 2 * h1 + 0.01) dctx.clearRect(xl + h1, yo + h1, bk - 2 * h1, yu - yo - 2 * h1);
        } else {
          dctx.fillRect(xd, yh, h1, yt - yh);
          dctx.fillRect(xl, yo, bk, yu - yo);
        }
      }
    } else {
      if ((o.flaeche !== undefined ? o.flaeche : !o.band) && art === "linie" && kmax > 1) {
        // Flaeche unter der Linie: liegt auf der Leinwand, leuchtet nicht
        const v = ctx.createLinearGradient(0, Y, 0, Y + Hk);
        v.addColorStop(0, mitDeckung(FA.t, FA.dunkel ? 0.16 : 0.08)); v.addColorStop(1, mitDeckung(FA.t, 0));
        ctx.beginPath();
        reihePfad(ctx, m.C, S, X, Y, Hk, Math.min(kmax, sicht - 1), false);
        if (kmax >= sicht) ctx.lineTo(xk, yk);
        const xe = kmax >= sicht ? xk : X + (kmax - fr) * abst - abst / 2;
        ctx.lineTo(xe, Y + Hk); ctx.lineTo(X + (1 - fr) * abst - abst / 2, Y + Hk); ctx.closePath();
        ctx.globalAlpha = A0; ctx.fillStyle = v; ctx.fill(); ctx.fillStyle = FA.tinte;
      }
      dctx.lineWidth = 2 * s; dctx.lineJoin = art === "stufe" ? "miter" : "round"; dctx.lineCap = art === "stufe" ? "butt" : "round";
      dctx.beginPath();
      reihePfad(dctx, m.C, S, X, Y, Hk, Math.min(kmax, sicht - 1), art === "stufe");
      if (kmax >= sicht) { if (art === "stufe") dctx.lineTo(xk, Y + ((hi - m.C[stelle(i0 - 1)]) / sp) * Hk); dctx.lineTo(xk, yk); }
      dctx.stroke();
    }
    dctx.lineJoin = "round"; dctx.lineCap = "round";
    if (o.zweite) { dctx.globalAlpha = A0 * 0.45; dctx.lineWidth = 1.25 * s; dctx.beginPath(); reihePfad(dctx, o.zweite, S, X, Y, Hk, kmax, false); dctx.stroke(); }
    if (o.mittel) {
      dctx.lineWidth = 1.25 * s;
      for (let q = 0; q < o.mittel.length; q++) {
        dctx.globalAlpha = A0 * (q === 0 ? 0.6 : 0.4);
        dctx.beginPath(); reihePfad(dctx, m.mittel(o.mittel[q]), S, X, Y, Hk, kmax, false); dctx.stroke();
      }
    }
    if (o.band) { dctx.globalAlpha = A0 * 0.45; dctx.lineWidth = 1.25 * s; dctx.beginPath(); reihePfad(dctx, m.band(o.band.len || 40).m, S, X, Y, Hk, kmax, false); dctx.stroke(); }
    if (o.stop) { dctx.globalAlpha = A0 * 0.45; dctx.lineWidth = 1.25 * s; dctx.lineJoin = "miter"; dctx.lineCap = "butt"; dctx.beginPath(); reihePfad(dctx, o.stop, S, X, Y, Hk, kmax, true); dctx.stroke(); }
    dctx.restore(); ctx.restore();
    // 3. Der Kopf: Punkt, ein Ring, der aufgeht und vergeht, die gestrichelte Linie zur Achse, die Marke
    if (mitKopf) {
      const ph = (kitZeit % 1.6) / 1.6, e = 1 - Math.pow(1 - ph, 3);
      dctx.strokeStyle = FA.tinte; dctx.fillStyle = FA.tinte;
      dctx.lineWidth = 1;
      dctx.globalAlpha = A0 * 0.5 * (1 - e);
      dctx.beginPath(); dctx.arc(xk, yk, 3 + 11 * e, 0, Math.PI * 2); dctx.stroke();
      if (art !== "kerzen") { dctx.globalAlpha = A0; dctx.beginPath(); dctx.arc(xk, yk, 2.5 * s, 0, Math.PI * 2); dctx.fill(); }
      dctx.globalAlpha = 1;
      const wd = Math.max(1, Math.round(dpr)), hf = wd & 1 ? 0.5 : 0, ys = (Math.round(yk * dpr - hf) + hf) / dpr;
      ctx.strokeStyle = FA.tinte; ctx.lineWidth = h1; ctx.globalAlpha = A0 * 0.45;
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(xk + (art === "kerzen" ? bk / 2 + 3 : 6), ys); ctx.lineTo(X + Wp, ys); ctx.stroke();
      ctx.setLineDash(LEER);
      if (o.marke !== false && !kompakt) {
        if (S.markeWert !== jetzt) { S.markeWert = jetzt; S.markeText = zahlText(jetzt, 2); }
        markeNeu(S.markeText, X + Wp + h1, yk, 0, false, A0);
      }
    }
    ctx.globalAlpha = 1; dctx.globalAlpha = 1;
    S.neu = false;
    return S;
  }

  // ---- Das Buch: Waermebild, Leiter, Laufband ----
  const WAERME = {
    x(schritt) { return this.rx + (this.wd - (this.lauf - schritt) * this.cw + this.cw / 2) / this.f; },
    y(preis) { return this.ry + ((this.mz + this.ze / 2 - preis) * this.zhE) / this.f; },
  };
  const TON = new Uint8Array(512);   // Menge -> Deckung: wenig ist schon zu sehen, viel saettigt
  for (let i = 1; i < 512; i++) TON[i] = Math.round(255 * (0.05 + 0.85 * (1 - Math.exp(-i / 55))));
  function waerme(R, b, o) {
    o = o || {};
    const S = kitStand(3, WAERME), f = zf(), s = strichS();
    const W = R.b * f, Hh = R.h * f;
    const lauf = Math.max(0, o.lauf === undefined ? kitZeit * 20 : o.lauf), s0 = Math.floor(lauf), fr = lauf - s0;
    b.bis(s0);
    const sp = clamp(Math.round(W / (o.zelle || 2.6)), 30, b.SP - 2);
    // (das Buch merkt sich je Schritt mehr Zeilen, als das Feld zeigt: so bleibt es auch dann
    // gefuellt, wenn die Mitte gewandert ist)
    let ze = o.zeilen || (Hh < 170 ? 24 : 40);
    ze = Math.min(b.ZE - 16, ze - (ze & 1));
    const cw = W / sp, zhE = Hh / ze;
    const mz = nachziehen(S, "mzZ", b.zeile, 0.3);
    S.rx = R.x; S.ry = R.y; S.f = f; S.wd = W; S.cw = cw; S.lauf = lauf; S.mz = mz; S.ze = ze; S.zhE = zhE; S.zh = zhE / f; S.sp = sp;
    const X = KX(R.x), Y = KY(R.y);
    if (probe) { mass(X, Y, X + R.b * st.sx, Y + R.h * st.sx); return S; }
    kitAn();
    // das Feld als kleines Bild (eine Spalte je Schritt, eine Zeile je Preisstufe), neu nur bei
    // einem neuen Schritt; auf die Tafel kommt es vergroessert und mit harten Kanten
    const oben = Math.floor(mz + ze / 2 + 0.5), zeilen = ze + 2, spalten = sp + 1;
    if (!S.bild || S.bild.width !== spalten || S.bild.height !== zeilen) {
      S.bild = document.createElement("canvas");
      S.bild.width = spalten; S.bild.height = zeilen;
      S.bg = S.bild.getContext("2d");
      S.daten = S.bg.createImageData(spalten, zeilen);
      S.stand = -1;
    }
    if (S.stand !== b.n || S.oben !== oben || S.farbe !== farbStand || S.buch !== b) {
      S.stand = b.n; S.oben = oben; S.farbe = farbStand; S.buch = b;
      const d = S.daten.data, r0 = FA.t[0], g0 = FA.t[1], b0 = FA.t[2], SP = b.SP, ZE = b.ZE;
      for (let j = 0; j < spalten; j++) {
        const schritt = b.n - (spalten - 1 - j);
        const c = ((schritt % SP) + SP) % SP, zl = b.hz[c], gibt = schritt > 0;
        for (let r = 0; r < zeilen; r++) {
          const q = (r * spalten + j) * 4, rr = zl + ZE / 2 - (oben - r);
          const v = gibt && rr >= 0 && rr < ZE ? b.hist[c * ZE + rr] : 0;
          d[q] = r0; d[q + 1] = g0; d[q + 2] = b0; d[q + 3] = v > 0 ? TON[v > 511 ? 511 : v | 0] : 0;
        }
      }
      S.bg.putImageData(S.daten, 0, 0);
    }
    const A0 = st.alpha, h1 = haar();
    const xb = X - fr * cw, yb = Y + (mz + ze / 2 - oben - 0.5) * zhE;
    ctx.save(); dctx.save();
    ctx.beginPath(); ctx.rect(dp(X), dp(Y), dp(X + W) - dp(X), dp(Y + Hh) - dp(Y)); ctx.clip();
    dctx.beginPath(); dctx.rect(dp(X), dp(Y), dp(X + W) - dp(X), dp(Y + Hh) - dp(Y)); dctx.clip();
    ctx.globalAlpha = A0 * (FA.dunkel ? 0.8 : 0.78);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(S.bild, xb, yb, spalten * cw, zeilen * zhE);
    ctx.imageSmoothingEnabled = true;
    // feine Fugen zwischen den Preisstufen: aus dem Nebel werden Baender
    if (zhE >= 5) {
      ctx.fillStyle = FA.unten; ctx.globalAlpha = A0 * 0.55;
      for (let r = 0; r <= zeilen; r++) waag(ctx, X, X + W, yb + r * zhE, h1);
    }
    // die Mitte als Stufenlinie, mit einer Kontur in der Farbe der Tafel, damit sie auf dem Feld lesbar bleibt
    if (o.mitte !== false) {
      const SP = b.SP;
      for (let lage = 0; lage < 2; lage++) {
        const c = lage ? dctx : ctx;
        c.beginPath();
        let yv = 0, erster = true;
        for (let j = 0; j < spalten; j++) {
          const schritt = b.n - (spalten - 1 - j);
          if (schritt <= 0) continue;
          const x = xb + (j + 0.5) * cw, y = Y + (mz + ze / 2 - b.spur[((schritt % SP) + SP) % SP]) * zhE;
          if (erster) { c.moveTo(x, y); erster = false; } else { c.lineTo(x, yv); c.lineTo(x, y); }
          yv = y;
        }
        c.lineJoin = "round"; c.lineCap = "butt";
        if (lage) { c.globalAlpha = A0; c.strokeStyle = FA.tinte; c.lineWidth = 1.5 * s; }
        else { c.globalAlpha = A0 * 0.85; c.strokeStyle = FA.unten; c.lineWidth = 1.5 * s + 3; }
        c.stroke();
      }
    }
    // jeder Handel ein Kreis, die Flaeche seine Groesse; hohl = Kauf, gefuellt = Verkauf
    if (o.drucke !== false) {
      const DR = b.dS.length, von = Math.max(0, b.dn - DR);
      dctx.lineWidth = 1;
      dctx.strokeStyle = FA.tinte;
      for (let q = b.dn - 1; q >= von; q--) {
        const i = q % DR, alter = b.n - b.dS[i];
        if (alter > sp + 1) break;
        if (alter < 0) continue;
        const x = xb + (spalten - 1 - alter + 0.5) * cw, y = Y + (mz + ze / 2 - b.dP[i]) * zhE, r = 1.2 + Math.sqrt(b.dG[i]) * 0.5;
        dctx.globalAlpha = A0;
        dctx.beginPath(); dctx.arc(x, y, r, 0, Math.PI * 2);
        if (b.dV[i]) { dctx.fillStyle = FA.tinte; dctx.fill(); }
        else { dctx.globalCompositeOperation = "destination-out"; dctx.fill(); dctx.globalCompositeOperation = "source-over"; dctx.stroke(); }
      }
    }
    dctx.restore(); ctx.restore();
    ctx.fillStyle = FA.tinte; ctx.globalAlpha = A0 * 0.3;
    waag(ctx, X, X + W, Y + Hh - h1 / 2, h1); waag(ctx, X, X + W, Y + h1 / 2, h1);
    ctx.globalAlpha = 1; dctx.globalAlpha = 1;
    S.neu = false;
    return S;
  }
  const LEITER = {
    y(preis) { return this.an ? this.an.y(preis) : this.ry + this.rh / 2 + (preis >= this.ba ? -(preis - this.ba + 1) : this.bb - preis + 1) * this.zh; },
    ende(preis) { return this.rx + Math.min(this.rb, (this.buch.menge(preis) / this.vmax) * this.rb); },
  };
  function leiter(R, b, o) {
    o = o || {};
    const S = kitStand(4, LEITER), f = zf();
    const W = R.b * f, Hh = R.h * f, an = o.an || null;
    // an einem Waermebild: dieselben Zeilen; sonst so viele Stufen je Seite, wie Platz ist
    const ns = an ? 0 : clamp(Math.round(o.stufen || Math.floor(Hh / 2 / 11)), 2, b.stufen);
    const zhE = an ? an.zhE : Hh / (2 * ns + 1);
    let vmax = 40;
    const von = an ? Math.ceil(an.mz - an.ze / 2 + 0.5) : b.bb - ns + 1, bis = an ? Math.floor(an.mz + an.ze / 2 - 0.5) : b.ba + ns - 1;
    for (let pr = von; pr <= bis; pr++) { const v = pr === b.gross ? 0 : b.menge(pr); if (v > vmax) vmax = v; }
    vmax = nachziehen(S, "vmaxZ", vmax * 1.12, 0.35);
    S.an = an; S.rx = R.x; S.ry = R.y; S.rb = R.b; S.rh = R.h; S.zh = zhE / f; S.bb = b.bb; S.ba = b.ba; S.buch = b; S.vmax = vmax;
    const X = KX(R.x), Y = KY(R.y);
    if (probe) { mass(X, Y, X + R.b * st.sx, Y + R.h * st.sx); return S; }
    kitAn();
    const A0 = st.alpha, h1 = haar(), luft = zhE >= 9 ? 2 : 1, bh = Math.max(h1, dp(zhE - luft));
    ctx.save();
    ctx.beginPath(); ctx.rect(dp(X) - 12, dp(Y), dp(X + W) - dp(X) + 12, dp(Y + Hh) - dp(Y)); ctx.clip();
    ctx.fillStyle = FA.tinte; ctx.strokeStyle = FA.tinte;
    for (let pr = von; pr <= bis; pr++) {
      const v = b.menge(pr);
      if (!(v > 0)) continue;
      const brief = pr >= b.ba, best = pr === b.bb || pr === b.ba;
      const ym = an ? Y + (an.mz + an.ze / 2 - pr) * zhE : Y + Hh / 2 + (brief ? -(pr - b.ba + 1) : b.bb - pr + 1) * zhE;
      const y = dp(ym - bh / 2), w = Math.max(2, Math.min(W, (v / vmax) * W)), x = dp(X), wb = dp(X + w) - x;
      if (brief) {
        // Verkaufsauftraege: gefuellt
        ctx.globalAlpha = A0 * (best ? 1 : 0.45);
        ctx.fillRect(x, y, wb, bh);
      } else {
        // Kaufauftraege: hohl
        if (best) { ctx.globalAlpha = A0 * 0.24; ctx.fillRect(x, y, wb, bh); }
        ctx.globalAlpha = A0 * (best ? 1 : 0.6);
        if (bh >= 3 * h1 && wb >= 3 * h1) { ctx.fillRect(x, y, wb, h1); ctx.fillRect(x, y + bh - h1, wb, h1); ctx.fillRect(x, y, h1, bh); ctx.fillRect(x + wb - h1, y, h1, bh); }
        else ctx.fillRect(x, y, wb, bh);
      }
    }
    ctx.restore();
    // die Mitte: eine Haarlinie zwischen den beiden besten Stufen
    const ymi = an ? Y + (an.mz + an.ze / 2 - b.mitte) * zhE : Y + Hh / 2;
    if (ymi > Y && ymi < Y + Hh) { ctx.globalAlpha = A0 * 0.45; ctx.fillStyle = FA.tinte; waag(ctx, X - 6, X + W, ymi, h1); }
    if (o.lampe && b.gross) {
      const yg = an ? Y + (an.mz + an.ze / 2 - b.gross) * zhE : Y + Hh / 2 - (b.gross - b.ba + 1) * zhE;
      if (yg > Y + 4 && yg < Y + Hh - 4) lampeAn(dctx, X - 9, yg, 2, A0);
    }
    ctx.globalAlpha = 1;
    S.neu = false;
    return S;
  }
  // Das Laufband: jeder Abschluss ein Kreis auf einer Zeile, neu rechts, mit dem Alter blasser
  function band(R, b, o) {
    o = o || {};
    const f = zf(), W = R.b * f, Hh = R.h * f, an = o.an || null;
    const X = KX(R.x), Y = KY(R.y);
    if (probe) { mass(X, Y, X + R.b * st.sx, Y + R.h * st.sx); return; }
    const lauf = Math.max(0, an ? an.lauf : o.lauf === undefined ? kitZeit * 20 : o.lauf);
    if (!an) b.bis(Math.floor(lauf));
    kitAn();
    const sp = an ? an.sp : clamp(Math.round(W / 2.6), 30, 198), cw = an ? an.cw : (W * 0.86) / sp, wd = an ? an.wd : W * 0.86;
    const A0 = st.alpha, h1 = haar(), ym = Y + Hh / 2, rmax = Math.max(2, Hh / 2 - 1);
    ctx.fillStyle = FA.tinte; ctx.globalAlpha = A0 * 0.24;
    waag(ctx, X, X + W, ym, h1);
    ctx.globalAlpha = 1;
    dctx.save();
    dctx.beginPath(); dctx.rect(X, Y - 1, W, Hh + 2); dctx.clip();
    dctx.lineWidth = 1; dctx.strokeStyle = FA.tinte; dctx.fillStyle = FA.tinte;
    const DR = b.dS.length, von = Math.max(0, b.dn - DR);
    for (let q = b.dn - 1; q >= von; q--) {
      const i = q % DR, alter = lauf - (b.dS[i] - (b.n - b.schritt));
      if (alter > sp + 2) break;
      if (alter < 0) continue;
      const x = X + wd - alter * cw + (an ? cw / 2 : 0), r = Math.min(rmax, 1.2 + Math.sqrt(b.dG[i]) * 0.5);
      dctx.globalAlpha = A0 * clamp(1.05 - (alter / sp) * 0.85, 0.2, 1) * clamp(alter * 1.5, 0, 1);
      dctx.beginPath(); dctx.arc(x, ym, r, 0, Math.PI * 2);
      if (b.dV[i]) dctx.fill();
      else { dctx.globalCompositeOperation = "destination-out"; const al = dctx.globalAlpha; dctx.globalAlpha = 1; dctx.fill(); dctx.globalAlpha = al; dctx.globalCompositeOperation = "source-over"; dctx.stroke(); }
    }
    dctx.restore();
    dctx.globalAlpha = 1;
  }

  // ---- Zustandsspur ----
  const SPUR = {
    x(zeit) { return this.rx + ((zeit - this.von) / (this.bis - this.von || 1)) * this.rb; },
    y(stufe) { return this.ry + this.rh - this.rand - (stufe / Math.max(1, this.stufen - 1)) * (this.rh - 2 * this.rand); },
  };
  function spur(R, punkte, o) {
    o = o || {};
    const S = kitStand(5, SPUR), f = zf(), s = strichS();
    const n = punkte.length >> 1;
    const von = o.von === undefined ? (n ? punkte[0] : 0) : o.von, bis = o.bis === undefined ? (n ? punkte[2 * n - 2] : 1) : o.bis;
    const kopf = o.kopf === undefined ? bis : Math.min(bis, o.kopf);
    let stufen = o.stufen || 0;
    if (!stufen) { for (let i = 0; i < n; i++) if (punkte[2 * i + 1] + 1 > stufen) stufen = punkte[2 * i + 1] + 1; stufen = Math.max(2, stufen); }
    S.rx = R.x; S.ry = R.y; S.rb = R.b; S.rh = R.h; S.von = von; S.bis = bis; S.stufen = stufen; S.rand = Math.min(R.h * 0.22, 6 / f);
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const A0 = st.alpha, h1 = haar(), rand = S.rand * st.sx;
    const xv = (t) => X + ((t - von) / (bis - von || 1)) * W, yv = (z) => Y + Hh - rand - (z / Math.max(1, stufen - 1)) * (Hh - 2 * rand);
    // Fuehrungslinien der Stufen
    ctx.fillStyle = FA.tinte; ctx.globalAlpha = A0 * 0.12;
    for (let z = 0; z < stufen; z++) waag(ctx, X, X + W, yv(z), h1);
    if (o.fenster) for (const fe of o.fenster) {
      const x0 = clamp(xv(fe[0]), X, X + W), x1 = clamp(xv(fe[1]), X, X + W);
      schraffurMalen(ctx, x0, Y, x1 - x0, Hh, A0 * 0.35, 5);
    }
    // die Spur: eckig, mit stumpfen Enden -- ein Zustand hat keine Rundung
    const wd = Math.max(1, Math.round(2 * s * dpr)), hf = wd & 1 ? 0.5 : 0, rs = (v) => (Math.round(v * dpr - hf) + hf) / dpr;
    dctx.globalAlpha = A0; dctx.strokeStyle = FA.tinte; dctx.lineWidth = wd / dpr; dctx.lineJoin = "miter"; dctx.lineCap = "butt";
    dctx.beginPath();
    let zl = n ? punkte[1] : 0, begonnen = false, ye = 0;
    for (let i = 0; i < n; i++) {
      const t = punkte[2 * i], z = punkte[2 * i + 1];
      if (t > kopf) break;
      if (t <= von) { zl = z; continue; }
      if (!begonnen) { dctx.moveTo(rs(X), rs(yv(zl))); begonnen = true; }
      const x = rs(xv(t));
      dctx.lineTo(x, rs(yv(zl))); dctx.lineTo(x, rs(yv(z)));
      zl = z;
    }
    if (!begonnen) dctx.moveTo(rs(X), rs(yv(zl)));
    ye = rs(yv(zl));
    const xe = xv(kopf);
    dctx.lineTo(xe, ye);
    dctx.stroke();
    if (o.kopfPunkt !== false && kopf < bis) { dctx.fillStyle = FA.tinte; dctx.beginPath(); dctx.arc(xe, ye, 2.5 * s, 0, Math.PI * 2); dctx.fill(); }
    S.kopfX = R.x + (xe - X) / st.sx; S.kopfY = R.y + (ye - Y) / st.sx;
    ctx.globalAlpha = 1; dctx.globalAlpha = 1;
    return S;
  }

  // ---- Herzschlag ----
  const PULS = { x(zeit) { return this.rx + ((((zeit % this.fenster) + this.fenster) % this.fenster) / this.fenster) * this.rb; } };
  function pulsband(R, o) {
    o = o || {};
    const S = kitStand(6, PULS), f = zf(), s = strichS();
    const zeit = o.zeit === undefined ? kitZeit : o.zeit, takt = o.takt || 1, fenster = o.fenster || 6, steht = o.steht || null;
    S.rx = R.x; S.rb = R.b; S.fenster = fenster;
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    S.kopfX = S.x(zeit); S.kopfY = R.y + R.h * 0.62; S.lebt = !(steht && zeit >= steht[0] && zeit < steht[1]);
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const A0 = st.alpha, h1 = haar(), y0 = Y + Hh * 0.62, amp = Hh * 0.5;
    const xh = X + (((zeit % fenster) + fenster) % fenster) / fenster * W, luecke = W * 0.04;
    ctx.fillStyle = FA.tinte; ctx.globalAlpha = A0 * 0.12;
    waag(ctx, X, X + W, y0, h1);
    ctx.globalAlpha = 1;
    // Die Linie ist so alt wie ihr Abstand zum Schreibkopf: was er eben geschrieben hat, leuchtet
    // nach (drei Stufen), der Rest steht ruhig, bis der Kopf wiederkommt und ihn ueberschreibt.
    dctx.strokeStyle = FA.tinte; dctx.lineJoin = "round"; dctx.lineCap = "round";
    const hoehe = (tau) => (tau < 0 || (steht && tau >= steht[0] && tau < steht[1]) ? 0 : puls((((tau / takt) % 1) + 1) % 1));
    const STUFEN = 4, schritt = Math.max(1, W / 420), ueber = (schritt / W) * fenster * 1.01;
    for (let st2 = 0; st2 < STUFEN; st2++) {
      // Alter in Sekunden: 0 = am Kopf
      const a0 = st2 === 0 ? 0.42 : st2 === 1 ? 0.18 : st2 === 2 ? 0.06 : 0, a1 = st2 === 0 ? fenster : st2 === 1 ? 0.42 : st2 === 2 ? 0.18 : 0.06;
      dctx.globalAlpha = A0 * (st2 === 0 ? 0.72 : st2 === 1 ? 0.82 : st2 === 2 ? 0.92 : 1);
      dctx.lineWidth = (st2 === 0 ? 2 : st2 === 1 ? 2.2 : st2 === 2 ? 2.5 : 2.8) * s;
      dctx.beginPath();
      let offen = false;
      for (let x = X; x <= X + W + 0.01; x += schritt) {
        let alter = ((xh - x) / W) * fenster;
        if (alter < 0) { if (x - xh < luecke) { offen = false; continue; } alter += fenster; }
        const tau = zeit - alter;
        if (alter < a0 - ueber || alter > a1 || tau < 0) { offen = false; continue; }
        const y = y0 + hoehe(tau) * amp;
        if (offen) dctx.lineTo(x, y); else { dctx.moveTo(x, y); offen = true; }
      }
      dctx.stroke();
    }
    dctx.globalAlpha = A0; dctx.fillStyle = FA.tinte;
    dctx.beginPath(); dctx.arc(xh, y0 + hoehe(zeit) * amp, 2.5 * s, 0, Math.PI * 2); dctx.fill();
    dctx.globalAlpha = 1;
    return S;
  }
  const pulsKit = (a, b) => (typeof a === "number" ? puls(a) : pulsband(a, b));

  // ---- Kette, Feld, Verteilung, Feder ----
  const KETTE = {
    x(i) { return this.senkrecht ? this.rx + this.rb / 2 : this.rx + ((i + 0.5) / this.anzahl) * this.rb; },
    y(i) { return this.senkrecht ? this.ry + ((i + 0.5) / this.anzahl) * this.rh : this.ry + this.rh / 2; },
  };
  const zweiZiffern = [];
  for (let i = 0; i < 100; i++) zweiZiffern.push((i < 10 ? "0" : "") + i);
  function kette(R, glieder, o) {
    o = o || {};
    const S = kitStand(7, KETTE), f = zf(), s = strichS();
    const n = glieder.length, senkrecht = !!o.senkrecht;
    S.rx = R.x; S.ry = R.y; S.rb = R.b; S.rh = R.h; S.anzahl = n; S.senkrecht = senkrecht;
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const A0 = st.alpha, lang = senkrecht ? Hh : W, feld = lang / n;
    const kl = clamp(feld * 0.34, 8, 34);            // Laenge der Schaltzunge
    const cx = X + W / 2, cy = Y + Hh / 2;
    const wd = Math.max(1, Math.round(2 * s * dpr)), hf = wd & 1 ? 0.5 : 0, rs = (v) => (Math.round(v * dpr - hf) + hf) / dpr;
    const achseQ = rs(senkrecht ? cx : cy);          // die Linie liegt auf ganzen Geraetepunkten
    dctx.strokeStyle = FA.tinte; dctx.fillStyle = FA.tinte; dctx.lineCap = "butt"; dctx.lineJoin = "round"; dctx.lineWidth = wd / dpr;
    // wie weit ist der Weg frei? Der Impuls kommt nur bis vor den ersten offenen Kontakt.
    let frei = n;
    for (let i = 0; i < n; i++) { const g = glieder[i], zu = typeof g === "number" ? g : g.zu; if (!(zu >= 0.999)) { frei = i; break; } }
    const stelle = (u) => (senkrecht ? Y : X) + u * lang;
    const strecke = (a, b) => { if (senkrecht) { dctx.moveTo(achseQ, a); dctx.lineTo(achseQ, b); } else { dctx.moveTo(a, achseQ); dctx.lineTo(b, achseQ); } };
    dctx.globalAlpha = A0;
    dctx.beginPath();
    for (let i = 0; i < n; i++) {
      const m0 = stelle((i + 0.5) / n), a = i === 0 ? stelle(0) : stelle(i / n), b = stelle((i + 1) / n);
      strecke(a, m0 - kl / 2); strecke(m0 + kl / 2, b);
    }
    dctx.stroke();
    // die Kontakte: zwei Anschluesse und eine Zunge, die sich schliesst
    for (let i = 0; i < n; i++) {
      const g = glieder[i], zu = clamp(typeof g === "number" ? g : g.zu || 0, 0, 1), m0 = stelle((i + 0.5) / n);
      const w = (1 - glatt(zu)) * 0.62;                  // Oeffnungswinkel
      dctx.globalAlpha = A0;
      dctx.beginPath();
      if (senkrecht) { dctx.moveTo(achseQ, m0 - kl / 2); dctx.lineTo(achseQ + Math.sin(w) * kl, m0 - kl / 2 + Math.cos(w) * kl); }
      else { dctx.moveTo(m0 - kl / 2, achseQ); dctx.lineTo(m0 - kl / 2 + Math.cos(w) * kl, achseQ - Math.sin(w) * kl); }
      dctx.stroke();
      for (let e = -1; e <= 1; e += 2) {
        const px2 = senkrecht ? achseQ : m0 + (e * kl) / 2, py2 = senkrecht ? m0 + (e * kl) / 2 : achseQ;
        dctx.globalCompositeOperation = "destination-out"; dctx.globalAlpha = 1;
        dctx.beginPath(); dctx.arc(px2, py2, 3 * s, 0, Math.PI * 2); dctx.fill();
        dctx.globalCompositeOperation = "source-over"; dctx.globalAlpha = A0;
        dctx.lineWidth = 1.25 * s; dctx.beginPath(); dctx.arc(px2, py2, 3 * s, 0, Math.PI * 2); dctx.stroke(); dctx.lineWidth = wd / dpr;
      }
      const lp = typeof g === "number" ? 0 : lampenArt(g.lampe);
      if (lp) { if (senkrecht) lampeAn(dctx, achseQ - 16, m0, lp, A0); else lampeAn(dctx, m0, achseQ - 18 - (LAMPE / 2), lp, A0); }
      if (o.nummern !== false && !dichtJetzt() && feld >= 26) {
        ctx.globalAlpha = A0; ctx.fillStyle = FA.matt; ctx.font = mono(11, 500); ctx.textBaseline = "middle";
        if (senkrecht) { ctx.textAlign = "right"; ctx.fillText(zweiZiffern[(i + 1) % 100], dp(achseQ - 28), dp(m0) + 0.5 / dpr); }
        else { ctx.textAlign = "center"; ctx.fillText(zweiZiffern[(i + 1) % 100], dp(m0), dp(achseQ + 20) + 0.5 / dpr); }
        ctx.textAlign = "left";
      }
    }
    // der Impuls: ein kurzes helleres Stueck, das mit gleichem Tempo ueber die Linie laeuft
    if (o.puls !== undefined && o.puls !== null) {
      const grenze = frei < n ? (frei + 0.5) / n - kl / 2 / lang - 0.012 : 1;
      const u = Math.min(o.puls / n, grenze), halb = 9 * s, m0 = stelle(clamp(u, 0, 1));
      const am = o.puls / n > grenze ? clamp(1 - (o.puls / n - grenze) * n * 1.2, 0, 1) : 1;
      if (am > 0.01) {
        dctx.globalAlpha = A0 * am; dctx.lineWidth = (wd / dpr) * 2.2; dctx.lineCap = "round";
        dctx.beginPath(); strecke(Math.max(stelle(0), m0 - halb), m0); dctx.stroke();
      }
    }
    ctx.globalAlpha = 1; dctx.globalAlpha = 1; dctx.lineCap = "butt";
    return S;
  }
  const MATRIX = {
    x(i) { return this.rx + ((i % this.spalten) + 0.5) * this.zb; },
    y(i) { return this.ry + (Math.floor(i / this.spalten) + 0.5) * this.zhh; },
  };
  function matrix(R, zellen, o) {
    o = o || {};
    const S = kitStand(8, MATRIX), f = zf();
    const n = zellen.length, W0 = R.b * f, H0 = R.h * f;
    // so viele Spalten, dass die Zellen etwa quadratisch werden
    let spalten = o.spalten || Math.max(1, Math.round(Math.sqrt((n * W0) / Math.max(1, H0))));
    spalten = Math.min(n, spalten);
    const zeilen = Math.ceil(n / spalten);
    // quadratische Zellen, oben links angelegt (o.frei: die Zellen fuellen das Rechteck)
    const zelle = o.frei ? 0 : Math.min(R.b / spalten, R.h / zeilen);
    S.rx = R.x; S.ry = R.y; S.spalten = spalten; S.zb = zelle || R.b / spalten; S.zhh = zelle || R.h / zeilen;
    S.b = S.zb * spalten; S.h = S.zhh * zeilen;
    const X = KX(R.x), Y = KY(R.y), W = S.b * st.sx, Hh = S.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const A0 = st.alpha, h1 = haar(), zb = W / spalten, zh = Hh / zeilen, luft = Math.min(zb, zh) >= 22 ? 4 : 2;
    const abtast = o.abtast === undefined || o.abtast === null ? -1 : Math.floor(o.abtast);
    for (let i = 0; i < n; i++) {
      const z = zellen[i], art = z & 3, sp = i % spalten, ze = (i / spalten) | 0;
      const x0 = dp(X + sp * zb + luft / 2), y0 = dp(Y + ze * zh + luft / 2), b = dp(X + (sp + 1) * zb - luft / 2) - x0, hh = dp(Y + (ze + 1) * zh - luft / 2) - y0;
      const mx = x0 + b / 2, my = y0 + hh / 2, dran = i === abtast;
      ctx.fillStyle = FA.tinte;
      if (art === 0) {
        // leer: nichts bewiesen -- gestrichelt und schraffiert
        schraffurMalen(ctx, x0, y0, b, hh, A0 * 0.22, 5);
        ctx.globalAlpha = A0 * 0.45; ctx.strokeStyle = FA.tinte; ctx.lineWidth = h1; ctx.setLineDash([3, 3]);
        ctx.strokeRect(x0 + h1 / 2, y0 + h1 / 2, b - h1, hh - h1);
        ctx.setLineDash(LEER);
      } else {
        ctx.globalAlpha = A0 * (dran ? 1 : 0.24);
        ctx.fillRect(x0, y0, b, h1); ctx.fillRect(x0, y0 + hh - h1, b, h1); ctx.fillRect(x0, y0, h1, hh); ctx.fillRect(x0 + b - h1, y0, h1, hh);
        if (dran) { ctx.globalAlpha = A0 * 0.08; ctx.fillRect(x0, y0, b, hh); }
        if (Math.min(b, hh) >= 11) lampeAn(dctx, mx, my, art === 1 ? 4 : art, A0);
        else { ctx.globalAlpha = A0; ctx.fillStyle = art === 2 ? FA.rot : art === 3 ? FA.gruen : FA.tinte; if (art === 1) { ctx.globalAlpha = A0 * 0.3; } ctx.fillRect(x0 + 2 * h1, y0 + 2 * h1, b - 4 * h1, hh - 4 * h1); }
      }
      // war zuerst rot: die Kante bleibt
      if (z & 4) { dctx.globalAlpha = A0; dctx.fillStyle = FA.rot; dctx.fillRect(x0, y0, 2, hh); }
    }
    ctx.globalAlpha = 1; dctx.globalAlpha = 1;
    return S;
  }
  const VERT = { x(i) { return this.quer ? this.rx : this.rx + (i + 0.5) * (this.rb / this.anzahl); }, y(i) { return this.quer ? this.ry + (i + 0.5) * (this.rh / this.anzahl) : this.ry + this.rh; } };
  function vert(R, klassen, o) {
    o = o || {};
    const S = kitStand(9, VERT);
    const n = klassen.length, quer = !!o.quer;
    S.rx = R.x; S.ry = R.y; S.rb = R.b; S.rh = R.h; S.anzahl = n; S.quer = quer;
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    if (!S.w || S.w.length !== n) S.w = new Float32Array(n);
    let max = o.max || 0;
    if (!max) for (let i = 0; i < n; i++) if (klassen[i] > max) max = klassen[i];
    max = Math.max(1, max);
    const A0 = st.alpha, h1 = haar(), k1 = kitStill || !(kitDt > 0) || S.neu ? 1 : 1 - Math.exp(-kitDt / 0.09);
    const feld = (quer ? Hh : W) / n, dick = Math.max(h1, dp(feld - (feld >= 6 ? 2 : 1))), lang = quer ? W : Hh;
    ctx.fillStyle = FA.tinte;
    for (let i = 0; i < n; i++) {
      S.w[i] += (klassen[i] - S.w[i]) * k1;        // ein Balken waechst, wenn ein Wert dazukommt
      const l = dp((Math.min(max, S.w[i]) / max) * lang);
      if (!(l > 0)) continue;
      ctx.globalAlpha = A0 * (o.marke === i ? 1 : 0.45);
      if (quer) ctx.fillRect(dp(X), dp(Y + i * feld + (feld - dick) / 2), l, dick);
      else ctx.fillRect(dp(X + i * feld + (feld - dick) / 2), dp(Y + Hh) - l, dick, l);
    }
    ctx.globalAlpha = A0 * 0.45;
    if (quer) senk(ctx, X - h1 / 2, Y, Y + Hh, h1); else waag(ctx, X, X + W, Y + Hh + h1 / 2, h1);
    ctx.globalAlpha = 1;
    S.neu = false;
    return S;
  }
  // Ein Wert an einer Feder (omega 12, zeta 0,72: mechanisch, mit einem Hauch Ueberschwingen;
  // zeta 1 fuer Zeiger). Gerechnet in kleinen Schritten, damit ein langsames Bild sie nicht aufschaukelt.
  function feder(ziel, o) {
    const S = kitStand(10);
    if (probe) return ziel;
    if (S.neu || kitStill || !(kitDt > 0)) { S.neu = false; S.v = 0; S.x = ziel; return ziel; }
    const om = (o && o.omega) || 12, ze = o && o.zeta !== undefined ? o.zeta : 0.72;
    let rest = Math.min(0.1, kitDt);
    while (rest > 0) {
      const h = Math.min(rest, 0.008);
      S.v += (om * om * (ziel - S.x) - 2 * ze * om * S.v) * h;
      S.x += S.v * h;
      rest -= h;
    }
    return S.x;
  }

  // ---- Mass mit Anschlag, Fluss auf einem Weg ----
  const MASS = { x(v) { return this.rx + ((v - this.lo) / (this.hi - this.lo || 1)) * this.rb; } };
  function massband(R, wert, o) {
    o = o || {};
    const S = kitStand(11, MASS), s = strichS();
    const lo = o.lo === undefined ? 0 : o.lo, hi = o.hi === undefined ? 1 : o.hi;
    S.rx = R.x; S.rb = R.b; S.lo = lo; S.hi = hi; S.y = R.y + R.h / 2;
    const X = KX(R.x), Y = KY(R.y), W = R.b * st.sx, Hh = R.h * st.sx;
    if (probe) { mass(X, Y, X + W, Y + Hh); return S; }
    kitAn();
    const A0 = st.alpha, h1 = haar(), hb = Math.min(14, Math.max(6, Hh - 16)), yb = dp(Y + Hh / 2 - hb / 2);
    const xv = (v) => X + clamp((v - lo) / (hi - lo || 1), 0, 1) * W;
    const an = o.anschlag === undefined ? hi : o.anschlag, xa = xv(an), xw = xv(wert);
    // jenseits des Anschlags: gesperrt
    if (an < hi) schraffurMalen(ctx, xa, yb, X + W - xa, hb, A0 * 0.35, 5);
    ctx.fillStyle = FA.tinte;
    if (o.fuellung !== false) { ctx.globalAlpha = A0 * 0.72; const x0 = dp(X); ctx.fillRect(x0, yb + 2 * h1, Math.max(0, dp(xw) - x0), hb - 4 * h1); }
    ctx.globalAlpha = A0 * 0.45;
    ctx.fillRect(dp(X), yb, dp(X + W) - dp(X), h1); ctx.fillRect(dp(X), yb + hb - h1, dp(X + W) - dp(X), h1);
    senk(ctx, X + h1 / 2, yb, yb + hb, h1); senk(ctx, X + W - h1 / 2, yb, yb + hb, h1);
    // Teilstriche unter dem Band: relativ, ohne Zahlen
    const schritt = schoen((hi - lo) / (o.ziel || 5));
    for (let v = Math.ceil(lo / schritt - 1e-6) * schritt, q = 0; v <= hi + schritt * 1e-6 && q < 40; v += schritt, q++) senk(ctx, xv(v), yb + hb + 3, yb + hb + 8, h1);
    if (o.marken) { ctx.globalAlpha = A0; for (const v of o.marken) senk(ctx, xv(v), yb - 5, yb + hb + 5, h1); }
    // der Anschlag: ein fester Riegel
    const wd = Math.max(1, Math.round(2 * s * dpr)), hf = wd & 1 ? 0.5 : 0, xs = (Math.round(xa * dpr - hf) + hf) / dpr;
    dctx.globalAlpha = A0; dctx.strokeStyle = FA.tinte; dctx.fillStyle = FA.tinte; dctx.lineWidth = wd / dpr; dctx.lineCap = "butt";
    if (o.anschlag !== undefined) { dctx.beginPath(); dctx.moveTo(xs, yb - 7); dctx.lineTo(xs, yb + hb + 7); dctx.stroke(); }
    // der Zeiger: ein Dreieck ueber dem Band
    if (o.zeiger !== false) { dctx.beginPath(); dctx.moveTo(xw, yb - 2); dctx.lineTo(xw - 5, yb - 10); dctx.lineTo(xw + 5, yb - 10); dctx.closePath(); dctx.fill(); }
    ctx.globalAlpha = 1; dctx.globalAlpha = 1;
    return S;
  }
  // Ort auf einem Weg [x, y, x, y, ...] beim Anteil u seiner Laenge; schreibt in ORT
  const ORT = { x: 0, y: 0 };
  function wegOrt(weg, lang, u) {
    const n = weg.length >> 1;
    let rest = clamp(u, 0, 1) * lang;
    for (let i = 1; i < n; i++) {
      const dx = weg[2 * i] - weg[2 * i - 2], dy = weg[2 * i + 1] - weg[2 * i - 1], l = Math.hypot(dx, dy);
      if (rest <= l || i === n - 1) { const f = l > 0 ? Math.min(1, rest / l) : 0; ORT.x = weg[2 * i - 2] + dx * f; ORT.y = weg[2 * i - 1] + dy * f; return ORT; }
      rest -= l;
    }
    ORT.x = weg[0]; ORT.y = weg[1];
    return ORT;
  }
  const FLUSS = { x(u) { return wegOrt(this.weg, this.lang, u).x; }, y(u) { return wegOrt(this.weg, this.lang, u).y; } };
  function fluss(weg, marken, o) {
    o = o || {};
    const S = kitStand(12, FLUSS), s = strichS(), n = weg.length >> 1;
    let lang = 0;
    for (let i = 1; i < n; i++) lang += Math.hypot(weg[2 * i] - weg[2 * i - 2], weg[2 * i + 1] - weg[2 * i - 1]);
    S.weg = weg; S.lang = lang;
    if (probe) { for (let i = 0; i < n; i++) mass(KX(weg[2 * i]) - 4, KY(weg[2 * i + 1]) - 4, KX(weg[2 * i]) + 4, KY(weg[2 * i + 1]) + 4); return S; }
    kitAn();
    const A0 = st.alpha, wd = Math.max(1, Math.round((o.fein ? 1.25 : 2) * s * dpr)), hf = wd & 1 ? 0.5 : 0, rs = (v) => (Math.round(v * dpr - hf) + hf) / dpr;
    dctx.globalAlpha = A0 * (o.a === undefined ? 1 : o.a); dctx.strokeStyle = FA.tinte; dctx.fillStyle = FA.tinte;
    dctx.lineWidth = wd / dpr; dctx.lineJoin = "miter"; dctx.lineCap = "butt";
    if (o.gestrichelt) dctx.setLineDash([5, 4]);
    dctx.beginPath();
    const bis = o.bis === undefined ? 1 : clamp(o.bis, 0, 1);
    let rest = bis * lang;
    for (let i = 0; i < n && rest >= 0; i++) {
      let x = weg[2 * i], y = weg[2 * i + 1];
      if (i > 0) {
        const dx = x - weg[2 * i - 2], dy = y - weg[2 * i - 1], l = Math.hypot(dx, dy);
        if (rest < l) { x = weg[2 * i - 2] + (dx * rest) / (l || 1); y = weg[2 * i - 1] + (dy * rest) / (l || 1); }
        rest -= l;
      }
      if (i === 0) dctx.moveTo(rs(KX(x)), rs(KY(y))); else dctx.lineTo(rs(KX(x)), rs(KY(y)));
    }
    dctx.stroke();
    if (o.gestrichelt) dctx.setLineDash(LEER);
    // die Marken: hohl = noch ohne Gewicht (ein Kandidat, eine Anfrage), gefuellt = es zaehlt
    if (marken) {
      const r = 3.5 * s;
      dctx.lineWidth = 1.25 * s;
      for (let i = 0; i < marken.length; i++) {
        const u = marken[i];
        if (!(u >= 0) || u > 1) continue;
        const ort = wegOrt(weg, lang, u), x = KX(ort.x), y = KY(ort.y);
        dctx.globalAlpha = A0;
        dctx.beginPath(); dctx.arc(x, y, r, 0, Math.PI * 2);
        if (o.hohl) { dctx.globalCompositeOperation = "destination-out"; dctx.fill(); dctx.globalCompositeOperation = "source-over"; dctx.stroke(); }
        else dctx.fill();
      }
    }
    dctx.globalAlpha = 1;
    return S;
  }

  // ---- Woerter: Etiketten, Marken, Registerzeile ----
  // Gesetzt wird auf der Leinwand, nicht in einer zweiten Ebene aus Elementen der Seite: So
  // liegt die Schrift auf demselben Raster wie die Haarlinien, wird von der Naht zwischen zwei
  // Bildern genauso geschnitten wie die Zeichnung, verblasst mit der Tafel, steht in der stillen
  // Tafel und kostet den Browser je Bild keine Anordnung. Die Schriften sind die der Seite.
  const ARTEN = {
    skala: { nr: 0, gew: 500, px: 11, sperr: 0.04, zh: 1.3, matt: true },
    name: { nr: 1, gew: 600, px: 11, sperr: 0.14, zh: 1.35, gross: true },
    anmerkung: { nr: 2, gew: 500, px: 13, sperr: 0, zh: 1.4, ch: 30 },
    marginalie: { nr: 3, gew: 500, px: 15, sperr: 0, zh: 1.35, ch: 32 },
    register: { nr: 4, gew: 500, px: 13, sperr: 0.02, zh: 1.3, ziffern: true },
    // (nur fuer die Fussleiste, wenn eine Registerzeile dort nicht in eine Zeile passt)
    fusszeile: { nr: 5, gew: 500, px: 11, sperr: 0.02, zh: 1.1, ziffern: true },
  };
  const KITSATZ = [new Map(), new Map(), new Map(), new Map(), new Map(), new Map()];
  const KMERK = [];              // je Bild und Etikett: Einblenden und Ausweichen ueber die Bilder hinweg
  const geladen = new Set();
  function schriftLaden(font) {
    if (geladen.has(font)) return;
    geladen.add(font);
    // eine Schrift, die die Seite sonst nicht braucht (die kursive), holt erst die Leinwand:
    // ist sie da, wird neu gemessen
    if (document.fonts && document.fonts.load) document.fonts.load(font).then(() => { for (const m of KITSATZ) m.clear(); BREITEN.clear(); }, () => {});
  }
  // frei: die Breite hat das Bild genannt (o.breite) -- dann gilt sie, nicht die Zeilenlaenge der Art
  function satzVon(a, text, grenze, frei) {
    const karte = KITSATZ[a.nr];
    frei = !!frei;
    let z = karte.get(text);
    if (z && z.grenze === grenze && z.frei === frei) return z;
    if (karte.size > 300) karte.clear();
    const gr = a.nr === 3 && BAU.breit ? 17 : a.nr === 2 && TAFELN[0] && TAFELN[0].b >= 900 ? 15 : a.px;
    const font = a.nr === 2 ? a.gew + " " + gr + "px " + F.sans : a.nr === 3 ? "italic " + a.gew + " " + gr + "px " + FA.serif : mono(gr, a.gew);
    schriftLaden(font);
    const roh = a.gross ? text.toUpperCase() : text, sperr = a.sperr * gr;
    const weite = (s) => (sperr ? [...s].reduce((w, ch) => w + breite(font, ch) + sperr, -sperr) : breite(font, s));
    const max = Math.min(grenze > 0 ? grenze : Infinity, a.ch && !frei ? a.ch * breite(font, "0") : Infinity);
    let zeilen = [];
    if (max < Infinity && weite(roh) > max) {
      const woerter = roh.split(" ");
      let zl = "";
      for (const wort of woerter) {
        const versuch = zl ? zl + " " + wort : wort;
        if (zl && weite(versuch) > max) { zeilen.push(zl); zl = wort; } else zl = versuch;
      }
      if (zl) zeilen.push(zl);
      // zwei Zeilen etwa gleich lang (kein einzelnes Wort allein in der zweiten)
      if (zeilen.length === 2 && woerter.length > 2) {
        let best = Infinity, wo = 0;
        for (let i = 1; i < woerter.length; i++) {
          const a1 = weite(woerter.slice(0, i).join(" ")), b1 = weite(woerter.slice(i).join(" "));
          if (a1 <= max && b1 <= max && Math.max(a1, b1) < best) { best = Math.max(a1, b1); wo = i; }
        }
        if (wo) zeilen = [woerter.slice(0, wo).join(" "), woerter.slice(wo).join(" ")];
      }
    } else zeilen.push(roh);
    const zb = [], orte = [], ziffer = [];
    let w = 0;
    for (const zl of zeilen) {
      const b = weite(zl);
      zb.push(b);
      if (b > w) w = b;
      if (sperr || a.ziffern) {
        // gesperrt gesetzt: jeder Buchstabe an seinem Ort (einmal gemessen)
        const zeichen = [...zl], o = new Float32Array(zeichen.length), zf2 = new Uint8Array(zeichen.length);
        let x = 0;
        for (let i = 0; i < zeichen.length; i++) { o[i] = x; x += breite(font, zeichen[i]) + sperr; zf2[i] = /[0-9]/.test(zeichen[i]) ? 1 : 0; }
        orte.push({ zeichen, o }); ziffer.push(zf2);
      }
    }
    const zh = Math.round(gr * a.zh);
    z = { grenze, frei, font, gr, zeilen, zb, w, zh, h: zeilen.length * zh, orte: orte.length ? orte : null, ziffer: a.ziffern ? ziffer : null, matt: !!a.matt };
    karte.set(text, z);
    return z;
  }
  const kitLeer = () => ({ da: false, typ: 0, s: "", satz: null, x: 0, y: 0, anker: 0, basis: 0, lampe: 0, a: 1, zx: 0, zy: 0, ziel: false, rang: 0, ord: 0, grund: false, hohl: false, w: 0, h: 0, lx: 0, ly: 0, vor: 0, m: null });
  function kitEintrag(g) {
    if (!g.kl) { g.kl = []; g.kn = 0; }
    if (g.kn >= g.kl.length) g.kl.push(kitLeer());
    return g.kl[g.kn++];
  }
  const ANKER = { l: 0, m: 1, r: 2 }, BASIS = { m: 0, o: 1, u: 2 };
  function etikett(s, x, y, o) {
    const g = gruppe;
    if (!g || probe || s === null || s === undefined || !(st.alpha > 0.004)) return;
    s = String(s);
    if (!s) return;
    o = o || LEER_O;
    const a = ARTEN[o.art] || ARTEN.name, R = g.raum;
    const lampeNr = lampenArt(o.lampe), vor = lampeNr ? LAMPE_PLATZ : 0;
    const platz = R.pb - 16 - vor, grenze = o.breite ? Math.min(o.breite, platz) : a.ch ? platz : 0;
    const L = kitEintrag(g);
    L.typ = 0; L.s = s; L.satz = satzVon(a, s, grenze, o.breite > 0);
    L.x = KX(x) - g.ox; L.y = KY(y) - g.oy;
    L.anker = ANKER[o.anker] || 0; L.basis = BASIS[o.basis] || 0; L.lampe = lampeNr; L.vor = vor;
    L.a = st.alpha * (o.a === undefined ? 1 : o.a); L.rang = o.rang || 0; L.grund = o.grund !== false; L.hohl = false;
    L.ziel = !!o.zu;
    if (o.zu) { L.zx = KX(o.zu[0]) - g.ox; L.zy = KY(o.zu[1]) - g.oy; }
  }
  const LEER_O = {};
  // Wie breit und hoch wird ein Etikett gesetzt? (in den Massen des Bildes)
  function etikettMass(s, art, breiteMax) {
    const a = ARTEN[art] || ARTEN.name, z = satzVon(a, String(s), breiteMax || (a.ch && gruppe ? gruppe.raum.pb - 16 : 0));
    return { b: z.w / zf(), h: z.h / zf() };
  }
  // Marke: X, Y in echten Punkten der Leinwand (Mitte der Hoehe), anker 0 links / 1 mittig / 2 rechts
  function markeNeu(s, X, Y, anker, hohl, a) {
    const g = gruppe;
    if (!g || probe) return;
    const L = kitEintrag(g);
    L.typ = 1; L.s = s; L.satz = null; L.x = X - g.ox; L.y = Y - g.oy; L.anker = anker; L.basis = 0; L.lampe = 0; L.vor = 0;
    L.a = a; L.rang = 9; L.grund = false; L.hohl = !!hohl; L.ziel = false;
  }
  function marke(s, x, y, o) {
    if (probe || !(st.alpha > 0.004)) return;
    markeNeu(String(s), KX(x), KY(y), o ? ANKER[o.anker] || 0 : 0, o && o.hohl, st.alpha);
  }
  function fuss(s, o) {
    if (!gruppe || probe) return BAU.fuss > 0;
    gruppe.fuss = s === null || s === undefined || s === "" ? null : String(s);
    gruppe.fussLampe = lampenArt(o && o.lampe);
    gruppe.fussA = o && o.a !== undefined ? clamp(Number(o.a) || 0, 0, 1) : 1;
    return BAU.fuss > 0;
  }
  // Die Zeile der Fussleiste je Bild: Sie blendet ein und aus (wie die Etiketten), statt zu springen,
  // und bleibt beim Ausblenden die, die zuletzt stand
  const FUSSZEILE = [];
  function fussMerken(g, dt) {
    const f = FUSSZEILE[g.i] || (FUSSZEILE[g.i] = { s: null, lampe: 0, a: 1, ein: 0 });
    const sofort = kitStill || !(dt > 0);
    if (g.fuss) {
      f.s = g.fuss; f.lampe = g.fussLampe; f.a = g.fussA;
      f.ein = sofort ? 1 : Math.min(1, f.ein + dt / 0.16);
    } else f.ein = sofort ? 0 : Math.max(0, f.ein - dt / 0.16);
  }
  const beruehrt = (A, B, luft) => A.lx < B.lx + B.w + luft && B.lx < A.lx + A.w + luft && A.ly < B.ly + B.h + luft && B.ly < A.ly + A.h + luft;
  const REIHE = [];              // die Etiketten eines Bildes in der Reihenfolge, in der sie gesetzt werden
  const LEBT = [];               // je Bild: die Etiketten, die eben noch standen (zum Ausblenden)
  // Die Etiketten eines Bildes setzen: in der Tafel halten, einander ausweichen lassen
  function kitSetzen(g) {
    const n = g.kn || 0;
    const R = g.raum, pb = R.pb, ph = R.ph, rand = 8;
    let woerter = 0;
    // Rang zuerst (Marken vor Etiketten, wichtige vor Nebensachen); innerhalb desselben Rangs die
    // Reihenfolge des Bildes. Jeder Rang zaehlt, auch ein gebrochener (1.5 steht zwischen 1 und 2).
    REIHE.length = 0;
    for (let i = 0; i < n; i++) {
      const L = g.kl[i];
      L.da = false;
      const r = L.typ === 1 ? 9 : clamp(Number(L.rang) || 0, -9, 9);
      L.ord = r;
      let j = REIHE.length;
      REIHE.push(L);
      while (j > 0 && REIHE[j - 1].ord < r) { REIHE[j] = REIHE[j - 1]; j--; }
      REIHE[j] = L;
    }
    for (let o = 0; o < REIHE.length; o++) {
      {
        const L = REIHE[o];
        // Auf der winzigen Tafel steht nur die Zeichnung -- und das eine Etikett hoechsten Rangs,
        // wenn es der Haken ist (Rang 2 und mehr): Dann traegt der Haken sein Wort auch dort.
        if (R.stumm && (L.typ === 1 || L.ord < 2 || woerter > 0)) { L.a = 0; continue; }
        if (L.typ === 1) {
          ctx.font = mono(11, 600);
          L.w = Math.round(breite(ctx.font, L.s) + 16); L.h = 18;
          L.lx = L.anker === 2 ? L.x - L.w : L.anker === 1 ? L.x - L.w / 2 : L.x; L.ly = L.y - 9;
          L.lx = clamp(L.lx, 1, Math.max(1, pb - 1 - L.w));
          L.ly = clamp(L.ly, 1, Math.max(1, ph - 1 - L.h));
          L.da = true;
          continue;
        }
        // auf einer niedrigen Tafel hoechstens zwei Etiketten: die wichtigsten
        if (R.kompakt && ++woerter > 2) { L.a = 0; continue; }
        const z = L.satz;
        L.w = z.w + L.vor; L.h = z.h;
        // (passt das eine Wort der winzigen Tafel nicht ganz hinein, bleibt es fort)
        if (R.stumm && (L.w > pb - 2 * rand || L.h > ph - 2 * rand + 4)) { L.a = 0; continue; }
        let lx = L.anker === 2 ? L.x - L.w : L.anker === 1 ? L.x - L.w / 2 : L.x;
        let ly = L.basis === 1 ? L.y : L.basis === 2 ? L.y - L.h : L.y - (z.zeilen.length > 1 ? L.h / 2 : z.zh / 2);
        lx = clamp(lx, rand, Math.max(rand, pb - rand - L.w));
        ly = clamp(ly, rand - 2, Math.max(rand - 2, ph - rand + 2 - L.h));
        L.lx = lx; L.ly = ly;
        // ausweichen: nach unten oder oben, je nachdem, was naeher liegt und in der Tafel bleibt
        let ziel = ly;
        for (let lauf = 0; lauf < 3; lauf++) {
          let frei = true;
          for (let j = 0; j < n; j++) {
            const P = g.kl[j];
            if (P === L || !P.da) continue;       // (da ist nur, was schon gesetzt ist: hoeherer Rang oder frueher im Bild)
            L.ly = ziel;
            if (!beruehrt(L, P, 6)) continue;
            frei = false;
            const hinab = P.ly + P.h + 6, hinauf = P.ly - 6 - L.h;
            const gehtAb = hinab + L.h <= ph - rand + 2, gehtAuf = hinauf >= rand - 2;
            ziel = gehtAb && (!gehtAuf || hinab - ly <= ly - hinauf) ? hinab : gehtAuf ? hinauf : ziel;
          }
          if (frei) break;
        }
        // das Ausweichen zieht nach (kein Sprung, wenn zwei Etiketten sich begegnen)
        L.da = true;
        const karte = KMERK[g.i] || (KMERK[g.i] = new Map());
        let norm = NORM.get(L.s);
        if (norm === undefined) { if (NORM.size > 600) NORM.clear(); norm = L.s.replace(/[0-9]+/g, "#"); NORM.set(L.s, norm); }
        let m = karte.get(norm);
        if (!m) { if (karte.size > 200) { karte.clear(); if (LEBT[g.i]) LEBT[g.i].length = 0; } m = { dy: 0, ein: 0, bild: -9, zuletzt: -9, lebt: false, s: "", satz: null, lx: 0, ly: 0, w: 0, h: 0, vor: 0, lampe: 0, grund: false, ziel: false, zx: 0, zy: 0, a: 0 }; karte.set(norm, m); }
        if (m.bild === bildNr) { L.ly = ziel; continue; }   // derselbe Text zweimal in einem Bild: der zweite ohne Gedaechtnis
        const sofort = kitStill || !(kitDt > 0);
        if (m.zuletzt < bildNr - 2) { m.ein = 0; m.dy = ziel - ly; }
        if (sofort) { m.dy = ziel - ly; m.ein = 1; }
        else { m.dy += (ziel - ly - m.dy) * (1 - Math.exp(-kitDt / 0.12)); m.ein = Math.min(1, m.ein + kitDt / 0.16); }
        m.bild = bildNr; m.zuletzt = bildNr;
        L.ly = ly + m.dy;
        // gemerkt, wie es steht: faellt es im naechsten Bild weg, blendet es von hier aus
        m.s = L.s; m.satz = L.satz; m.lx = L.lx; m.ly = L.ly; m.w = L.w; m.h = L.h; m.vor = L.vor; m.lampe = L.lampe;
        m.grund = L.grund; m.ziel = L.ziel; m.zx = L.zx; m.zy = L.zy; m.a = L.a;
        if (!m.lebt) { m.lebt = true; (LEBT[g.i] || (LEBT[g.i] = [])).push(m); }
        L.a *= m.ein;
      }
    }
    // Was eben noch stand und jetzt fehlt, geht nicht auf einen Schlag: es blendet in 160 ms aus, an
    // seinem letzten Ort (es weicht niemandem mehr aus und niemand ihm)
    const lebt = LEBT[g.i];
    if (!lebt) return;
    let behalten = 0;
    for (let j = 0; j < lebt.length; j++) {
      const m = lebt[j];
      if (m.bild === bildNr) { lebt[behalten++] = m; continue; }
      if (m.zuletzt < bildNr - 1 || kitStill || !(kitDt > 0) || R.stumm) { m.ein = 0; m.lebt = false; continue; }
      m.ein -= kitDt / 0.16;
      m.zuletzt = bildNr;
      if (!(m.ein * m.a > 0.01)) { m.ein = 0; m.lebt = false; continue; }
      lebt[behalten++] = m;
      const L = kitEintrag(g);
      L.typ = 0; L.s = m.s; L.satz = m.satz; L.lx = m.lx; L.ly = m.ly; L.w = m.w; L.h = m.h; L.vor = m.vor; L.lampe = m.lampe;
      L.grund = m.grund; L.ziel = m.ziel; L.zx = m.zx; L.zy = m.zy; L.a = m.a * m.ein; L.rang = -9; L.da = false; L.hohl = false;
    }
    lebt.length = behalten;
  }
  // Unter jedem Etikett ist die Daten-Ebene ausgespart; die Lampen kommen auf sie (sie duerfen glimmen)
  function kitUnterlegen(g) {
    const n = g.kn || 0;
    if (!n) return;
    for (let i = 0; i < n; i++) {
      const L = g.kl[i];
      if (!L.grund || !(L.a > 0.5) || !tafelJetzt) continue;
      const x = rund(g.ox + L.lx - 5), y = rund(g.oy + L.ly - 2), b = rund(L.w + 10), h = rund(L.h + 4);
      ctx.save();
      ctx.beginPath(); ctx.rect(g.fx, g.fy, g.fb, g.fh); ctx.clip();
      ctx.drawImage(grund.c, (x - tafelJetzt.x) * dpr, (y - tafelJetzt.y) * dpr, b * dpr, h * dpr, x, y, b, h);
      ctx.restore();
    }
    dctx.save();
    dctx.beginPath(); dctx.rect(g.fx, g.fy, g.fb, g.fh); dctx.clip();
    dctx.globalCompositeOperation = "destination-out";
    dctx.fillStyle = "#000";
    for (let i = 0; i < n; i++) {
      const L = g.kl[i];
      if (!(L.a > 0.01)) continue;
      dctx.globalAlpha = Math.min(1, L.a * 1.5);
      dctx.fillRect(rund(g.ox + L.lx - 4), rund(g.oy + L.ly - 1), rund(L.w + 8), rund(L.h + 2));
    }
    dctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < n; i++) {
      const L = g.kl[i];
      if (L.typ === 0 && L.lampe && L.a > 0.01) lampeAn(dctx, g.ox + L.lx + LAMPE / 2, g.oy + L.ly + L.satz.zh / 2, L.lampe, L.a);
    }
    dctx.restore();
    dctx.globalAlpha = 1;
  }
  function kitZeichnen(g) {
    const n = g.kn || 0;
    if (!n) return;
    const h1 = haar();
    ctx.save();
    ctx.beginPath(); ctx.rect(g.fx, g.fy, g.fb, g.fh); ctx.clip();
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const L = g.kl[i];
      if (!(L.a > 0.01)) continue;
      const x0 = g.ox + L.lx, y0 = g.oy + L.ly;
      if (L.typ === 1) {
        // Marke: gefuellt, Ziffern in der Farbe der Tafel (hohl: nur der Umriss)
        const x = dp(x0), y = dp(y0);
        ctx.globalAlpha = L.a;
        ctx.fillStyle = FA.tinte;
        if (L.hohl) { ctx.fillStyle = FA.unten; ctx.fillRect(x, y, L.w, L.h); ctx.fillStyle = FA.tinte; ctx.fillRect(x, y, L.w, h1); ctx.fillRect(x, y + L.h - h1, L.w, h1); ctx.fillRect(x, y, h1, L.h); ctx.fillRect(x + L.w - h1, y, h1, L.h); }
        else ctx.fillRect(x, y, L.w, L.h);
        ctx.font = mono(11, 600);
        ctx.fillStyle = L.hohl ? FA.tinte : FA.unten;
        ctx.fillText(L.s, x + 8, y + L.h / 2 + 0.5);
        continue;
      }
      const z = L.satz, tx = x0 + L.vor;
      if (L.ziel) {
        // Hinweislinie: Punkt am Ziel, schraeg ab, dann waagrecht bis vor das Etikett
        const zx = g.ox + L.zx, zy = g.oy + L.zy, ym = dp(y0 + z.zh / 2) + h1 / 2;
        const rechts = x0 > zx + 6, links = x0 + L.w < zx - 6;
        ctx.globalAlpha = L.a * 0.45; ctx.strokeStyle = FA.tinte; ctx.lineWidth = h1; ctx.lineJoin = "miter"; ctx.lineCap = "butt";
        ctx.beginPath(); ctx.moveTo(zx, zy);
        if (rechts || links) {
          const ex = rechts ? x0 - 5 : x0 + L.w + 5, d = Math.min(Math.abs(ym - zy), Math.max(0, Math.abs(ex - zx) - 4));
          ctx.lineTo(zx + (rechts ? d : -d), zy + (ym > zy ? d : -d));
          if (d < Math.abs(ym - zy)) ctx.lineTo(zx + (rechts ? d : -d), ym);
          ctx.lineTo(ex, ym);
        } else ctx.lineTo(zx, y0 > zy ? y0 - 4 : y0 + L.h + 4);
        ctx.stroke();
        ctx.globalAlpha = L.a; ctx.fillStyle = FA.tinte;
        ctx.beginPath(); ctx.arc(zx, zy, 1.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = L.a;
      ctx.font = z.font;
      ctx.fillStyle = z.matt ? FA.matt : FA.tinte;
      for (let j = 0; j < z.zeilen.length; j++) {
        const y = dp(y0 + j * z.zh + z.zh / 2) + 0.5 / dpr, x = dp(tx);
        if (z.orte) {
          const q = z.orte[j], zi = z.ziffer ? z.ziffer[j] : null;
          for (let c = 0; c < q.zeichen.length; c++) {
            if (zi) ctx.fillStyle = zi[c] ? FA.tinte : FA.matt;
            ctx.fillText(q.zeichen[c], x + q.o[c], y);
          }
        } else ctx.fillText(z.zeilen[j], x, y);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // Die Registerzeile in der Fussleiste: steht still, waehrend der Inhalt darueber wechselt
  function fussZeichnen(t, g, a) {
    const f = g ? FUSSZEILE[g.i] : null;
    if (!BAU.fuss || !f || !f.s) return;
    a *= f.a * f.ein;
    if (!(a > 0.01)) return;
    const vor = f.lampe ? LAMPE_PLATZ : 0, platz = t.b - 2 * BAU.ix - vor;
    let z = satzVon(ARTEN.register, f.s, 0);
    // zu lang fuer eine Zeile: kleiner, und wenn das nicht reicht, in zwei Zeilen; unter ihnen
    // setzt der Massstrich der Leiste aus (wie eine Linie unter einem Wort)
    if (z.w > platz) z = satzVon(ARTEN.fusszeile, f.s, platz);
    const x = dp(t.x + BAU.ix), y = dp(t.y + t.h - BAU.fuss / 2 - 1) + 0.5 / dpr;
    const y0 = z.zeilen.length > 1 ? dp(t.y + t.h - BAU.fuss / 2 - (z.zeilen.length * z.zh) / 2) + z.zh / 2 + 0.5 / dpr : y;
    if (z.zeilen.length > 1) {
      ctx.globalAlpha = a; ctx.fillStyle = FA.unten;
      ctx.fillRect(x - 4, dp(t.y + t.h - 7), vor + z.w + 8, 6);
    }
    if (f.lampe) lampeAn(ctx, x + LAMPE / 2, y0 - 0.5, f.lampe, a);
    ctx.globalAlpha = a; ctx.font = z.font; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    if (z.orte) {
      for (let j = 0; j < z.zeilen.length; j++) {
        const q = z.orte[j], zi = z.ziffer[j];
        for (let c = 0; c < q.zeichen.length; c++) { ctx.fillStyle = zi[c] ? FA.tinte : FA.matt; ctx.fillText(q.zeichen[c], x + vor + q.o[c], y0 + j * z.zh); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- Ablauf ----
  // Wie weit hat ein Akt eingesetzt? 0..1, weich, mit der Zeit seit seinem Beginn -- und wieder
  // zurueck, wenn der Besucher zurueckscrollt (z1 und z2 fuehrt der Motor, siehe aktVon).
  function ab(s, akt, dauer, verzug) {
    if (!s) return 1;
    const z = akt >= 2 ? s.z2 : s.z1;
    if (z === undefined) return s.akt >= akt ? 1 : 0;
    const u = clamp((z - (verzug || 0)) / (dauer || 0.5), 0, 1);
    return 1 - (1 - u) * (1 - u) * (1 - u);
  }
  function aktStelle(s, n) {
    const w = s && s.weg !== undefined ? s.weg : s && s.akt >= 2 ? 1 : 0;
    return n ? Math.min(n - 1e-6, w * n) : w;
  }
  // Eine Haarlinie auf der Ebene, die nicht glimmt (Kontur, Bezug, Kante eines Blatts): von
  // (x0, y0) nach (x1, y1), oder mit einem Rechteck R der Umriss. a = Deckung der Tinte (Vorgabe 0,45).
  // Waagrecht und senkrecht liegt sie genau auf den Geraetepunkten.
  function haarKit(x0, y0, x1, y1, a) {
    if (x0 && typeof x0 === "object") {
      const R = x0, d = y0 === undefined ? 0.45 : y0;
      haarKit(R.x, R.y, R.x + R.b, R.y, d); haarKit(R.x, R.y + R.h, R.x + R.b, R.y + R.h, d);
      haarKit(R.x, R.y, R.x, R.y + R.h, d); haarKit(R.x + R.b, R.y, R.x + R.b, R.y + R.h, d);
      return;
    }
    const X0 = KX(x0), Y0 = KY(y0), X1 = KX(x1), Y1 = KY(y1);
    if (probe) { mass(Math.min(X0, X1), Math.min(Y0, Y1), Math.max(X0, X1), Math.max(Y0, Y1)); return; }
    if (!gruppe || !(st.alpha > 0)) return;
    kitAn();
    const h1 = haar();
    ctx.globalAlpha = st.alpha * (a === undefined ? 0.45 : a);
    ctx.fillStyle = FA.tinte;
    if (Math.abs(Y1 - Y0) < 0.25) waag(ctx, Math.min(X0, X1), Math.max(X0, X1), Y0, h1);
    else if (Math.abs(X1 - X0) < 0.25) senk(ctx, X0, Math.min(Y0, Y1), Math.max(Y0, Y1), h1);
    else {
      ctx.strokeStyle = FA.tinte; ctx.lineWidth = h1; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Eine Lampe an einer Stelle des Bildes: "stoer" rot eckig, "offen" ein hohler Ring, sonst gruen rund
  function lampeKit(x, y, welche) {
    if (!gruppe || probe || !(st.alpha > 0)) return;
    kitAn();
    lampeAn(dctx, KX(x), KY(y), lampenArt(welche || "frei"), st.alpha);
  }
  Object.assign(k, { markt, reihe, buch, gitter, achsen, schraffur, marke, kurs, waerme, leiter, band, spur, puls: pulsKit, kette, matrix, vert, mass: massband, fluss, feder, etikett, etikettMass, fuss, ab, akt: aktStelle, lampe: lampeKit, px, haar: haarKit });

  // ---- Das Ende: Punkte steigen von unten auf und werden zum Zeichen der Startseite ----
  // Das Zeichen, wie es ganz oben auf der Startseite steht: die Balken, JKHD, ein
  // Strich, "Quant Systems" und darunter "Just Know How to Dominate." -- hier
  // groesser, in der Mitte der Buehne
  function wortBreite(c, s, abst) {
    let w = 0;
    for (const ch of s) w += c.measureText(ch).width + abst;
    return w - abst;
  }
  function gesperrt(c, s, x, y, abst) {
    for (const ch of s) { c.fillText(ch, x, y); x += c.measureText(ch).width + abst; }
  }
  // Die Anfangsbuchstaben J, K, H, D in der Tinte, der Rest matt -- wie `.brand-line2 b` im Stil
  function gesperrtInitialen(c, s, x, y, abst, tinte, matt) {
    for (const ch of s) { c.fillStyle = /[A-Z]/.test(ch) ? tinte : matt; c.fillText(ch, x, y); x += c.measureText(ch).width + abst; }
  }
  // ort: { cx, cy, b } setzt das Zeichen in ein Rechteck dieser Breite; sonst die Mitte der Buehne
  function lockupMasse(c, ort) {
    const breit = ort ? ort.b : B;
    const kf = breit < 700 ? 1.0 : breit < 1100 ? 1.7 : 2.1;   // Vergroesserung gegen den Hero (38 px Balken)
    const bal = 38 * kf, luecke = 16 * kf;
    const wort = 19.2 * kf, strichH = 40 * kf, zeile1 = 16 * kf, zeile2 = 11.5 * kf;
    c.save();
    c.font = sans(wort, 800);
    const wortB = wortBreite(c, "JKHD", wort * 0.34);
    c.font = sans(zeile1, 700);
    const z1B = wortBreite(c, "Quant Systems", zeile1 * 0.05);
    c.font = monoSeite(zeile2);
    const z2B = wortBreite(c, "Just Know How to Dominate.", zeile2 * 0.03);
    c.restore();
    const tagB = Math.max(z1B, z2B);
    const gesamt = bal + luecke + wortB + luecke + 1 + luecke + tagB;
    return { kf, bal, luecke, wort, strich: strichH, zeile1, zeile2, wortB, x0: (ort ? ort.cx : B / 2) - gesamt / 2, cy: ort ? ort.cy : H * 0.46 };
  }
  function lockupZeichnen(a, g, farbe, ort) {
    const c = g || ctx;
    const m = lockupMasse(c, ort);
    c.save();
    c.globalAlpha *= a;
    c.textAlign = "left";
    c.textBaseline = "middle";
    // die Balken (viewBox 100: Rechtecke 10/22/20/56, 40/8/20/84, 70/22/20/56)
    c.fillStyle = farbe || FA.tinte;
    const s = m.bal / 100, bx = m.x0, by = m.cy - m.bal / 2;
    c.fillRect(bx + 10 * s, by + 22 * s, 20 * s, 56 * s);
    c.fillRect(bx + 40 * s, by + 8 * s, 20 * s, 84 * s);
    c.fillRect(bx + 70 * s, by + 22 * s, 20 * s, 56 * s);
    let x = bx + m.bal + m.luecke;
    c.font = sans(m.wort, 800);
    gesperrt(c, "JKHD", x, m.cy + m.wort * 0.04, m.wort * 0.34);
    x += m.wortB + m.luecke;
    c.fillStyle = farbe || FA.linie2;
    c.fillRect(x, m.cy - m.strich / 2, Math.max(1, m.kf * 0.6), m.strich);
    x += 1 + m.luecke;
    c.fillStyle = farbe || FA.tinte;
    c.font = sans(m.zeile1, 700);
    gesperrt(c, "Quant Systems", x, m.cy - m.zeile1 * 0.55, m.zeile1 * 0.05);
    c.font = monoSeite(m.zeile2);
    gesperrtInitialen(c, "Just Know How to Dominate.", x, m.cy + m.zeile2 * 0.85, m.zeile2 * 0.03, farbe || FA.tinte, farbe || FA.matt);
    c.restore();
  }
  let teilchen = null;
  function teilchenBauen() {
    // das Zeichen abtasten (weiss auf schwarz auf einer Hilfsleinwand)
    const c = document.createElement("canvas");
    c.width = B; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, B, H);
    lockupZeichnen(1, g, "#fff");
    const d = g.getImageData(0, 0, B, H).data;
    const ziele = [];
    const hoechstens = klein ? 2000 : 3400;
    let schritt = 2;
    for (;;) {
      ziele.length = 0;
      for (let y = 0; y < H; y += schritt) for (let x = 0; x < B; x += schritt) { if (d[(y * B + x) * 4] > 110) ziele.push([x, y]); }
      if (ziele.length <= hoechstens || schritt >= 5) break;
      schritt++;
    }
    if (!ziele.length) return null;
    // jeder Zielpunkt bekommt einen Punkt, der unten ausserhalb der Buehne beginnt und
    // auf einem Bogen aufsteigt; die linken etwas frueher als die rechten
    const z = zufall(23);
    const punkte = [];
    let xl = Infinity, xr = -Infinity;
    for (const zi of ziele) { xl = Math.min(xl, zi[0]); xr = Math.max(xr, zi[0]); }
    for (const zi of ziele) {
      const x0 = misch(xl, xr, z()) + (z() - 0.5) * B * 0.3;
      const y0 = H + 10 + z() * H * 0.45;
      punkte.push({
        x0, y0,
        x1: zi[0] + (z() - 0.5) * 0.8, y1: zi[1] + (z() - 0.5) * 0.8,
        kx: (x0 + zi[0]) / 2 + (z() - 0.5) * B * 0.25,
        ky: (y0 + zi[1]) / 2 + (z() - 0.3) * H * 0.3,
        start: ((zi[0] - xl) / Math.max(1, xr - xl)) * 0.14 + z() * 0.16,
        gr: 1.4 + z() * 1.2,
      });
    }
    return { punkte };
  }
  // Die Punkte liegen auf der Daten-Ebene: bei Nacht sammelt sich Licht zum Zeichen, bei Tag
  // Tinte. Das fertige Zeichen selbst steht scharf darueber, es glimmt nicht.
  function ende(t) {
    if (t >= 1) { lockupZeichnen(1); return; }
    if (!teilchen) teilchen = teilchenBauen();
    if (!teilchen) { lockupZeichnen(stueck(t, 0, 0.3)); return; }
    const DAUER = 0.6;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.globalCompositeOperation = "source-over";
    dctx.clearRect(0, 0, B, H);
    dctx.fillStyle = FA.tinte;
    dctx.globalAlpha = 0.9 * (1 - stueck(t, 0.9, 1) * 0.85);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const pt of teilchen.punkte) {
      // schnell herein, langsam ankommen
      const e = 1 - Math.pow(1 - clamp((t - pt.start) / DAUER, 0, 1), 2.2);
      const u = 1 - e;
      const x = u * u * pt.x0 + 2 * u * e * pt.kx + e * e * pt.x1;
      const y = u * u * pt.y0 + 2 * u * e * pt.ky + e * e * pt.y1;
      if (y > H + 4) continue;
      const gr = misch(pt.gr, 1.6, e);
      dctx.fillRect(x - gr / 2, y - gr / 2, gr, gr);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    dctx.globalAlpha = 1;
    if (x1 >= x0) abschluss(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    lockupZeichnen(stueck(t, 0.86, 1));
  }

  // ---- Die Bilder: aus der Fabrik der Seite ----
  const satz = fabrik(k);
  const ZEICHNER = satz.zeichner;
  const LAENGEN = satz.laengen;
  const ENDE = satz.ende || 2.0;
  const GESAMT = LAENGEN.reduce((a, b) => a + b, 0) + ENDE;
  const SCHUB = 0.6 / GESAMT;     // so lange rueckt ein Bild herein (und das vorige hinaus)
  const AUFBAU = 1.0 / GESAMT;    // so lange baut sich ein Bild auf, vom Beginn des Schubs an
  const ANFANG = [];
  { let s = 0; for (const l of LAENGEN) { ANFANG.push(s / GESAMT); s += l; } }
  const ENDE_VON = (GESAMT - ENDE) / GESAMT;   // hier ist das letzte Bild hinaus; die Punkte steigen schon einen Schub frueher auf
  // null, wenn das Bild nicht im Blick ist; sonst der Versatz dy seines Textes (nach unten
  // positiv) und der Aufbau t (0..1). Das erste Bild rueckt nicht herein.
  function lage(i, p) {
    const von = ANFANG[i], bis = i + 1 < ANFANG.length ? ANFANG[i + 1] : ENDE_VON;
    const erstes = i === 0;
    const ab = erstes ? 0 : von - SCHUB;
    if (p < ab || p >= bis) return null;
    let dy = 0;
    if (!erstes) dy += (1 - stueck(p, von - SCHUB, von)) * H;
    dy -= stueck(p, bis - SCHUB, bis) * H;
    return { dy, t: clamp((p - ab) / AUFBAU, 0, 1) };
  }
  // Welches Bild steht im Blick? Als Bruchzahl: 2,5 heisst halb von Bild 2 nach Bild 3
  // geschoben; ueber dem letzten Bild zaehlt der Abgang ins Schlussbild weiter bis zur Anzahl.
  function lageVon(q) {
    const n = ZEICHNER.length;
    if (q >= ENDE_VON - SCHUB) return n - 1 + stueck(q, ENDE_VON - SCHUB, ENDE_VON);
    for (let i = n - 1; i > 0; i--) if (q >= ANFANG[i] - SCHUB) return i - 1 + stueck(q, ANFANG[i] - SCHUB, ANFANG[i]);
    return 0;
  }

  // ---- Uhr und Akte ----
  // Jedes Bild hat seine eigene Uhr: Sie beginnt bei null, wenn es in den Blick kommt (wer
  // ankommt, sieht den Ablauf von vorn und nicht irgendeine Stelle einer Schleife), und steht
  // wieder auf null, wenn es gegangen ist. Dazu der Stand im Ablauf als viertes Argument der
  // Zeichenfunktion: akt 0 = Aufbau, 1 = Gang, 2 = Haken oder Befund; u = Anteil am Akt
  // (mit dem Scrollen); seit = Sekunden seit Beginn des Akts. Die Grenzen der Akte in
  // Einheiten ab Beginn des Bildes kann die Fabrik je Bild nennen (akte: [[0.4, 1.0], ...]).
  // Die Fabrik kann je Bild nennen, wie hoch seine Flaeche mindestens sein muss (hoehe: [...],
  // in seinen Massen): dann wird es kleiner gezeichnet statt abgeschnitten.
  const HOEHE = satz.hoehe || [];
  // ... und welches Bild an seinem Ort bleibt, statt in der Tafel mittig gerueckt zu werden
  // (fest: [false, true, ...]; ein Bild, das seine Flaeche selbst einteilt)
  const FEST = satz.fest || [];
  const uhr = new Float64Array(ZEICHNER.length);
  const AKT = ZEICHNER.map(() => ({ akt: -1, u: 0, seit: 0, z1: 0, z2: 0, weg: 0, rein: 1, raus: 0 }));
  const Z_VOLL = 4;              // Sekunden, nach denen jeder Uebergang eines Akts sicher durch ist
  let takt = 1;                  // 0 = die Uhren stehen (Pause)
  function aktVon(i, q, dt) {
    const von = ANFANG[i], bis = i + 1 < ANFANG.length ? ANFANG[i + 1] : ENDE_VON;
    const g = (satz.akte && satz.akte[i]) || (i === 0 ? [0.5, 0.95] : [0.4, 1.0]);
    const ab = i === 0 ? 0 : von - SCHUB, a1 = von + g[0] / GESAMT, a2 = von + g[1] / GESAMT, a3 = bis - SCHUB;
    const s = AKT[i];
    const akt = q < a1 ? 0 : q < a2 ? 1 : 2;
    const kommt = s.akt === -1;
    if (s.akt !== akt) { s.akt = akt; s.seit = 0; } else s.seit += dt * takt;
    s.u = akt === 0 ? clamp((q - ab) / (a1 - ab), 0, 1) : akt === 1 ? clamp((q - a1) / (a2 - a1), 0, 1) : clamp((q - a2) / Math.max(1e-6, a3 - a2), 0, 1);
    s.weg = clamp((q - a1) / Math.max(1e-6, a3 - a1), 0, 1);
    // der Schub selbst, wie ihn die Tafel zeigt: rein 0..1 (das Bild rueckt herein; 1 = es steht),
    // raus 0..1 (das naechste schiebt es hinaus) -- damit ein Bild mit dem Schub blenden kann
    s.rein = i === 0 ? 1 : stueck(q, von - SCHUB, von);
    s.raus = stueck(q, bis - SCHUB, bis);
    // z1, z2: Sekunden, seit Gang und Haken begonnen haben -- sie laufen zurueck, wenn der Besucher
    // zurueckscrollt (k.ab macht daraus den weichen Uebergang). Wer mitten in einem Akt ankommt
    // (von unten her, oder im stehenden Bild), sieht ihn fertig und nicht noch einmal beginnen.
    if (kommt || !(dt > 0)) {
      s.z1 = akt > 1 || (akt === 1 && (s.u > 0.25 || !(dt > 0))) ? Z_VOLL : 0;
      s.z2 = akt === 2 && (s.u > 0.25 || !(dt > 0)) ? Z_VOLL : 0;
    } else {
      const d = dt * takt;
      s.z1 = clamp(s.z1 + (akt >= 1 ? d : -d), 0, Z_VOLL);
      s.z2 = clamp(s.z2 + (akt >= 2 ? d : -d), 0, Z_VOLL);
    }
    return s;
  }

  // ---- Die Tafel ----
  let korn = null, kornDunkel = null;
  function kornKachel() {
    if (korn && kornDunkel === FA.dunkel) return korn;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d"), im = g.createImageData(128, 128), z = zufall(99);
    const hell = FA.dunkel ? 255 : 0, staerke = FA.dunkel ? 0.055 : 0.04;
    for (let i = 0; i < 128 * 128; i++) {
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = hell;
      im.data[i * 4 + 3] = Math.floor(z() * 255 * staerke);
    }
    g.putImageData(im, 0, 0);
    korn = c; kornDunkel = FA.dunkel;
    return c;
  }
  // Der Grund in der Groesse der hoechsten Tafel; niedrigere nehmen den oberen Teil
  function grundBauen() {
    let hmax = 0;
    for (const t of TAFELN) hmax = Math.max(hmax, t.h);
    const b = TAFELN[0].b, c = grund.c, g = grund.g;
    c.width = Math.max(1, Math.round(b * dpr));
    c.height = Math.max(1, Math.round(hmax * dpr));
    g.setTransform(1, 0, 0, 1, 0, 0);
    const licht = g.createLinearGradient(0, 0, 0, c.height);
    licht.addColorStop(0, FA.oben); licht.addColorStop(1, FA.unten);
    g.fillStyle = licht;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = g.createPattern(kornKachel(), "repeat");
    g.fillRect(0, 0, c.width, c.height);
    if (FA.dunkel) {
      // bei Nacht ist die Tafel ein Geraet, das leuchtet: zu den Raendern hin eine Spur dunkler
      const v = g.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.72);
      v.addColorStop(0, "rgba(0, 0, 0, 0)");
      v.addColorStop(1, "rgba(0, 0, 0, 0.26)");
      g.fillStyle = v;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Punktraster in der Zeichenflaeche: der Massstab hinter den Daten
    const R = 24, gr = Math.max(1, Math.round(dpr * 0.75)) / dpr;
    const oben = BAU.kopf, unten = hmax - BAU.fuss;
    let x0 = (b % R) / 2;
    if (x0 < 10) x0 += R / 2;
    g.fillStyle = FA.punkt;
    for (let y = oben + x0; y < unten - 6; y += R) for (let x = x0; x < b - 6; x += R) g.fillRect(rund(x), rund(y), gr, gr);
    // die Leisten; in der Fussleiste steht auf der Unterkante der Massstrich der Seite (alle 8 px
    // ein kurzer, alle 40 px ein langer Teilstrich), wie am Fuss jedes Seitenkopfs
    const h1 = Math.max(1, Math.round(dpr)) / dpr;
    g.fillStyle = FA.linie;
    if (BAU.kopf) g.fillRect(0, BAU.kopf - h1, b, h1);
    if (BAU.fuss) {
      g.fillRect(0, unten, b, h1);
      for (let x = 8; x < b - 4; x += 8) if (x % 40) g.fillRect(rund(x), hmax - h1 - 3, h1, 3);
      g.fillStyle = FA.marke;
      for (let x = 40; x < b - 4; x += 40) g.fillRect(rund(x), hmax - h1 - 6, h1, 6);
    }
    grundDa = true;
  }
  // Der Schatten der Tafel (nur hell: bei Nacht trennt Licht die Flaechen, kein Schatten):
  // einmal gemalt, dann in neun Stuecken an jede Groesse der Tafel gelegt
  const SM = 64, SK = 64;
  function schattenBauen() {
    const c = schatten.c, g = schatten.g;
    c.width = c.height = Math.round(2 * (SM + SK) * dpr);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const r0 = Math.round(SM * dpr), r1 = c.width - 2 * r0;
    g.fillStyle = "#000";
    for (const lage of FA.schatten) {
      g.shadowColor = lage.farbe; g.shadowBlur = lage.r * dpr; g.shadowOffsetX = lage.x * dpr; g.shadowOffsetY = lage.y * dpr;
      g.fillRect(r0, r0, r1, r1);
    }
    g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
    g.clearRect(r0, r0, r1, r1);
    schattenDa = true;
  }
  function schattenZeichnen(t) {
    if (!schattenDa) schattenBauen();
    const c = schatten.c, S = 2 * (SM + SK);
    const kk = Math.min(SK, Math.floor(t.b / 2), Math.floor(t.h / 2));
    const e = SM + kk, q = (v) => v * dpr;
    ctx.drawImage(c, 0, 0, q(e), q(e), t.x - SM, t.y - SM, e, e);
    ctx.drawImage(c, q(S - e), 0, q(e), q(e), t.x + t.b - kk, t.y - SM, e, e);
    ctx.drawImage(c, 0, q(S - e), q(e), q(e), t.x - SM, t.y + t.h - kk, e, e);
    ctx.drawImage(c, q(S - e), q(S - e), q(e), q(e), t.x + t.b - kk, t.y + t.h - kk, e, e);
    const mb = t.b - 2 * kk, mh = t.h - 2 * kk, mi = Math.round(q(S / 2));
    if (mb > 0) {
      ctx.drawImage(c, mi, 0, 1, q(SM), t.x + kk, t.y - SM, mb, SM);
      ctx.drawImage(c, mi, q(S - SM), 1, q(SM), t.x + kk, t.y + t.h, mb, SM);
    }
    if (mh > 0) {
      ctx.drawImage(c, 0, mi, q(SM), 1, t.x - SM, t.y + kk, SM, mh);
      ctx.drawImage(c, q(S - SM), mi, q(SM), 1, t.x + t.b, t.y + kk, SM, mh);
    }
  }
  function tafelZeichnen(t) {
    if (!grundDa) grundBauen();
    if (!FA.dunkel && FA.schatten.length) schattenZeichnen(t);
    const w = Math.round(t.b * dpr), h = Math.min(Math.round(t.h * dpr), grund.c.height);
    ctx.drawImage(grund.c, 0, 0, w, h, t.x, t.y, t.b, h / dpr);
    // die Fussleiste sitzt am unteren Rand der Tafel, auch wenn die niedriger ist als der Grund
    if (BAU.fuss && h < grund.c.height) {
      const fh = Math.round(BAU.fuss * dpr);
      ctx.drawImage(grund.c, 0, grund.c.height - fh, w, fh, t.x, t.y + t.h - BAU.fuss, t.b, BAU.fuss);
    }
  }
  // Rahmen, Passermarken und die Nummer des Bildes ("03 / 09": Bild 3, das letzte ist 9 --
  // dieselbe Zaehlung wie in den Ueberzeilen der Texte). nr2 und roll: die Nummer rollt beim
  // Wechsel mit dem Inhalt nach oben weiter.
  function rahmenZeichnen(t, nr, nr2, roll) {
    const h1 = Math.max(1, Math.round(dpr)) / dpr;
    ctx.globalAlpha = 1;
    ctx.fillStyle = FA.rahmen;
    ctx.fillRect(t.x, t.y, t.b, h1);
    ctx.fillRect(t.x, t.y + t.h - h1, t.b, h1);
    ctx.fillRect(t.x, t.y, h1, t.h);
    ctx.fillRect(t.x + t.b - h1, t.y, h1, t.h);
    if (FA.dunkel) { ctx.fillStyle = FA.kante; ctx.fillRect(t.x + h1, t.y + h1, t.b - 2 * h1, h1); }
    // Schnittmarken an den vier Ecken, in der Verlaengerung der Kanten -- dieselben wie an den
    // Boegen der anderen Seiten (Arm 12, Luft 6; auf schmalen Schirmen 8 und 4)
    const arm = BAU.breit ? 12 : 8, luft = BAU.breit ? 6 : 4;
    ctx.fillStyle = FA.marke;
    const xl = t.x, xr = t.x + t.b - h1, yo = t.y, yu = t.y + t.h - h1;
    ctx.fillRect(xl - luft - arm, yo, arm, h1); ctx.fillRect(xl, yo - luft - arm, h1, arm);
    ctx.fillRect(xr + h1 + luft, yo, arm, h1); ctx.fillRect(xr, yo - luft - arm, h1, arm);
    ctx.fillRect(xl - luft - arm, yu, arm, h1); ctx.fillRect(xl, yu + h1 + luft, h1, arm);
    ctx.fillRect(xr + h1 + luft, yu, arm, h1); ctx.fillRect(xr, yu + h1 + luft, h1, arm);
    if (!BAU.kopf || nr < 0) return;
    const zwei = (v) => (v < 10 ? "0" : "") + v;
    const x = t.x + BAU.ix, y = t.y + BAU.kopf / 2 + 0.5, abst = 11 * 0.14, hub = BAU.kopf * 0.5;
    ctx.save();
    ctx.beginPath(); ctx.rect(t.x + h1, t.y + 2 * h1, t.b - 2 * h1, BAU.kopf - 3 * h1); ctx.clip();
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = mono(11, 600);
    ctx.fillStyle = FA.tinte;
    // nacheinander, nicht uebereinander: die alte Nummer rollt in der ersten Haelfte des Schubs
    // hinaus, die neue in der zweiten herein -- nie stehen zwei Ziffernpaare zugleich halb da
    const aus = stueck(roll, 0, 0.5), ein = stueck(roll, 0.5, 1);
    if (nr2 !== -1 && roll > 0) {
      if (aus < 1) { ctx.globalAlpha = 1 - aus; gesperrt(ctx, zwei(nr), x, y - aus * hub, abst); }
      if (nr2 >= 0 && ein > 0) { ctx.globalAlpha = ein; gesperrt(ctx, zwei(nr2), x, y + (1 - ein) * hub, abst); }
    } else gesperrt(ctx, zwei(nr), x, y, abst);
    const bz = wortBreite(ctx, "00", abst) + abst;
    ctx.font = mono(11, 500);
    ctx.fillStyle = FA.matt;
    ctx.globalAlpha = nr2 === -2 ? 1 - aus : 1;   // nach dem letzten Bild geht die ganze Nummer
    gesperrt(ctx, " / " + zwei(ZEICHNER.length - 1), x + bz, y, abst);
    ctx.restore();
  }

  // ---- Abschluss: die Daten-Ebene auf die Leinwand ----
  // Erst das Glimmen (Nacht) oder der Tintenschatten (Tag) aus der verkleinerten Ebene, dann
  // die Ebene selbst in voller Schaerfe. Verkleinert wird in Schritten von je einer Haelfte:
  // dabei mittelt die Grafikkarte genau vier Punkte zu einem, ohne dass duenne Linien flimmern.
  function abschluss(x, y, b, h) {
    const W = leinwand.width, HH = leinwand.height;
    const x0 = Math.max(0, Math.floor((x * dpr - 16) / 8) * 8), y0 = Math.max(0, Math.floor((y * dpr - 16) / 8) * 8);
    const x1 = Math.min(W, Math.ceil(((x + b) * dpr + 16) / 8) * 8), y1 = Math.min(HH, Math.ceil(((y + h) * dpr + 16) / 8) * 8);
    const w = x1 - x0, hh = y1 - y0;
    if (w <= 0 || hh <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (stufe >= 2) {
      halbe.g.globalCompositeOperation = "copy";
      halbe.g.drawImage(daten.c, x0, y0, w, hh, x0 / 2, y0 / 2, w / 2, hh / 2);
      viertel.g.globalCompositeOperation = "copy";
      viertel.g.drawImage(halbe.c, x0 / 2, y0 / 2, w / 2, hh / 2, x0 / 4, y0 / 4, w / 4, hh / 4);
      if (FA.dunkel) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.4;
        ctx.drawImage(viertel.c, x0 / 4, y0 / 4, w / 4, hh / 4, x0, y0, w, hh);
        if (stufe >= 3) {
          achtel.g.globalCompositeOperation = "copy";
          achtel.g.drawImage(viertel.c, x0 / 4, y0 / 4, w / 4, hh / 4, x0 / 8, y0 / 8, w / 8, hh / 8);
          ctx.globalAlpha = 0.45;
          ctx.drawImage(achtel.c, x0 / 8, y0 / 8, w / 8, hh / 8, x0, y0, w, hh);
        }
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.globalAlpha = 0.22;
        ctx.drawImage(viertel.c, x0 / 4, y0 / 4, w / 4, hh / 4, x0, y0 + 1.5 * dpr, w, hh);
      }
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(daten.c, x0, y0, w, hh, x0, y0, w, hh);
    ctx.restore();
  }

  // ---- Ein Bild ----
  // Die Bilder haengen ihre Zeichnung oben in die Flaeche und begrenzen ihre Groesse selbst; auf
  // einer hohen Tafel bliebe unten ein leeres Band. Deshalb wird jedes Bild einmal zur Probe
  // gezeichnet (fertig aufgebaut, an mehreren Stellen seiner Uhr, ohne dass etwas auf die
  // Leinwand kommt), und dann so versetzt, dass es in der Hoehe mittig in der Tafel steht.
  const PROBEN = [0.4, 1.7, 3.1, 4.6, 6.2, 7.9, 9.3, 10.8, 12.6, 15.1];
  const probeGruppe = { rahmen: [], flaechen: [], ox: 0, oy: 0, i: 0, raum: null };
  function stiftAnfang(sx, tx, ty) {
    st.sx = sx; st.tx = tx; st.ty = ty;
    st.ss = "#000"; st.fs = "#000"; st.lw = 1; st.cap = "butt"; st.join = "round"; st.alpha = 1; st.dash = null;
    st.font = "10px sans-serif"; st.align = "left"; st.basis = "alphabetic";
    stapel.length = 0; pf.length = 0; nurLinien = true;
  }
  function ausmessen(i) {
    const R = RAUM[i];
    R.gemessen = true;
    R.dy = 0; R.dx = 0; R.dicht = false;
    if (!(R.ph > 0)) return;
    R.eng = 1;
    k.B = R.Bv; k.H = R.Hv; k.kompakt = R.kompakt; k.s = R.s;
    schriftFaktor = R.schrift; schriftEng = 1;
    probe = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, z: R.z, z0: [Infinity, Infinity, -Infinity, -Infinity], liste: [], marken: [], kaesten: [], mal: 0 };
    probeGruppe.raum = R; probeGruppe.i = i;
    gruppe = probeGruppe;
    k.probe = true; k.still = kitStill;
    const stand = { akt: 2, u: 0.5, seit: 0, z1: Z_VOLL, z2: Z_VOLL, weg: 0.75, rein: 1, raus: 0 };
    try {
      for (const zeit of PROBEN) {
        stiftAnfang(1, 0, 0);
        zaehl.clear();
        stand.seit = zeit;
        kitNr = 0; kitZeit = zeit; kitDt = 0;
        ZEICHNER[i](1, zeit, R.A, stand);
        probe.mal++;
      }
    } finally {
      const m = probe;
      probe = null; gruppe = null; stapel.length = 0; zaehl.clear();
      k.probe = false;
      if (m.y1 > m.y0) {
        // gleicher Abstand oben und unten, aber nie aus der Zeichenflaeche hinaus
        const frei = (R.Hv - m.y1 - m.y0) / 2;
        R.dy = clamp(frei, Math.min(0, 6 - m.y0), Math.max(0, R.Hv - 6 - m.y1)) * R.z;
      }
      R.sauber = true;
      R.eng = engeVon(m.liste, m.marken, m.kaesten, R);
      // Die kleine Tafel der kleinsten Handys (ohne Leisten): Finden die Woerter eines Bildes dort
      // keinen sauberen Platz -- mit der Zeichnung hoeher als die Tafel, oder zu breit fuer ein
      // Bild, das schon verkleinert ist --, steht nur die Zeichnung. Uebereinandergeschobene
      // Woerter waeren schlechter als keine. (R.dicht: zwei Zeilen stehen enger als ihre Schrift hoch ist.)
      if (R.kompakt && (m.y1 - m.y0 > R.Hv - 4 || R.dicht || (R.z < 0.95 && !R.sauber))) R.stumm = true;
      // ... und die steht dann fuer sich in der Mitte der Tafel
      const zb = m.z0;
      if (FEST[i]) { R.dy = 0; R.dx = 0; }
      else if (R.stumm && zb[3] > zb[1]) {
        R.dy = clamp((R.Hv - zb[3] - zb[1]) / 2, Math.min(0, 6 - zb[1]), Math.max(0, R.Hv - 6 - zb[3])) * R.z;
        R.dx = clamp((R.Bv - zb[2] - zb[0]) / 2, Math.min(0, 6 - zb[0]), Math.max(0, R.Bv - 6 - zb[2])) * R.z;
      }
    }
  }
  // Wie viel enger muessen die Etikette eines Bildes stehen, damit die ruhenden unter ihnen weder
  // ueber den Rand der Tafel laufen noch einander beruehren? (1 = gar nicht; mehr als ein Siebtel
  // enger wird nichts gesetzt: dann bricht das Etikett um oder rueckt, und R.sauber sagt nein.)
  function engeVon(liste, marken, kaesten, R) {
    R.nach = null;
    if (!liste.length) return 1;
    // ein Haken oder Kreuz gleich hinter einem Etikett gehoert zu ihm und braucht seinen Platz mit
    for (const mk of marken) {
      for (const e of liste) {
        if (e.mal !== mk.mal || e.lage !== "left") continue;
        const ab = mk.x - (e.x + e.w + e.vor);
        if (ab > 2 && ab < 30 && Math.abs(mk.y - (e.y + e.px * 0.45)) < e.px) {
          e.nach = Math.max(e.nach, ab + mk.gr * 0.5);
          // gemerkt fuer das Setzen: dort rechnet das Etikett den Platz seiner Marke mit
          if (!R.nach) R.nach = new Map();
          R.nach.set(e.key, Math.max(R.nach.get(e.key) || 0, e.nach));
        }
      }
    }
    // ruhend ist, was in jeder Probe an derselben Stelle stand (fuer den Rand der Tafel zaehlt
    // nur die Waagrechte: ein Etikett, das auf und ab geht, laeuft seitlich trotzdem nicht hinaus)
    const ort = new Map();
    for (const e of liste) {
      const o = ort.get(e.key);
      if (!o) ort.set(e.key, e);
      else {
        if (Math.abs(o.x - e.x) > 0.05) o.quer = true;
        if (Math.abs(o.y - e.y) > 0.05) o.fest = false;
      }
    }
    const fest = liste.filter((e) => !ort.get(e.key).quer);
    const rand = R.pad / R.z, luft = 8 / R.z;
    const kante = (e, f) => {
      // (die Schriftgroesse rastet beim Setzen auf Zehntelpunkte: hier genauso rechnen)
      const gr = e.px * R.z;
      const w = e.w * (Math.round(gr * f * 10) / 10) / gr + e.vor;
      const l = e.lage === "right" ? e.x - w : e.lage === "center" ? e.x - w / 2 : e.x;
      return [l, l + w + e.nach];
    };
    const passt = (f, ohneRand) => {
      for (let a = 0; a < fest.length; a++) {
        const A = fest[a], ka = kante(A, f);
        if (!ohneRand && (ka[0] < rand - 1 / R.z || ka[1] > R.Bv - rand + 1 / R.z)) return false;
        if (!ort.get(A.key).fest) continue;
        // ein kleiner Kasten auf der Zeile des Etiketts, der nicht sein eigener ist
        for (let j = 0; j < kaesten.length; j += 5) {
          if (kaesten[j + 4] !== A.mal) continue;
          if (Math.min(A.y + A.px * 1.1, kaesten[j + 3]) - Math.max(A.y, kaesten[j + 1]) < A.px * 0.4) continue;
          const anker = A.lage === "right" ? ka[1] : A.lage === "center" ? (ka[0] + ka[1]) / 2 : ka[0];
          if (anker >= kaesten[j] - 2 && anker <= kaesten[j + 2] + 2) continue;
          if (Math.min(ka[1], kaesten[j + 2]) - Math.max(ka[0], kaesten[j]) > -3 / R.z) return false;
        }
        for (let b = a + 1; b < fest.length && fest[b].mal === A.mal; b++) {
          const B2 = fest[b];
          if (!ort.get(B2.key).fest || Math.abs(A.y - B2.y) > Math.min(A.px, B2.px) * 0.5) continue;   // nicht auf derselben Zeile
          const kb = kante(B2, f);
          if (Math.max(ka[0] - kb[1], kb[0] - ka[1]) < luft) return false;
        }
      }
      return true;
    };
    // stehen zwei ruhende Zeilen enger uebereinander, als ihre Schrift hoch ist? (auf einer niedrigen
    // Tafel ruecken die Bilder ihre Zeilen zusammen, die Schrift bleibt)
    for (let a = 0; a < fest.length && !R.dicht; a++) {
      const A = fest[a];
      if (!ort.get(A.key).fest) continue;
      const ka = kante(A, 1);
      for (let b = a + 1; b < fest.length && fest[b].mal === A.mal; b++) {
        const B2 = fest[b], dy = Math.abs(A.y - B2.y), kl = Math.min(A.px, B2.px);
        if (!ort.get(B2.key).fest || dy >= kl * 0.82) continue;
        const kb = kante(B2, 1);
        if (Math.min(ka[1], kb[1]) - Math.max(ka[0], kb[0]) > 4 / R.z) { R.dicht = true; break; }
      }
    }
    for (const f of [1, 0.97, 0.94, 0.91, 0.88, 0.86]) if (passt(f)) return f;
    R.sauber = false;
    // Geht nicht alles zugleich (ein Etikett ist breiter als sein Platz bis zum Rand: es bricht beim
    // Setzen um oder rueckt), dann wenigstens so viel enger, dass kein ruhendes Etikett ein Zeichen
    // oder ein anderes Etikett beruehrt
    for (const f of [1, 0.97, 0.94, 0.91, 0.88, 0.86]) if (passt(f, true)) return f;
    return 1;
  }
  const gruppen = [{ rahmen: [], flaechen: [] }, { rahmen: [], flaechen: [] }];
  let tafelJetzt = null;         // die Tafel dieses Bildes (beim Wechsel zwischen zwei Groessen)
  function gruppeZeichnen(g, i, t, q, dt, ox, oy, fx, fy, fb, fh) {
    const R = RAUM[i];
    g.i = i; g.raum = R; g.ox = ox; g.oy = oy; g.fx = fx; g.fy = fy; g.fb = fb; g.fh = fh;
    g.von = etiketten.length; g.bis = g.von; g.rahmen.length = 0; g.flaechen.length = 0;
    zaehl.clear(); gesetzt.clear();
    g.kn = 0; g.fuss = null; g.fussLampe = 0;
    if (!R.gemessen) ausmessen(i);
    kitNr = 0; kitZeit = uhr[i]; kitDt = dt * takt;
    k.B = R.Bv; k.H = R.Hv; k.kompakt = R.kompakt; k.s = R.s; k.still = kitStill;
    schriftFaktor = R.schrift; schriftEng = R.eng;
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fb, fh); ctx.clip();
    dctx.save(); dctx.beginPath(); dctx.rect(fx, fy, fb, fh); dctx.clip();
    stiftAnfang(R.z, ox + R.dx, oy + R.dy);
    gruppe = g; fremd = false;
    try {
      ZEICHNER[i](t, uhr[i], R.A, aktVon(i, q, dt));
    } finally {
      while (stapel.length) stift.restore();
      if (dStrich) { dctx.setLineDash(LEER); dStrich = false; }
      gruppe = null; fremd = false;
      dctx.restore(); ctx.restore();
      g.bis = etiketten.length;
    }
    etikettenSetzen(g);
    kitSetzen(g);
    fussMerken(g, kitDt);
  }
  function bild(q, dt) {
    bildNr++;
    const n = ZEICHNER.length;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, B, H);
    // welche Bilder sind im Blick: eines, oder beim Wechsel das gehende (a) und das kommende (b)
    let a = -1, b = -1, la = null, lb = null;
    for (let i = 0; i < n; i++) {
      const l = lage(i, q);
      if (!l) { uhr[i] = 0; AKT[i].akt = -1; continue; }
      uhr[i] += dt * takt;
      if (a < 0) { a = i; la = l; } else { b = i; lb = l; }
    }
    const tau = q >= ENDE_VON - SCHUB ? clamp((q - (ENDE_VON - SCHUB)) / (1 - ENDE_VON + SCHUB), 0, 1) : -1;
    // die Tafel geht, wenn das letzte Bild hinaus ist: sie verblasst zur Farbe des Papiers
    const deck = tau > 0.23 ? 1 - stueck(tau, 0.23, 0.42) : 1;
    if (a < 0 && tau >= 0 && deck > 0) a = n - 1;   // das letzte Bild ist hinaus, sein Rahmen steht noch
    if (a >= 0 && deck > 0) {
      const w = b >= 0 ? stueck(q, ANFANG[b] - SCHUB, ANFANG[b]) : a === n - 1 && tau >= 0 ? stueck(q, ENDE_VON - SCHUB, ENDE_VON) : 0;
      const Ta = TAFELN[a], Tb = b >= 0 ? TAFELN[b] : Ta;
      const t = { x: Ta.x, y: Ta.y, b: Ta.b, h: rund(misch(Ta.h, Tb.h, w)) };
      if (t.h >= 8) {
        const h1 = Math.max(1, Math.round(dpr)) / dpr;
        if (art === "stapel") {
          // Die Leinwand liegt ueber den Texten. Bis unter die Tafel ist sie Papier: Ein Text, der
          // nach oben hinausgeht, verschwindet weich hinter der Tafel statt ueber sie zu laufen.
          const u = t.y + t.h + 4;
          ctx.fillStyle = FA.papier;
          ctx.fillRect(0, 0, B, u);
          const v = ctx.createLinearGradient(0, u, 0, u + LUFT - 6);
          v.addColorStop(0, FA.papier); v.addColorStop(1, FA.papierWeg);
          ctx.fillStyle = v;
          ctx.fillRect(0, u, B, LUFT - 6);
        }
        tafelZeichnen(t);
        tafelJetzt = t;
        const px = t.x, py = t.y + BAU.kopf, pb = t.b, ph = t.h - BAU.kopf - BAU.fuss;
        if (ph > 4) {
          const ys = rund(py + (1 - w) * ph);        // die Naht zwischen dem gehenden und dem kommenden Bild
          dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          dctx.globalCompositeOperation = "source-over";
          dctx.globalAlpha = 1;
          dctx.clearRect(px - 4, py - 4, pb + 8, ph + 8);
          etiketten.length = 0;
          let ng = 0;
          if (la && Ta.h > 0 && ys - py > 0.5) gruppeZeichnen(gruppen[ng++], a, la.t, q, dt, px, py - w * ph, px + h1, py, pb - 2 * h1, ys - py);
          if (lb && Tb.h > 0 && py + ph - ys > 0.5) gruppeZeichnen(gruppen[ng++], b, lb.t, q, dt, px, ys, px + h1, ys, pb - 2 * h1, py + ph - ys);
          for (let j = 0; j < ng; j++) { etikettenUnterlegen(gruppen[j]); kitUnterlegen(gruppen[j]); }
          ctx.save();
          ctx.beginPath(); ctx.rect(px + h1, py, pb - 2 * h1, ph); ctx.clip();
          abschluss(px, py, pb, ph);
          ctx.restore();
          for (let j = 0; j < ng; j++) { etikettenZeichnen(gruppen[j]); kitZeichnen(gruppen[j]); }
          // die Registerzeile in der Fussleiste blendet mit dem Wechsel der Bilder ueber
          // -- nacheinander: die Zeile des gehenden Bildes ist fort, bevor die des kommenden erscheint
          // (die Leiste steht still, waehrend der Inhalt darueber wandert; zwei Zeilen zugleich
          // laegen auf derselben Stelle)
          const fAus = 1 - stueck(w, 0, 0.45), fEin = stueck(w, 0.55, 1);
          if (ng === 2) { fussZeichnen(t, gruppen[0], fAus); fussZeichnen(t, gruppen[1], fEin); }
          else if (ng === 1) fussZeichnen(t, gruppen[0], lb && !la ? fEin : la && b < 0 ? fAus : 1);
          if (w > 0.001 && w < 0.999) {
            // die Naht: eine Haarlinie mit zwei kurzen Marken, wie der Steg zwischen zwei Bildern eines Films
            ctx.globalAlpha = 1;
            ctx.fillStyle = FA.naht;
            ctx.fillRect(px + h1, ys - h1 / 2, pb - 2 * h1, h1);
            ctx.fillStyle = FA.tinte;
            ctx.fillRect(px + h1, ys - h1, 10, 2 * h1);
            ctx.fillRect(px + pb - h1 - 10, ys - h1, 10, 2 * h1);
          }
        }
        rahmenZeichnen(t, a, b >= 0 ? b : a === n - 1 && tau >= 0 ? -2 : -1, w);
        if (deck < 1) {
          ctx.globalAlpha = 1 - deck;
          ctx.fillStyle = FA.papier;
          ctx.fillRect(t.x - SM - 4, t.y - SM - 4, t.b + 2 * SM + 8, t.h + 2 * SM + 8);
          ctx.globalAlpha = 1;
        }
      }
    }
    if (tau >= 0) ende(tau);
  }
  // Die stille Tafel (reduzierte Bewegung): das Titelbild der Seite, fertig aufgebaut und
  // angehalten. Nicht das Zeichen, in das die Seite sonst muendet -- das steht in der Kopfzeile
  // gleich darueber, und zweimal auf einem Schirm steht hier nichts.
  function stillBild() {
    const t = TAFELN[0];
    const h1 = Math.max(1, Math.round(dpr)) / dpr;
    // zweimal: beim ersten Mal lernt der Satz, welche Etiketten ruhen
    for (let mal = 0; mal < 2; mal++) {
      bildNr++;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, B, H);
      if (!t || t.h < 8) return;
      tafelZeichnen(t);
      tafelJetzt = t;
      const px = t.x, py = t.y + BAU.kopf, pb = t.b, ph = t.h - BAU.kopf - BAU.fuss;
      if (ph > 4) {
        dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dctx.globalCompositeOperation = "source-over";
        dctx.globalAlpha = 1;
        dctx.clearRect(0, 0, B, H);
        etiketten.length = 0;
        uhr[0] = 4;
        kitStill = true;
        try { gruppeZeichnen(gruppen[0], 0, 1, AUFBAU, 0, px, py, px + h1, py, pb - 2 * h1, ph); } finally { kitStill = false; }
        etikettenUnterlegen(gruppen[0]); kitUnterlegen(gruppen[0]);
        ctx.save();
        ctx.beginPath(); ctx.rect(px + h1, py, pb - 2 * h1, ph); ctx.clip();
        abschluss(px, py, pb, ph);
        ctx.restore();
        etikettenZeichnen(gruppen[0]); kitZeichnen(gruppen[0]);
        fussZeichnen(t, gruppen[0], 1);
      }
      rahmenZeichnen(t, 0, -1, 0);
    }
  }

  // ---- Die Texte: Text i gehoert zu Bild i und schiebt sich mit ihm ----
  // Der Versatz steht im Stil des Elements. In der Anordnung "seite" ist der Text an der Mitte
  // der Buehne aufgehaengt, dort gehoert die halbe eigene Hoehe dazu.
  const textStand = texte.map(() => ({ an: "", zug: "" }));
  function texteZeigen(q) {
    for (let i = 0; i < texte.length; i++) {
      const el = texte[i], m = textStand[i];
      const l = i < ZEICHNER.length ? lage(i, q) : null;
      const dy = l ? l.dy : 0;
      const an = l ? "1" : "0";
      const zug = art === "seite" ? "translateY(calc(-50% + " + dy.toFixed(1) + "px))" : Math.abs(dy) > 0.5 ? "translateY(" + dy.toFixed(1) + "px)" : "none";
      if (m.an !== an) { m.an = an; el.style.opacity = an; el.classList.toggle("ist-weg", !l); }
      if (m.zug !== zug) { m.zug = zug; el.style.transform = zug; }
    }
  }
  function texteFrei() {
    for (let i = 0; i < texte.length; i++) {
      const el = texte[i];
      el.style.opacity = ""; el.style.transform = ""; el.classList.remove("ist-weg");
      textStand[i].an = ""; textStand[i].zug = "";
    }
  }

  // ---- Fortschritt, Schleife ----
  let kleben = 0, zugabe = 0;
  function zugabeMessen() {
    const weg = abschnitt.offsetHeight - buehne.offsetHeight;
    zugabe = weg > 0 && !reduziert.matches ? clamp(H / weg, 0, 0.3) : 0;
  }
  function zielFortschritt() {
    const r = abschnitt.getBoundingClientRect();
    const weg = abschnitt.offsetHeight - buehne.offsetHeight;
    if (weg <= 0) return 1;
    const p = clamp((kleben - r.top) / weg, 0, 1);
    return clamp(p / Math.max(0.01, 1 - zugabe), 0, 1);
  }
  let p = 0, laeuft = false, letzte = 0, imBlick = false, naechstes = 0;
  // Der Regler: misst, wie lange ein Bild zum Zeichnen braucht, und nimmt bei Bedarf eine Stufe
  // zurueck -- 3 alles, 2 ohne die zweite Stufe des Glimmens, 1 ohne Glimmen und Schatten und
  // mit weniger Geraetepunkten, 0 ein Geraetepunkt je Punkt und im Stand jedes zweite Bild.
  // Einmal je Sekunde steht an der Leinwand, was er misst (data-zeichenzeit in Millisekunden,
  // data-bildabstand, data-qualitaet).
  let mittel = 0, langsam = 0, schnell = 0, hinauf = 1, warm = 0;
  let messSumme = 0, messAnzahl = 0, messSeit = 0, abstandSumme = 0, abstandAnzahl = 0, dtOffen = 0, takte = 0;
  function regeln(dauer) {
    if (warm < 40) { warm++; mittel = dauer; return; }   // die ersten Bilder fuellen Zwischenspeicher
    mittel += (dauer - mittel) * 0.1;
    langsam = mittel > 9 ? langsam + 1 : 0;
    schnell = mittel < 4 ? schnell + 1 : 0;
    let neu = stufe;
    if (langsam >= 45 && stufe > 0) neu = stufe - 1;
    else if (schnell >= 180 && stufe < 3 && hinauf > 0) { neu = stufe + 1; hinauf--; }   // nur einmal wieder hinauf: kein Pendeln
    if (neu !== stufe) {
      stufe = neu; langsam = 0; schnell = 0; warm = 20;
      groesseAnpassen(true);
    }
  }
  function schleife(jetzt) {
    if (!laeuft) return;
    const abstand = jetzt - letzte;
    const dt = Math.min(0.05, abstand / 1000 || 0.016);
    letzte = jetzt;
    const zielP = zielFortschritt();
    p += (zielP - p) * (1 - Math.exp(-dt * 7));
    if (Math.abs(zielP - p) < 0.0003) p = zielP;
    dtOffen += dt;
    takte++;
    // jedes Bild wird gezeichnet: die Bilder bewegen sich auch, wenn niemand scrollt
    if (stufe > 0 || p !== zielP || takte % 2 === 0) {
      const t0 = performance.now();
      bild(p, dtOffen);
      const dauer = performance.now() - t0;
      dtOffen = 0;
      // die ersten Bilder nach dem Start zaehlen nicht mit: das allererste richtet die Leinwand
      // in der Grafikkarte ein und dauert ein Vielfaches
      if (warm >= 40) { messSumme += dauer; messAnzahl++; }
      regeln(dauer);
    }
    if (abstand > 0 && abstand < 250) { abstandSumme += abstand; abstandAnzahl++; }
    if (jetzt - messSeit > 1000) {
      leinwand.dataset.zeichenzeit = messAnzahl ? (messSumme / messAnzahl).toFixed(2) : "";
      leinwand.dataset.bildabstand = abstandAnzahl ? (abstandSumme / abstandAnzahl).toFixed(1) : "";
      leinwand.dataset.qualitaet = String(stufe);
      messSumme = 0; messAnzahl = 0; abstandSumme = 0; abstandAnzahl = 0; messSeit = jetzt;
    }
    texteZeigen(p);
    melden();
    naechstes = requestAnimationFrame(schleife);
  }
  function starten() {
    if (laeuft || reduziert.matches) return;
    laeuft = true;
    letzte = performance.now();
    p = zielFortschritt();
    naechstes = requestAnimationFrame(schleife);
  }
  // (das bestellte Bild wird abbestellt: sonst liefen nach einem schnellen Aus und Ein zwei Schleifen)
  function anhalten() { laeuft = false; cancelAnimationFrame(naechstes); }
  function einrichten() {
    farbenLesen();
    abschnitt.classList.toggle("ist-still", reduziert.matches);
    kleben = parseFloat(getComputedStyle(buehne).top) || 0;
    groesseAnpassen(true);
    if (reduziert.matches) { anhalten(); texteFrei(); stillBild(); }
    else if (imBlick) starten();
  }
  function neuMessen(zwang) {
    groesseAnpassen(zwang === true);
    if (reduziert.matches) stillBild();
  }

  // ---- Nach aussen ----
  // window.JKHDBildlauf:
  //   anzahl        Zahl der Bilder
  //   lage()        welches Bild im Blick steht, als Bruchzahl (siehe lageVon)
  //   stelle(i)     Scrollstelle, an der Bild i fertig aufgebaut steht
  //   beiBild(fn)   fn(i) sofort und immer, wenn ein anderes Bild im Blick steht (0 .. anzahl-1)
  //   ruht()        wahr bei reduzierter Bewegung (dann sind die Texte eine Liste, stelle(i) fuehrt zum Text)
  //   pause(an)     haelt die Uhren der Bilder an oder laesst sie weiterlaufen; gibt den Stand zurueck
  //   weiter(s)     stellt die Uhren der Bilder im Blick um s Sekunden vor
  const hoerer = [];
  let gemeldet = -1;
  function rufen(fn, i) {
    try { fn(i); } catch (e) { setTimeout(() => { throw e; }, 0); }   // ein Fehler dort haelt die Bilder hier nicht an
  }
  function melden() {
    const i = clamp(Math.round(lageVon(p)), 0, ZEICHNER.length - 1);
    if (i === gemeldet) return;
    gemeldet = i;
    for (const fn of hoerer) rufen(fn, i);
  }
  function stelle(i) {
    i = clamp(Math.round(Number(i)) || 0, 0, ZEICHNER.length - 1);
    if (reduziert.matches) {
      const el = texte[i];
      return el ? Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - 90)) : 0;
    }
    const weg = abschnitt.offsetHeight - buehne.offsetHeight;
    const oben = abschnitt.getBoundingClientRect().top + window.scrollY;
    if (i === 0) return Math.max(0, Math.round(oben - kleben));
    return Math.round(oben - kleben + (ANFANG[i] - SCHUB + AUFBAU) * (1 - zugabe) * weg) + 2;
  }
  // Ohne Lauf dorthin: Ein weiches Rollen ueber zehntausende Punkte liesse den ganzen Film durchrasen
  function springen(y) {
    const wurzel = document.documentElement, vorher = wurzel.style.scrollBehavior;
    wurzel.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    wurzel.style.scrollBehavior = vorher;
    p = zielFortschritt();
  }
  // #bild-N in der Adresse fuehrt zum fertigen Bild N. Bei reduzierter Bewegung und ohne Skript
  // ist es eine gewoehnliche Sprungmarke am Text.
  function zumAnker() {
    const m = /^#bild-(\d+)$/.exec(window.location.hash || "");
    if (!m || reduziert.matches || Number(m[1]) >= ZEICHNER.length) return;
    springen(stelle(Number(m[1])));
  }
  window.JKHDBildlauf = {
    anzahl: ZEICHNER.length,
    lage: () => (reduziert.matches ? 0 : lageVon(p)),
    stelle,
    beiBild(fn) {
      if (typeof fn !== "function") return;
      hoerer.push(fn);
      if (gemeldet >= 0) rufen(fn, gemeldet);
    },
    ruht: () => reduziert.matches,
    pause(an) { takt = an === undefined ? (takt ? 0 : 1) : an ? 0 : 1; return takt === 0; },
    weiter(s) { for (let i = 0; i < uhr.length; i++) if (uhr[i] > 0 || lage(i, p)) { uhr[i] += Number(s) || 0; AKT[i].seit += Number(s) || 0; } },
  };

  abschnitt.classList.add("ist-aktiv");
  einrichten();
  zumAnker();
  melden();
  new IntersectionObserver((eintraege) => {
    imBlick = eintraege.some((e) => e.isIntersecting);
    if (imBlick) starten(); else anhalten();
  }).observe(abschnitt);
  window.addEventListener("resize", neuMessen);
  window.addEventListener("load", zumAnker);
  window.addEventListener("hashchange", zumAnker);
  // Buehne und Texte koennen ihre Groesse auch ohne Fensterereignis aendern (Schrift nachgeladen,
  // andere Schriftgroesse im Browser): von den Hoehen der Texte haengt ab, wie hoch die Tafel ist
  if (window.ResizeObserver) {
    let bestellt = false;
    const waechter = new ResizeObserver(() => {
      if (bestellt) return;
      bestellt = true;
      requestAnimationFrame(() => { bestellt = false; neuMessen(); });
    });
    waechter.observe(leinwand);
    if (texte[0]) waechter.observe(texte[0].parentElement);
    for (const el of texte) waechter.observe(el);
  }
  if (reduziert.addEventListener) reduziert.addEventListener("change", einrichten);
  // Farben wechseln mit der Darstellung (hell/dunkel): der Schalter setzt data-theme
  new MutationObserver(() => {
    farbenLesen();
    grundDa = false; schattenDa = false; teilchen = null;
    if (reduziert.matches) stillBild();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => neuMessen(true));
})();
