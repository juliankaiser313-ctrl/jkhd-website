// ---------- Die Tafeln der Pruefungen-Seite (pruefung.html / en/testing.html) ----------
// Gezeichnet vom Motor js/bildlauf.js mit dessen Instrumentenkasten (dort steht, wie Scrollweg,
// Akte und Uhr zusammenspielen). Inhalt sind die fuenf Stufen, die Belastungsproben und die
// Grenze der Seite, nur gekuerzt -- nichts Neues, keine Zahlen, die dort nicht stehen.
// Jede Tafel ist ein Messgeraet, das zeigt, was der Satz daneben sagt, in drei Akten: Aufbau
// (mit dem Hereinruecken), Gang (das Verfahren laeuft), Haken oder Befund. Der Scrollweg
// erzaehlt; innerhalb eines Akts bewegt sich nur, was ankommt -- ein Testlauf, ein Vergleich,
// ein Herzschlag. Die Woerter sind die der Seite, unveraendert. Farbe ist Lampe oder
// Grenzlinie: rot eckig = Haken, gruen rund = bewiesen, hohler Ring = offen. Nichts hier ist
// ein Ergebnis: die Kurse sind erfunden, die Skalen relativ, die Zeitachsen ohne Zahlen.
// Die Bilder:
//   00 Die fuenf Stufen: fuenf Kontakte in Reihe, ueber jedem das kleine Instrument seiner
//      Stufe. Ein Impuls versucht den Durchgang; jede Stufe darf ihn anhalten.
//   01 Zuerst rot: das Pruef-Feld. Jeder Test laeuft erst mit dem Fehler (rot), dann nach der
//      Reparatur (gruen) und behaelt die rote Kante als Beleg. Haken: die leeren Felder.
//   02 Eingefrorener Vergleichslauf: drei Versuche am selben Vergleicher -- Lauf A, Lauf B,
//      dazwischen die Spur der Unterschiede. Dieselbe Vorgabe: die Spur bleibt leer. Andere
//      Vorgabe: sie schlaegt aus. Haken: die Vergleichsdatei fehlt, der Vergleich beginnt nicht.
//   03 Suche gegen den Zufall: oben die Reihe mit Suche, Randzone und Bestaetigung, darunter
//      die rollenden Fenster; unten laeuft dieselbe Suche ueber Reihen ohne Zusammenhang und
//      sammelt, wie oft sie anspringt. Befund: die Reihe mit eingebautem Effekt liegt weit
//      ausserhalb dieses Haufens.
//   04 Schattenbetrieb: aus dem laufenden Markt kommen Signale ohne Gewicht, laufen durch die
//      drei Sperren und werden, wenn sie durchkommen, Zeilen der Evidenz.
//   05 Ueberwachter Dauerbetrieb: oben das Lebenszeichen, darunter die Uhr des Waechters (die
//      Zeit seit dem letzten Lebenszeichen) mit ihrer Grenze. Haken: die Arbeit steht, die
//      Liste sagt weiter "laeuft", die Uhr laeuft durch die Grenze.
//   06 Belastungsproben: sechs Spuren wie am Logikanalysator; in jede faellt ein Ausfall, und
//      sie endet in dem Zustand, der herauskommen muss. Der Scrollweg geht sie der Reihe nach durch.
//   07 Grenze: die fuenf Stufen, alle bestanden; die Leitung laeuft weiter und endet an einem
//      offenen Kontakt -- dort haengt kein echter Broker; so sagt es auch der Text der Seite.
window.JKHDBilder = window.JKHDBilder || {};
window.JKHDBilder.pruefung = function (k) {
  const { ctx, F, T, clamp, stueck, glatt, zufall } = k;

  // ---- Gemeinsames ----
  // Rechtecke und Angaben stehen ausserhalb der Zeichenfunktionen: im Bildtakt wird nichts angelegt
  const RA = { x: 0, y: 0, b: 0, h: 0 }, RB = { x: 0, y: 0, b: 0, h: 0 }, RC = { x: 0, y: 0, b: 0, h: 0 }, RH = { x: 0, y: 0, b: 0, h: 0 };
  const setze = (r, x, y, b, h) => { r.x = x; r.y = y; r.b = b; r.h = h; return r; };
  const NICHTS = {}, RAHMEN = { rahmen: true }, WEICH = { omega: 7, zeta: 1 }, SCHR = { a: 0.3 };
  const STRICHE = [4, 4], OHNE = [];
  // Die ganze Flaeche anmelden: sonst rueckt der Motor die Zeichnung in die Mitte der Tafel, und
  // der Platz, den ein Bild fuer seine Woerter freihaelt, waere verschoben
  const flaeche = (A) => k.gitter(A, NICHTS);
  // Haarlinien auf dem Grund der Tafel (sie leuchten nicht mit)
  const HAAR_W = { ny: 2, a: 0.24 }, HAAR_S = { nx: 2, a: 0.24 };
  function haarW(x0, x1, y, a) { if (x1 > x0) { HAAR_W.a = a; k.gitter(setze(RH, x0, y - 1, x1 - x0, 2), HAAR_W); } }
  function haarS(x, y0, y1, a) { if (y1 > y0) { HAAR_S.a = a; k.gitter(setze(RH, x - 1, y0, 2, y1 - y0), HAAR_S); } }
  // Ein Etikett setzen, ohne dafuer je Bild ein Objekt anzulegen
  const E = { art: "name", anker: "l", basis: "m", lampe: null, zu: null, a: 1, rang: 0, breite: 0 }, ZU = [0, 0];
  // Wird ein Bild hinausgeschoben (Akt 2 zu Ende gescrollt: u steht auf 1), blenden seine Woerter
  // in einer drittel Sekunde aus: kein halb abgeschnittener Satz laeuft an der Naht vorbei, und
  // die Fussleiste gehoert schon dem kommenden Bild. AUS gilt fuer alle Woerter des Bildes.
  const RAUS = new Float32Array(8).fill(-1);
  let AUS = 1;
  function gehen(s, i) {
    if (s && s.akt === 2 && s.u >= 0.999) {
      if (RAUS[i] < 0) RAUS[i] = s.seit;
      AUS = 1 - clamp((s.seit - RAUS[i]) / 0.3, 0, 1);
    } else { RAUS[i] = -1; AUS = 1; }
    return RAUS[i] >= 0;
  }
  // Ein Wort auf der Tafel ist lesbar oder nicht da: nie blasser als die matte Schrift der Seite
  // (Kontrast mindestens 4,5:1 auf dem Papier wie auf der Nacht). Tinte braucht dafuer eine
  // Deckung von 0,68, die matten Arten (Skala, Register) die volle. Haengt ein Wort am Scrollweg
  // und bleibt der Besucher mitten im Aufbau stehen, stuende es sonst halb durchsichtig da; so
  // erscheint es ab einer Schwelle ganz, und das Kommen und Gehen blendet der Motor in der Zeit.
  // Gerechnet wird mit der Deckung der Leinwand dazu (sonst schwaecht ein globalAlpha sie wieder).
  const MATT = { skala: true, register: true };
  function deckung(art, a) {
    const d = ctx.globalAlpha * (a === undefined ? 1 : a) * AUS;
    return d < 0.4 ? 0 : MATT[art] ? 1 : Math.max(d, 0.68);
  }
  function setzen(s, x, y, d) {
    const g0 = ctx.globalAlpha;
    ctx.globalAlpha = 1; E.a = d;
    k.etikett(s, x, y, E);
    ctx.globalAlpha = g0;
  }
  function wort(s, x, y, art, anker, basis, lampe, a, rang, breite) {
    const d = deckung(art, a);
    if (!d) return;
    E.art = art; E.anker = anker || "l"; E.basis = basis || "m"; E.lampe = lampe || null; E.zu = null;
    E.rang = rang || 0; E.breite = breite || 0;
    setzen(s, x, y, d);
  }
  // ... und eines mit Hinweislinie auf einen Punkt der Zeichnung
  function wortZu(s, x, y, art, anker, basis, lampe, a, zx, zy, rang, breite) {
    const d = deckung(art, a);
    if (!d) return;
    E.art = art; E.anker = anker || "l"; E.basis = basis || "m"; E.lampe = lampe || null; ZU[0] = zx; ZU[1] = zy; E.zu = ZU;
    E.rang = rang || 0; E.breite = breite || 0;
    setzen(s, x, y, d);
  }
  // Eine Folge von Stellen (0 oder 1) als Spur: nur die Wechsel
  function spurAus(wert, n) {
    const p = [0, wert(0)];
    for (let i = 1; i < n; i++) if (wert(i) !== wert(i - 1)) p.push(i, wert(i));
    return p;
  }
  const zBit = zufall(31), BIT_A = new Uint8Array(64);
  for (let i = 0; i < 64; i++) BIT_A[i] = zBit() < 0.5 ? 1 : 0;
  // Die Reihe, ueber die gesucht wird (erfunden, mit langen ruhigen und unruhigen Strecken)
  const SUCH = k.markt({ saat: 5, n: 360, lang: true });

  // ---- Das Brett der fuenf Stufen (Bild 00 und Bild 07) ----
  // Fuenf Kontakte in Reihe auf einer Leitung, ueber jedem (auf hohen Tafeln: neben jedem) das
  // kleine Instrument seiner Stufe. Was die Kontakte tun, sagt das Bild; das Brett zeichnet nur.
  const M_FELD = new Uint8Array(12), M_FELD6 = M_FELD.subarray(0, 6), M_FELD_O = { spalten: 4, abtast: -1 };
  const M_SPUR = spurAus((i) => BIT_A[i], 14), M_NULL = [0, 0], RACK = { nx: 5, ny: 0, a: 0.24, rahmen: true }, M_SPUR_O = { von: 0, bis: 14, kopf: 14, stufen: 2 };
  const M_KURS = { art: "linie", lauf: 0, kompakt: true, kopf: false, flaeche: false, achse: false };
  const M_WEG = [0, 0, 0, 0], M_MARKEN = new Float32Array(3), M_FLUSS = { hohl: true };
  const M_PULS = { zeit: 0, takt: 1, fenster: 4 };
  function miniatur(i, x, y, b, h, zeit, fertig) {
    if (i === 0) {
      // das Pruef-Feld: offen, rot, gruen mit roter Kante; ein Feld bleibt leer
      // (in einem kleinen Fenster sechs Felder statt zwoelf: die Lampen sollen Lampen bleiben)
      const wenig = Math.min(b, h) < k.px(46), zahl = wenig ? 6 : 12;
      const sp = wenig ? (h < k.px(34) ? 6 : b > h ? 3 : 2) : b > h * 2.4 ? 6 : h > b ? 3 : 4, ze = zahl / sp, z = Math.min(b / sp, h / ze);
      const stand = fertig ? 99 : (zeit * 3.2) % 27;
      for (let j = 0; j < 12; j++) M_FELD[j] = j === (wenig ? 4 : 7) ? 0 : stand > j + 9 ? 7 : stand > j ? 2 : 1;
      M_FELD_O.spalten = sp; M_FELD_O.abtast = fertig ? Math.floor(zeit * 4) % zahl : -1;
      k.matrix(setze(RA, x + (b - sp * z) / 2, y + (h - ze * z) / 2, sp * z, ze * z), wenig ? M_FELD6 : M_FELD, M_FELD_O);
    } else if (i === 1) {
      // zwei Laeufe, Stelle fuer Stelle verglichen
      M_SPUR_O.kopf = Math.min(14, (zeit * 2.6) % 19);
      k.spur(setze(RA, x, y + h * 0.04, b, h * 0.32), M_SPUR, M_SPUR_O);
      k.spur(setze(RA, x, y + h * 0.43, b, h * 0.14), M_NULL, M_SPUR_O);
      k.spur(setze(RA, x, y + h * 0.64, b, h * 0.32), M_SPUR, M_SPUR_O);
    } else if (i === 2) {
      // eine Reihe mit der Grenze zwischen Suche und Bestaetigung; die Randzone davor zaehlt nicht
      SCHR.a = 0.3;
      k.schraffur(setze(RA, x + b * 0.5, y, b * 0.12, h), SCHR);
      M_KURS.lauf = 90 + zeit * 2.4;
      k.kurs(setze(RA, x, y, b, h), SUCH, M_KURS);
      haarS(x + b * 0.62, y, y + h, 0.5);
    } else if (i === 3) {
      // Signale ohne Gewicht laufen durch drei Sperren
      const ym = y + h / 2, luecke = k.px(7);
      M_WEG[0] = x; M_WEG[1] = ym; M_WEG[2] = x + b; M_WEG[3] = ym;
      for (let j = 0; j < 3; j++) M_MARKEN[j] = (zeit * 0.2 + j / 3) % 1;
      k.fluss(M_WEG, M_MARKEN, M_FLUSS);
      ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5;
      for (let j = 0; j < 3; j++) {
        const gx = x + b * (0.3 + j * 0.2);
        ctx.beginPath(); ctx.moveTo(gx, y + h * 0.12); ctx.lineTo(gx, ym - luecke); ctx.moveTo(gx, ym + luecke); ctx.lineTo(gx, y + h * 0.88); ctx.stroke();
      }
    } else {
      // das Lebenszeichen
      M_PULS.zeit = zeit;
      k.puls(setze(RA, x, y, b, h), M_PULS);
    }
  }
  const GLIED = [];
  for (let i = 0; i < 6; i++) GLIED.push({ zu: 0, lampe: "offen" });
  const GLIED5 = GLIED.slice(0, 5), KETTE_O = { puls: null, senkrecht: false, nummern: true }, HELL = new Float32Array(5);
  // wo Leitung und Fenster liegen (fuer das, was Bild 07 dazusetzt): x, y der Leitung, die Breite
  // eines Felds, und das Fenster, das ueber dem sechsten Kontakt stuende
  const BR = { hoch: false, x: 0, y: 0, feld: 0, fx: 0, fy: 0, fb: 0, fh: 0 };
  function brett(A, zeit, n, fertig) {
    const a0 = ctx.globalAlpha, eng = k.kompakt, hoch = !eng && A.h > A.b * 0.86;
    BR.hoch = hoch;
    if (hoch) {
      // hohe oder fast quadratische Tafel: die Leitung laeuft senkrecht, die Instrumente stehen als Streifen daneben
      const feld = A.h / n, xk = A.x + k.px(46), fx = xk + k.px(42), fb = A.x + A.b - fx, fh = Math.min(feld * (n === 6 ? 0.66 : 0.76), fb * 0.5);
      BR.x = xk; BR.y = A.y; BR.feld = feld; BR.fx = fx; BR.fy = A.y + 5.5 * feld - fh / 2; BR.fb = fb; BR.fh = fh;
      for (let i = 0; i < 5; i++) {
        const ym = A.y + (i + 0.5) * feld;
        ctx.globalAlpha = a0 * HELL[i];
        k.gitter(setze(RC, fx, ym - fh / 2, fb, fh), RAHMEN);
        miniatur(i, fx + k.px(10), ym - fh / 2 + k.px(9), fb - k.px(20), fh - k.px(18), zeit, fertig);
        haarW(xk + k.px(24), fx, ym, 0.3);
      }
      ctx.globalAlpha = a0;
      KETTE_O.senkrecht = true;
      k.kette(setze(RA, xk - k.px(10), A.y, k.px(20), A.h), n === 5 ? GLIED5 : GLIED, KETTE_O);
    } else {
      // die fuenf Fenster stehen Wand an Wand, wie die Einschuebe eines Messschranks
      // das Brett fuellt die Tafel: die Fenster bis gut die Haelfte ihrer Hoehe, die Gruppe etwas
      // ueber der Mitte der Tafel samt Kopfleiste (Bild 07 haelt unten Platz fuer das Mass und oben fuer seinen Satz)
      const feld = A.b / n, kh = k.px(eng ? 30 : 62), steg = eng ? k.px(10) : Math.max(k.px(26), A.h * 0.05);
      const unterM = eng ? 0 : n === 6 ? k.px(64) : k.px(24), oberM = eng || n !== 6 ? 0 : k.px(34);
      const fh = Math.max(k.px(20), Math.min(feld * 2, eng ? A.h : A.h * 0.54, A.h - kh - steg - unterM - oberM));
      const y0 = A.y + oberM + Math.max(0, (A.h - oberM - unterM - fh - steg - kh) * 0.6), yk = y0 + fh + steg + kh / 2, rand = k.px(eng ? 3 : 13);
      BR.x = A.x; BR.y = yk; BR.feld = feld; BR.fx = A.x + 5 * feld; BR.fy = y0; BR.fb = feld; BR.fh = fh;
      if (!eng) k.gitter(setze(RC, A.x, y0, 5 * feld, fh), RACK);
      for (let i = 0; i < 5; i++) {
        const xm = A.x + (i + 0.5) * feld;
        ctx.globalAlpha = a0 * HELL[i];
        miniatur(i, xm - feld / 2 + rand, y0 + rand, feld - 2 * rand, fh - 2 * rand, zeit, fertig);
        if (!eng) haarS(xm, y0 + fh, yk - k.px(27), 0.3);
      }
      ctx.globalAlpha = a0;
      KETTE_O.senkrecht = false;
      k.kette(setze(RA, A.x, yk - kh / 2, A.b, kh), n === 5 ? GLIED5 : GLIED, KETTE_O);
    }
  }

  // 00 Die fuenf Stufen. Ein Impuls versucht den Durchgang: Er schliesst Kontakt um Kontakt --
  // bis eine Stufe ihn anhaelt (ihr Kontakt bleibt offen, ihre Lampe wird rot). Drei Versuche
  // im Wechsel: Abbruch an der zweiten Stufe, an der vierten, dann einer, der durchkommt. Die
  // stille Tafel (ohne Bewegung) zeigt den ersten Abbruch.
  const VERSUCH = 7.2, ABBRUCH = [1, 3, -1];
  function s0(t, zeit, A, s) {
    flaeche(A); gehen(s, 0);
    // das Brett kommt mit der Zeit (gleich nach dem Laden), nicht erst beim Scrollen
    const ein = glatt(clamp(Math.max(t, zeit * 1.4), 0, 1));
    const zz = Math.max(0, zeit - 0.9), tz = zz % VERSUCH, halt = ABBRUCH[Math.floor(zz / VERSUCH) % 3];
    const puls = tz / 0.8, aus = clamp((VERSUCH - tz) / 0.5, 0, 1);
    for (let i = 0; i < 5; i++) {
      const g = GLIED[i];
      const da = zz > 0 && (halt < 0 || i <= halt) ? clamp((puls - i + 0.35) / 0.45, 0, 1) * aus : 0;
      if (i === halt) { g.zu = 0; g.lampe = puls > i + 0.3 && aus > 0.5 ? "stoer" : "offen"; }
      else { g.zu = da; g.lampe = da >= 1 ? "frei" : "offen"; }
      HELL[i] = 0.42 + 0.58 * da;
    }
    KETTE_O.nummern = true;
    KETTE_O.puls = zz > 0 && tz < VERSUCH - 0.6 ? puls : null;
    ctx.globalAlpha = ein;
    brett(A, zeit, 5, false);
    ctx.globalAlpha = 1;
  }

  // 01 Zuerst rot. Das Feld aller Tests: Im Gang laeuft erst die rote Front hindurch (jeder Test
  // mit dem Fehler), dahinter die gruene (nach der Reparatur) -- wer gruen ist, behaelt oben
  // links eine kurze rote Kante. Danach laeuft die Reihe immer wieder. Haken: Die leeren Felder
  // hat nie ein Test gewertet; der Lauf geht an ihnen vorbei.
  const FELD = new Uint8Array(240), RANG = new Float32Array(240), FELD_O = { spalten: 1, abtast: -1 };
  let feldN = 0, feldSicht = null, feldLeer = 0, feldZiel = 0, zaehlStand = -1, zaehlText = "";
  // scrollt der Besucher im Gang zurueck, folgt das Feld nur noch dem Scrollweg (es spult zurueck)
  let akt1 = -1, u1 = 0, zurueck1 = false;
  function feldBauen(n) {
    feldN = n; feldSicht = FELD.subarray(0, n);
    // ein paar Felder bleiben leer: verteilt, nie in der ersten Zeile
    const stellen = n >= 60 ? [0.27, 0.58, 0.83] : [0.36, 0.8];
    feldLeer = stellen.length;
    for (let i = 0; i < n; i++) RANG[i] = 0;
    for (const f of stellen) { feldZiel = Math.round(n * f); RANG[feldZiel] = -1; }
    let nr = 0;
    for (let i = 0; i < n; i++) if (RANG[i] >= 0) RANG[i] = nr++ / Math.max(1, n - feldLeer - 1);
    zaehlStand = -1;
  }
  function s1(t, zeit, A, s) {
    flaeche(A); const geht = gehen(s, 1);
    const eng = k.kompakt, schmal = A.b < k.px(480);
    const unten = eng ? 0 : k.px(schmal ? 64 : 48);
    const spalten = clamp(Math.round(A.b / k.px(eng ? 22 : schmal ? 30 : 38)), 4, 20);
    const zw = A.b / spalten, zeilen = clamp(Math.floor((A.h - unten) / zw), 2, 12), n = spalten * zeilen;
    if (n !== feldN) feldBauen(n);
    const y0 = A.y + Math.max(0, (A.h - unten - zeilen * zw) / 2);
    // im Gang laeuft die Reihe von selbst (in etwa acht Sekunden einmal durch); wer scrollt, treibt sie voran
    if (s.akt !== akt1) { akt1 = s.akt; zurueck1 = false; u1 = s.u; }
    if (s.u < u1 - 0.004) zurueck1 = true;
    u1 = s.u;
    const p = k.feder(s.akt > 1 ? 1 : s.akt === 1 ? (zurueck1 ? s.u : Math.max(s.u, Math.min(1, s.seit / 8))) : 0, WEICH);
    // die rote Front und dicht dahinter die gruene: rot ist immer nur ein Band von gut anderthalb
    // Zeilen -- der Test, der gerade mit dem Fehler laeuft, nicht ein rotes Feld
    const band = 1.6 / zeilen, vorn = p * (1 + band);
    const fr = clamp(vorn, 0, 1.001), fg = p > 0.999 ? 1.001 : clamp(vorn - band, 0, 1.001);
    let gruen = 0, rot = 0, neu = -1, wieder = -1;
    for (let i = 0; i < n; i++) {
      const r = RANG[i];
      if (r < 0) FELD[i] = 0;
      else if (r >= fr) { FELD[i] = 1; if (neu < 0) neu = i; }
      else if (r >= fg) { FELD[i] = 2; rot++; if (wieder < 0) wieder = i; }
      else { FELD[i] = 3; gruen++; }
    }
    // der Lauf steht auf dem Test, der gerade zum ersten Mal laeuft, dann auf dem, der nach der
    // Reparatur neu gewertet wird; ist alles gruen, laeuft die ganze Reihe immer wieder
    FELD_O.spalten = spalten;
    FELD_O.abtast = p < 0.002 ? -1 : neu >= 0 ? neu : wieder >= 0 ? wieder : Math.floor((zeit * n) / 14) % n;
    ctx.globalAlpha = stueck(t, 0, 0.5);
    const feld = k.matrix(setze(RA, A.x, y0, A.b, zeilen * zw), feldSicht, FELD_O);
    // wer gruen ist, war zuerst rot: eine kleine Ecke in Tinte oben links bleibt als Beleg
    // (in Tinte, nicht rot: rot leuchtet nur, was jetzt fehlschlaegt, und im Haken die Luecke)
    const kante = zw / 2 - k.px(zw >= k.px(22) ? 3 : 2), lang = kante * 0.42, d = k.px(1.25);
    ctx.fillStyle = F.tinte; ctx.globalAlpha *= 0.62;
    for (let i = 0; i < n; i++) if (FELD[i] === 3) { const x = feld.x(i) - kante, y = feld.y(i) - kante; ctx.fillRect(x, y, d, lang); ctx.fillRect(x, y, lang, d); }
    ctx.globalAlpha = 1;
    const leer = feldLeer, stand = gruen * 1000 + rot;
    if (stand !== zaehlStand) { zaehlStand = stand; zaehlText = T(`${gruen} grün · ${rot} rot · ${leer} leer`, `${gruen} green · ${rot} red · ${leer} empty`); }
    const yU = y0 + zeilen * zw, imFuss = k.fuss(geht ? null : zaehlText);
    if (eng) return;
    if (!imFuss) wort(zaehlText, schmal ? A.x + A.b : A.x, yU + k.px(12), "register", schmal ? "r" : "l", "o", null, stueck(t, 0.4, 0.9), -1);
    const haken = k.ab(s, 2, 0.6);
    if (haken > 0.01) {
      // die leeren Felder treten hervor, und der eine Satz dazu zeigt auf eines von ihnen
      ctx.globalAlpha = haken; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5;
      const r = zw / 2 - k.px(2);
      for (let i = 0; i < n; i++) if (RANG[i] < 0) ctx.strokeRect(feld.x(i) - r, feld.y(i) - r, 2 * r, 2 * r);
      ctx.globalAlpha = 1;
      const zx = feld.x(feldZiel), zy = feld.y(feldZiel) + r;
      wortZu(T("leer = nichts bewiesen, nur behauptet", "empty = nothing proven, only claimed"), zx + k.px(26), yU + k.px(imFuss ? 14 : 36), "marginalie", "l", "o", "stoer", haken, zx, zy, 5);
    }
  }

  // 02 Eingefrorener Vergleichslauf. Drei Versuche untereinander, jeder mit drei Spuren: Lauf A,
  // die Spur der Unterschiede, Lauf B. Der erste entsteht mit dem Aufbau (dieselbe Vorgabe: die
  // mittlere Spur bleibt leer), der zweite im Gang (andere Vorgabe: sie schlaegt aus), der
  // dritte im Haken: Die Vergleichsdatei fehlt, der Vergleich beginnt nicht -- rot. Danach
  // laeuft der Vergleich in den ersten beiden immer wieder.
  let vglN = 0, SP_A = [0, 0], SP_B = [0, 0], SP_D = [0, 0], vglB = 0, vglArt = "anmerkung";
  const SP_NULL = [0, 0], SPUR_O = { von: 0, bis: 1, kopf: 1, stufen: 2, kopfPunkt: true };
  function vergleichBauen(N) {
    vglN = N;
    const ab = Math.floor(N * 0.38), z = zufall(77), b = [];
    for (let i = 0; i < N; i++) b.push(i < ab ? BIT_A[i] : i === ab ? 1 - BIT_A[i] : z() < 0.5 ? 1 : 0);
    SP_A = spurAus((i) => BIT_A[i], N);
    SP_B = spurAus((i) => b[i], N);
    SP_D = spurAus((i) => (b[i] !== BIT_A[i] ? 1 : 0), N);
  }
  function s2(t, zeit, A, s) {
    flaeche(A); gehen(s, 2);
    const eng = k.kompakt, nb = eng ? 0 : k.px(64), x0 = A.x + nb, lb = A.b - nb - (eng ? k.px(16) : 0);
    const N = clamp(Math.floor(lb / k.px(13)), 10, 64);
    if (N !== vglN) vergleichBauen(N);
    // die beiden ruhigen Urteile stehen in einer Zeile; passt eines nicht, werden beide kleiner gesetzt
    if (vglB !== A.b && !eng) {
      vglB = A.b;
      const m1 = k.etikettMass(T("andere Vorgabe → anders, wie verlangt", "different input → different, as demanded"), "anmerkung");
      vglArt = m1 && m1.h > k.px(26) ? "skala" : "anmerkung";
    }
    // auf der niedrigen Tafel steht nur der Versuch des Akts
    const gEins = eng ? clamp(s.akt, 0, 2) : -1;
    const gh = A.h / (eng ? 1 : 3), zeile = eng ? 0 : k.px(A.b < k.px(480) ? 44 : 30), luft = k.px(eng ? 3 : 6);
    const hA = clamp((gh - zeile - 2 * luft - k.px(eng ? 8 : 14)) * 0.38, k.px(7), k.px(32)), hD = hA * 0.62;
    const hoch = 2 * hA + hD + 2 * luft + zeile;
    SPUR_O.bis = N;
    for (let g = 0; g < 3; g++) {
      if (gEins >= 0 && g !== gEins) continue;
      const yA = A.y + (gEins >= 0 ? 0 : g) * gh + (gh - hoch) / 2, yD = yA + hA + luft, yB = yD + hD + luft, fehlt = g === 2;
      // wie weit ist dieser Versuch? Der erste mit dem Aufbau, der zweite im Gang, der dritte im Haken
      const lauf = g === 0 ? clamp(t, 0, 1) : g === 1 ? clamp(s.z1 / 1.6, 0, 1) : clamp(s.z2 / 1.2, 0, 1);
      const fertig = lauf >= 1;
      // danach wird immer wieder verglichen: der Strich wandert, die mittlere Spur entsteht neu
      const wieder = fertig && !fehlt ? ((zeit * 0.1 + g * 0.43) % 1) * 1.7 : 2;
      const kopf = (wieder < 1 ? wieder : lauf) * N;
      const da = g === 0 ? 1 : 0.5 + 0.5 * k.ab(s, g, 0.4);      // noch nicht an der Reihe: blass
      ctx.globalAlpha = da;
      SPUR_O.kopf = fehlt ? 0 : lauf * N; SPUR_O.kopfPunkt = !fehlt && !fertig && lauf > 0;
      k.spur(setze(RA, x0, yA, lb, hA), SP_A, SPUR_O);
      SPUR_O.kopf = fehlt ? 0 : kopf; SPUR_O.kopfPunkt = !fehlt && kopf > 0 && kopf < N - 0.01;
      k.spur(setze(RA, x0, yD, lb, hD), g === 1 ? SP_D : SP_NULL, SPUR_O);
      SPUR_O.kopf = lauf * N; SPUR_O.kopfPunkt = !fertig && lauf > 0;
      k.spur(setze(RA, x0, yB, lb, hA), g === 1 ? SP_B : SP_A, SPUR_O);
      if (!fehlt && kopf > 0 && kopf < N - 0.01) haarS(x0 + (kopf / N) * lb, yA - k.px(3), yB + hA + k.px(3), 0.55);
      if (fehlt) {
        const f = k.ab(s, 2, 0.5);
        if (f > 0.01) {
          // der Platz der Vergleichsdatei: leer, gestrichelt, schraffiert
          SCHR.a = 0.3 * f;
          k.schraffur(setze(RB, x0, yA, lb, hA), SCHR);
          ctx.globalAlpha = f; ctx.strokeStyle = F.rand2; ctx.lineWidth = 1;
          ctx.setLineDash(STRICHE); ctx.strokeRect(x0, yA, lb, hA); ctx.setLineDash(OHNE);
          if (!eng) wort(T("Vergleichsdatei fehlt", "comparison file missing"), x0 + lb / 2, yA + hA / 2, "skala", "m", "m", null, f, 2);
          // der Vergleich beginnt nicht: ein roter Riegel am Anfang der mittleren Spur
          ctx.globalAlpha = clamp((s.z2 - 1.2) / 0.3, 0, 1); ctx.strokeStyle = F.rot; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x0 + k.px(1), yD - luft / 2); ctx.lineTo(x0 + k.px(1), yD + hD + luft / 2); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      const urteil = g === 0 ? stueck(t, 0.92, 1) : g === 1 ? clamp((s.z1 - 1.6) / 0.3, 0, 1) : clamp((s.z2 - 1.5) / 0.4, 0, 1);
      if (eng) {
        // ohne Woerter: das Urteil als Lampe am Ende des Versuchs
        if (urteil > 0.5) k.lampe(A.x + A.b - k.px(5), yD + hD / 2, fehlt ? "stoer" : "frei");
        continue;
      }
      wort(T("Lauf A", "run A"), A.x, yA + hA / 2, "name", "l", "m", null, da, -1);
      wort(T("Lauf B", "run B"), A.x, yB + hA / 2, "name", "l", "m", null, da, -1);
      if (urteil > 0.01) {
        const yV = yB + hA + k.px(9);
        if (g === 0) wort(T("dieselbe Vorgabe → bitgleich", "same input → bit-identical"), x0, yV, vglArt, "l", "o", "frei", urteil, 4);
        else if (g === 1) wort(T("andere Vorgabe → anders, wie verlangt", "different input → different, as demanded"), x0, yV, vglArt, "l", "o", "frei", urteil, 4);
        else wort(T("Datei fehlt → rot, nicht übersprungen", "file missing → red, not skipped"), x0, yV, "marginalie", "l", "o", "stoer", urteil, 5);
      }
    }
  }

  // 03 Suche gegen den Zufall. Oben laeuft die Reihe, ueber die gesucht wird: Gesucht wird
  // vorn, bestaetigt hinten, die Randzone dazwischen zaehlt nicht. Die Grenze steht in den
  // Daten und rollt mit jedem Fenster weiter; darunter die Leiter der letzten Fenster (voll =
  // Suche, schraffiert = Randzone, hohl = Bestaetigung). Im Gang laeuft dieselbe Suche ueber
  // eine Reihe ohne Zusammenhang nach der anderen, und rechts sammelt sich, wie oft sie
  // anspringt -- die rote Linie ist die Grenze, hinter der ein Treffer nur Rauschen ist. Befund:
  // Die Reihe mit eingebautem Effekt landet weit dahinter. Ein eigener Wert wird nie gezeigt.
  const OHNE_Z = k.markt({ saat: 97, n: 420 });
  // die Reihe mit eingebautem Effekt sieht aus wie jede andere (ein Index um 100, der dort endet,
  // wo er begann): den Effekt zeigt nur die Kennzahl, nie eine steigende Linie
  const EFFEKT = k.markt({ saat: 11, n: 200, knoten: [[0, 0], [100, 0.05], [199, 0]] });
  const HAUPT_O = { art: "linie", lauf: 0, t: 1, volumen: false, achse: true, marke: true };
  const OHNE_O = { art: "linie", lauf: 0, sicht: 64, t: 1, kompakt: true, kopf: false, flaeche: false, achse: false };
  const EFF_O = { art: "linie", sicht: 198, t: 1, kompakt: true, kopf: false, flaeche: false, achse: false };
  const KLASSEN = new Float32Array(19), WURF = new Uint8Array(160), VERT_O = { max: 0 };
  {
    // was die Suche auf Rauschen misst: um null verteilt, in Schritten einer halben Streuung
    const z = zufall(7);
    for (let i = 0; i < 160; i++) WURF[i] = clamp(Math.floor(((z() + z() + z() + z() - 2) * 1.732 + 3.5) / 0.5), 0, 18);
  }
  // die Grenze steht am Rand des Haufens: keine Reihe ohne Zusammenhang kommt ueber sie hinaus;
  // der eingebaute Effekt landet drei Klassen dahinter
  let WMAX = 0;
  for (let i = 0; i < 160; i++) WMAX = Math.max(WMAX, WURF[i]);
  const GRENZE3 = (WMAX + 1.2) / 19, EFFEKT3 = Math.min(18.5, WMAX + 4.5) / 19;
  const FALTE = 24, RAND = 7, SUCHLAENGE = 72;
  function s3(t, zeit, A, s) {
    flaeche(A); gehen(s, 3);
    // (auf einer niedrigen Tafel nur die Reihe mit ihrer Grenze: fuer die Gegenproben ist kein Platz)
    const eng = k.kompakt || A.h < k.px(260), hoch = !eng && A.h > A.b * 1.05, schmal = A.b < k.px(480);
    const achse = eng || schmal ? 0 : k.px(54), zeile = eng ? 0 : k.px(24), leiter = eng ? 0 : k.px(54), steg = eng ? 0 : k.px(14);
    const gang = k.ab(s, 1, 0.6), befund = k.ab(s, 2, 0.5), teil = stueck(t, 0.5, 0.9);
    const unten = eng ? 0 : hoch ? A.h * 0.44 : A.h * 0.4;
    const xK = A.x, yK = A.y + zeile, bK = A.b - achse, hK = A.h - zeile - leiter - steg - unten;
    // die Reihe laeuft; die Grenze steht in ihren Daten und rollt alle FALTE Balken ein Fenster weiter
    const lauf = 130 + zeit * 3, grenze = k.feder(Math.floor(lauf / FALTE) * FALTE, WEICH);
    if (eng) {
      // auf der niedrigen Tafel nur das, was den Befund traegt: der Haufen der Reihen ohne
      // Zusammenhang, seine Grenze und der eingebaute Effekt dahinter
      const nE = Math.min(160, 40 + Math.floor(zeit / 0.9));
      KLASSEN.fill(0);
      for (let i = 0; i < nE; i++) KLASSEN[WURF[i]]++;
      ctx.globalAlpha = teil;
      k.vert(setze(RC, A.x, A.y + A.h * 0.2, A.b, A.h * 0.8), KLASSEN, VERT_O);
      const xG = A.x + GRENZE3 * A.b;
      ctx.strokeStyle = F.rot; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xG, A.y + A.h * 0.2); ctx.lineTo(xG, A.y + A.h); ctx.stroke();
      const treffer = befund;
      if (treffer > 0.01) {
        const xE = A.x + EFFEKT3 * A.b;
        ctx.globalAlpha = treffer; ctx.strokeStyle = F.tinte;
        ctx.beginPath(); ctx.moveTo(xE, A.y + A.h * 0.45); ctx.lineTo(xE, A.y + A.h); ctx.stroke();
        k.lampe(xE, A.y + A.h * 0.45 - k.px(8), "frei");
      }
      ctx.globalAlpha = 1;
      return;
    }
    HAUPT_O.lauf = lauf; HAUPT_O.t = t; HAUPT_O.achse = !!achse; HAUPT_O.marke = !!achse;
    const ks = k.kurs(setze(RA, xK, yK, bK, hK), SUCH, HAUPT_O);
    const xb = clamp(ks.x(grenze), xK, xK + bK), xa = clamp(ks.x(grenze - RAND), xK, xK + bK);
    if (teil > 0.01) {
      ctx.globalAlpha = teil;
      SCHR.a = 0.32;
      k.schraffur(setze(RB, xa, yK, xb - xa, hK), SCHR);
      haarS(xb, yK, yK + hK, 0.7); haarS(xa, yK, yK + hK, 0.3);
      if (leiter) {
        // die Leiter: drei Fenster, jedes sucht vom linken Rand bis an seine Randzone; das laufende
        // unten, genau unter der Randzone der Reihe (eine Haarlinie verbindet beide), die frueheren
        // darueber, jedes ein Fenster weiter links. Sie gleiten mit, wenn die Grenze weiterrollt.
        const yL = yK + hK + k.px(10), rh = k.px(13), dick = k.px(5);
        for (let r = 0; r < 3; r++) {
          const g = grenze - (2 - r) * FALTE, y = yL + r * rh;
          const x1 = clamp(ks.x(g - RAND), xK, xK + bK), x2 = clamp(ks.x(g), xK, xK + bK), x3 = clamp(ks.x(g + FALTE), xK, xK + bK);
          if (x1 - xK < bK * 0.3) continue;
          ctx.globalAlpha = teil * (r === 2 ? 1 : 0.42); ctx.fillStyle = F.tinte; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
          ctx.fillRect(xK, y, x1 - xK, dick);
          if (x2 > x1) { SCHR.a = 0.7; k.schraffur(setze(RB, x1, y, x2 - x1, dick), SCHR); }
          if (x3 > x2) ctx.strokeRect(x2 + 0.5, y + 0.5, x3 - x2 - 1, dick - 1);
        }
        ctx.globalAlpha = teil;
        haarS(xb, yK + hK, yL + 2 * rh + dick, 0.7);
      }
      ctx.globalAlpha = 1;
      wort(T("Suche", "search"), xK, A.y + k.px(9), "name", "l", "m", null, teil, 3);
      wort(T("Bestätigung", "confirmation"), xK + bK, A.y + k.px(9), "name", "r", "m", null, teil, 3);
      if (!eng) wortZu(T("Randzone fällt heraus", "boundary zone dropped"), xK + bK * (schmal ? 0.43 : 0.52), A.y + k.px(9), "skala", "m", "m", null, teil, (xa + xb) / 2, yK + k.px(4), 1);
    }
    if (eng) return;
    // die beiden Gegenproben: links die Reihe, ueber die gerade gesucht wird, rechts die Verteilung
    const yZ = yK + hK + leiter + steg, yP = yZ + k.px(44), hP = A.y + A.h - yP;
    let xS, yS, bS, hS, xH, yH, bH, hH;
    if (hoch) { xS = A.x; yS = yP; bS = A.b; hS = hP * 0.4; xH = A.x; yH = yS + hS + k.px(12); bH = A.b; hH = hP - hS - k.px(30); }
    else { xS = A.x; yS = yP; bS = A.b * 0.44; hS = hP - k.px(18); xH = A.x + A.b * 0.52; yH = yP; bH = bK - A.b * 0.52; hH = hP - k.px(18); }
    const j = Math.floor(zeit / 0.9), ph = zeit / 0.9 - j;
    OHNE_O.lauf = 70 + ((j * 37) % 340); OHNE_O.t = clamp(ph / 0.7, 0, 1);
    ctx.globalAlpha = gang * (1 - befund);
    k.kurs(setze(RA, xS, yS, bS, hS), OHNE_Z, OHNE_O);
    EFF_O.t = clamp(s.z2 / 1.6, 0, 1);
    ctx.globalAlpha = befund;
    k.kurs(setze(RA, xS, yS, bS, hS), EFFEKT, EFF_O);
    // jede Reihe ohne Zusammenhang ein Eintrag: so oft springt die Suche auf Rauschen an
    const nW = Math.min(160, 40 + j);
    KLASSEN.fill(0);
    for (let i = 0; i < nW; i++) KLASSEN[WURF[i]]++;
    ctx.globalAlpha = gang;
    k.vert(setze(RC, xH, yH, bH, hH), KLASSEN, VERT_O);
    if (gang > 0.01) {
      const xG = xH + GRENZE3 * bH;
      ctx.strokeStyle = F.rot; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xG, yH); ctx.lineTo(xG, yH + hH); ctx.stroke();
      const treffer = clamp((s.z2 - 1.6) / 0.3, 0, 1);
      if (treffer > 0.01) {
        // die Reihe mit eingebautem Effekt: weit ausserhalb des Haufens
        const xE = xH + EFFEKT3 * bH;
        ctx.globalAlpha = treffer; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(xE, yH + hH * 0.34); ctx.lineTo(xE, yH + hH); ctx.stroke();
        k.lampe(xE, yH + hH * 0.34 - k.px(9), "frei");
      }
      ctx.globalAlpha = 1;
      wort("0", xH + (3.75 / 9.5) * bH, yH + hH + k.px(11), "skala", "m", "m", null, gang, -3);
      wort("σ", xH + bH, yH + hH + k.px(11), "skala", "r", "m", null, gang, -3);
      if (befund > 0.5) wort(T("eingebauter Effekt: wird er gefunden?", "effect built in: is it found?"), A.x, yZ + k.px(8), "marginalie", "l", "o", "frei", 2 * befund - 1, 5);
      else wort(T("Reihe ohne Zusammenhang: Treffer auf Rauschen", "no relationship left: hits on noise"), A.x, yZ, "anmerkung", "l", "o", "stoer", gang * (1 - 2 * befund), 4);
    }
    ctx.globalAlpha = 1;
  }

  // 04 Schattenbetrieb. Oben laeuft der Markt; aus ihm kommen Signale als hohle Marken (ohne
  // Gewicht: es ist kein Geld im Spiel) und laufen ueber die Leitung darunter durch die drei
  // Sperren des Satzes. Direkt unter jeder Sperre laeuft ihre Spur: oben = die Sperre greift
  // (das Regime passt nicht; der Stopp nach einem Signal laeuft noch; eine Position ist schon
  // offen) -- dann steht ihr Kontakt offen. Kommt ein Signal an eine offene Sperre, wird ihre
  // Lampe rot und es endet dort. Was durchkommt, wird am Ende der Leitung eine Zeile der Evidenz.
  // Der Ablauf ist fest (kein Zufall im Bildtakt). Jeder Akt beginnt an einer festen Stelle des
  // Ablaufs, kurz vor einer Abweisung: wer ankommt, sieht den Haken, ohne auf ihn zu warten.
  // Der Markt ist an Knoten um 100 gehalten (kein Absturz am Ende des Fensters), und seine Skala
  // folgt dem sichtbaren Fenster so, dass der Kopf nie aus dem Bild laeuft.
  const LIVE = k.markt({ saat: 23, n: 400, knoten: [[0, 0], [60, 0.28], [130, -0.22], [200, 0.3], [270, -0.18], [340, 0.24], [399, 0]] });
  const LIVE_O = { art: "kerzen", lauf: 0, t: 1, volumen: false, achse: false, marke: false, sicht: 60, lo: 99, hi: 101 };
  const SCHICKSAL = [-1, 0, -1, 1, -1, 2, -1, -1, 0, -1, -1, 2, -1, 1, -1, -1];   // -1: kommt durch; sonst die Sperre, die abweist
  const DURCH = [0], LAENGE = new Float32Array(16);
  { const z = zufall(3); for (let i = 0; i < 16; i++) { DURCH.push(DURCH[i] + (SCHICKSAL[i] < 0 ? 1 : 0)); LAENGE[i] = 0.42 + 0.56 * z(); } }
  const BEGINN = 1.4, ABSTAND = 2.4, REISE = 4.8, HALT = 1.1, FRUEH = 1, STOPP = 1.9, LAGE = 1.3, RUECK = 6, TEMPO = 1.6;
  const geburt = (j) => BEGINN + j * ABSTAND - (SCHICKSAL[j % 16] === 1 ? FRUEH : 0);
  // wo der Ablauf zu Beginn von Gang und Haken steht: Signal 8 kommt gleich an den Regimefilter,
  // Signal 13 (zu frueh nach dem vorigen) gleich an den Wiederholungsstopp
  const STELLE4 = [0, geburt(8) + 0.2, geburt(13) + 1.8];
  const SPERRE = [{ zu: 1, lampe: null }, { zu: 1, lampe: null }, { zu: 1, lampe: null }], SPERRE_O = { nummern: false, senkrecht: false, puls: null };
  const GANG4 = [new Float64Array(40), new Float64Array(40), new Float64Array(40)], GANG_N = [0, 0, 0], GANG_O = { von: 0, bis: 1, kopf: 1, stufen: 2, kopfPunkt: false };
  const TX = new Float32Array(6), TA = new Float32Array(6), KASTEN4 = { rahmen: true }, SPANNE4 = { omega: 6, zeta: 1 };
  // ein Stueck "die Sperre greift" in die Spur der Sperre g schreiben
  function greift(g, von, bis) {
    const p = GANG4[g], n = GANG_N[g];
    if (n > 36 || bis <= von) return;
    p[n] = von; p[n + 1] = 1; p[n + 2] = bis; p[n + 3] = 0;
    GANG_N[g] = n + 4;
  }
  function s4(t, zeit, A, s) {
    flaeche(A); gehen(s, 4);
    const eng = k.kompakt, hoch = !eng && A.h > A.b * 0.86, ein = stueck(t, 0, 0.5);
    // die Uhr des Ablaufs: im Aufbau die Uhr des Bildes, in Gang und Haken ab ihrer festen Stelle
    const tau = s.akt >= 1 ? STELLE4[s.akt] + s.seit : zeit;
    // Markt (m), Weg der Signale von a nach e, Evidenz (l), die Spuren (y, Hoehe sh)
    let mx, my, mb, mh, ax, ay, ex, ey, lx, ly, lb, lh, sy = 0, sh = 0;
    if (hoch) {
      mx = A.x; my = A.y + k.px(24); mb = A.b; mh = A.h * 0.22;
      lh = A.h * 0.14; lx = A.x; lb = A.b; ly = A.y + A.h - k.px(28) - lh;
      ax = A.x + k.px(34); ay = my + mh + k.px(40); ex = ax; ey = ly;
    } else if (eng) {
      mh = A.h; mx = A.x; my = A.y; mb = A.b * 0.4;
      lb = A.b * 0.14; lx = A.x + A.b - lb; ly = my; lh = mh;
      ax = mx + mb + k.px(12); ay = my + mh / 2; ex = lx; ey = ay;
    } else {
      // auf einem Raster: oben der Markt ueber gut die Haelfte der Breite; darunter die Leitung
      // ueber die ganze Breite, unter jeder Sperre ihre Spur; am Ende der Leitung die Evidenz
      const oben = k.px(30), H0 = A.h - oben;
      mh = H0 * 0.5; mb = A.b * 0.64;
      sh = clamp(H0 * 0.1, k.px(22), k.px(40));
      const luft = Math.max(k.px(56), H0 * 0.13), hoehe = mh + luft + k.px(34) + sh + k.px(26);
      mx = A.x; my = A.y + oben + Math.max(0, (H0 - hoehe) * 0.42);
      ay = my + mh + luft; sy = ay + k.px(34);
      lb = A.b * 0.17; lx = A.x + A.b - lb; ly = ay - k.px(16); lh = sy + sh - ly;
      ax = A.x; ex = lx; ey = ay;
    }
    const lang = hoch ? ey - ay : ex - ax;
    // die Skala des Markts: das sichtbare Fenster, weich nachgefuehrt, aber nie enger als die Kurse darin
    LIVE_O.sicht = clamp(Math.round(mb / k.px(10)), 24, 110);
    const lauf = 60 + zeit * TEMPO, i0 = Math.floor(lauf);
    let lo = 1e9, hi = -1e9;
    for (let i = i0 - LIVE_O.sicht - 1; i <= i0; i++) { const q = ((i % LIVE.n) + LIVE.n) % LIVE.n; if (LIVE.L[q] < lo) lo = LIVE.L[q]; if (LIVE.H[q] > hi) hi = LIVE.H[q]; }
    const rand = Math.max(0.04, (hi - lo) * 0.14);
    LIVE_O.lo = Math.min(lo - rand * 0.4, k.feder(lo - rand, SPANNE4));
    LIVE_O.hi = Math.max(hi + rand * 0.4, k.feder(hi + rand, SPANNE4));
    LIVE_O.lauf = lauf; LIVE_O.t = t;
    const ks = k.kurs(setze(RA, mx, my, mb, mh), LIVE, LIVE_O);
    // wo ein Signal entstand: ein hohles Dreieck unter seinem Balken
    const j1 = Math.floor((tau - BEGINN + FRUEH) / ABSTAND), versatz = zeit - tau;
    ctx.globalAlpha = ein; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
    for (let j = Math.max(0, j1 - 9); j <= j1; j++) {
      if (geburt(j) > tau) continue;
      const balken = Math.floor(60 + (geburt(j) + versatz) * TEMPO), x = ks.x(balken);
      if (x < mx + k.px(6) || x > mx + mb) continue;
      const y = Math.min(my + mh - k.px(9), ks.y(LIVE.L[((balken % LIVE.n) + LIVE.n) % LIVE.n]) + k.px(7)), d = k.px(4);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d, y + 1.7 * d); ctx.lineTo(x + d, y + 1.7 * d); ctx.closePath(); ctx.stroke();
    }
    // die Sperren: wann jede greift, folgt aus den Signalen davor
    const kl = clamp((lang / k.px(1) / 3) * 0.34, 8, 34), vor = k.px(kl / 2 + 10) / lang;
    const u0 = 1 / 6, u1 = 0.5, u2 = 5 / 6;
    for (let g = 0; g < 3; g++) { GANG4[g][0] = -1e9; GANG4[g][1] = 0; GANG_N[g] = 2; SPERRE[g].zu = 1; SPERRE[g].lampe = null; }
    let nT = 0;
    const imFlug = hoch ? 3 : 6;
    for (let j = Math.max(0, j1 - 6); j <= j1 + 1; j++) {
      const f = SCHICKSAL[j % 16], b = geburt(j);
      if (f === 0) greift(0, b + u0 * REISE - 0.9, b + u0 * REISE + 1.3);
      else if (f !== 1) {
        greift(1, b + u1 * REISE, b + u1 * REISE + STOPP);
        if (f < 0) greift(2, b + u2 * REISE, SCHICKSAL[(j + 1) % 16] === 2 ? geburt(j + 1) + u2 * REISE + 1.1 : b + u2 * REISE + LAGE);
      }
      // das Signal selbst, solange es unterwegs ist
      const alter = tau - b;
      if (alter < 0) continue;
      let u = alter / REISE, a = 1;
      if (f >= 0) {
        const halt = (f + 0.5) / 3 - vor, an = halt * REISE;
        if (alter > an + HALT) continue;
        if (u > halt) { u = halt; a = clamp((an + HALT - alter) / 0.5, 0, 1); SPERRE[f].lampe = "stoer"; }
      } else if (u > 1) continue;
      if (nT >= imFlug) { for (let i = 1; i < nT; i++) { TX[i - 1] = TX[i]; TA[i - 1] = TA[i]; } nT--; }
      TX[nT] = u; TA[nT] = a; nT++;
    }
    for (let g = 0; g < 3; g++) {
      const p = GANG4[g], n = GANG_N[g];
      for (let i = 2; i < n; i += 4) if (tau >= p[i] && tau < p[i + 2]) SPERRE[g].zu = 1 - clamp((tau - p[i]) / 0.25, 0, 1) * clamp((p[i + 2] - tau) / 0.25, 0, 1);
      for (let i = n; i < 40; i += 2) { p[i] = 1e9; p[i + 1] = 0; }
    }
    ctx.globalAlpha = ein;
    // im Raster beginnt die Leitung unter dem Markt: eine Haarlinie fuehrt von seinem Fuss hinab
    SPERRE_O.senkrecht = hoch;
    if (hoch) k.kette(setze(RB, ax - k.px(10), ay, k.px(20), lang), SPERRE, SPERRE_O);
    else k.kette(setze(RB, ax, ay - k.px(24), lang, k.px(48)), SPERRE, SPERRE_O);
    // die Spuren der Sperren: die letzten Sekunden, das Jetzt am rechten Rand
    GANG_O.von = tau - RUECK; GANG_O.bis = tau; GANG_O.kopf = tau;
    for (let g = 0; g < 3; g++) {
      if (eng) continue;
      if (hoch) setze(RB, ax + k.px(38), ay + ((g + 0.5) / 3) * lang - k.px(11), A.x + A.b - ax - k.px(38), k.px(18));
      else setze(RB, ax + (g / 3) * lang + k.px(16), sy, lang / 3 - k.px(32), sh);
      ctx.globalAlpha = ein * 0.85;
      k.spur(RB, GANG4[g], GANG_O);
    }
    ctx.globalAlpha = ein;
    // die Evidenz: jede Zeile ein Signal, das durchkam; die juengste steht oben, die aelteren
    // ruecken nach unten und verschwinden am Rand des Kastens
    const m = Math.max(0, Math.floor((tau - BEGINN - REISE) / ABSTAND) + 1), durch = Math.floor(m / 16) * DURCH[16] + DURCH[m % 16];
    const seit = tau - BEGINN - REISE - (m - 1) * ABSTAND, frisch = m > 0 && SCHICKSAL[(m - 1) % 16] < 0 ? clamp(seit / 0.35, 0, 1) : 1;
    k.gitter(setze(RC, lx, ly, lb, lh), KASTEN4);
    const rs = k.px(10), zahl = Math.min(Math.max(1, Math.floor((lh - k.px(14)) / rs)), 9 + durch);
    ctx.fillStyle = F.tinte;
    for (let r = 0; r < zahl; r++) {
      const nr = 9 + durch - 1 - r;
      ctx.globalAlpha = ein * (r === 0 ? 1 : 0.5) * (r === zahl - 1 ? frisch : 1);
      ctx.fillRect(lx + k.px(8), ly + k.px(9) + r * rs - (r > 0 ? (1 - frisch) * rs : 0), (lb - k.px(16)) * LAENGE[nr % 16] * (r === 0 ? frisch : 1), k.px(3));
    }
    ctx.globalAlpha = 1;
    if (nT) {
      const c = k.ebene("daten"), r = k.px(3.5 * k.s);
      c.lineWidth = k.px(1.25 * k.s); c.strokeStyle = F.tinte; c.fillStyle = "#000";
      for (let i = 0; i < nT; i++) {
        c.beginPath(); c.arc(ax + (ex - ax) * TX[i], ay + (ey - ay) * TX[i], r, 0, Math.PI * 2);
        c.globalCompositeOperation = "destination-out"; c.globalAlpha = TA[i] * ein; c.fill();
        c.globalCompositeOperation = "source-over"; c.stroke();
      }
      c.globalAlpha = 1;
    }
    // Woerter
    const kandidat = T("Kandidat: ohne Geld", "candidate: no money");
    if (eng) { wort(kandidat, A.x + A.b, A.y + k.px(4), "marginalie", "r", "o", "offen", ein, 5); return; }
    wort(T("Markt, live", "market, live"), mx, my - k.px(12), "name", "l", "m", null, ein, 2);
    for (let g = 0; g < 3; g++) {
      const name = g === 0 ? T("Regimefilter", "regime filter") : g === 1 ? T("Wiederholungsstopp", "repetition stop") : T("eine Position", "one position");
      if (hoch) wort(name, ax + k.px(38), ay + ((g + 0.5) / 3) * lang - k.px(20), "name", "l", "m", null, ein, 1);
      else wort(name, ax + ((g + 0.5) / 3) * lang, sy + sh + k.px(14), "name", "m", "m", null, ein, 1);
    }
    if (hoch) {
      wort(T("Evidenz", "evidence"), lx + lb, ly - k.px(10), "name", "r", "m", null, ein, 2);
      wort(kandidat, A.x + A.b, my + mh + k.px(15), "marginalie", "r", "m", "offen", ein, 5);
    } else {
      wort(T("Evidenz", "evidence"), lx + lb, ly - k.px(12), "name", "r", "m", null, ein, 2);
      wort(kandidat, mx + mb + k.px(28), my + k.px(8), "marginalie", "l", "o", "offen", ein, 5);
    }
  }

  // 05 Ueberwachter Dauerbetrieb. Oben schreibt der Takt sein Lebenszeichen, wie auf einem
  // Monitor: der Schreibkopf laeuft um, was er geschrieben hat, bleibt stehen. Darunter die Uhr
  // des Waechters -- die Zeit seit dem letzten Lebenszeichen: jedes stellt sie auf null. Die
  // rote Linie ist ihre Grenze (ohne Zahl: die Frist wird nicht genannt). Im Haken steht die
  // Arbeit: die Linie oben laeuft flach, der Zaehler haelt an, in der Prozessliste steht weiter
  // "laeuft" -- und die Uhr laeuft durch die Grenze. Der Waechter beendet; erst der naechste
  // Durchgang startet neu. Die Geschichte ist eine reine Funktion von Uhr und Akt.
  const TAKT = 0.9, SCHIRM = 8, FRIST = 2.2, WARTEN = 1.1, RUNDE = 16;
  const PULS_O = { zeit: 0, takt: TAKT, fenster: SCHIRM, steht: null }, STEHT = [0, 0], RASTER5 = { nx: 8, ny: 0, a: 0.07, rahmen: true };
  let zaehl5 = -1, zaehlText5 = "", t05 = -1;
  const schlag = (x) => Math.ceil(x / TAKT - 0.12);       // so viele Lebenszeichen bis zur Zeit x
  // Zeit seit dem letzten Lebenszeichen (st: die Arbeit steht ab hier, tot: der Waechter beendet,
  // neu: der naechste Durchgang beginnt; st < 0: nichts davon)
  function uhr5(tau, st, tot, neu) {
    if (st >= 0 && tau >= st && tau < neu) return tau < tot ? tau - st + 0.28 * TAKT : 0;
    if (st >= 0 && tau >= neu && tau < neu + 0.12 * TAKT) return tau - neu;
    const ph = tau / TAKT - 0.12;
    return (ph - Math.floor(ph)) * TAKT;
  }
  // wo eine Zeit auf dem Schirm steht (-1: noch nicht oder nicht mehr zu sehen)
  function ort5(wann, zeit, A) {
    const alter = zeit - wann;
    if (alter < 0 || alter > SCHIRM * 0.94) return -1;
    const x = A.x + (((zeit % SCHIRM) - alter) / SCHIRM) * A.b;
    return x < A.x ? x + A.b : x;
  }
  function s5(t, zeit, A, s) {
    flaeche(A); gehen(s, 5);
    const eng = k.kompakt || A.h < k.px(200), schmal = A.b < k.px(480), ein = stueck(t, 0, 0.5);
    const oben = eng ? 0 : k.px(32), unten = eng ? 0 : k.px(50), steg = k.px(eng ? 6 : 14);
    const hG = A.h - oben - unten - steg, hM = hG * 0.62, hU = hG - hM, yM = A.y + oben, yU = yM + hM + steg;
    let st = -1, tot = 0, neu = 0, runde = 0;
    // der Stillstand beginnt 0,6 s nach dem Beginn des Hakens; scrollt der Besucher zurueck, bleibt
    // er stehen, bis die Uhr des Hakens abgelaufen ist (dann ist das Bild wieder im Gang)
    if (t05 > zeit + 0.5) t05 = -1;
    if (s.akt === 2 && t05 < 0) t05 = zeit - s.seit + 0.6;
    else if (s.akt < 2 && !(s.z2 > 0)) t05 = -1;
    if (t05 >= 0) {
      let t0 = t05;
      runde = Math.max(0, Math.floor((zeit - t0) / RUNDE));
      t0 += runde * RUNDE;
      st = (Math.ceil(t0 / TAKT) + 0.4) * TAKT; tot = st - 0.28 * TAKT + FRIST; neu = Math.ceil((tot + WARTEN) / TAKT) * TAKT;
    }
    ctx.globalAlpha = ein;
    k.gitter(setze(RB, A.x, yM, A.b, hM), RASTER5);
    STEHT[0] = st; STEHT[1] = neu;
    PULS_O.zeit = zeit; PULS_O.steht = st >= 0 ? STEHT : null;
    const yBasis = yM + hM * 0.06 + hM * 0.86 * 0.62;
    k.puls(setze(RA, A.x, yM + hM * 0.06, A.b, hM * 0.86), PULS_O);
    // die Uhr des Waechters: darueber ist gesperrt
    const yG = yU + hU * 0.26, yN = yU + hU - k.px(5);
    k.gitter(setze(RB, A.x, yU, A.b, hU), RASTER5);
    SCHR.a = 0.2;
    k.schraffur(setze(RB, A.x, yU, A.b, yG - yU), SCHR);
    ctx.strokeStyle = F.rot; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(A.x, yG); ctx.lineTo(A.x + A.b, yG); ctx.stroke();
    {
      const c = k.ebene("daten"), xh = A.x + ((zeit % SCHIRM) / SCHIRM) * A.b, dx = k.px(1), jeX = SCHIRM / A.b, luecke = A.b * 0.04;
      c.globalAlpha = ein; c.strokeStyle = F.tinte; c.fillStyle = F.tinte; c.lineWidth = k.px(2 * k.s); c.lineJoin = "miter"; c.lineCap = "butt";
      c.beginPath();
      let offen = false, wv = 0, yv = 0;
      for (let x = A.x; x <= A.x + A.b + 1e-6; x += dx) {
        let alter = (xh - x) * jeX;
        if (alter < 0) { if (x - xh < luecke) { offen = false; continue; } alter += SCHIRM; }
        const tau = zeit - alter;
        if (tau < 0) { offen = false; continue; }
        const w = uhr5(tau, st, tot, neu), y = yN - (w / FRIST) * (yN - yG);
        if (!offen) { c.moveTo(x, y); offen = true; }
        else { if (w < wv - 0.02) c.lineTo(x, yv); c.lineTo(x, y); }
        wv = w; yv = y;
      }
      c.stroke();
      c.beginPath(); c.arc(xh, yN - (uhr5(zeit, st, tot, neu) / FRIST) * (yN - yG), k.px(2.5 * k.s), 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
    ctx.globalAlpha = 1;
    // was geschah, steht auf dem Schirm, bis der Schreibkopf wiederkommt
    const xs = st >= 0 && zeit >= st + TAKT * 0.9 ? ort5(st, zeit, A) : -1, xt = st >= 0 && zeit >= tot ? ort5(tot, zeit, A) : -1, xn = st >= 0 && zeit >= neu ? ort5(neu, zeit, A) : -1;
    if (xt >= 0) k.lampe(xt, yG, "stoer");
    if (xn >= 0) k.lampe(xn, yN, "frei");
    const beendet = st >= 0 && zeit >= tot && zeit < neu;
    let n5 = Math.max(0, schlag(zeit));
    if (st >= 0) n5 -= runde * (schlag(neu) - schlag(st)) + (zeit > st ? schlag(Math.min(zeit, neu)) - schlag(st) : 0);
    const stand = n5 * 2 + (schmal ? 1 : 0);
    if (stand !== zaehl5) {
      zaehl5 = stand;
      zaehlText5 = (schmal ? T("Lebenszeichen ", "sign of life ") : T("Lebenszeichen: Uhrzeit + Zähler ", "sign of life: wall time + counter ")) + String(Math.max(0, n5) % 10000).padStart(4, "0");
    }
    const liste = schmal ? T("Liste: läuft", "list: running") : T("in der Prozessliste: läuft", "in the process list: running");
    const steht = T("Prozess läuft, Arbeit steht", "process runs, work stalls");
    if (eng) {
      // auf der niedrigen Tafel nur der eine Satz, wenn es so weit ist
      if (xs >= 0) wort(steht, A.x + A.b, A.y + k.px(4), "marginalie", "r", "o", "stoer", clamp((st + SCHIRM * 0.94 - zeit) / 0.4, 0, 1), 5);
      return;
    }
    wort(liste, A.x, A.y + k.px(11), "name", "l", "m", beendet ? "offen" : "frei", ein, 4);
    wort(zaehlText5, A.x + A.b, A.y + k.px(11), "register", "r", "m", null, ein, 3);
    if (xs >= 0) wortZu(steht, xs + k.px(14), yM + k.px(10), "marginalie", "l", "o", "stoer", clamp((st + SCHIRM * 0.94 - zeit) / 0.4, 0, 1), xs + A.b * 0.03, yBasis, 5);
    if (xt >= 0) wort(T("Wächter: beendet", "watchdog: ended"), xt + k.px(4), yU + hU + k.px(8), "name", "r", "o", null, clamp((tot + SCHIRM * 0.94 - zeit) / 0.4, 0, 1), 4);
    if (xn >= 0) wort(schmal ? T("nächster Durchgang: neu", "next pass: restarted") : T("nächster Durchgang: neu, nie zwei zugleich", "next pass: restarted, never two at once"), xn - k.px(3.5), yU + hU + k.px(28), "name", "l", "o", "frei", clamp((neu + SCHIRM * 0.94 - zeit) / 0.4, 0, 1), 4);
  }

  // 06 Belastungsproben. Sechs Spuren wie am Logikanalysator, eine je Ausfall. In jede faellt
  // das schraffierte Fenster des Ausfalls; danach steht sie in dem Zustand, der herauskommen
  // muss, und ihre Lampe wird gruen. Der Scrollweg geht die sechs der Reihe nach durch; was
  // schon gelaufen ist, laeuft an der Uhr immer wieder (der Strich, der durch die Spuren wandert).
  const PROBEN = [
    [T("Abriss mitten in der Order", "connection lost mid-order"), T("kein Trade gebucht, der Platz bleibt gesperrt", "no trade booked, the slot stays taken")],
    [T("Neustart mitten am Tag", "restart in mid-session"), T("Kontostand und Tagesverlust überleben", "balance and daily loss survive")],
    [T("zwei Schreiber auf einer Datei", "two writers, one file"), T("kein Eintrag verloren, die Prüfkette heil", "no entry lost, the checksum chain intact")],
    [T("halbe letzte Zeile", "half a final line"), T("weiterschreiben geht, der Rest bleibt Beleg", "writing continues, the rest stays as evidence")],
    [T("Prozess läuft, Arbeit steht", "process runs, work stalls"), T("erst beenden, dann neu starten", "end it first, restart it on the next pass")],
    [T("Wechsel Übung/Ernst bei unklarem Bestand", "mode switch with positions unclear"), T("der Wechsel wird blockiert", "the switch is blocked")],
  ];
  const ERWARTET = PROBEN.map((p) => T("erwartet: ", "expected: ") + p[1]);
  const AUSFALL = [[3.4, 5.2]], SPUR6_O = { von: 0, bis: 10, kopf: 0, stufen: 2, fenster: AUSFALL, kopfPunkt: true };
  const SPUR6 = [], STUFEN6 = [3, 3, 2, 2, 2, 2];
  {
    // 1 der Auftrag haengt: der Platz ist belegt (mittlere Stufe), gebucht (obere) wird nie
    SPUR6.push([0, 0, 2.1, 1]);
    // 2 waehrend des Neustarts unten, danach derselbe Stand wie vorher
    SPUR6.push([0, 2, 3.4, 0, 5.2, 2]);
    // 3 Eintrag um Eintrag; im Fenster schreiben zwei zugleich -- doppelt so schnell, keiner fehlt
    const a = [0, 0];
    for (let i = 1, z = 0; i <= 14; i++) { z += z > 3.3 && z < 5.2 ? 0.42 : 0.84; a.push(z, i / 14); }
    SPUR6.push(a);
    // 4 im Fenster bleibt eine halbe Zeile stehen; danach geht es mit ganzen weiter, die halbe bleibt Beleg
    SPUR6.push([0, 0, 1.1, 0.125, 2.2, 0.25, 3.3, 0.375, 4.3, 0.4375, 5.6, 0.5625, 6.7, 0.6875, 7.8, 0.8125, 8.9, 0.9375]);
    // 5 die Arbeit wechselt -- dann steht sie (oben, im Fenster); beendet (unten), dann neu gestartet
    const b = [0, 0];
    for (let z = 0.4, v = 1; z < 3.7; z += 0.4, v = 1 - v) b.push(z, v);
    b.push(4.6, 0);
    for (let z = 5.2, v = 1; z < 10; z += 0.4, v = 1 - v) b.push(z, v);
    SPUR6.push(b);
    // 6 der Versuch zu wechseln: ein kurzer Ausschlag, dann wieder unten
    SPUR6.push([0, 0, 4.05, 1, 4.3, 0]);
  }
  function stufeBei(p, zeit) {
    let v = p[1];
    for (let i = 0; i < p.length && p[i] <= zeit; i += 2) v = p[i + 1];
    return v;
  }
  let akt6 = -1, u6 = 0, zurueck6 = false;
  function s6(t, zeit, A, s) {
    flaeche(A); gehen(s, 6);
    const eng = k.kompakt || A.h < k.px(230), breit = A.b >= k.px(600), n = 6, zh = A.h / (eng ? 1 : n);
    const kopf = k.px(eng ? 18 : 21), fuss = eng || breit ? 0 : k.px(17), rechts = k.px(18);
    const hS = clamp(zh - kopf - fuss - k.px(eng ? 5 : 13), k.px(7), k.px(34));
    // der Scrollweg geht die sechs durch; bleibt er stehen, laeuft die naechste Probe nach einer Weile von selbst
    if (s.akt !== akt6) { akt6 = s.akt; zurueck6 = false; u6 = s.u; }
    if (s.u < u6 - 0.004) zurueck6 = true;
    u6 = s.u;
    const gescrollt = clamp(k.akt(s) / 0.86, 0, 1) * n;
    const ort = k.feder(zurueck6 ? gescrollt : Math.max(gescrollt, clamp((zeit - 2) / 2.6, 0, n)), WEICH), lb = A.b - rechts;
    const jetzt6 = clamp(Math.floor(ort), 0, n - 1);
    // der Strich, der durch die gelaufenen Spuren wandert: sie laufen immer wieder
    const wz = (zeit * 1.4) % 13, xw = A.x + (wz / 10) * lb;
    let yErste = 0, yLetzte = -1;
    for (let i = 0; i < n; i++) {
      if (eng && i !== jetzt6) continue;
      const y = A.y + (eng ? 0 : i) * zh + (zh - kopf - hS - fuss) / 2, yS = y + kopf;
      const lauf = clamp(ort - i, 0, 1), da = stueck(t, i * 0.1, i * 0.1 + 0.4), fertig = lauf >= 1;
      SPUR6_O.kopf = lauf * 10; SPUR6_O.stufen = STUFEN6[i]; SPUR6_O.kopfPunkt = lauf > 0 && !fertig;
      ctx.globalAlpha = da * (lauf > 0 ? 1 : 0.6);
      const sp = k.spur(setze(RA, A.x, yS, lb, hS), SPUR6[i], SPUR6_O);
      k.lampe(A.x + A.b - k.px(5), yS + hS / 2, fertig ? "frei" : "offen");
      if (fertig && wz < 10) {
        ctx.fillStyle = F.tinte;
        ctx.beginPath(); ctx.arc(xw, sp.y(stufeBei(SPUR6[i], wz)), k.px(2.5 * k.s), 0, Math.PI * 2); ctx.fill();
        if (yLetzte < 0) yErste = yS;
        yLetzte = yS + hS;
      }
      ctx.globalAlpha = 1;
      if (eng) { wort(PROBEN[i][0], A.x, y + kopf / 2 - k.px(2), "name", "l", "m", null, da, 2); continue; }
      if (breit) wort(PROBEN[i][0], A.x, y + kopf / 2 - k.px(2), "name", "l", "m", null, da * (lauf > 0 ? 1 : 0.6), 2);
      else wort(PROBEN[i][0], A.x, yS - k.px(4), "name", "l", "u", null, da * (lauf > 0 ? 1 : 0.6), 2, A.b / k.px(1) - 4);
      const e = clamp((lauf - 0.72) / 0.2, 0, 1);
      if (e > 0.01) {
        if (breit) wort(ERWARTET[i], A.x + lb, y + kopf / 2 - k.px(2), "skala", "r", "m", null, e, 1);
        else wort(PROBEN[i][1], A.x, yS + hS + k.px(4), "skala", "l", "o", null, e, 1, A.b / k.px(1) - 4);
      }
    }
    if (yLetzte > 0) haarS(xw, yErste - k.px(3), yLetzte + k.px(3), 0.45);
  }

  // 07 Grenze. Die fuenf Stufen, alle bestanden: die Kontakte schliessen mit dem Aufbau, der
  // Impuls laeuft durch. Im Gang das Mass darunter: bis hierher geprueft. Im Haken zieht die
  // Leitung weiter -- und endet an einem offenen Kontakt, hinter dem nur noch eine gedachte
  // Linie liegt. Wo sein Instrument stuende, ist ein leerer Platz.
  // Bis zum Haken ist der sechste Platz leer; das Brett steht dann um ein halbes Feld eingerueckt
  // mitten in der Tafel (sonst laege es sichtbar links) und rueckt erst mit dem Haken an seinen
  // Platz, waehrend die Leitung weiterzieht. Was dabei ueber den Rand der Tafel ginge, schneidet
  // ein Ausschnitt ab.
  const NUMMER = ["01", "02", "03", "04", "05"], WEG7 = [0, 0, 0, 0], FLUSS7 = { gestrichelt: true, fein: true, a: 0 }, R7 = { x: 0, y: 0, b: 0, h: 0 };
  function s7(t, zeit, A, s) {
    flaeche(A); gehen(s, 7);
    const gang = k.ab(s, 1, 0.7), weiter = k.ab(s, 2, 0.9), eng = k.kompakt;
    for (let i = 0; i < 5; i++) {
      const da = stueck(t, 0.1 + i * 0.14, 0.34 + i * 0.14);
      GLIED[i].zu = da; GLIED[i].lampe = da >= 1 ? "frei" : "offen"; HELL[i] = 0.42 + 0.58 * da;
    }
    GLIED[5].zu = 0; GLIED[5].lampe = "offen";
    KETTE_O.nummern = false;
    KETTE_O.puls = t >= 1 ? (zeit * 1.3) % 9 : null;
    const senk = !eng && A.h > A.b * 0.86, halb = ((senk ? A.h : A.b) / 12) * (1 - weiter);
    const B = setze(R7, senk ? A.x : A.x + halb, senk ? A.y + halb : A.y, A.b, A.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(A.x - k.px(48), A.y - k.px(48), A.b + k.px(senk ? 96 : 52), A.h + k.px(senk ? 52 : 96));
    ctx.clip();
    brett(B, zeit, 6, true);
    const feld = BR.feld, kl = k.px(clamp((feld / k.px(1)) * 0.34, 8, 34)), auf = feld / 2 + kl / 2 + k.px(5);
    const karte = clamp((weiter - 0.5) / 0.5, 0, 1), satz = T("echter Broker: noch keiner", "real broker: none yet");
    FLUSS7.a = 0.6 * clamp((weiter - 0.8) / 0.2, 0, 1);
    if (BR.hoch) {
      const xk = BR.x, y5 = B.y + 5 * feld, yo = y5 + feld / 2;
      // bis zum Haken endet die Leitung hinter der fuenften Stufe; dann zieht sie weiter bis an den offenen Kontakt
      ctx.fillStyle = F.grund;
      ctx.fillRect(xk - k.px(36), y5 + auf * weiter, k.px(80), A.y + A.h - y5 + k.px(4));
      WEG7[0] = xk; WEG7[1] = yo + kl / 2 + k.px(8); WEG7[2] = xk; WEG7[3] = A.y + A.h;
      k.fluss(WEG7, null, FLUSS7);
      for (let i = 0; i < 5; i++) wort(NUMMER[i], xk - k.px(28), B.y + (i + 0.5) * feld, "skala", "r", "m", null, 1, -2);
      if (gang > 0.01) {
        haarW(xk + k.px(30), xk + k.px(30) + (A.x + A.b - xk - k.px(30)) * gang, y5, 0.5);
        wort(T("bis hierher geprüft", "tested up to here"), A.x + A.b, y5, "name", "r", "m", null, gang, 3);
      }
    } else {
      const yk = BR.y, x5 = B.x + 5 * feld, xo = x5 + feld / 2;
      ctx.fillStyle = F.grund;
      ctx.fillRect(x5 + auf * weiter, yk - k.px(34), A.x + A.b - x5 + k.px(4), k.px(50));
      WEG7[0] = xo + kl / 2 + k.px(8); WEG7[1] = yk; WEG7[2] = A.x + A.b; WEG7[3] = yk;
      k.fluss(WEG7, null, FLUSS7);
      if (!eng) {
        for (let i = 0; i < 5; i++) wort(NUMMER[i], B.x + (i + 0.5) * feld, yk + k.px(20), "skala", "m", "m", null, 1, -2);
        if (gang > 0.01) {
          // das Mass unter der Leitung: so weit reichen die Pruefungen
          const ym = yk + k.px(42), xe = B.x + (x5 - B.x) * gang;
          haarW(B.x, xe, ym, 0.55);
          haarS(B.x, ym - k.px(5), ym + k.px(5), 0.55);
          for (let i = 1; i < 5; i++) if (B.x + i * feld < xe) haarS(B.x + i * feld, ym - k.px(3), ym + k.px(3), 0.4);
          if (gang > 0.98) haarS(x5, ym - k.px(5), ym + k.px(5), 0.55);
          wort(T("bis hierher geprüft", "tested up to here"), B.x + (x5 - B.x) / 2, ym + k.px(9), "name", "m", "o", null, gang, 3);
        }
        if (karte > 0.01) haarS(xo, BR.fy + BR.fh, yk - k.px(27), 0.3 * karte);
      }
    }
    if (!eng && karte > 0.01) {
      // der leere Platz: gestrichelt und schraffiert, darin der eine Satz
      SCHR.a = 0.14 * karte;
      k.schraffur(setze(RB, BR.fx, BR.fy, BR.fb, BR.fh), SCHR);
      ctx.globalAlpha = karte; ctx.strokeStyle = F.rand2; ctx.lineWidth = 1;
      ctx.setLineDash(STRICHE); ctx.strokeRect(BR.fx, BR.fy, BR.fb, BR.fh); ctx.setLineDash(OHNE);
      ctx.globalAlpha = 1;
      // auf der hohen Tafel steht der Satz im leeren Platz; sonst darueber, am rechten Rand
      if (BR.hoch) wort(satz, BR.fx + BR.fb / 2, BR.fy + BR.fh / 2, "marginalie", "m", "m", null, karte, 5);
      else wort(satz, A.x + A.b, BR.fy - k.px(9), "marginalie", "r", "u", null, karte, 5);
    }
    ctx.restore();
  }

  return { laengen: [2.0, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75], zeichner: [s0, s1, s2, s3, s4, s5, s6, s7] };
};
