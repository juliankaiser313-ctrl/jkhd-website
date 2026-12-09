// ---------- Die Bilder der System-Seite (system.html / en/system.html) ----------
// Gezeichnet vom Motor js/bildlauf.js, mit den Bauteilen seines Instrumentenkastens.
// Inhalt sind die acht Grundarten automatischer Handelssysteme, je mit ihrem Haken, und
// zum Schluss, was davon hier gehandelt wird. Keine Anleitung, nur die Idee dahinter.
// Jede Tafel ist ein Instrument, das den Satz daneben misst: erfundene Kurse mit echter
// Textur (k.markt), ein kleines lebendes Buch (k.buch), dieselben Kerzen, Achsen und
// Etiketten wie auf den anderen Seiten. Wo eine Tafel etwas zaehlt (Fehlstarts, Abschluesse,
// Stufen), ist es an der erfundenen Reihe gerechnet und nicht gemalt.
// Drei Akte je Bild, vom Scrollen gefuehrt: Aufbau (t), Gang (k.ab(s, 1)), Haken (k.ab(s, 2)).
// Innerhalb eines Akts bewegt sich nur, was als Daten ankommt. Farbe ist Lampe: Rot steht
// am Haken, an seinem Ort und an seinem Satz, sonst nirgends.
// Die Bilder:
//   00 die Ueberschrift der Seite: acht laufende Miniaturen, eine je Grundart
//   01 Arbitrage: zwei Kursspuren, die Luecke dazwischen, das Rennen der Leitung gegen sie
//   02 Marktmachen: Kurs mit unseren Angeboten, Bestand, Ergebnis; dann die Welle
//   03 Trend: Kerzen, Stop, je Handel ein Balken; die Verteilung der Ergebnisse
//   04 Rueckkehr zum Mittel: Band um das Mittel, Abstand in Streuungen; der Ausbruch
//   05 Paarhandel: zwei Holme mit Sprossen; der Abstand verliert seinen Halt
//   06 Haltepraemie: die Treppe, die Verteilung der Stufen, der eine Fall
//   07 Ereignisse: der Termin, der Sprung, und wer erst liest
//   08 Orderbuch: Tiefe ueber die Zeit, die Leiter, ein grosser Auftrag, der verschwindet
//   09 Und bei uns: Bewegung, die weiterlaeuft, und Ausschlaege, die zurueckkommen
window.JKHDBilder = window.JKHDBilder || {};
window.JKHDBilder.system = function (k) {
  const { ctx, F, T, stueck, clamp, zufall } = k;

  // ---------- Kleine Hilfen ----------
  const setze = (r, x, y, b, h) => { r.x = x; r.y = y; r.b = b; r.h = h; return r; };
  const RA = { x: 0, y: 0, b: 0, h: 0 }, RB = { x: 0, y: 0, b: 0, h: 0 }, RC = { x: 0, y: 0, b: 0, h: 0 }, RD = { x: 0, y: 0, b: 0, h: 0 }, RH = { x: 0, y: 0, b: 0, h: 0 };
  // Eine einzelne Haarlinie auf der Leinwand (sie leuchtet nicht mit) und auf ganzen
  // Geraetepunkten: das Raster des Kastens, mit genau einer Linie in seiner Mitte
  const HW = { ny: 2, a: 0.3 }, HS = { nx: 2, a: 0.3 };
  // Jedes Bild meldet zuerst seine ganze Flaeche an (ein Raster ohne Linien zeichnet nichts):
  // Der Motor rueckt ein Bild sonst nach dem, was er im letzten Akt misst, in die Mitte der
  // Tafel -- und im Gang staenden die Woerter am unteren Rand dann zu tief.
  const GANZ = { nx: 0, ny: 0 };
  function haarW(x0, x1, y, a) { if (!(x1 > x0)) return; HW.a = a; k.gitter(setze(RH, x0, y - 1, x1 - x0, 2), HW); }
  function haarS(x, y0, y1, a) { if (!(y1 > y0)) return; HS.a = a; k.gitter(setze(RH, x - 1, y0, 2, y1 - y0), HS); }
  // Ein kleines gefuelltes Dreieck, die Spitze bei (x, y): ein Einstieg. auf = es zeigt nach oben.
  function spitze(x, y, gr, auf) {
    const d = auf ? gr : -gr;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - gr * 0.62, y + d); ctx.lineTo(x + gr * 0.62, y + d); ctx.closePath(); ctx.fill();
  }
  // Etiketten: ein Satz Angaben, der vor jedem Aufruf gefuellt wird (nichts Neues je Bild).
  // Ein unsichtbares Etikett wird gar nicht erst angemeldet: Auf der niedrigen Tafel zaehlt jedes.
  // frei = ohne eigenen Grund: fuer Woerter auf einer hellen Flaeche (dem Band um ein Mittel),
  // in die ein Kasten in der Farbe der Tafel sonst eine Kerbe schnitte.
  const EO = { art: "name", anker: "l", basis: "m", a: 1, lampe: null, zu: null, rang: 0, grund: true }, ZU = [0, 0];
  function wort(s, x, y, art, anker, basis, a, lampe, rang, frei) {
    if (!(a > 0.01)) return;
    EO.art = art; EO.anker = anker; EO.basis = basis; EO.a = a; EO.lampe = lampe || null; EO.zu = null; EO.rang = rang || 0; EO.grund = !frei;
    k.etikett(s, x, y, EO);
  }
  function wortZu(s, x, y, art, anker, basis, a, zx, zy, lampe, rang) {
    if (!(a > 0.01)) return;
    EO.art = art; EO.anker = anker; EO.basis = basis; EO.a = a; EO.lampe = lampe || null; ZU[0] = zx; ZU[1] = zy; EO.zu = ZU; EO.rang = rang || 0; EO.grund = true;
    k.etikett(s, x, y, EO);
  }
  // Wie viele Balken liegt Balken i hinter dem Kopf? (die Reihen laufen rund)
  const hinter = (i, kopf, n) => (((kopf - i) % n) + n) % n;
  const rund = (i, n) => ((i % n) + n) % n;
  // Gang und Haken stehen an zwei Stellen derselben erfundenen Reihe. Wechselt der Akt,
  // blendet das Instrument ab und an der anderen Stelle wieder auf (kein Vorspulen: das
  // waere Flimmern). Im Gang laeuft der Kopf mit der Uhr des Bildes; im Haken beginnt er
  // mit dem Akt von vorn, laeuft zuegig durch das Ereignis (ht Sekunden mit hv Balken je
  // Sekunde) und danach langsam weiter (hl): Was geschehen ist, bleibt im Blick.
  // Wer mitten im Haken ankommt (die Uhr des Bildes und die des Akts begannen zusammen), sieht
  // ihn sofort ganz: sonst stuende das Instrument erst als blasser Geist da, waehrend die
  // Zaehlzeile schon zaehlt -- auf einem langsamen Geraet ueber eine Sekunde lang.
  const angekommen = (s, zeit) => s.akt >= 2 && zeit - s.seit < 0.06;
  const hakenAb = (s, zeit, dauer) => angekommen(s, zeit) ? 1 : k.ab(s, 2, dauer);
  function schnitt(Z, s, zeit) {
    const w = hakenAb(s, zeit, 0.5);
    if (s.akt >= 2) { const tt = s.seit; Z.haken = Z.h0 + (tt < Z.ht ? tt * Z.hv : Z.ht * Z.hv + (tt - Z.ht) * Z.hl); }
    Z.imHaken = w >= 0.5;
    // (die Blende geht nicht ganz auf null: wer genau am Wechsel anhaelt, sieht nie ein leeres Feld)
    if (Z.imHaken) { Z.lauf = Z.haken; Z.a = 0.25 + 0.75 * stueck(w, 0.5, 1); } else { Z.lauf = Z.g0 + zeit * Z.gv; Z.a = 1 - 0.75 * stueck(w, 0, 0.5); }
    return Z;
  }
  const SCHRAFF_FEIN = { a: 0.2 }, SCHRAFF_VERLUST = { a: 0.34 };

  // ---------- 01 Arbitrage ----------
  // Zwei Kursspuren auf einer Achse. A springt, B folgt zwei oder drei Balken spaeter --
  // dazwischen steht fuer einen Augenblick eine Flaeche offen, an deren Raendern man hier
  // guenstig kauft und dort teuer verkauft. Der Haken ist ein Rennen: Ueber dem Anfang unserer
  // Leitung liegt die Luecke als Band, das die Zeit aufzehrt; unsere Nachricht laeuft durch
  // drei Stationen und ist noch unterwegs, wenn das Band leer ist (rote Lampe am Ziel).
  // Daneben zaehlt eine Strichliste die Ankuenfte: jede zu spaet.
  const N1 = 360, LEIT1 = 7;
  const QA1 = new Float32Array(N1), QB1 = new Float32Array(N1), AUF1 = new Int16Array(N1), DAU1 = new Uint8Array(N1), SPRUNG1 = [];
  {
    const z = zufall(11), sprung = new Int8Array(N1), folgt = new Uint8Array(N1), klein = new Int8Array(N1), spaeter = new Int8Array(N1 + 8);
    let lv = 0;
    // die Spruenge von A: alle 8 bis 11 Balken, drei bis fuenf Stufen des Kursrasters
    for (let i = 6; i < N1 - 12; i += 8 + Math.floor(z() * 4)) {
      const gr = 3 + Math.floor(z() * 3), hoch = lv > 5 ? false : lv < -5 ? true : z() < 0.5;
      sprung[i] = hoch ? gr : -gr; folgt[i] = 2 + Math.floor(z() * 2); lv += sprung[i];
      SPRUNG1.push(i);
    }
    // kleine Schritte, die beide Boersen im selben Balken gehen; am Ende so viele, dass die Reihe sich schliesst
    for (let j = 1; j < N1; j++) if (!sprung[j] && z() < 0.24) { klein[j] = z() < 0.5 ? 1 : -1; lv += klein[j]; }
    for (let j = N1 - 2; j > 0 && lv !== 0; j -= 3) if (!sprung[j] && !klein[j]) { klein[j] = lv > 0 ? -1 : 1; lv += klein[j]; }
    for (let j = 0, a = 0, b = 0, auf = -1000; j < N1; j++) {
      a += klein[j] + sprung[j]; b += klein[j] + spaeter[j];
      if (sprung[j]) { spaeter[j + folgt[j]] += sprung[j]; auf = j; DAU1[j] = folgt[j]; }
      QA1[j] = 100 + a * 0.01; QB1[j] = 100 + b * 0.01; AUF1[j] = auf;
    }
  }
  // fester Wertebereich ueber die ganze Reihe: kein Nachziehen bei jedem Sprung, und die
  // Spuren nutzen die Hoehe der Tafel
  let LO1 = 1e9, HI1 = -1e9;
  for (let i = 0; i < N1; i++) { LO1 = Math.min(LO1, QA1[i], QB1[i]); HI1 = Math.max(HI1, QA1[i], QB1[i]); }
  { const r = HI1 - LO1; LO1 -= r * 0.08; HI1 += r * 0.22; }
  const REIHE1 = k.reihe(QA1);
  const KURS1 = { art: "stufe", lauf: 0, t: 1, sicht: 48, volumen: false, lo: LO1, hi: HI1 };
  const GLIED1 = [1, 1, 1], KETTE1 = { puls: 0, nummern: false };
  let spaet1 = 0;
  // B als Stufenlinie in der Staerke des Bezugs, und die Flaeche zwischen A und B gefuellt
  function luecken1(ks, a) {
    const n = N1, i0 = ks.i0, wB = ks.abst / ks.f, halb = Math.floor(ks.sicht / 2);
    ctx.strokeStyle = F.tinte; ctx.fillStyle = F.tinte; ctx.lineWidth = 1.1; ctx.lineJoin = "miter";
    ctx.globalAlpha = 0.5 * a;
    for (let j = ks.sicht - 2; j >= 1; j--) {
      const i = rund(i0 - j, n);
      if (QA1[i] === QB1[i]) continue;
      const ya = ks.y(QA1[i]), yb = ks.y(QB1[i]);
      ctx.fillRect(ks.x(i0 - j), Math.min(ya, yb), wB, Math.abs(ya - yb));
    }
    // (in zwei Zuegen: ein kurzer Zug aus lauter geraden Stuecken wird auf ganze Geraetepunkte gelegt)
    for (let teil = 0; teil < 2; teil++) {
      const von = teil ? halb : ks.sicht - 2, bis = teil ? 0 : halb;
      ctx.beginPath();
      for (let j = von, yv = 0; j >= bis; j--) {
        const x = ks.x(i0 - j), y = ks.y(QB1[rund(i0 - j, n)]);
        if (j === von) ctx.moveTo(x, y); else { ctx.lineTo(x, yv); ctx.lineTo(x, y); }
        yv = y;
      }
      ctx.stroke();
    }
    ctx.globalAlpha = a;
  }
  function s1(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6), ab2 = hakenAb(s, zeit, 0.7);
    const achse = dicht ? 0 : k.px(54);
    // unten: das Rennen gegen die Luecke. Sein leerer Rahmen steht schon im Gang (blass), im Haken laeuft es
    const bahn = dicht ? 0 : A.h * 0.36 * Math.max(ab1, ab2), aBahn = Math.max(0.3 * ab1, ab2);
    KURS1.sicht = schmal ? 32 : 64; KURS1.lauf = 30 + zeit * 2.4; KURS1.t = t;
    const ks = k.kurs(setze(RA, A.x, A.y, A.b - achse, A.h - bahn), REIHE1, KURS1);
    const n = N1, i0 = ks.i0, kopf = rund(i0, n), wB = ks.abst / ks.f, voll = t >= 1;
    // die juengste Luecke: seit wie vielen Balken offen, und wie lange sie lebt
    const e = AUF1[kopf], alter = e > -1000 ? hinter(e, kopf, n) + ks.fr : 99, dauer = e > -1000 ? DAU1[e] : 1;
    const offen = alter < dauer;
    if (voll) luecken1(ks, 1);
    if (bahn > k.px(44)) {
      const yl = A.y + A.h - bahn * 0.44, xl = A.x + k.px(4), bl = A.b - achse - k.px(schmal ? 34 : 78);
      const u = Math.min(1, alter / LEIT1);
      ctx.globalAlpha = aBahn;
      KETTE1.puls = ab2 > 0.5 ? u * 3 : 0;
      k.kette(setze(RB, xl, yl - k.px(12), bl, k.px(24)), GLIED1, KETTE1);
      // die Luecke ueber dem Anfang der Leitung: der Rahmen ist ihre ganze Dauer, gefuellt ist, was davon bleibt
      const xg = xl + (dauer / LEIT1) * bl, xu = xl + u * bl, yg = yl - k.px(22), hg = k.px(8);
      ctx.strokeStyle = F.tinte; ctx.fillStyle = F.tinte; ctx.lineWidth = 1;
      ctx.strokeRect(xl, yg - hg / 2, xg - xl, hg);
      ctx.globalAlpha = ab2;
      if (offen) ctx.fillRect(xu, yg - hg / 2, xg - xu, hg);
      // unsere Nachricht, und am Ziel die Lampe: ein Ring, solange die Luecke offen ist
      ctx.beginPath(); ctx.arc(xu, yl, k.px(3.5), 0, Math.PI * 2); ctx.fill();
      if (ab2 > 0.01) k.lampe(xl + bl + k.px(14), yl, offen ? "offen" : "stoer");
      if (!schmal) {
        // die Strichliste: je Ankunft seit Beginn des Akts ein Strich (hoechstens acht)
        if (s.akt >= 2) {
          const von = KURS1.lauf - s.seit * 2.4, bis = KURS1.lauf - LEIT1;
          spaet1 = 0;
          for (let r = Math.floor(von / n); r <= Math.floor(bis / n); r++) for (let q = 0; q < SPRUNG1.length; q++) { const ab = SPRUNG1[q] + r * n; if (ab >= von && ab <= bis) spaet1++; }
        }
        ctx.beginPath();
        for (let q = 0; q < Math.min(8, spaet1); q++) { const x = xl + bl + k.px(28) + q * k.px(5); ctx.moveTo(x, yl - k.px(5)); ctx.lineTo(x, yl + k.px(5)); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      wort(T("Lücke: Millisekunden", "the gap: milliseconds"), xl, yg - k.px(14), "name", "l", "m", ab2, null, 1);
      wort(schmal ? T("unsere Leitung: zu spät", "our line: too late") : T("unsere Leitung kommt an: die Lücke ist weg — zu spät", "our line arrives: the gap is gone — too late"), xl, A.y + A.h + k.px(2), "marginalie", "l", "u", ab2, "stoer", 2);
    }
    ctx.globalAlpha = 1;
    if (dicht) {
      if (ab2 > 0.01 && !offen) wort(T("unsere Leitung: zu spät", "our line: too late"), A.x + k.px(4), A.y + k.px(8), "name", "l", "m", ab2, "stoer", 2);
      return;
    }
    // die beiden Namen, davor je ein Stueck ihrer Linie
    const xn = A.x + k.px(8), yn = A.y + k.px(12);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.globalAlpha = t;
    ctx.beginPath(); ctx.moveTo(xn, yn); ctx.lineTo(xn + k.px(16), yn); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.globalAlpha = 0.5 * t;
    ctx.beginPath(); ctx.moveTo(xn, yn + k.px(18)); ctx.lineTo(xn + k.px(16), yn + k.px(18)); ctx.stroke();
    ctx.globalAlpha = 1;
    wort(T("Börse A", "exchange A"), xn + k.px(24), yn, "name", "l", "m", t, null, 1);
    wort(T("Börse B — dieselbe Sache", "exchange B — the same thing"), xn + k.px(24), yn + k.px(18), "skala", "l", "m", t, null, 1);
    // an der juengsten Luecke: oben teuer, unten guenstig
    if (voll && e > -1000 && alter < 7.5) {
      const an = stueck(alter, 0.4, 1.3) * (1 - stueck(alter, 5.5, 7.3)) * ab1;
      const xs = ks.x(i0 - Math.floor(alter)) + (schmal ? 0 : wB), ya = ks.y(QA1[e]), yb = ks.y(QB1[e]);
      wort(T("dort teuer verkaufen", "sell dearly there"), xs, Math.min(ya, yb) - k.px(12), "name", "m", "m", an, null, 0);
      wort(T("hier billig kaufen", "buy cheaply here"), xs, Math.max(ya, yb) + k.px(12), "name", "m", "m", an, null, 0);
    }
  }

  // ---------- 02 Marktmachen ----------
  // Drei Streifen auf einer Zeitachse. Oben der Kurs mit unseren beiden Angeboten (je Balken
  // ein Strich ueber und unter der Mitte) und jedem Abschluss als Punkt (gefuellt = wir
  // verkaufen, hohl = wir kaufen); in der Mitte der Bestand um null, mit einem Anschlag auf
  // beiden Seiten; unten das Ergebnis als Treppe. Wer kommt, ist gewuerfelt, nicht klug: im
  // ruhigen Markt Kaeufer und Verkaeufer etwa gleich oft (ein voller Bestand macht unser
  // Angebot auf der anderen Seite guenstiger, dort kommt dann eher jemand). In der Welle
  // kommen fast nur Verkaeufer, und der Kurs faellt: der Bestand laeuft an den Anschlag und
  // bleibt dort, das Ergebnis knickt ab.
  const KM = k.markt({ saat: 23, n: 480, knoten: [[0, 0], [50, 0.05], [100, -0.04], [150, 0.04], [200, -0.03], [250, 0.04], [300, 0], [328, 0.02], [372, -0.95], [404, -0.9], [440, -0.5]] });
  const HS2 = 0.04, LIM2 = 5, WELLE2 = 330;
  const INV2 = new Int8Array(KM.n), FV2 = new Uint8Array(KM.n), FK2 = new Uint8Array(KM.n), ERG2 = new Float32Array(KM.n);
  let FEST2 = WELLE2 + 12;
  for (let i = 0, inv = 0, kasse = 0, z = zufall(27), fest = false; i < KM.n; i++) {
    const q = KM.O[i], welle = i >= WELLE2 && i < 374;
    const pk = welle ? 0.04 : clamp(0.45 + 0.09 * inv, 0.05, 0.9), pv = welle ? 0.92 : clamp(0.45 - 0.09 * inv, 0.05, 0.9);
    if (z() < pk && inv > -LIM2) { inv--; kasse += q + HS2; FV2[i] = 1; }      // ein Kaeufer nimmt unser Verkaufsangebot
    if (z() < pv && inv < LIM2) { inv++; kasse -= q - HS2; FK2[i] = 1; }       // ein Verkaeufer trifft unser Kaufangebot
    if (welle && !fest && inv >= LIM2) { fest = true; FEST2 = i; }
    INV2[i] = inv; ERG2[i] = kasse + inv * KM.C[i];
  }
  // Unten steht nicht das aufgelaufene Ergebnis (das laese sich wie eine Kurve der Firma),
  // sondern je Balken, was er brachte: hohl darueber, was die Spanne einbringt, gefuellt
  // darunter, was der Bestand kostet. Nichts steigt; in der Welle haengen die Balken nach unten.
  const D2 = new Float32Array(KM.n);
  let DMAX2 = 1e-6;
  {
    // Massstab: der neunzigste Hundertstel der ruhigen Balken fuellt gut die Haelfte des Streifens
    const ruhig = [];
    for (let i = 0; i < KM.n; i++) { D2[i] = ERG2[i] - ERG2[rund(i - 1, KM.n)]; if (i > 0 && i < WELLE2) ruhig.push(Math.abs(D2[i])); }
    ruhig.sort((a, b) => a - b);
    DMAX2 = Math.max(1e-6, ruhig[Math.floor(ruhig.length * 0.9)]);
  }
  const KURS2 = { art: "stufe", lauf: 0, t: 1, sicht: 56, volumen: false };
  const Z2 = { g0: 84, gv: 2, h0: WELLE2 - 12, hv: 5, ht: 6.8, hl: 0.4, haken: WELLE2 - 12, lauf: 0, a: 1, imHaken: false };
  // unsere Angebote (je Balken ein Strich ueber und einer unter der Mitte) und die Abschluesse an ihnen
  function angebote2(ks, a, r) {
    const n = KM.n, i0 = ks.i0, wB = ks.abst / ks.f, O = KM.O;
    ctx.strokeStyle = F.tinte; ctx.fillStyle = F.tinte; ctx.lineWidth = 1;
    ctx.globalAlpha = a * 0.55;
    ctx.beginPath();
    for (let j = ks.sicht - 2, m = 0; j >= 0; j--) {
      const x = ks.x(i0 - j), q = O[rund(i0 - j, n)], yv = ks.y(q + HS2), yk = ks.y(q - HS2);
      ctx.moveTo(x - wB * 0.5, yv); ctx.lineTo(x + wB * 0.5, yv); ctx.moveTo(x - wB * 0.5, yk); ctx.lineTo(x + wB * 0.5, yk);
      if (++m === 19) { ctx.stroke(); ctx.beginPath(); m = 0; }
    }
    ctx.stroke();
    ctx.globalAlpha = a;
    for (let j = ks.sicht - 2; j >= 0; j--) {
      const i = rund(i0 - j, n), x = ks.x(i0 - j);
      if (FV2[i]) { ctx.beginPath(); ctx.arc(x, ks.y(O[i] + HS2), r, 0, Math.PI * 2); ctx.fill(); }
      if (FK2[i]) { ctx.beginPath(); ctx.arc(x, ks.y(O[i] - HS2), r, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  function s2(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6);
    const achse = dicht ? 0 : k.px(54), luft = dicht ? 0 : k.px(20);
    const h1 = dicht ? A.h : A.h * 0.46, h2 = dicht ? 0 : A.h * 0.2, h3 = dicht ? 0 : A.h - h1 - h2 - 2 * luft;
    const Z = schnitt(Z2, s, zeit), breit = A.b - achse;
    KURS2.sicht = schmal ? 30 : 56; KURS2.lauf = Z.lauf; KURS2.t = t;
    ctx.globalAlpha = Z.a;
    const ks = k.kurs(setze(RA, A.x, A.y, breit, h1), KM, KURS2);
    const n = KM.n, i0 = ks.i0, kopf = rund(i0, n), wB = ks.abst / ks.f, voll = t >= 1;
    if (h3) {
      // je Balken sein Beitrag um die Nulllinie; was ueber den Streifen hinausginge, endet an seinem Rand
      const ym = A.y + A.h - h3 / 2, sk = (h3 * 0.5 * 0.55) / DMAX2, hmax = h3 / 2 - k.px(1);
      haarW(A.x, A.x + breit, ym, 0.6 * t);
      if (voll) {
        ctx.fillStyle = F.tinte; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
        for (let j = ks.sicht - 2; j >= 0; j--) {
          const d = D2[rund(i0 - j, n)], l = Math.min(hmax, Math.abs(d) * sk);
          if (!(l > k.px(1))) continue;
          ctx.globalAlpha = Z.a * (j === 0 ? 1 : 0.6);
          const x = ks.x(i0 - j) - wB * 0.28;
          if (d > 0) ctx.strokeRect(x, ym - l, wB * 0.56, l); else ctx.fillRect(x, ym, wB * 0.56, l);
        }
        ctx.globalAlpha = Z.a;
      }
    }
    const y0 = A.y + h1 + luft + h2 / 2, eh = h2 / 2 / (LIM2 + 1.4);
    if (h2) {
      // der Bestand: Nulllinie, auf beiden Seiten der Anschlag, dahinter gesperrt
      haarW(A.x, A.x + breit, y0, 0.3);
      haarW(A.x, A.x + breit, y0 - LIM2 * eh, 0.6); haarW(A.x, A.x + breit, y0 + LIM2 * eh, 0.6);
      k.schraffur(setze(RD, A.x, y0 - h2 / 2, breit, h2 / 2 - LIM2 * eh), SCHRAFF_FEIN);
      k.schraffur(setze(RD, A.x, y0 + LIM2 * eh, breit, h2 / 2 - LIM2 * eh), SCHRAFF_FEIN);
    }
    if (voll) {
      angebote2(ks, Z.a, k.px(dicht ? 2 : 2.6));
      if (h2) for (let j = ks.sicht - 2; j >= 0; j--) {
        const v = INV2[rund(i0 - j, n)];
        if (!v) continue;
        ctx.globalAlpha = Z.a * (j === 0 ? 1 : 0.5);
        ctx.fillRect(ks.x(i0 - j) - wB * 0.31, v > 0 ? y0 - v * eh : y0, wB * 0.62, Math.abs(v) * eh);
      }
    }
    // im Haken: der Bestand steht am Anschlag
    const fest = Z.imHaken && Z.lauf >= FEST2 && INV2[kopf] >= LIM2 - 1;
    if (fest && h2) { ctx.globalAlpha = Z.a; k.lampe(ks.kopfX + k.px(11), y0 - LIM2 * eh, "stoer"); }
    ctx.globalAlpha = 1;
    if (dicht) {
      if (fest) wort(T("die Position, die keiner will", "the position nobody wants"), A.x + k.px(4), A.y + A.h - k.px(8), "name", "l", "m", Z.a, "stoer", 2);
      return;
    }
    const iz = i0 - Math.round(ks.sicht * 0.62), qz = KM.O[rund(iz, n)];
    wort(T("Bestand", "inventory"), A.x, y0 - h2 / 2 - luft * 0.5, "name", "l", "m", t, null, 1);
    if (Z.imHaken) {
      // der Kurs faellt nach rechts unten: oben rechts und unten links ist das Feld frei
      // (auf der schmalen Tafel steht nur der eine Satz, zwischen Bestand und Ergebnis)
      if (!schmal) wort(T("alle rennen in dieselbe Richtung", "everyone runs the same way"), A.x + breit - k.px(8), A.y + k.px(8), "anmerkung", "r", "o", Z.a * stueck(Z.lauf, WELLE2 + 3, WELLE2 + 8), null, 1);
      if (Z.lauf >= FEST2) {
        if (schmal) wort(T("die Position, die keiner will", "the position nobody wants"), A.x, A.y + A.h - h3 - luft * 0.5, "marginalie", "l", "m", Z.a, "stoer", 2);
        else wort(T("man sitzt auf der Position, die keiner will", "left holding the position nobody wants"), A.x + k.px(8), A.y + h1 - k.px(10), "marginalie", "l", "u", Z.a, "stoer", 2);
      }
    } else {
      if (!schmal) {
        wortZu(T("Verkauf", "sell"), ks.x(iz) - k.px(30), A.y + k.px(10), "name", "r", "m", Z.a * t, ks.x(iz), ks.y(qz + HS2), null, 0);
        wortZu(T("Kauf", "buy"), ks.x(iz) - k.px(30), A.y + h1 - k.px(12), "name", "r", "m", Z.a * t, ks.x(iz), ks.y(qz - HS2), null, 0);
      }
      // (auf der schmalen Tafel waere der Satz so breit wie der Streifen: dort steht er in der Luecke darueber)
      if (schmal) wort(T("Umsatz: an jeder Seite die Spanne", "turnover: the spread on each side"), A.x, A.y + A.h - h3 - luft * 0.5, "anmerkung", "l", "m", Z.a * ab1, null, 1);
      else wort(T("Umsatz: an jeder Seite die Spanne", "turnover: the spread on each side"), A.x + breit - k.px(8), A.y + A.h - k.px(8), "anmerkung", "r", "u", Z.a * ab1, null, 1);
    }
  }

  // ---------- 03 Trend ----------
  // Kerzen mit Umsatz, zwei Mittel, und solange ein Handel laeuft, sein Stop als Stufe hinter dem Kurs. Gehandelt wird nach
  // einer festen Regel an der erfundenen Reihe selbst (hinein, wenn ein Schluss ueber dem
  // Hoch der sechs Balken davor liegt; hinaus, wenn der Stop bricht): Die Fehlstarts und
  // Treffer sind gezaehlt, nicht gemalt. Unter dem Kurs je Handel ein Balken (hohl =
  // Fehlstart oder noch offen, gefuellt = Treffer). Der Haken ist eine Verteilung: ein Haufen
  // kleiner Verluste unter der Nulllinie, ein grosser Gewinn weit darueber.
  // Der Gang der Reihe: Fehlstarts (je Balken, Ausgangshoehe, Hub, Dauer -- ein kurzer Schub
  // ueber das letzte Hoch, der gleich wieder zurueckfaellt, keiner wie der andere), dazwischen
  // einmal die grosse Bewegung von Balken 152 bis 190 und ihr Bruch
  const KNOTEN3 = [[0, 0], [30, 0.05], [70, -0.03], [96, 0], [152, 0], [160, 0.2], [164, 0.15], [176, 0.5], [180, 0.44], [190, 0.82], [196, 0.52], [244, 0.5], [286, 0.3], [326, 0.16], [366, 0.04], [406, 0]];
  const FEHL3 = [98, 0, 0.14, 9, 107, 0.02, 0.18, 12, 119, -0.02, 0.13, 8, 127, 0.01, 0.17, 11, 138, -0.01, 0.15, 12,
    200, 0.54, 0.16, 11, 211, 0.56, 0.13, 9, 220, 0.52, 0.17, 12, 232, 0.55, 0.14, 10,
    250, 0.42, 0.15, 12, 262, 0.44, 0.12, 9, 271, 0.4, 0.16, 13, 290, 0.26, 0.13, 10, 300, 0.28, 0.16, 12, 312, 0.24, 0.14, 11,
    330, 0.12, 0.15, 11, 341, 0.14, 0.12, 10, 351, 0.1, 0.14, 12, 370, 0.02, 0.13, 10, 380, 0.03, 0.15, 12, 392, 0, 0.12, 11];
  for (let j = 0; j < FEHL3.length; j += 4) { const ab = FEHL3[j], basis = FEHL3[j + 1]; KNOTEN3.push([ab, basis], [ab + 3, basis + FEHL3[j + 2]], [ab + 6, basis - 0.05], [ab + FEHL3[j + 3] - 2, basis + 0.01]); }
  const KT = k.markt({ saat: 41, n: 420, skala: 0.012, knoten: KNOTEN3 });
  const STOP3 = KT.stop(10, 3);
  const HANDEL = { ein: [], aus: [], erg: [] };
  {
    const C = KT.C, H = KT.H;
    let drin = -1;
    for (let i = 7; i < KT.n - 1; i++) {
      if (drin < 0) { let hoch = -Infinity; for (let j = 1; j <= 6; j++) hoch = Math.max(hoch, H[i - j]); if (C[i] > hoch) drin = i; }
      else if (C[i] < STOP3[i - 1]) { HANDEL.ein.push(drin); HANDEL.aus.push(i); HANDEL.erg.push(C[i] - C[drin]); drin = -1; }
    }
  }
  const KERZEN3 = { lauf: 0, t: 1, sicht: 72, mittel: [8, 34] };
  // die Ergebnisse der letzten Handel als Zeilen um eine senkrechte Null: die Laenge ist das
  // Ergebnis -- viele kurze nach links (hohl), selten einer weit nach rechts (gefuellt)
  const ERG3 = new Float32Array(64);
  let nErg3 = 0;
  const Z3 = { g0: 150, gv: 2, h0: 190, hv: 2, ht: 2, hl: 0.5, haken: 190, lauf: 0, a: 1, imHaken: false };
  let text3 = "", fehl3 = -1, treffer3 = -1;
  const FUSS3 = { a: 1 };
  function s3(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const ab1 = k.ab(s, 1, 0.6), ab2 = hakenAb(s, zeit, 0.6);
    const dicht = k.kompakt, schmal = A.b < k.px(480);
    const achse = dicht ? 0 : k.px(54);
    const rand = dicht || schmal ? 0 : k.px(112) * ab2;      // rechts: die Verteilung der Ergebnisse
    const bahn = dicht ? 0 : k.px(30) * ab1;                 // unten: je Handel ein Balken
    const fussDa = k.fuss(null);
    const unten = dicht || fussDa ? 0 : k.px(24);            // ohne Fussleiste steht die Registerzeile unter der Bahn
    Z3.h0 = schmal ? 212 : 190;
    const Z = schnitt(Z3, s, zeit);
    KERZEN3.sicht = schmal ? 46 : 72; KERZEN3.lauf = Z.lauf; KERZEN3.t = t;
    ctx.globalAlpha = Z.a;
    const ks = k.kurs(setze(RA, A.x, A.y, A.b - achse - rand, A.h - bahn - unten), KT, KERZEN3);
    const n = KT.n, kopf = rund(ks.i0, n), sicht = ks.sicht;
    const yb = RA.y + RA.h + bahn * 0.56, hb = k.px(7);
    let fehl = 0, treffer = 0, lampeX = 0, lampeB = 1e9;
    nErg3 = 0;
    ctx.fillStyle = F.tinte; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
    for (let j = 0; j < HANDEL.ein.length; j++) {
      const ein = HANDEL.ein[j], aus = HANDEL.aus[j], erg = HANDEL.erg[j];
      const bE = hinter(ein, kopf, n), offen = bE < aus - ein, bA = bE - (aus - ein);
      if (!offen && bA < 300 && nErg3 < 64) ERG3[nErg3++] = erg;
      if (t < 1 || (!offen && bA >= sicht - 1)) continue;
      if (!offen) { if (erg > 0) treffer++; else { fehl++; if (bA < lampeB) { lampeB = bA; lampeX = ks.x(aus); } } }
      // der Stop: nur solange der Handel laeuft, als Stufe hinter dem Kurs -- bis zu dem Balken, der ihn bricht
      ctx.globalAlpha = Z.a * 0.55; ctx.lineWidth = 1.1; ctx.lineJoin = "miter";
      ctx.beginPath();
      for (let i = ein, yv = -1, ende = offen ? ein + bE : aus; i <= ende; i++) {
        if (hinter(i, kopf, n) >= sicht - 1 && i < ende) continue;
        const x = i < ende ? ks.x(i) : offen ? ks.kopfX : ks.x(aus), y = i < ende ? Math.min(RA.y + ks.hk, ks.y(STOP3[i])) : yv;
        if (yv < 0) { if (i === ende) break; ctx.moveTo(x, y); } else { ctx.lineTo(x, yv); ctx.lineTo(x, y); }
        yv = y;
      }
      ctx.stroke();
      ctx.lineWidth = 1;
      if (!(bahn > 0)) continue;
      const xa = bE < sicht - 1 ? ks.x(ein) : RA.x, xe = offen ? ks.kopfX : ks.x(aus), bb = Math.max(k.px(2), xe - xa);
      ctx.globalAlpha = Z.a * ab1;
      if (!offen && erg > 0) ctx.fillRect(xa, yb - hb / 2, bb, hb); else ctx.strokeRect(xa, yb - hb / 2, bb, hb);
      // der Einstieg: ein kleines Dreieck unter seiner Kerze
      if (bE < sicht - 1) spitze(ks.x(ein), ks.y(KT.L[ein]) + k.px(5), k.px(6), true);
    }
    // die Lampe: am Ende des juengsten Fehlstarts
    if (ab2 > 0.01 && bahn > 0 && lampeB < 1e9) { ctx.globalAlpha = Z.a * ab2; k.lampe(lampeX, yb - hb / 2 - k.px(8), "stoer"); }
    if (rand > k.px(64)) {
      const hx = A.x + A.b - rand + k.px(30), hbr = rand - k.px(30), xz = hx + hbr * 0.3;
      const zahl = Math.min(nErg3, 16), zh = Math.min(k.px(10), (RA.h - k.px(20)) / Math.max(1, zahl)), dick = Math.max(k.px(3), zh - k.px(4));
      let mx = 1e-6;
      for (let q = nErg3 - zahl; q < nErg3; q++) mx = Math.max(mx, ERG3[q]);
      const skr = (hbr * 0.68) / mx;
      ctx.globalAlpha = Z.a * ab2; ctx.fillStyle = F.tinte; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
      for (let q = nErg3 - zahl, r = 0; q < nErg3; q++, r++) {
        const e = ERG3[q], y = RA.y + k.px(20) + r * zh, l = Math.max(k.px(2), Math.min(hbr * 0.3, Math.abs(e) * skr));
        if (e > 0) ctx.fillRect(xz, y, l, dick); else ctx.strokeRect(xz - l, y, l, dick);
      }
      haarS(xz, RA.y + k.px(14), RA.y + k.px(22) + zahl * zh, Z.a * ab2);
      ctx.globalAlpha = 1;
      wort("0", xz, RA.y + k.px(6), "skala", "m", "m", Z.a * ab2, null, 0);
    }
    ctx.globalAlpha = 1;
    if (dicht) return;
    if (fehl !== fehl3 || treffer !== treffer3) { fehl3 = fehl; treffer3 = treffer; text3 = T("im Bild: ", "in view: ") + fehl + T(" Fehlstarts · ", " false starts · ") + treffer + T(" Treffer", " hits"); }
    // die Zaehlzeile steht so stark wie die Kerzen, die sie zaehlt
    if (t >= 1) { FUSS3.a = Z.a; if (fussDa) k.fuss(text3, FUSS3); else wort(text3, A.x, A.y + A.h, "register", "l", "u", Z.a, null, -1); }
    wort(T("Einstieg in die laufende Richtung, Stop dahinter", "enter in the running direction, stop behind it"), A.x + k.px(8), A.y + k.px(10), "anmerkung", "l", "o", ab1, null, 1);
  }

  // ---------- 04 Rueckkehr zum Mittel ----------
  // Linie mit gleitendem Mittel und einem Band von zwei Streuungen, das mit der Schwankung
  // atmet; darunter der Abstand vom Mittel in Streuungen, jenseits der Schwelle schraffiert.
  // Im Gang stehen Einstiege gegen den Ausschlag (die Spitze zeigt zum Mittel). Im Haken
  // laeuft der Kurs weg: Mit jedem Nachlegen waechst die schraffierte Flaeche zwischen dem
  // mittleren Einstieg und dem Kurs.
  const KR = k.markt({ saat: 43, n: 560, lang: true, knoten: [[0, 0], [40, 0.17], [80, -0.15], [120, 0.14], [160, -0.13], [200, 0.16], [240, -0.14], [280, 0.08], [316, 0.1], [330, 0.02], [346, -0.3], [362, -0.52], [380, -0.8], [402, -1.08], [432, -1.24], [470, -1.12]] });
  const ABST4 = k.reihe(KR.abstand(40)), BAND4 = KR.band(40);
  const EIN4 = [], NACH4 = [];
  {
    const z = KR.abstand(40), C = KR.C;
    // Gang: Einstieg, wo der Abstand ueber zwei Streuungen hinausgeht (Balken, Richtung)
    for (let i = 40, frei = 0; i < 318; i++) if (i >= frei && Math.abs(z[i]) > 2 && Math.abs(z[i - 1]) <= 2) { EIN4.push(i, z[i] > 0 ? -1 : 1); frei = i + 10; }
    // Haken: der erste Einstieg an der Schwelle, jeder weitere nach einem weiteren Stueck Weg
    for (let i = 328, letzter = 0; i < 450 && NACH4.length < 4; i++) if (NACH4.length ? C[i] < letzter - 0.17 : z[i] < -2) { NACH4.push(i); letzter = C[i]; }
  }
  const LINIE4 = { art: "linie", lauf: 0, t: 1, band: { len: 40, k: 2 }, volumen: false };
  const STREIF4 = { art: "stufe", lauf: 0, t: 1, lo: -3.6, hi: 3.6, volumen: false, marke: false, kopf: false, achsen: { ziel: 4, plus: true } };
  const Z4 = { g0: 150, gv: 3, h0: (NACH4[0] || 336) - 9, hv: 7, ht: ((NACH4[NACH4.length - 1] || 390) - (NACH4[0] || 336) + 16) / 7, hl: 0.5, haken: 0, lauf: 0, a: 1, imHaken: false };
  let text4 = "", nach4 = -1;
  function s4(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, ab1 = k.ab(s, 1, 0.6);
    const achse = dicht ? 0 : k.px(54), unten = dicht ? 0 : A.h * 0.24, luft = unten ? k.px(22) : 0;
    const Z = schnitt(Z4, s, zeit);
    LINIE4.lauf = STREIF4.lauf = Z.lauf; LINIE4.t = STREIF4.t = t;
    ctx.globalAlpha = Z.a;
    const ks = k.kurs(setze(RA, A.x, A.y, A.b - achse, A.h - unten - luft), KR, LINIE4);
    if (unten) {
      const as = k.kurs(setze(RB, A.x, A.y + A.h - unten, A.b - achse, unten), ABST4, STREIF4);
      k.schraffur(setze(RC, A.x, as.y(3.6), A.b - achse, as.y(2) - as.y(3.6)), SCHRAFF_FEIN);
      k.schraffur(setze(RC, A.x, as.y(-2), A.b - achse, as.y(-3.6) - as.y(-2)), SCHRAFF_FEIN);
    }
    const n = KR.n, kopf = rund(ks.i0, n), sicht = ks.sicht, C = KR.C, gr = k.px(8);
    ctx.fillStyle = F.tinte;
    let nach = 0;
    if (!Z.imHaken) {
      if (t >= 1 && ab1 > 0.01) {
        ctx.globalAlpha = Z.a * ab1;
        for (let j = 0; j < EIN4.length; j += 2) {
          const i = EIN4[j], auf = EIN4[j + 1] > 0;
          if (hinter(i, kopf, n) >= sicht - 1) continue;
          // (mit Luft zur Spitze des Balkens, nicht auf der Linie)
          spitze(ks.x(i), auf ? ks.y(KR.L[i]) + k.px(9) : ks.y(KR.H[i]) - k.px(9), gr, auf);
        }
      }
    } else {
      for (let j = 0; j < NACH4.length; j++) if (NACH4[j] <= Z.lauf) nach++;
      if (nach > 0) {
        let summe = 0;
        for (let j = 0; j < nach; j++) summe += C[NACH4[j]];
        const yE = Math.max(RA.y, ks.y(summe / nach)), yJ = ks.kopfY;
        const x0 = hinter(NACH4[0], kopf, n) < sicht - 1 ? ks.x(NACH4[0]) : RA.x, x1 = ks.kopfX;
        // der offene Verlust: vom mittleren Einstieg hinab zum Kurs
        if (yJ > yE + k.px(3) && x1 > x0) k.schraffur(setze(RC, x0, yE, x1 - x0, yJ - yE), SCHRAFF_VERLUST);
        haarW(x0, x1, yE, 0.7);
        for (let j = 0; j < nach; j++) if (hinter(NACH4[j], kopf, n) < sicht - 1) spitze(ks.x(NACH4[j]), ks.y(KR.L[NACH4[j]]) + k.px(9), gr, true);
      }
    }
    // im Haken auch auf der niedrigen Tafel: die Lampe am Kopf, sobald nachgelegt ist
    if (Z.imHaken && nach > 0 && dicht) { ctx.globalAlpha = Z.a; k.lampe(ks.kopfX + k.px(8), ks.kopfY - k.px(8), "stoer"); }
    ctx.globalAlpha = 1;
    if (dicht) {
      if (Z.imHaken && nach > 0) {
        if (nach !== nach4 || text4.length > 14) { nach4 = nach; text4 = T("nachgelegt ×", "added ×") + nach; }
        wort(text4, A.x + k.px(4), A.y + A.h - k.px(8), "name", "l", "m", Z.a, null, 2);
      }
      return;
    }
    // das Mittel: der Name steht knapp ueber der oberen Kante des Bandes, die Fuehrung ist kurz;
    // im Haken rueckt er nach rechts und macht oben links dem Satz Platz
    const im = ks.i0 - Math.round(sicht * (Z.imHaken ? 0.12 : 0.3)), imr = rund(im, n);
    const yMi = ks.y(BAND4.m[imr]), yOb = Math.max(RA.y + k.px(12), ks.y(BAND4.m[imr] + 2 * BAND4.s[imr]) - k.px(14));
    wortZu(T("das Mittel", "the mean"), ks.x(im) - k.px(22), yOb, "name", "r", "m", Z.a * t, ks.x(im), yMi);
    if (Z.imHaken) {
      if (nach !== nach4 || text4.length <= 14) { nach4 = nach; text4 = T("nachgelegt ×", "added ×") + nach + T(" — der Verlust wächst mit jedem Schritt", " — the loss grows with every step"); }
      // oben links, auf eigenem Grund: dort ist das Feld frei, wenn der Kurs nach rechts unten faellt
      if (nach > 0) wort(text4, A.x + k.px(8), RA.y + k.px(10), "marginalie", "l", "o", Z.a, "stoer", 2);
    } else wort(T("gegen die Übertreibung, Ausstieg am Mittel", "against the exaggeration, exit at the mean"), A.x + k.px(8), RA.y + RA.h - k.px(10), "anmerkung", "l", "u", Z.a * ab1, null, 1, true);
  }

  // ---------- 05 Paarhandel ----------
  // Zwei Kurse wie zwei Holme, dazwischen Sprossen, die den Abstand zeigen; darunter der
  // Abstand in Streuungen, jenseits der Schwelle schraffiert. Im Gang laufen die beiden
  // einmal auseinander und wieder zusammen. Im Haken verliert der Abstand seinen Halt: die
  // Sprossen werden laenger, der Streifen verlaesst sein Band und kommt nicht wieder.
  const KP = k.markt({ saat: 29, n: 480, skala: 0.014, knoten: [[0, 0], [60, 0.14], [120, -0.05], [180, 0.1], [240, -0.08], [300, 0.06], [360, 0.16], [420, 0.04]] });
  const PB5 = new Float32Array(480), SP5 = new Float32Array(480);
  let AUS5 = 0, ZU5 = 0, BRUCH5 = 0;
  {
    const z = zufall(31);
    for (let i = 0, sp = 0; i < 480; i++) {
      // der Abstand wird zur Mitte gezogen -- bis Balken 330; dort verliert er den Zug
      sp += (i < 330 || i >= 440 ? -0.1 * sp : 0) + (z() + z() + z() - 1.5) * 0.022;
      let plus = 0;
      if (i >= 96 && i < 150) plus = 0.3 * Math.sin(((i - 96) / 54) * Math.PI);
      if (i >= 330) plus = 0.85 * clamp((i - 330) / 55, 0, 1);
      const aus = i < 440 ? 1 : 1 - (i - 440) / 40, d = (sp + plus) * aus;
      SP5[i] = d / 0.1; PB5[i] = KP.C[i] + 0.16 + d;
      if (!AUS5 && i >= 96 && SP5[i] > 2) AUS5 = i;
      if (AUS5 && !ZU5 && i > AUS5 + 8 && SP5[i] < 0.4) ZU5 = i;
      if (!BRUCH5 && i >= 330 && SP5[i] > 2.4) BRUCH5 = i;
    }
  }
  const REIHE5 = k.reihe(SP5);
  const KURS5 = { art: "linie", lauf: 0, t: 1, zweite: PB5, volumen: false, flaeche: false };
  const STREIF5 = { art: "stufe", lauf: 0, t: 1, lo: -2.8, hi: 2.8, volumen: false, marke: false, kopf: false, achsen: { ziel: 4, plus: true } };
  let hoch5 = 2.8, lo5 = 0, hi5 = 0, sicht5 = 64, haken5 = false;
  const Z5 = { g0: 120, gv: 2, h0: 318, hv: 6, ht: 11, hl: 0.5, haken: 318, lauf: 0, a: 1, imHaken: false };
  // die Sprossen: alle vier Balken eine Haarlinie von A nach B
  function sprossen5(ks, a) {
    const n = KP.n, i0 = ks.i0;
    for (let j = ks.sicht - 2; j >= 1; j--) {
      const i = rund(i0 - j, n);
      if (i % 4) continue;
      const ya = ks.y(KP.C[i]), yb = ks.y(PB5[i]);
      haarS(ks.x(i0 - j), Math.min(ya, yb), Math.max(ya, yb), 0.34 * a);
    }
  }
  function s5(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6);
    const achse = dicht ? 0 : k.px(54), unten = dicht ? 0 : A.h * 0.26, luft = unten ? k.px(22) : 0, breit = A.b - achse;
    // oben Luft unter dem Zaehler der Tafel: die beiden Holme laufen sonst bis an seine Ziffern
    const oben = dicht ? 0 : k.px(16);
    const Z = schnitt(Z5, s, zeit);
    const fussDa = k.fuss(null);
    KURS5.lauf = STREIF5.lauf = Z.lauf; KURS5.t = STREIF5.t = t;
    // der Wertebereich umfasst beide Holme: sonst laeuft B ueber den oberen Rand hinaus und
    // wird an der Kante der Tafel abgeschnitten. Er folgt weich (beim Wechsel des Akts sofort).
    {
      let lo = Infinity, hi = -Infinity;
      for (let j = 0, i1 = Math.floor(Z.lauf); j < sicht5; j++) { const i = rund(i1 - j, KP.n); lo = Math.min(lo, KP.C[i], PB5[i]); hi = Math.max(hi, KP.C[i], PB5[i]); }
      const r = Math.max(0.05, hi - lo); lo -= r * 0.08; hi += r * 0.1;
      // (der Probelauf des Motors misst nur: er laesst den geglaetteten Stand in Ruhe)
      if (k.probe) { KURS5.lo = lo; KURS5.hi = hi; }
      else {
        if (!(lo5 < hi5) || Z.imHaken !== haken5) { lo5 = lo; hi5 = hi; } else { lo5 += (lo - lo5) * 0.12; hi5 += (hi - hi5) * 0.12; }
        KURS5.lo = lo5; KURS5.hi = hi5;
      }
    }
    ctx.globalAlpha = Z.a;
    const ks = k.kurs(setze(RA, A.x, A.y + oben, breit, A.h - unten - luft - oben), KP, KURS5);
    const n = KP.n, i0 = ks.i0, kopf = rund(i0, n), sicht = ks.sicht, C = KP.C, voll = t >= 1;
    sicht5 = sicht;
    let as = null;
    if (unten) {
      // der Streifen reicht immer bis ueber die Schwelle; laeuft der Abstand weiter hinaus, waechst er mit, ohne Sprung
      let ziel = 2.8;
      for (let j = 0; j < sicht - 1; j++) { const v = SP5[rund(i0 - j, n)] * 1.12; if (v > ziel) ziel = v; }
      hoch5 = Z.imHaken !== haken5 ? ziel : hoch5 + (ziel - hoch5) * 0.14;
      STREIF5.hi = hoch5;
      as = k.kurs(setze(RB, A.x, A.y + A.h - unten, breit, unten), REIHE5, STREIF5);
      const yo = Math.max(RB.y, as.y(2)), yu = Math.min(RB.y + RB.h, as.y(-2));
      if (yo > RB.y + 1) k.schraffur(setze(RC, A.x, RB.y, breit, yo - RB.y), SCHRAFF_FEIN);
      if (yu < RB.y + RB.h - 1) k.schraffur(setze(RC, A.x, yu, breit, RB.y + RB.h - yu), SCHRAFF_FEIN);
      haarW(A.x, A.x + breit, yo, 0.5); haarW(A.x, A.x + breit, yu, 0.5);
    }
    if (!k.probe) haken5 = Z.imHaken;
    if (voll) sprossen5(ks, 1);
    ctx.fillStyle = F.tinte;
    const ausDa = voll && hinter(AUS5, kopf, n) < sicht - 2, zuDa = voll && hinter(ZU5, kopf, n) < sicht - 2, bruchDa = voll && hinter(BRUCH5, kopf, n) < sicht - 2;
    if (!Z.imHaken && ausDa) {
      ctx.globalAlpha = Z.a * ab1;
      spitze(ks.x(AUS5), ks.y(PB5[AUS5]) - k.px(7), k.px(8), false);
      spitze(ks.x(AUS5), ks.y(C[AUS5]) + k.px(7), k.px(8), true);
    }
    if (Z.imHaken && as && bruchDa) { ctx.globalAlpha = Z.a; k.lampe(as.x(BRUCH5), as.y(SP5[BRUCH5]), "stoer"); }
    // auf der niedrigen Tafel (ohne Streifen) steht die Lampe mit dem Haken am Kopf, nicht erst am Bruch
    if (Z.imHaken && dicht && voll) { ctx.globalAlpha = Z.a; k.lampe(ks.kopfX + k.px(8), (ks.kopfY + ks.y(PB5[kopf])) / 2, "stoer"); }
    ctx.globalAlpha = 1;
    const weg = Z.imHaken ? Z.a * stueck(Z.lauf, BRUCH5 - 2, BRUCH5 + 3) : 0;
    if (dicht) {
      wort(T("kommt nie mehr zusammen", "never comes back"), A.x + k.px(4), A.y + k.px(8), "name", "l", "m", Z.imHaken ? Z.a : 0, null, 2);
      return;
    }
    // die Namen am Kopf treten zurueck, solange die Handlung an A und B beschriftet ist
    const an = !Z.imHaken && ausDa ? Z.a * ab1 : 0;
    if (voll) {
      wort("A", ks.kopfX + k.px(9), ks.kopfY + k.px(10), "name", "l", "m", Z.a * (1 - an), null, 0);
      wort("B", ks.kopfX + k.px(9), ks.y(PB5[kopf]) - k.px(8), "skala", "l", "m", Z.a * (1 - an), null, 0);
    }
    if (!Z.imHaken) {
      if (ausDa) {
        // an Fuehrungen: oben ueber B und unten unter A ist das Feld frei
        const x = ks.x(AUS5);
        wortZu(T("B verkaufen", "sell B"), x + k.px(26), RA.y + k.px(12), "name", "l", "m", an, x + k.px(2), ks.y(PB5[AUS5]) - k.px(17), null, 1);
        wortZu(T("A kaufen", "buy A"), x + k.px(26), RA.y + RA.h - k.px(12), "name", "l", "m", an, x + k.px(2), ks.y(C[AUS5]) + k.px(17), null, 1);
      }
      if (zuDa) wortZu(T("wieder zusammen", "together again"), ks.x(ZU5) + k.px(18), A.y + k.px(12), "name", "l", "m", Z.a * ab1, ks.x(ZU5), ks.y(PB5[ZU5]) - k.px(5), null, 1);
    } else {
      wort(schmal ? T("kommt nie mehr zusammen", "never comes back") : T("das Unternehmen hat sich geändert: das Paar kommt nie mehr zusammen", "the company really changed: the pair never comes back together"), A.x + k.px(8), A.y + k.px(10), "marginalie", "l", "o", weg, "stoer", 2);
      const satz = T("„sonst“ ist eine Annahme über die Vergangenheit", "“normally” is an assumption about the past");
      if (fussDa) { if (weg > 0.3) k.fuss(satz); } else wort(satz, A.x, RA.y + RA.h + luft * 0.5, "skala", "l", "m", weg, null, -1);
    }
  }

  // ---------- 06 Haltepraemie ----------
  // Das Konto als Treppe, jede Stufe eine Praemie; am Rand die Verteilung der Stufen -- ein
  // hoher, schmaler Haufen kleiner Gewinne. Die Reihe schliesst sich genau: Der eine Fall ist
  // so gross wie alle Praemien einer Runde zusammen. Im Haken kommt er: ein einzelner Balken
  // landet weit auf der anderen Seite der Verteilung, darunter oeffnet sich der Streifen, der
  // zeigt, wie tief das Konto unter seinem Hoechststand liegt.
  const N6 = 360, FALL6 = 300;
  const E6 = new Float32Array(N6), TIEF6 = new Float32Array(N6), STUFE6 = new Int16Array(N6);
  {
    const z = zufall(61);
    let summe = 0;
    for (let i = 2; i < N6; i += 3 + Math.floor(z() * 3)) if (i !== FALL6) { const g = z() < 0.2 ? 1 : z() < 0.85 ? 2 : 3; STUFE6[i] = g; summe += g; }
    STUFE6[FALL6] = -summe;
    for (let i = 0, stand = 0, hoch = 0; i < N6; i++) { stand += STUFE6[i]; if (stand > hoch) hoch = stand; E6[i] = 100 + stand * 0.01; TIEF6[i] = (hoch - stand) / summe; }
  }
  // Der Wertebereich steht fest ueber die ganze Runde mit ihrem Fall: Die Treppe fuellt die
  // Tafel nie, und unten bleibt sichtbar Platz fuer das, was eine Stufe nach der anderen
  // wieder hergibt. Kein Achsenwert und keine Marke am Kopf: Das ist keine Kurve eines Kontos.
  let LO6 = 1e9, HI6 = -1e9;
  for (let i = 0; i < N6; i++) { if (E6[i] < LO6) LO6 = E6[i]; if (E6[i] > HI6) HI6 = E6[i]; }
  { const r = HI6 - LO6; LO6 -= r * 0.1; HI6 += r * 0.16; }
  const BODEN6 = E6[FALL6];
  const REIHE6 = k.reihe(E6);
  const KURS6 = { art: "stufe", lauf: 0, t: 1, sicht: 90, volumen: false, achse: false, marke: false, lo: LO6, hi: HI6 };
  const WEG6A = [0, 0, 0, 0], WEG6B = [0, 0, 0, 0], GEDACHT6 = { gestrichelt: true, fein: true, a: 0.45 };
  const KLASSEN6 = new Float32Array(9), VERT6 = { marke: 0, max: 8 };
  const Z6 = { g0: 96, gv: 3, h0: FALL6 - 17, hv: 6, ht: 4.5, hl: 0.5, haken: FALL6 - 17, lauf: 0, a: 1, imHaken: false };
  function s6(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6);
    const achse = dicht ? 0 : k.px(12);
    // auf der niedrigen Tafel beginnt der Haken kurz vor dem Fall: er ist nach einer Sekunde im Bild
    Z6.h0 = dicht ? FALL6 - 5 : FALL6 - 17;
    const Z = schnitt(Z6, s, zeit), a2 = Z.imHaken ? Z.a : 0;
    const fussDa = k.fuss(null);
    const rand = dicht || schmal ? 0 : k.px(122) * ab1;      // rechts: die Verteilung der Stufen
    const unten = dicht ? 0 : A.h * 0.17 * a2, luft = 0, breit = A.b - achse - rand;
    KURS6.sicht = schmal ? 54 : 90; KURS6.lauf = Z.lauf; KURS6.t = t;
    ctx.globalAlpha = Z.a;
    const ks = k.kurs(setze(RA, A.x, A.y, breit, A.h - unten - luft), REIHE6, KURS6);
    const n = N6, i0 = ks.i0, kopf = rund(i0, n), sicht = ks.sicht, wB = ks.abst / ks.f, voll = t >= 1;
    const fallDa = voll && Z.imHaken && Z.lauf > FALL6 + 0.5 && hinter(FALL6, kopf, n) < sicht - 2;
    if (voll && !dicht) {
      // gedacht, schon im Gang: wie tief ein einziger Fall gaebe -- gestrichelt der Boden, auf
      // dem er landet, und vom Kopf hinab der Schritt dorthin. Im Haken faellt die Reihe genau darauf.
      const yb0 = ks.y(BODEN6), ag = Z.a * Math.max(ab1, a2);
      WEG6A[0] = RA.x; WEG6A[1] = yb0; WEG6A[2] = ks.kopfX + k.px(10); WEG6A[3] = yb0;
      GEDACHT6.a = 0.45 * ag; k.fluss(WEG6A, null, GEDACHT6);
      if (!Z.imHaken) {
        WEG6B[0] = WEG6B[2] = ks.kopfX + k.px(10); WEG6B[1] = ks.kopfY + k.px(6); WEG6B[3] = yb0;
        k.fluss(WEG6B, null, GEDACHT6);
      }
    }
    if (unten > k.px(12) && voll) {
      // unter Wasser: wie tief unter dem Hoechststand -- eine Flaeche vom Fall bis zum Kopf;
      // ihre Breite ist die Dauer
      // (sie haengt an der unteren Kante der Treppe: keine zweite Linie daneben)
      const yo = A.y + A.h - unten, hu = unten - k.px(2);
      ctx.fillStyle = F.tinte; ctx.globalAlpha = Z.a * 0.35;
      ctx.beginPath();
      let auf = false, xl = 0;
      for (let j = sicht - 2; j >= 0; j--) {
        const i = rund(i0 - j, n), d = TIEF6[i];
        if (!(d > 0.004 && hinter(FALL6, i, n) < 200)) continue;
        const x = ks.x(i0 - j), y = yo + d * hu;
        if (!auf) { ctx.moveTo(x, yo); ctx.lineTo(x, y); auf = true; } else ctx.lineTo(x, y);
        ctx.lineTo(x + wB, y); xl = x + wB;
      }
      if (auf) { ctx.lineTo(Math.min(xl, ks.kopfX), yo); ctx.closePath(); ctx.fill(); }
    }
    if (rand > k.px(70)) {
      // die Verteilung: Klasse 0 ist der Fall, ganz rechts die kleinen Gewinne (Hoehe = Wurzel der Anzahl, damit ein einzelner zu sehen ist; im Gang zaehlt nur die laufende Runde)
      KLASSEN6.fill(0);
      for (let j = 1; j < 240; j++) { const g = STUFE6[rund(i0 - j, n)]; if (g < 0 && !Z.imHaken) break; if (g) KLASSEN6[g < 0 ? 0 : 5 + g]++; }
      for (let q = 0; q < 9; q++) KLASSEN6[q] = Math.sqrt(KLASSEN6[q]);
      ctx.globalAlpha = Z.a * ab1;
      const vs = k.vert(setze(RB, A.x + A.b - rand + k.px(34), RA.y + RA.h * 0.16, rand - k.px(36), RA.h * 0.84), KLASSEN6, VERT6);
      if (Z.imHaken && KLASSEN6[0] > 0) k.lampe(vs.x(0), RB.y + RB.h * (1 - 1 / 8) - k.px(10), "stoer");
    }
    ctx.globalAlpha = 1;
    if (dicht) {
      if (fallDa) {
        const xf = ks.x(FALL6);
        ctx.globalAlpha = Z.a; k.lampe(xf + k.px(8), ks.y(BODEN6) - k.px(4), "stoer"); ctx.globalAlpha = 1;
        wort(T("das seltene Mal", "the rare once"), xf - k.px(10), A.y + A.h * 0.5, "name", "r", "m", Z.a, null, 2);
      }
      return;
    }
    // die Anmerkung gehoert zum Gang: im Haken tritt sie ab und macht dem Fall Platz. Sie kommt
    // schon mit dem Aufbau: rueckt die Tafel herein, steht oben links nicht ein leeres Feld
    wort(T("jede Stufe eine Prämie fürs Halten", "every step a premium for holding"), A.x + k.px(8), A.y + k.px(10), "anmerkung", "l", "o", Z.a * Math.max(ab1, t) * (1 - a2), null, 1);
    if (fallDa) {
      const xf = ks.x(FALL6), ym = (ks.y(E6[FALL6 - 1]) + ks.y(E6[FALL6])) / 2;
      wortZu(T("das seltene Mal", "the rare once"), xf - k.px(26), ym, "name", "r", "m", Z.a, xf, ym, rand > k.px(70) ? null : "stoer", 2);
      const satz = T("die Prämie ist die Bezahlung für genau dieses Mal", "the premium is the payment for exactly that once");
      // unten links unter der Treppe ist frei; der Satz endet mit Luft vor der Kante des Falls
      if (fussDa) k.fuss(satz);
      else {
        const sb = k.etikettMass(satz, "anmerkung").b;
        if (A.x + k.px(8) + sb <= xf - k.px(14)) wort(satz, A.x + k.px(8), ks.y(BODEN6) - k.px(12), "anmerkung", "l", "u", Z.a, null, 1);
        else wort(satz, xf - k.px(14), A.y + k.px(10), "anmerkung", "r", "o", Z.a, null, 1);
      }
    }
  }

  // ---------- 07 Ereignisse ----------
  // Eine Kursspur mit ihrem Angebotsband laeuft auf den Termin zu. Davor steigt sie schon an
  // (ein Teil steht im Kurs); am Termin reisst das Band auf, der Kurs steht hoeher und schiesst
  // ueber. Im Haken kommt, wer erst liest: seine Marke steht spaeter auf der Achse, an der
  // zweiten Welle. Die Geschichte hat eine eigene Uhr: Sie laeuft im Gang bis kurz hinter den
  // Sprung und im Haken weiter -- wer zurueckscrollt, sieht nichts doppelt.
  const TERMIN7 = 200, LESER7 = TERMIN7 + 14;
  const KE = k.markt({ saat: 53, n: 400, lang: true, skala: 0.012, knoten: [[0, 0], [150, 0], [174, 0.03], [196, 0.2], [200, 0.24], [201, 0.8], [203, 0.97], [209, 0.76], [222, 0.9], [244, 0.8], [300, 0.5]] });
  const KURS7 = { art: "stufe", lauf: 0, t: 1, sicht: 64, volumen: false };
  const G7 = { p: TERMIN7 - 9.5, zeit: 0 };
  function s7(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6), ab2 = hakenAb(s, zeit, 0.6);
    const achse = dicht ? 0 : k.px(54);
    // die Uhr der Geschichte (der Probelauf des Motors, der nur misst, zaehlt nicht mit)
    const probe = s.akt === 2 && s.u === 0.5 && s.weg === 0.75 && s.seit === zeit;
    if (!probe) {
      let dt = zeit - G7.zeit;
      if (dt < 0) { G7.p = s.akt >= 2 ? TERMIN7 + 6 : TERMIN7 - 9.5; dt = 0; }
      G7.zeit = zeit;
      // (nach dem Sprung laeuft die Spur langsam weiter, auch wenn der Besucher aus dem Haken zurueckkommt:
      // das Instrument steht nie als totes Bild)
      const p = G7.p, v = s.akt < 1 ? 0 : s.akt < 2 ? (p < TERMIN7 + 8 ? 2.5 : 0.35) : p < TERMIN7 + 26 ? 4 : 0.35;
      G7.p = p + v * Math.min(dt, 0.1);
    }
    const p = probe ? TERMIN7 + 26 : G7.p;
    KURS7.sicht = schmal ? 34 : 64; KURS7.lauf = p; KURS7.t = t;
    const ks = k.kurs(setze(RA, A.x, A.y, A.b - achse, A.h), KE, KURS7);
    const n = KE.n, i0 = ks.i0, sicht = ks.sicht, wB = ks.abst / ks.f, voll = t >= 1, C = KE.C;
    const xT = ks.x(TERMIN7), terminDa = xT >= RA.x + k.px(4) && xT <= RA.x + RA.b - k.px(2);
    if (voll) {
      // das Angebotsband: eine Stufe des Rasters breit, am Termin reisst es auf
      ctx.fillStyle = F.tinte; ctx.globalAlpha = 0.16;
      for (let j = sicht - 2; j >= 1; j--) {
        const i = rund(i0 - j, n), d = i - TERMIN7, hw = 0.012 + (d >= 0 && d < 24 ? 0.07 * Math.exp(-d / 4) : 0);
        const yo = ks.y(C[i] + hw);
        ctx.fillRect(ks.x(i0 - j), yo, wB, ks.y(C[i] - hw) - yo);
      }
      ctx.globalAlpha = 1;
    }
    if (terminDa) {
      ctx.globalAlpha = t;
      haarS(xT, RA.y + k.px(20), RA.y + RA.h, 0.6);
      ctx.fillStyle = F.tinte; ctx.fillRect(xT - k.px(4.5), RA.y + k.px(15), k.px(9), k.px(5));
      ctx.globalAlpha = 1;
    }
    const nachSprung = stueck(p, TERMIN7 + 1.2, TERMIN7 + 2.6);
    const yb = RA.y + RA.h - k.px(7);
    if (voll && terminDa && nachSprung > 0 && !dicht) {
      // die Reaktion: eine Klammer auf der Zeitachse, so kurz wie der Sprung
      ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.globalAlpha = nachSprung;
      const x1 = ks.x(TERMIN7 + 3);
      ctx.beginPath(); ctx.moveTo(xT, yb - k.px(5)); ctx.lineTo(xT, yb); ctx.lineTo(x1, yb); ctx.lineTo(x1, yb - k.px(5)); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const xL = ks.x(LESER7), yL = ks.y(C[LESER7]);
    const leser = voll && p >= LESER7 && xL > RA.x + k.px(4) ? ab2 * stueck(p, LESER7, LESER7 + 1.5) : 0;
    if (leser > 0.01) {
      // wer liest: seine Marke steht spaeter auf der Achse
      ctx.globalAlpha = leser;
      haarS(xL, yL + k.px(14), RA.y + RA.h, 0.6);
      ctx.fillStyle = F.tinte; spitze(xL, yL + k.px(6), k.px(8), true);
      k.lampe(xL, yL - k.px(12), "stoer");
      ctx.globalAlpha = 1;
    }
    if (dicht) {
      wort(T("gelesen: die zweite Welle", "read it: the second wave"), A.x + A.b - k.px(4), A.y + A.h - k.px(8), "name", "r", "m", leser, "stoer", 2);
      return;
    }
    if (terminDa) wort(T("Zahlen, Beschluss, Termin", "figures, decision, date"), xT, RA.y + k.px(5), "name", "m", "m", t, null, 1);
    const iv = TERMIN7 - 7;
    // nah an seinem Ort: knapp ueber dem Vorlauf, die Fuehrung kurz
    if (voll && ks.x(iv) > RA.x + k.px(30)) wortZu(T("ein Teil steht schon im Kurs", "part of it is already in the price"), ks.x(iv) - k.px(14), ks.y(C[iv]) - k.px(36), "anmerkung", "r", "u", ab1, ks.x(iv), ks.y(C[iv]) - k.px(6), null, 1);
    if (terminDa) wort(T("Reaktion: Millisekunden", "reaction: milliseconds"), ks.x(TERMIN7 + 3) + k.px(8), yb - k.px(4), "skala", "l", "m", nachSprung, null, 0);
    wortZu(schmal ? T("gelesen: die zweite Welle", "read it: the second wave") : T("wer die Nachricht erst liest, handelt die zweite Welle", "whoever reads the news first trades the second wave"), RA.x + RA.b - k.px(10), RA.y + RA.h - k.px(34), "marginalie", "r", "u", leser, xL, yL + k.px(16), "stoer", 2);
  }

  // ---------- 08 Orderbuch ----------
  // Links die Tiefe des Buchs ueber die Zeit (Dichte = ruhende Menge), darauf die Mitte und
  // jeder Handel; rechts die Leiter von jetzt; dazwischen ein Zeiger, der sich nach dem
  // Ueberhang der obersten Stufen neigt. Zwei Buecher mit derselben Saat: eines fuer den
  // Gang, und eines, in dem bald nach Beginn des Hakens ein grosser Auftrag ueber dem Markt
  // erscheint -- ein dunkles Band, das abrupt endet, bevor der Kurs es erreicht.
  // Das Waermebild des Motors ist dicht und grau: im hellen Design ein Nebel hinter den
  // Abschluessen. Hier wird es zurueckgenommen -- ein Schleier in der Farbe der Tafel ueber dem
  // Feld und eine Fuge Papier zwischen je zwei Preisstufen. Beides liegt auf der Ebene des
  // Feldes, die Mitte und die Abschluesse (auf der Ebene der Striche) bleiben in voller Tinte.
  // (Die Farbe der Tafel wird als eigene Angabe geschrieben: mit F.grund selbst radierte der Stift.)
  const MESS8 = document.createElement("canvas").getContext("2d");
  let papierVon = "", PAPIER8 = "", DUNKEL8 = false;
  function papier8() {
    if (papierVon === F.grund || !MESS8) return;
    papierVon = F.grund;
    MESS8.fillStyle = "#000"; MESS8.fillStyle = F.grund;
    const v = String(MESS8.fillStyle);
    const c = v.charAt(0) === "#" ? [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)] : (v.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
    DUNKEL8 = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 < 128;
    PAPIER8 = "rgba(" + c[0] + ", " + c[1] + ", " + c[2] + ", 0.999)";
  }
  function waermeKlar(R, buch, o, a) {
    const wm = k.waerme(R, buch, o);
    if (k.probe) return wm;
    papier8();
    if (!PAPIER8) return wm;
    ctx.fillStyle = PAPIER8;
    ctx.globalAlpha = a * (DUNKEL8 ? 0.2 : 0.4);
    ctx.fillRect(R.x, R.y, R.b, R.h);
    if (wm.zh >= 4) {
      const g = wm.zh * 0.34, p0 = Math.floor(wm.mz - wm.ze / 2) - 2, p1 = Math.ceil(wm.mz + wm.ze / 2) + 2;
      ctx.globalAlpha = a * (DUNKEL8 ? 0.5 : 0.75);
      ctx.beginPath();
      for (let p = p0; p <= p1; p++) {
        const y = wm.y(p) + wm.zh / 2 - g / 2, y0 = Math.max(R.y, y), y1 = Math.min(R.y + R.h, y + g);
        if (y1 > y0) ctx.rect(R.x, y0, R.b, y1 - y0);
      }
      ctx.fill();
    }
    ctx.globalAlpha = a;
    return wm;
  }
  const BUCH_G = k.buch({ saat: 8 });
  const BUCH_H = k.buch({ saat: 8, ereignisse: [{ bei: 34, dauer: 56, stufe: 5, menge: 260, seite: 1 }], periode: 230 });
  const WAERME8 = { lauf: 0 }, LEITER8 = { an: null, lampe: true }, BAND8 = { an: null }, FEDER8 = { omega: 5, zeta: 1 };
  const GROSS8 = T("ein großer Auftrag,", "a large order,") + " " + T("um gesehen zu werden,", "placed to be seen,") + " " + T("gleich wieder weg", "withdrawn right away");
  const G8 = { seit: 0, ab: -1, n: 0, nText: -1, text: "", preis: 0, ende: 0 };
  function s8(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), w = hakenAb(s, zeit, 0.5);
    if (s.akt >= 2) G8.seit = s.seit;
    const imHaken = w >= 0.5, buch = imHaken ? BUCH_H : BUCH_G;
    const a = imHaken ? 0.25 + 0.75 * stueck(w, 0.5, 1) : 1 - 0.75 * stueck(w, 0, 0.5);
    const fussDa = k.fuss(null);
    const lb = dicht ? k.px(26) : Math.min(A.b * 0.27, k.px(170)), steg = k.px(dicht ? 10 : 34);
    const kopfH = dicht ? 0 : k.px(22), bh = dicht ? 0 : k.px(20), bl = bh ? k.px(10) : 0, unten = dicht || fussDa ? 0 : k.px(24);
    WAERME8.lauf = imHaken ? G8.seit * 20 : 120 + zeit * 20;
    ctx.save();
    // Aufbau: das Feld wird von links her aufgedeckt
    if (t < 1) { ctx.beginPath(); ctx.rect(A.x - 4, A.y - 4, (A.b + 8) * t, A.h + 8); ctx.clip(); }
    ctx.globalAlpha = a;
    const wm = waermeKlar(setze(RA, A.x, A.y + kopfH, A.b - lb - steg, A.h - kopfH - bh - bl - unten), buch, WAERME8, a);
    LEITER8.an = wm; BAND8.an = wm;
    k.leiter(setze(RB, RA.x + RA.b + steg, RA.y, lb, RA.h), buch, LEITER8);
    if (bh) k.band(setze(RC, RA.x, RA.y + RA.h + bl, RA.b, bh), buch, BAND8);
    const yc = RA.y + RA.h / 2, hub = Math.min(RA.h * 0.17, k.px(44)), xn = RA.x + RA.b + steg * 0.44;
    if (!dicht) {
      // der Zeiger fuer den naechsten Schritt: mehr Kaufauftraege oben im Buch -> er steigt
      const yz = yc - k.feder(clamp(buch.schief() * 1.3, -1, 1), FEDER8) * hub;
      haarS(xn, yc - hub, yc + hub, 0.5);
      haarW(xn - k.px(5), xn + k.px(5), yc, 0.5);
      haarW(xn - k.px(3), xn + k.px(3), yc - hub, 0.5);
      haarW(xn - k.px(3), xn + k.px(3), yc + hub, 0.5);
      ctx.fillStyle = F.tinte;
      ctx.beginPath(); ctx.moveTo(xn - k.px(2), yz); ctx.lineTo(xn - k.px(10), yz - k.px(4.5)); ctx.lineTo(xn - k.px(10), yz + k.px(4.5)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (imHaken) {
      if (buch.gross) { if (G8.ab < 0 || buch.schritt < G8.ab) G8.ab = buch.schritt; G8.n = Math.floor((buch.schritt - G8.ab) / 20) + 1; G8.preis = buch.gross; G8.ende = buch.schritt; }
      else { G8.ab = -1; if (buch.schritt < 30) G8.n = 0; }
    }
    if (dicht) return;
    wort(T("Verkaufsaufträge", "sell orders"), RB.x + RB.b, RA.y - k.px(11), "name", "r", "m", t, null, 0);
    wort(T("Kaufaufträge", "buy orders"), RB.x + RB.b, RA.y + RA.h + k.px(12), "name", "r", "m", t, null, 0);
    if (schmal) wort(T("nächster Schritt?", "next step?"), RA.x, RA.y - k.px(11), "name", "l", "m", k.ab(s, 1, 0.6), null, 1);
    else wortZu(T("nächster Schritt?", "next step?"), RA.x + RA.b, RA.y - k.px(11), "name", "r", "m", k.ab(s, 1, 0.6), xn, yc - hub - k.px(5), null, 1);
    if (imHaken && G8.n > 0) {
      const xe = wm.x(buch.gross ? buch.schritt - 6 : G8.ende);
      if (xe > RA.x + k.px(24)) wortZu(GROSS8, A.x + k.px(10), RA.y + k.px(12), "marginalie", "l", "o", a, xe, wm.y(G8.preis), "stoer", 2);
      else wort(GROSS8, A.x + k.px(10), RA.y + k.px(12), "marginalie", "l", "o", a, "stoer", 2);
      if (G8.n !== G8.nText) { G8.nText = G8.n; G8.text = T("gilt für Sekunden, nicht für Tage: ", "holds for seconds, not days: ") + G8.n + " s"; }
      if (fussDa) k.fuss(G8.text); else wort(G8.text, A.x, A.y + A.h, "register", "l", "u", a, null, -1);
    }
  }

  // ---------- 00 Die Ueberschrift: acht laufende Miniaturen ----------
  // Die acht Instrumente der Seite in ihrer dichten Form, jedes unter seinem Namen. Scrollt
  // der Besucher an, wandert ein Blick ueber die Reihe: eine Miniatur steht in voller Tinte
  // und traegt die Lampe (jede Grundart hat ihren Haken), die anderen treten zurueck.
  const ARTEN = [T("Arbitrage", "arbitrage"), T("Marktmachen", "market making"), T("Trend", "trend"), T("Rückkehr", "reversion"), T("Paarhandel", "pairs"), T("Halteprämie", "carry"), T("Ereignisse", "events"), T("Orderbuch", "order book")];
  const BUCH_T = k.buch({ saat: 5 });
  const MINI = [
    { art: "stufe", lauf: 0, sicht: 18, kompakt: true, kopf: false, volumen: false },
    { art: "stufe", lauf: 0, sicht: 34, kompakt: true, kopf: false, volumen: false },
    { lauf: 0, sicht: 22, kompakt: true, kopf: false, volumen: false, mittel: [8, 34] },
    { art: "linie", lauf: 0, sicht: 64, kompakt: true, kopf: false, band: { len: 40, k: 2 } },
    { art: "linie", lauf: 0, sicht: 64, kompakt: true, kopf: false, zweite: PB5, flaeche: false },
    { art: "stufe", lauf: 0, sicht: 60, kompakt: true, kopf: false, lo: LO6, hi: HI6 },
    { art: "stufe", lauf: 0, sicht: 44, kompakt: true, kopf: false },
  ];
  const MINI_W = { lauf: 0, zeilen: 24 };
  function s0(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, sp = dicht || A.b >= k.px(420) ? 4 : 2, ze = 8 / sp;
    const lx = k.px(dicht ? 10 : 24), ly = k.px(dicht ? 8 : 14), zeile = dicht ? 0 : k.px(24);
    const fb = (A.b - (sp - 1) * lx) / sp, fh = (A.h - (ze - 1) * ly) / ze;
    // die stille Tafel (reduzierte Bewegung) zeigt alle acht gleich: kein Blick, keine Lampe
    const still = zeit === 4 && s.seit === 0;
    const seit = Math.max(t, Math.min(1, zeit * 0.6));
    const blick = still ? 0 : k.ab(s, 1, 0.4), ort = k.akt(s, 8);
    for (let i = 0; i < 8; i++) {
      const si = i % sp, zi = Math.floor(i / sp);
      // Mitte fuehrt: die inneren Spalten kommen zuerst
      const ab = (Math.abs(si - (sp - 1) / 2) > 1 ? 0.14 : 0) + zi * 0.12, da = stueck(seit, ab, ab + 0.36);
      const nah = 1 - stueck(Math.abs(ort - i - 0.5), 0.3, 0.7), a = da * (1 - 0.42 * blick * (1 - nah));
      const r = setze(RA, A.x + si * (fb + lx), A.y + zi * (fh + ly), fb, fh - zeile), o = MINI[i];
      ctx.globalAlpha = a;
      if (i === 0) { o.lauf = 30 + zeit * 2.4; luecken1(k.kurs(r, REIHE1, o), a); }
      else if (i === 1) { o.lauf = 84 + zeit * 2; angebote2(k.kurs(r, KM, o), a, k.px(1.7)); }
      else if (i === 2) { o.lauf = 150 + zeit * 2; k.kurs(r, KT, o); }
      else if (i === 3) { o.lauf = 150 + zeit * 3; k.kurs(r, KR, o); }
      else if (i === 4) { o.lauf = 120 + zeit * 2; sprossen5(k.kurs(r, KP, o), 1); }
      else if (i === 5) { o.lauf = FALL6 + 9 + zeit * 0.5; k.kurs(r, REIHE6, o); }
      else if (i === 6) { o.lauf = 186 + zeit * 1.2; k.kurs(r, KE, o); }
      else { MINI_W.lauf = 60 + zeit * 20; waermeKlar(r, BUCH_T, MINI_W, a); }
      const lampe = blick * stueck(nah, 0.6, 1);
      if (lampe > 0.01) { ctx.globalAlpha = lampe; k.lampe(r.x + r.b - k.px(4), dicht ? r.y + k.px(5) : r.y + r.h + k.px(13), "stoer"); }
      ctx.globalAlpha = 1;
      if (!dicht) wort(ARTEN[i], r.x, r.y + r.h + k.px(13), "name", "l", "m", a, null, 0);
    }
  }

  // ---------- 09 Und bei uns ----------
  // Zwei Streifen: oben Bewegung, die weiterlaeuft (Kerzen mit ihren Mitteln), unten
  // Ausschlaege, die zurueckkommen (Linie im Band um ihr Mittel). Im letzten Akt darunter,
  // was hier nicht gehandelt wird: zwei Standorte und eine Leitung, die nicht ankommt.
  const K9T = k.markt({ saat: 71, n: 240, skala: 0.018, knoten: [[0, 0], [44, 0.62], [62, 0.56], [104, 1.16], [122, 1.1], [158, 0.52], [176, 0.56], [214, 0.06]] });
  const K9R = k.markt({ saat: 73, n: 240, lang: true, knoten: [[0, 0], [20, 0.18], [40, -0.16], [60, 0.17], [80, -0.18], [100, 0.16], [120, -0.17], [140, 0.18], [160, -0.16], [180, 0.17], [200, -0.18], [220, 0.16]] });
  const TREND9 = { lauf: 0, t: 1, mittel: [8, 34], volumen: false, kompakt: false };
  const RUECK9 = { art: "linie", lauf: 0, t: 1, band: { len: 40, k: 2 }, kompakt: false };
  const WEG9 = [0, 0, 0, 0], FLUSS9 = { gestrichelt: true, fein: true, bis: 0 };
  function s9(t, zeit, A, s) {
    k.gitter(A, GANZ);
    const dicht = k.kompakt, schmal = A.b < k.px(480), ab1 = k.ab(s, 1, 0.6), ab2 = hakenAb(s, zeit, 0.7);
    const achse = dicht || schmal ? 0 : k.px(54), zeile = dicht ? 0 : k.px(26), ly = k.px(dicht ? 8 : 10);
    const unten = A.h * (dicht ? 0.2 : schmal ? 0.26 : 0.32) * ab2;   // unten: die Leitung, die es nicht gibt
    const fh = (A.h - unten - ly) / 2 - zeile, breit = A.b - achse;
    TREND9.kompakt = RUECK9.kompakt = dicht || schmal;
    TREND9.lauf = 20 + zeit * 1.6; RUECK9.lauf = 60 + zeit * 3; TREND9.t = RUECK9.t = t;
    k.kurs(setze(RA, A.x, A.y, breit, fh), K9T, TREND9);
    k.kurs(setze(RB, A.x, A.y + fh + zeile + ly, breit, fh), K9R, RUECK9);
    if (dicht) {
      // auf der niedrigen Tafel nur die Leitung: gestrichelt, sie bricht ab, und dort die Lampe
      if (unten > k.px(10)) {
        const yl = A.y + A.h - unten * 0.45;
        WEG9[0] = A.x + k.px(4); WEG9[1] = yl; WEG9[2] = A.x + A.b - k.px(4); WEG9[3] = yl;
        FLUSS9.bis = 0.64 * stueck(ab2, 0.2, 1);
        ctx.globalAlpha = ab2;
        k.fluss(WEG9, null, FLUSS9);
        k.lampe(WEG9[0] + (WEG9[2] - WEG9[0]) * FLUSS9.bis + k.px(10), yl, "stoer");
        ctx.globalAlpha = 1;
      }
      return;
    }
    wort(T("Bewegung, die weiterläuft", "movement that keeps running"), A.x, RA.y + RA.h + k.px(14), "name", "l", "m", Math.max(ab1, t), null, 1);
    wort(T("Ausschläge, die zurückkommen", "spikes that come back"), A.x, RB.y + RB.h + k.px(14), "name", "l", "m", Math.max(ab1, t), null, 1);
    if (unten > k.px(40)) {
      // links der Satz, rechts davon die Leitung zwischen zwei Standorten: gestrichelt, und sie endet vor dem Ziel
      const satz = schmal ? T("Arbitrage, Hochfrequenz: nicht bei uns", "arbitrage, high frequency: not here") : T("Arbitrage und Hochfrequenzhandel nicht: Leitungen und Standorte, die sich eine kleine Firma nicht kauft", "not arbitrage and high-frequency trading: lines and locations a small firm does not buy");
      const yo = A.y + A.h - unten + k.px(18), gr = k.px(11);
      const sb = schmal ? 0 : k.etikettMass(satz, "marginalie").b + k.px(40);
      const x0 = A.x + sb + k.px(4), x1 = A.x + A.b - k.px(6), yl = schmal ? yo + k.px(8) : yo + (unten - k.px(18)) * 0.42;
      ctx.globalAlpha = ab2; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5;
      ctx.strokeRect(x0, yl - gr / 2, gr, gr); ctx.strokeRect(x1 - gr, yl - gr / 2, gr, gr);
      WEG9[0] = x0 + gr; WEG9[1] = yl; WEG9[2] = x1 - gr; WEG9[3] = yl;
      FLUSS9.bis = 0.64 * stueck(ab2, 0.2, 1);
      k.fluss(WEG9, null, FLUSS9);
      k.lampe(WEG9[0] + (WEG9[2] - WEG9[0]) * FLUSS9.bis + k.px(10), yl, "stoer");
      ctx.globalAlpha = 1;
      wort(satz, A.x + k.px(4), schmal ? yl + k.px(18) : yo, "marginalie", "l", "o", ab2, null, 2);
    }
  }

  // Der Aufbau eines Bildes ist fertig, solange es noch hereinrueckt: Der Motor zaehlt ihn
  // ueber eine ganze Einheit Weg, der Schub dauert 0,6. Wer zwischen zwei Bildern anhaelt,
  // saehe sonst lange ein fast leeres Instrument mit seinem Zaehler darueber. So steht jedes
  // Bild in voller Tinte, bevor der Schub halb durch ist; die Zaehlzeilen (sie haengen an
  // t = 1) kommen mit den Kerzen und nicht vor ihnen. Ausgenommen ist die Ueberschrift (Bild 0):
  // sie baut sich ueber ihren ganzen Weg auf.
  const AUF = 0.36;
  const zeichner = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9].map((f, i) => i === 0 ? f : (t, zeit, A, s) => f(t >= 1 ? 1 : Math.min(1, t / AUF), zeit, A, s));
  return { laengen: [2.0, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75], zeichner, hoehe: [] };
};
