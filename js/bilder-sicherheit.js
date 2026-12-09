// ---------- Die Tafeln der Sicherheits-Seite (sicherheit.html / en/security.html) ----------
// Gezeichnet vom Motor js/bildlauf.js mit dessen Instrumentenkasten. Inhalt sind die sieben
// Sperren, die Spuren, die Daten und die Liste, die der Text der Seite unter "Was wir nicht
// vorweisen koennen" fuehrt.
// Prinzip statt Bauplan (README): jede Tafel zeigt, WAS gilt, nie, wie es gebaut ist -- keine
// Pfade, Formate, Fristen, Orte oder Kopfzahlen. Darum sind alle Skalen ohne Zahlen und alle
// Ablaeufe erfunden; echt ist nur die Regel, die sie zeigen.
//
// Jede Tafel ist ein Messgeraet in der Sprache der Sicherheitstechnik: Kontakte in Reihe,
// Schreiber mit laufendem Papier, Anschlag, Sperrfeld (schraffiert), Lampe. Drei Akte je Tafel,
// vom Scrollen gesetzt: Aufbau, Gang, Haken. Innerhalb eines Akts lebt das Bild nur von dem,
// was ankommt (ein Einstieg, ein Auftrag, ein neuer Eintrag) -- steht nichts an, steht das Bild.
// Rot ist immer der Haken (eckige Lampe), Gruen das Bewiesene (runde Lampe); Schrift ist Tinte.
//
// Die Tafeln:
//   00 sieben Kontakte in Reihe, darunter ihr Schreiber: erst wenn alle geschlossen sind,
//      kommt etwas durch; oeffnet einer, steht alles
//   01 Not-Aus: Einstiege und offene Trades auf einer Zeitachse; gezogen entsteht nichts Neues,
//      das Offene laeuft aus; ein Neustart aendert den Zustand nicht, auf geht es mit Quittung
//   02 Vorgabe: ein Mass mit Anschlag, darunter das Papier -- der Wunsch geht ueber den Anschlag
//      hinaus, der Wert nie
//   03 Unklar: die Anweisung wird Zeile fuer Zeile gelesen; ist eine nicht eindeutig, bleibt
//      der Schieber vor den Einstiegen zu
//   04 Echtes Geld: vier Nachbildungen sehen von aussen gleich aus; im Pruefband zeigt sich,
//      was sie sind, an der Schwelle endet jede. Eine Datei, die es behauptet, hat keinen Anschluss
//   05 Handgeschaefte: jede Stufe der Position kommt aus einem Auftrag der Maschine; der Weg
//      von Hand endet vor dem Feld
//   06 Wechsel: fuenf Schritte, jeder am Beweis des vorigen verriegelt; eine Unklarheit haelt an
//   07 Zwei Grenzen: die Stopp-Risiken von fuenf Konten aneinandergelegt gegen den Anschlag;
//      der Tag gegen eine Bremse, die am Stand bei Tagesbeginn haengt
//   08 Spuren: Eintraege, deren Kanten ineinandergreifen; wer eine Zeile aendert, aendert die
//      Kante, und die Pruefung kommt nicht mehr vorbei
//   09 Daten: drei Felder -- leere Faecher, Pruefsummen und ablaufende Anmeldungen, nichts
//   10 Ehrlich gesagt: fuenf leere Rahmen; der Geldweg endet an einem offenen Kontakt
window.JKHDBilder = window.JKHDBilder || {};
window.JKHDBilder.sicherheit = function (k) {
  const { ctx, F, T, clamp } = k;
  const px = k.px;
  const KREIS = Math.PI * 2;
  // Die stille Tafel (reduzierte Bewegung) zeigt die Kette geschlossen, nicht mitten in einer Stoerung
  const RUHE = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  // ---- Hilfen (alle Angaben, die sich je Bild aendern, stehen in festen Objekten: nichts wird je Bild neu angelegt) ----
  const setze = (r, x, y, b, h) => { r.x = x; r.y = y; r.b = b; r.h = h; return r; };
  const RA = { x: 0, y: 0, b: 0, h: 0 }, RB = { x: 0, y: 0, b: 0, h: 0 }, RC = { x: 0, y: 0, b: 0, h: 0 };
  const RH = { x: 0, y: 0, b: 0, h: 0 }, RS = { x: 0, y: 0, b: 0, h: 0 };
  const echt = (v) => v / px(1);          // Masse des Bildes in echte Bildpunkte (so will das Etikett seine Breite)
  const GITTER = { nx: 0, ny: 0, rahmen: false, a: 0.3 };
  // Haarlinien liegen auf der Ebene, die nicht leuchtet: Raster und Achsen sind Umgebung, nicht Messwert
  function waag(x0, x1, y, a) { if (!(x1 > x0)) return; GITTER.nx = 0; GITTER.ny = 2; GITTER.rahmen = false; GITTER.a = a; k.gitter(setze(RH, x0, y - 1, x1 - x0, 2), GITTER); }
  function senk(x, y0, y1, a) { if (!(y1 > y0)) return; GITTER.nx = 2; GITTER.ny = 0; GITTER.rahmen = false; GITTER.a = a; k.gitter(setze(RH, x - 1, y0, 2, y1 - y0), GITTER); }
  function kasten(x, y, b, h) { GITTER.nx = 0; GITTER.ny = 0; GITTER.rahmen = true; k.gitter(setze(RH, x, y, b, h), GITTER); }
  // Jede Tafel belegt ihre ganze Flaeche: dann rueckt der Motor nichts nach, und die Raender stimmen
  function flaeche(A) { GITTER.nx = 0; GITTER.ny = 0; GITTER.rahmen = false; k.gitter(A, GITTER); }
  const SCHR = { a: 0.2, abstand: 5 };
  function schraff(x, y, b, h, a) { if (!(b > 0.5) || !(h > 0.5) || !(a > 0.01)) return; SCHR.a = a; k.schraffur(setze(RS, x, y, b, h), SCHR); }
  const KEIN = [], STRICH = [4, 3];
  function punkt(x, y, r, hohl) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, KREIS);
    if (hohl) { ctx.fillStyle = F.grund; ctx.fill(); ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.1; ctx.stroke(); }
    else { ctx.fillStyle = F.tinte; ctx.fill(); }
  }
  // Etiketten: Deckkraft a gilt fuer sich (nicht mal der des Stifts); nach(x, y) gibt dem naechsten eine Hinweislinie
  const E = { art: "name", anker: "l", basis: "m", lampe: null, zu: null, a: 1, rang: 0, breite: 0 };
  const ZU = [0, 0];
  let zeig = false;
  function nach(x, y) { ZU[0] = x; ZU[1] = y; zeig = true; }
  function wort(s, x, y, art, anker, basis, a, lampe, rang, breite) {
    const mit = zeig;
    zeig = false;
    if (!(a > 0.01)) return;
    E.art = art; E.anker = anker; E.basis = basis; E.a = a; E.lampe = lampe || null; E.rang = rang || 0; E.breite = breite || 0; E.zu = mit ? ZU : null;
    const merk = ctx.globalAlpha;
    ctx.globalAlpha = 1;
    k.etikett(s, x, y, E);
    ctx.globalAlpha = merk;
  }
  // Der Schreiber: Neues kommt bei 86 % der Breite herein, links davon liegt, was war. Eine Spur
  // ist eine Liste [Zeit, Stufe, ...]; sie lernt nur, wenn sich der Zustand aendert.
  const SPUR = { von: 0, bis: 1, kopf: 0, stufen: 2, fenster: null, kopfPunkt: true };
  function zeitfenster(zeit, spanne) { SPUR.von = zeit - spanne * 0.86; SPUR.bis = SPUR.von + spanne; SPUR.kopf = zeit; }
  const xt = (R, tau) => R.x + ((tau - SPUR.von) / (SPUR.bis - SPUR.von)) * R.b;
  function lernt(P, zeit, z) {
    const n = P.length;
    if (P[n - 1] === z) return;
    // ein Zustand, der nur einen Wimpernschlag hielt (rasches Scrollen durch einen Akt), ist keiner: kein Zacken
    if (n >= 4 && zeit - P[n - 2] < 0.25 && P[n - 3] === z) { P.length = n - 2; return; }
    P.push(zeit, z);
    if (P.length > 30) P.splice(0, 2);
  }
  const WEICH = { omega: 12, zeta: 1 }, TRAEGE = { omega: 7, zeta: 1 }, AUS = { omega: 22, zeta: 1 };   // AUS: ein Etikett geht in etwa 160 ms
  // Streuung aus zwei ganzen Zahlen: dieselbe Kante, dieselbe Zeile auf jedem Geraet
  function streu(a, b) { let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }

  // ---- 00 Die Sicherheitskette: sieben Kontakte in Reihe und ihr Schreiber ----
  // Das Titelbild steht, solange die Seite oben ist: es lebt von der Uhr. Erst schliessen die
  // Kontakte der Reihe nach (im Schreiber eine Treppe), dann laufen Impulse durch. Wer scrollt,
  // sieht den Haken der ganzen Seite: ein Kontakt oeffnet, davor bleibt der Impuls stehen, die
  // achte Spur (alle zugleich) faellt -- nichts bewegt sich, bis er wieder schliesst.
  const NR = ["01", "02", "03", "04", "05", "06", "07"];
  const N0 = 7, TAKT0 = 1, WEG0 = 0.85;   // ein Impuls je Sekunde: auf der Summe ein dichter Strom von Punkten, der sichtbar abreisst
  const G0 = [], P0 = [[]];
  for (let i = 0; i < N0; i++) { G0.push({ zu: 0, lampe: "offen" }); P0.push([]); }
  const K0 = { puls: 0 };
  const FEN0 = [[-9, -9], [-9, -9], [-9, -9], [-9, -9]], WO0 = [-1, -1, -1, -1], FOLGE0 = [3, 5, 1, 4, 6, 2, 0];
  const Z0 = { zuletzt: Infinity, naechst: 0, nr: 0, von: -9, bis: -9, wo: -1 };
  // Wann die Kontakte schliessen, steht fest (auch die stille Tafel bei vier Sekunden zeigt so die
  // ganze Treppe); eine Stoerung traegt sich mit Anfang und Ende in ihre Spur und in die Summe ein.
  const zu0 = (i) => 0.5 + i * 0.5;
  function stoerung0(P, von, bis) { P.push(von, 0, bis, 1); if (P.length > 28) P.splice(4, 4); }
  function s0(t, zeit, A, s) {
    if (zeit < Z0.zuletzt) {
      for (let i = 0; i <= N0; i++) { P0[i].length = 0; P0[i].push(-99, 0, zu0(Math.min(i, N0 - 1)), 1); }
      for (let i = 0; i < 4; i++) { FEN0[i][0] = FEN0[i][1] = -9; WO0[i] = -1; }
      Z0.naechst = 0; Z0.nr = 0; Z0.von = Z0.bis = -9; Z0.wo = -1;
    }
    Z0.zuletzt = zeit;
    const scharf = !!s && s.akt >= 1 && !RUHE.matches;
    if (!scharf) Z0.naechst = zeit + 0.7;
    else if (zeit >= Z0.naechst && zeit >= Z0.bis && zeit > zu0(N0 - 1) + 0.8) {
      Z0.von = zeit; Z0.bis = zeit + 2.6; Z0.wo = FOLGE0[Z0.nr % N0];
      stoerung0(P0[Z0.wo], Z0.von, Z0.bis); stoerung0(P0[N0], Z0.von, Z0.bis);
      FEN0[Z0.nr % 4][0] = zeit; WO0[Z0.nr % 4] = Z0.wo;
      Z0.nr++; Z0.naechst = Z0.bis + 3.2;
    }
    const stoert = zeit >= Z0.von && zeit < Z0.bis;
    if (Z0.nr > 0 && zeit >= Z0.von) FEN0[(Z0.nr - 1) % 4][1] = Math.min(zeit, Z0.bis);
    let alle = 1;
    for (let i = 0; i < N0; i++) {
      const zu = zeit >= zu0(i) && !(stoert && Z0.wo === i) ? 1 : 0, g = G0[i];
      if (!zu) alle = 0;
      g.zu = k.feder(zu, WEICH);
      g.lampe = stoert && Z0.wo === i ? "stoer" : g.zu >= 0.999 ? "frei" : "offen";
    }
    K0.puls = ((zeit % TAKT0) / WEG0) * (N0 + 0.9);
    flaeche(A);
    const kompakt = k.kompakt;
    const links = kompakt ? 0 : px(30), rechts = kompakt ? 0 : px(22), xb = A.x + links, bb = A.b - links - rechts;
    const kh = kompakt ? Math.min(A.h, px(84)) : Math.max(px(74), A.h * 0.24);
    k.kette(setze(RA, xb, kompakt ? A.y + (A.h - kh) / 2 : A.y, bb, kh), G0, K0);
    if (kompakt) return;
    // der Schreiber: je Kontakt eine flache Spur in halber Tinte, darunter -- abgesetzt und
    // dreimal so hoch -- die Summe: sie ist, was die Seite sagt (oeffnet einer, steht alles)
    zeitfenster(zeit, A.b < px(480) ? 7 : 8);
    const y0 = A.y + kh + px(16), yu = A.y + A.h - px(18), fuge = px(18), zh = (yu - y0 - fuge) / (N0 + 3.4);
    SPUR.stufen = 2; SPUR.fenster = null; SPUR.kopfPunkt = true;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < N0; i++) {
      k.spur(setze(RB, xb, y0 + i * zh + zh * 0.25, bb, zh * 0.5), P0[i], SPUR);
      wort(NR[i], xb - px(10), RB.y + RB.h / 2, "skala", "r", "m", 1, null, -1);
    }
    ctx.globalAlpha = 1;
    const ys0 = y0 + N0 * zh + fuge;
    waag(xb, xb + bb, ys0 - fuge / 2, 0.3);
    SPUR.fenster = FEN0;
    const sp = k.spur(setze(RB, xb, ys0 + zh * 0.2, bb, zh * 3), P0[N0], SPUR);
    SPUR.fenster = null;
    // was durchkam: jeder Impuls, der alle sieben Kontakte geschlossen fand, ist ein Punkt ueber
    // der Summe; einer, der an einem offenen Kontakt stehen blieb, ein leerer Ring unten im Feld
    const y1 = sp.y(1) - px(9), yn0 = sp.y(0) - px(9);
    for (let j = Math.max(0, Math.ceil((SPUR.von - 1.3) / TAKT0)); ; j++) {
      const an = j * TAKT0 + WEG0 * (N0 / (N0 + 0.9));
      if (an > zeit) break;
      let durch = true, steht = false;
      for (let i = 0; i < N0 && durch; i++) {
        const ti = j * TAKT0 + (WEG0 * (i + 0.5)) / (N0 + 0.9);
        if (ti < zu0(i) + 0.7) durch = false;
        for (let f = 0; f < 4; f++) if (WO0[f] === i && ti >= FEN0[f][0] && ti < FEN0[f][1] + 0.6) { durch = false; steht = true; }
      }
      if (an > SPUR.von + 0.2 && (durch || steht)) punkt(xt(RB, an), durch ? y1 : yn0, px(3.2), !durch);
    }
    const xk = xt(RB, zeit);
    senk(xk, y0, yu, 0.3);
    waag(xb, xb + bb, yu + px(4), 0.3);
    for (let tt = Math.ceil(SPUR.von); tt < SPUR.bis; tt++) senk(xt(RB, tt), yu + px(4), yu + px(9), 0.45);
    wort("t", xb + bb + px(6), yu + px(5), "skala", "l", "m", 1, null, -2);
    k.lampe(xb + bb + px(10), RB.y + RB.h / 2, stoert ? "stoer" : alle ? "frei" : "offen");
  }

  // ---- 01 Not-Aus: die Tuer, nicht das Fenster ----
  // Eine Zeitachse, drei Lagen: Einstiege (jede Marke beginnt einen Trade), die offenen Trades
  // als Balken, darunter der Zustand des Schalters. Gezogen kommen die Einstiege noch an, aber
  // hohl (sie entstehen nicht), das Feld ist gesperrt; die offenen Balken laufen zu Ende. Der
  // Neustart ist ein Strich durch alle Lagen, an dem die Zustandsspur nicht zuckt. Auf geht es
  // nur mit der Quittung: eine gruene Lampe an der Kante.
  const NA = T("Not-Aus", "kill switch"), NA_GEZOGEN = NA + T(": gezogen", ": pulled");
  const G1 = [{ zu: 1, lampe: null }], K1 = { nummern: false };
  const PS1 = [], FEN1 = [[-9, -9], [-9, -9], [-9, -9], [-9, -9]];
  const ET1 = new Float64Array(48), ED1 = new Float32Array(48), EZ1 = new Int8Array(48), FREI1 = new Float64Array(5);
  const NS1 = new Float64Array(4), QT1 = new Float64Array(4);
  const ABST1 = [1.1, 1.9, 0.8, 1.5, 2.3, 1.0, 1.7, 0.9, 2.0, 1.3, 1.6, 0.7, 2.2, 1.2, 1.8, 1.4];
  const DAUER1 = [3.4, 6.2, 2.6, 4.8, 7.4, 3.0, 5.2, 2.4, 6.6, 3.8, 4.4, 2.9, 5.8, 3.2, 7.0, 4.0];
  const Z1 = { zuletzt: Infinity, zustand: 0, reg: 0, naechst: 0, nr: 0, takt: 0, fn: 0, nn: 0, qn: 0, neustart: -99, wartet: -1 };
  function einstieg1(tau) {
    const d = DAUER1[Z1.takt % 16];
    let zeile = -1;
    if (!Z1.zustand) {
      for (let r = 0; r < 5 && zeile < 0; r++) if (FREI1[r] <= tau) zeile = r;
      if (zeile < 0) return;                // alle Zeilen belegt: dieser faellt aus
      FREI1[zeile] = tau + d + 0.5;
    }
    const i = Z1.nr++ % 48;
    ET1[i] = tau; ED1[i] = d; EZ1[i] = zeile;
  }
  function ankunft1(zeit) { while (Z1.naechst <= zeit) { einstieg1(Z1.naechst); Z1.naechst += ABST1[Z1.takt++ % 16]; } }
  function keil(x, y, r) { ctx.fillStyle = F.tinte; ctx.beginPath(); ctx.moveTo(x - r, y - r * 1.5); ctx.lineTo(x + r, y - r * 1.5); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); }
  function s1(t, zeit, A, s) {
    // vier Stellen im Scrollweg: frei -- gezogen -- gezogen, mit Neustart -- quittiert
    const reg = !s || s.akt < 1 ? 0 : s.akt === 1 ? 1 : s.u < 0.45 ? 2 : 3;
    if (zeit < Z1.zuletzt) {
      PS1.length = 0; PS1.push(-99, 0);
      for (let i = 0; i < 4; i++) { FEN1[i][0] = FEN1[i][1] = -9; NS1[i] = QT1[i] = -99; }
      FREI1.fill(-99); EZ1.fill(-3); ET1.fill(-99);
      Z1.zustand = 0; Z1.reg = 0; Z1.nr = 0; Z1.takt = 0; Z1.fn = 0; Z1.nn = 0; Z1.qn = 0; Z1.neustart = -99; Z1.wartet = -1;
      Z1.naechst = zeit - 18;
      // Wer mitten im Gang ankommt (Sprung, Neuladen), sieht schon, was bis hierher geschah: der
      // Schalter ist seit ein paar Sekunden gezogen, die Einstiege darin kamen hohl an
      if (reg >= 1) {
        const zp = zeit - (reg === 3 ? 9 : 4.5);
        ankunft1(zp - 0.01);
        Z1.zustand = 1; PS1.push(zp, 1); FEN1[0][0] = zp; FEN1[0][1] = zeit;
        if (reg >= 2) { const tn = zeit - (reg === 3 ? 6 : 1.8); ankunft1(tn); NS1[Z1.nn++ % 4] = tn; Z1.neustart = tn; }
        if (reg === 3) { const tq = zeit - 2.5; ankunft1(tq - 0.01); Z1.zustand = 0; PS1.push(tq, 0); FEN1[0][1] = tq; Z1.fn = 1; QT1[Z1.qn++ % 4] = tq; }
        Z1.reg = reg;
      }
      ankunft1(zeit - 0.01);                // was vor dem ersten Blick war: gewoehnlicher Betrieb
    }
    Z1.zuletzt = zeit;
    const soll = reg === 1 || reg === 2 ? 1 : 0;
    if (soll !== Z1.zustand) {
      Z1.zustand = soll;
      lernt(PS1, zeit, soll);
      if (soll) FEN1[Z1.fn % 4][0] = zeit;
      else { FEN1[Z1.fn % 4][1] = zeit; Z1.fn++; QT1[Z1.qn++ % 4] = zeit; }
    }
    if (Z1.zustand) FEN1[Z1.fn % 4][1] = zeit;
    // der Neustart zaehlt nur, wenn der Schalter dann noch gezogen ist (sonst gaebe es nichts zu ueberstehen)
    if (reg === 2 && Z1.wartet < 0 && (Z1.reg !== 2 || zeit - Z1.neustart > 7)) Z1.wartet = zeit + (Z1.reg !== 2 ? 0.6 : 0);
    if (Z1.wartet >= 0 && zeit >= Z1.wartet) { if (Z1.zustand) { Z1.neustart = Z1.wartet; NS1[Z1.nn++ % 4] = Z1.wartet; } Z1.wartet = -1; }
    Z1.reg = reg;
    ankunft1(zeit);
    const zu = k.feder(Z1.zustand ? 0 : 1, WEICH);
    const a = clamp(t * 1.6, 0, 1);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(480);
    // der Schalter: ein Kontakt wie in der Kette; offen heisst gezogen
    G1[0].zu = zu;
    const sb = px(kompakt ? 60 : 92), sh = px(kompakt ? 26 : 36);
    k.kette(setze(RA, A.x, A.y, sb, sh), G1, K1);
    if (!kompakt) kasten(A.x, A.y, sb, sh);     // der Schalter sitzt in seinem Gehaeuse
    wort(Z1.zustand ? NA_GEZOGEN : NA, A.x + sb + px(12), A.y + sh / 2, "name", "l", "m", a, Z1.zustand ? "stoer" : "frei", 6);
    zeitfenster(zeit, schmal ? 11 : 17);
    const lx = A.x, lb = A.b, kopfzeile = kompakt ? 0 : px(20);
    const oben = A.y + sh + px(kompakt ? 6 : 12), unten = A.y + A.h - (kompakt ? 0 : px(46));
    const rest = unten - oben - 2 * kopfzeile - px(kompakt ? 6 : 24);
    // auf der niedrigen Tafel nur zwei Lagen: die Einstiege und der Zustand (die Balken waeren ein Knaeuel)
    const he = rest * (kompakt ? 0.42 : 0.17), hg = kompakt ? 0 : rest * 0.6, hz = rest * (kompakt ? 0.46 : 0.23);
    const ye = oben + kopfzeile, yg = ye + he + px(kompakt ? 6 : 10) + kopfzeile, yz = yg + hg + px(kompakt ? 0 : 14);
    setze(RB, lx, ye, lb, he);
    const xk = xt(RB, zeit), ym = ye + he / 2;
    for (let f = 0; f < 4; f++) { const x0 = Math.max(lx, xt(RB, FEN1[f][0])), x1 = Math.min(xk, xt(RB, FEN1[f][1])); schraff(x0, ye, x1 - x0, he, 0.32); }
    waag(lx, xk, ym, 0.3);
    if (!kompakt) for (let r = 0; r < 5; r++) waag(lx, xk, yg + ((r + 0.5) * hg) / 5, 0.1);
    for (let i = 0; i < 48; i++) {
      const z = EZ1[i], tau = ET1[i];
      if (z < -1 || tau > zeit) continue;
      const x = xt(RB, tau);
      if (z >= 0 && !kompakt) {
        const x1 = Math.min(xk, xt(RB, tau + ED1[i])), x0 = Math.max(lx, x), yr = yg + ((z + 0.5) * hg) / 5;
        if (x1 > x0) {
          if (x >= lx) senk(x, ym + px(4), yr, 0.16);
          ctx.fillStyle = F.tinte;
          ctx.fillRect(x0, yr - px(2), x1 - x0, px(4));
          if (tau + ED1[i] > zeit) punkt(xk, yr, px(3), false);
          else ctx.fillRect(x1 - px(0.75), yr - px(5), px(1.5), px(10));
        }
      }
      if (x >= lx + px(3)) punkt(x, ym, px(z < 0 ? 3.2 : 2.8), z < 0);
    }
    SPUR.stufen = 2; SPUR.fenster = null; SPUR.kopfPunkt = true;
    const sp = k.spur(setze(RC, lx, yz, lb, hz), PS1, SPUR);
    if (!kompakt) {
      let ns = -99, qt = -99;
      for (let i = 0; i < 4; i++) {
        const tn = NS1[i], tq = QT1[i];
        if (tn <= zeit && tn > SPUR.von + 0.4) { const x = xt(RB, tn); senk(x, ye - px(2), yz + hz + px(7), 0.62); keil(x, ye - px(2), px(4)); if (tn > ns) ns = tn; }
        if (tq > SPUR.von + 0.4) { const x = xt(RB, tq); k.lampe(x, sp.y(1) - px(9), "frei"); senk(x, sp.y(0) + px(3), yz + hz + px(7), 0.4); if (tq > qt) qt = tq; }
      }
      // die beiden Saetze stehen unter ihrer Marke und wandern mit dem Papier
      const yu = yz + hz + px(10);
      if (ns > -90) wort(T("Neustart: der Zustand bleibt", "restart: the state survives"), xt(RB, ns) + px(5), yu, "anmerkung", "r", "o", a, null, 4);
      if (qt > -90) wort(T("quittiert, mit Notiz", "acknowledged, with a note"), xt(RB, qt) + px(5), yu, "anmerkung", "r", "o", a, "frei", 5);
      wort(T("neue Einstiege", "new entries"), lx, ye - px(11), "name", "l", "m", a, null, 3);
      wort(T("offene Trades laufen aus", "open trades run out"), lx, yg - px(11), "name", "l", "m", a, null, 3);
    }
    senk(xk, ye, yz + hz, 0.3);
  }

  // ---- 02 Vorgabe: ein Mass mit Anschlag, darunter laeuft das Papier ----
  // Oben das Mass: der volle Zeiger ist der Wert, der hohle der Wunsch. Darunter schreibt das
  // Papier beide mit (es laeuft nach unten): gestrichelt der Wunsch, voll der Wert. Nach links
  // folgt der Wert jedem Eingriff; nach rechts endet er am Anschlag, auch wenn der Wunsch ins
  // gesperrte Feld laeuft -- jeder Versuch laesst eine rote Lampe auf der Grenze zurueck.
  const V2 = 0.62;
  const MASS2 = { lo: 0, hi: 1, anschlag: V2, ziel: 10 };
  const HT2 = new Float64Array(512), HW2 = new Float32Array(512), HE2 = new Float32Array(512), LT2 = new Float64Array(6);
  const VORS2 = [0.3, 0.5, 0.16, 0.4], UEBER2 = [0.2, 0.29, 0.14];   // im Gang ueber gut ein Drittel des Masses verteilt
  const Z2 = { zuletzt: Infinity, n: 0, ln: 0, drueber: false };
  function s2(t, zeit, A, s) {
    if (zeit < Z2.zuletzt) { Z2.n = 0; Z2.ln = 0; Z2.drueber = false; LT2.fill(-99); }
    Z2.zuletzt = zeit;
    const akt = s ? s.akt : 2, seit = s ? s.seit : zeit, zurueck = akt === 1 && s.u >= 0.62;
    let ziel = V2;
    if (akt === 1 && !zurueck) ziel = VORS2[Math.floor(seit / 2.7) % 4];
    else if (akt === 2 && seit % 3.6 < 1.7) ziel = V2 + UEBER2[Math.floor(seit / 3.6) % 3];
    const w = k.feder(ziel, TRAEGE), e = Math.min(V2, w);
    if (w > V2 + 0.012 && !Z2.drueber) { Z2.drueber = true; LT2[Z2.ln++ % 6] = zeit; } else if (w < V2 + 0.004) Z2.drueber = false;
    if (Z2.n === 0 || zeit - HT2[(Z2.n - 1) % 512] > 0.03) { const i = Z2.n % 512; HT2[i] = zeit; HW2[i] = w; HE2[i] = e; Z2.n++; }
    const a = clamp(t * 1.6, 0, 1), g1 = k.ab(s, 1), g2 = k.ab(s, 2);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(480);
    const rand = px(schmal ? 2 : 14), gx = A.x + rand, gb = A.b - 2 * rand, gh = px(34);
    const gy = kompakt ? A.y + (A.h - gh) / 2 : A.y + px(22);
    const m = k.mass(setze(RA, gx, gy, gb, gh), e, MASS2);
    const xv = m.x(V2), xe = m.x(1);
    if (w > V2 + 0.004) {
      const x = m.x(w), y = m.y - px(9);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - px(5), y - px(8)); ctx.lineTo(x + px(5), y - px(8)); ctx.closePath();
      ctx.fillStyle = F.grund; ctx.fill(); ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.1; ctx.stroke();
    }
    wort(T("Vorgabe", "the setting"), xv, gy - px(3), "name", "m", "u", a, null, 6);
    if (kompakt) {
      if (g2 > 0.01) wort(T("zurückgeholt", "pulled back"), gx, gy + gh + px(4), "name", "l", "o", g2, "stoer", 5);
      return;
    }
    const unten = px(schmal ? 66 : 70), ys = gy + gh + px(8), ye = A.y + A.h - unten, sh = ye - ys, spanne = 9;
    schraff(xv, ys, xe - xv, sh, 0.17);
    senk(xv, ys, ye, 0.75); senk(gx, ys, ye, 0.2); senk(xe, ys, ye, 0.2);
    waag(gx, xe, ye, 0.3);
    // das Papier: eine Linie je Sekunde, die mit ihm nach unten laeuft
    for (let tt = Math.floor(zeit); tt > zeit - spanne; tt--) { const y = ys + ((zeit - tt) / spanne) * sh; waag(gx, xe, y, 0.07); waag(gx, gx + px(6), y, 0.45); }
    for (let lauf = 0; lauf < 2; lauf++) {
      const H = lauf ? HE2 : HW2;
      let xl = m.x(lauf ? e : w) - (lauf || w > e + 0.002 ? 0 : px(3)), yl = ys;
      ctx.beginPath(); ctx.moveTo(xl, ys);
      for (let j = Z2.n - 1; j >= 0 && j > Z2.n - 512; j--) {
        const i = j % 512, y = ys + ((zeit - HT2[i]) / spanne) * sh;
        if (y > ye) break;
        // wo Wunsch und Wert gleich sind, laeuft der Wunsch knapp links daneben (sonst verschwaende er)
        xl = m.x(H[i]) - (lauf || HW2[i] > HE2[i] + 0.002 ? 0 : px(3)); yl = y;
        ctx.lineTo(xl, y);
      }
      if (yl < ye) ctx.lineTo(xl, ye);      // was davor war: der Wert stand
      ctx.lineJoin = "round"; ctx.lineCap = "butt";
      if (lauf) { ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.stroke(); }
      else { ctx.setLineDash(STRICH); ctx.strokeStyle = F.rand2; ctx.lineWidth = 1.1; ctx.stroke(); ctx.setLineDash(KEIN); }
    }
    for (let i = 0; i < 6; i++) { const y = ys + ((zeit - LT2[i]) / spanne) * sh; if (y >= ys && y < ye - px(5)) k.lampe(xv, y, "stoer"); }
    wort(T("← vorsichtiger", "← more careful"), gx, ye + px(7), "skala", "l", "o", a, null, 2);
    wort(T("mutiger → geht nicht", "bolder → not possible"), xe, ye + px(7), "skala", "r", "o", a, null, 2);
    const yu = A.y + A.h + px(2);
    if (g2 > 0.01) wort(T("still auf die Vorgabe zurückgeholt — kein Eingriff", "quietly pulled back to the setting — not an intervention"), gx, yu, "marginalie", "l", "u", g2, "stoer", 5);
    else if (zurueck) wort(T("der Weg zurück: bis zur Vorgabe, nicht darüber hinaus", "the way back: to the setting, not past it"), gx, yu, "anmerkung", "l", "u", g1, null, 4, schmal ? 0 : echt(gb));
    else if (akt === 1) wort(T("Eingriff: vorsichtiger", "intervention: more careful"), gx, yu - px(6), "name", "l", "u", g1, "frei", 4);
  }

  // ---- 03 Unklar: gelesen wird Zeile fuer Zeile, und im Zweifel bleibt zu ----
  // Links die Anweisung als Blatt gesetzter Woerter. Ein Lineal liest Zeile fuer Zeile; was
  // gelesen ist, steht in voller Tinte mit gruener Lampe. Eine Zeile, die sich nicht eindeutig
  // lesen laesst, steht im Doppeldruck (zwei Lesarten): dort endet das Lesen. Rechts laufen die
  // Einstiege auf einen Schieber zu, der von Haus aus zu ist; er geht erst auf, wenn das ganze
  // Blatt gelesen ist. Jede neue Anweisung beginnt wieder mit geschlossenem Schieber.
  const TOK3 = [], DEF3 = [3, 1, 4, 2, 5, 3];
  for (let v = 0; v < 6; v++) {
    const zeilen = [];
    for (let r = 0; r < 7; r++) {
      const w = [], ende = r === 6 ? 0.5 : 0.96;
      let x = 0, q = 0;
      while (x < ende - 0.1) { const b = Math.min(ende - x, 0.1 + streu(v * 7 + r, q++) * 0.22); w.push(x, b); x += b + 0.045; }
      zeilen.push(w);
    }
    TOK3.push(zeilen);
  }
  const Z3 = { lesbar: false };
  const WEG3 = [0, 0, 0, 0], OBEN3 = [0, 0, 0, 0], UNTEN3 = [0, 0, 0, 0], M3 = new Float32Array(3), M3B = new Float32Array(3);
  const FL3S = { gestrichelt: true, fein: true }, FL3O = { hohl: true, fein: true }, FL3U = { gestrichelt: true, fein: true, a: 0.45 };
  function s3(t, zeit, A, s) {
    const akt = s ? s.akt : 2, seit = s ? s.seit : zeit, P = 7.4;
    const kompakt = k.kompakt, schmal = A.b < px(480), nz = kompakt ? 5 : 7;
    const lauf = akt === 0 ? 0 : seit % P, nr = akt === 0 ? 0 : (Math.floor(seit / P) + akt * 3) % 6;
    const kaputt = akt === 2 ? Math.min(nz - 2, DEF3[nr]) : -1, grenze = kaputt >= 0 ? kaputt : nz;
    const gelesen = akt === 0 ? 0 : clamp(Math.floor((lauf - 0.9) / 0.36), 0, grenze);
    const fertig = akt >= 1 && lauf > 0.9 + 0.36 * (kaputt >= 0 ? kaputt + 1 : nz) + 0.15, lesbar = fertig && kaputt < 0;
    const auf = k.feder(lesbar ? 1 : 0, WEICH);
    const zc = k.feder(akt === 0 || lauf < 0.9 ? -0.9 : Math.min(gelesen, kaputt >= 0 ? kaputt : nz - 1), WEICH);
    // das Urteil kommt sofort und geht weich; es behaelt dabei seinen Wortlaut
    const uf = k.feder(fertig ? 1 : 0, AUS), urteil = fertig ? 1 : clamp(uf, 0, 1);
    if (fertig) Z3.lesbar = lesbar;
    const a = clamp(t * 1.6, 0, 1), g2 = k.ab(s, 2);
    ctx.globalAlpha = a;
    flaeche(A);
    const kopf = kompakt ? 0 : px(24), fuss = kompakt ? px(20) : px(schmal ? 52 : 56);
    const bx = A.x + (schmal ? 0 : A.b * 0.03), by = A.y + kopf, bb = A.b * (schmal ? 0.52 : 0.44), bh = A.h - kopf - fuss;
    // das Blatt: eine Haarlinie mit umgeknickter Ecke
    const ecke = px(kompakt ? 9 : 15);
    ctx.strokeStyle = F.rand2; ctx.lineWidth = 1; ctx.lineJoin = "miter"; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(bx + bb - ecke, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bb, by + bh); ctx.lineTo(bx + bb, by + ecke); ctx.lineTo(bx + bb - ecke, by + ecke); ctx.lineTo(bx + bb - ecke, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + bb - ecke, by); ctx.lineTo(bx + bb, by + ecke); ctx.stroke();
    const tb = bb - px(44), tx = bx + px(14), V = TOK3[nr];
    const aus = akt === 0 ? 1 : clamp((P - lauf) / 0.35, 0, 1);   // die alte Anweisung geht, bevor die neue kommt
    for (let r = 0; r < nz; r++) {
      const y = by + (bh * (r + 0.8)) / (nz + 0.6), W = V[r];
      const da = (akt === 0 ? clamp(t * nz - r, 0, 1) : clamp((lauf / 0.7) * nz - r, 0, 1)) * aus;
      if (da <= 0) continue;
      const gel = r < gelesen, kap = r === kaputt && lauf > 0.9 + 0.36 * kaputt;
      ctx.fillStyle = F.tinte;
      for (let j = 0; j < W.length; j += 2) {
        const x = tx + W[j] * tb, b = W[j + 1] * tb;
        // nicht eindeutig: zwei Drucke, knapp nebeneinander
        if (kap) { ctx.globalAlpha = a * 0.6; ctx.fillRect(x - px(2), y - px(5), b, px(3.5)); ctx.fillRect(x + px(3), y + px(1), b, px(3.5)); }
        else { ctx.globalAlpha = a * da * (gel ? 1 : 0.38); ctx.fillRect(x, y - px(2), b, px(4)); }
      }
      ctx.globalAlpha = a * da;
      if (akt >= 1 && lauf > 0.9) k.lampe(bx + bb - px(15), y, kap ? "stoer" : gel ? "frei" : "offen");
    }
    ctx.globalAlpha = a;
    if (akt >= 1) {
      const yc = by + (bh * (zc + 0.8)) / (nz + 0.6) + px(8);
      if (yc > by + px(3)) { ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - px(6), yc); ctx.lineTo(bx + bb + px(6), yc); ctx.stroke(); }
    }
    // der Kanal der Einstiege und sein Schieber
    const xc = A.x + A.b * (schmal ? 0.83 : 0.78), cw = px(schmal ? 10 : 13), yc0 = by, yc1 = by + bh, ysh = by + bh * 0.5;
    senk(xc - cw, yc0, yc1, 0.3); senk(xc + cw, yc0, yc1, 0.3);
    schraff(xc - cw, ysh, 2 * cw, yc1 - ysh, 0.32 * (1 - auf));
    const hub = (2 * cw + px(4)) * auf, sl = xc - cw - px(3) - hub, sr = xc + cw + px(3) - hub;
    WEG3[0] = bx + bb; WEG3[1] = ysh; WEG3[2] = sl; WEG3[3] = ysh;
    FL3S.gestrichelt = !lesbar;
    k.fluss(WEG3, null, FL3S);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 2; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(sl, ysh); ctx.lineTo(sr, ysh); ctx.stroke();
    OBEN3[0] = xc; OBEN3[1] = yc0; OBEN3[2] = xc; OBEN3[3] = ysh - px(7);
    UNTEN3[0] = xc; UNTEN3[1] = ysh + px(7); UNTEN3[2] = xc; UNTEN3[3] = yc1;
    for (let i = 0; i < 3; i++) { M3[i] = (zeit * 0.2 + i / 3) % 1; M3B[i] = auf > 0.6 ? M3[i] : -1; }
    k.fluss(OBEN3, M3, FL3O);
    FL3U.gestrichelt = auf < 0.6; FL3U.a = auf < 0.6 ? 0.45 : 1;
    k.fluss(UNTEN3, M3B, FL3U);
    const offen = auf > 0.5;
    if (!kompakt) {
      wort(T("Anweisung des Betreibers", "the operator's instruction"), bx, A.y + px(8), "name", "l", "m", a, null, 4);
      wort(T("Einstiege", "entries"), xc, A.y + px(8), "name", "m", "m", a, null, 4);
      if (urteil > 0.01) wort(Z3.lesbar ? T("lesbar", "readable") : T("nicht eindeutig lesbar", "not unambiguously readable"), bx, by + bh + px(14), "name", "l", "m", a * urteil, Z3.lesbar ? "frei" : "stoer", 5);
      if (g2 > 0.01) wort(T("nicht wissen heißt nicht handeln", "not knowing means not acting"), A.x + A.b, A.y + A.h + px(2), "marginalie", "r", "u", g2, null, 3);
    }
    wort(offen ? T("offen", "open") : T("geschlossen", "closed"), xc, by + bh + px(14), "name", "m", "m", a, offen ? "frei" : "stoer", 6);
  }

  // ---- 04 Echtes Geld: nachgesehen, nicht behauptet ----
  // Vier Nachbildungen laufen auf die Schwelle zu und sehen von aussen gleich aus. Im Pruefband
  // zeigt sich, was in ihnen ist (leer, Muster, Vorlage, Band); an der Schwelle wird jede
  // durchgestrichen und geht nicht hinueber. Darunter die Datei, die es behaupten wollte: ihr
  // Weg ist gestrichelt und endet vor der Schwelle -- es gibt den Anschluss nicht.
  const KAND4 = [T("Attrappe", "stand-in"), T("Testbaustein", "test double"), T("Kopiervorlage", "copy template"), T("abgespielte Aufzeichnung", "replayed recording")];
  const Z4 = { b: -1, namen: 0 }, AN4 = new Uint8Array(4);   // AN4: diese Bahn wurde im Gang schon abgewiesen
  const WEG4 = [0, 0, 0, 0], MK4 = new Float32Array(1), FL4 = { gestrichelt: true, fein: true, hohl: true, a: 0.6 };
  const BAND4 = [0.1, 0.22, 0.36, 0.52, 0.66, 0.8], BREITE4 = [0.06, 0.08, 0.1, 0.05, 0.09, 0.07];
  function block4(i, x, y, b, h, b0, b1) {
    const al = ctx.globalAlpha, l1 = Math.min(x + b, b0), r0 = Math.max(x, b1);
    ctx.fillStyle = F.tinte;
    ctx.globalAlpha = al * 0.24;
    if (l1 > x) ctx.fillRect(x, y, l1 - x, h);
    if (x + b > r0) ctx.fillRect(r0, y, x + b - r0, h);
    ctx.globalAlpha = al;
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, b, h);
    const c0 = Math.max(x, b0), c1 = Math.min(x + b, b1);
    if (c1 - c0 < 1) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(c0, y, c1 - c0, h); ctx.clip();
    if (i === 0) { ctx.setLineDash(STRICH); ctx.lineWidth = 1; ctx.strokeRect(x + px(4), y + px(4), b - px(8), h - px(8)); ctx.setLineDash(KEIN); }
    else if (i === 1) { for (let q = 0; q < 8; q++) punkt(x + b * (0.14 + 0.24 * (q % 4)), y + h * (q < 4 ? 0.32 : 0.68), px(1.5), false); }
    else if (i === 2) schraff(x, y, b, h, 0.8);
    else { ctx.fillStyle = F.tinte; for (let q = 0; q < 6; q++) ctx.fillRect(x + b * BAND4[q], y + px(3), b * BREITE4[q], h - px(6)); }
    ctx.restore();
  }
  function blatt(x, y, b, h) {   // eine Datei: ein Blatt mit umgeknickter Ecke
    const c = b * 0.34, o = y - h / 2;
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineJoin = "miter";
    ctx.beginPath(); ctx.moveTo(x + b - c, o); ctx.lineTo(x, o); ctx.lineTo(x, o + h); ctx.lineTo(x + b, o + h); ctx.lineTo(x + b, o + c); ctx.lineTo(x + b - c, o); ctx.lineTo(x + b - c, o + c); ctx.lineTo(x + b, o + c); ctx.stroke();
    for (let j = 0; j < 3; j++) waag(x + b * 0.2, x + b * (j === 2 ? 0.55 : 0.8), o + h * (0.5 + j * 0.16), 0.5);
  }
  function s4(t, zeit, A, s) {
    const a = clamp(t * 1.6, 0, 1), g2 = k.ab(s, 2);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(520), akt = s ? s.akt : 2;   // (unter 520 Punkten reicht der Platz nicht fuer die Namen neben den Bahnen)
    // Im Aufbau sind die Lampen leere Ringe. Im Gang wird jede rot, sobald ihre Nachbildung an der
    // Schwelle durchgestrichen wird, und bleibt es; im Haken sind alle vier rot.
    if (akt === 0) AN4.fill(0); else if (akt === 2) AN4.fill(1);
    if (Z4.b !== A.b) { Z4.b = A.b; Z4.namen = 0; for (let i = 0; i < 4; i++) Z4.namen = Math.max(Z4.namen, k.etikettMass(KAND4[i], "name").b); }
    const links = kompakt || schmal ? 0 : Z4.namen + px(18), kopf = kompakt ? 0 : px(24);
    const unten = kompakt ? 0 : px(schmal ? 96 : 110);
    const x0 = A.x + links, xg = A.x + A.b - px(kompakt ? 20 : schmal ? 30 : 64);
    const bandB = px(schmal ? 64 : 112), b1 = xg - px(schmal ? 10 : 16), b0 = b1 - bandB;
    const yo = A.y + kopf, hges = A.h - kopf - unten, zh = hges / 4;
    const bw = px(schmal ? 28 : 44), bhh = px(schmal ? 15 : 22), wegL = xg - px(4) - bw - x0;
    ctx.fillStyle = F.tinte; ctx.globalAlpha = a * 0.045; ctx.fillRect(b0, yo, bandB, hges); ctx.globalAlpha = a;
    kasten(b0, yo, bandB, hges);
    for (let i = 0; i < 4; i++) {
      const y = yo + (i + 0.5) * zh + (schmal && !kompakt ? zh * 0.16 : 0), ya = y - bhh / 2;
      waag(x0, xg, ya + bhh + px(3), 0.16);
      for (let q = 0; q < 2; q++) {
        const u = (zeit / 5.6 + i * 0.27 + q * 0.5) % 1, an = u > 0.86;
        const x = x0 + Math.min(u / 0.86, 1) * wegL, weg = an ? (u - 0.86) / 0.14 : 0;
        ctx.globalAlpha = a * clamp(u / 0.05, 0, 1) * (1 - weg * weg);
        block4(i, x, ya, bw, bhh, b0, b1);
        if (an) {
          if (akt >= 1 && weg > 0.15) AN4[i] = 1;
          ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineCap = "butt";
          ctx.beginPath(); ctx.moveTo(x + px(6), ya + px(4)); ctx.lineTo(x + bw - px(6), ya + bhh - px(4)); ctx.moveTo(x + bw - px(6), ya + px(4)); ctx.lineTo(x + px(6), ya + bhh - px(4)); ctx.stroke();
        }
      }
      ctx.globalAlpha = a;
      k.lampe(xg + px(kompakt ? 10 : 14), y, AN4[i] ? "stoer" : "offen");
      if (!kompakt) wort(KAND4[i], schmal ? x0 : x0 - px(16), schmal ? ya - px(11) : y, "name", schmal ? "l" : "r", "m", a, null, 3);
    }
    // die Schwelle
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 2; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(xg, yo - px(4)); ctx.lineTo(xg, yo + hges + px(4)); ctx.stroke();
    if (kompakt) return;
    wort(T("nachgesehen", "checked"), b1, A.y + px(8), "name", "r", "m", a, null, 5);
    const yf = yo + hges + px(18);
    wort(T("abgewiesen", "refused"), A.x + A.b, yf, "name", "r", "m", a, akt === 0 ? "offen" : "stoer", 6);
    wort(T("echtes Geld?", "real money?"), A.x + A.b - px(schmal ? 112 : 132), yf, "name", "r", "m", a, null, 5);
    // die Datei und ihr Weg, der nicht ankommt
    // die Datei: ihr Weg ist gestrichelt (es gibt ihn nicht); im Haken reicht er bis an die
    // Schwelle, wo der Blick schon ist, und endet dort an einer Kappe -- mit roter Lampe
    const yd = yo + hges + px(schmal ? 46 : 50), xd = x0, xz = (b0 - px(schmal ? 4 : 22)) + (xg - px(4) - (b0 - px(schmal ? 4 : 22))) * g2;
    blatt(xd, yd, px(15), px(19));
    WEG4[0] = xd + px(22); WEG4[1] = yd; WEG4[2] = xz; WEG4[3] = yd;
    const lauf = akt === 2 ? (s.seit % 4.4) / 2.6 : -1;
    MK4[0] = lauf >= 0 ? Math.min(1, lauf) : -1;
    k.fluss(WEG4, MK4, FL4);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(xz, yd - px(6)); ctx.lineTo(xz, yd + px(6)); ctx.stroke();
    if (lauf >= 1) k.lampe(xg + px(14), yd, "stoer");
    if (g2 > 0.01) wort(T("keine Datei, die es behaupten könnte", "no file that could claim it"), xd, A.y + A.h + px(2), "marginalie", "l", "u", g2, lauf >= 1 ? "stoer" : "offen", 4);
  }

  // ---- 05 Handgeschaefte: es gibt den Weg nicht ----
  // Rechts das Feld der Konten, darin die Position als Stufenlinie. Jeder Auftrag der Maschine,
  // der am Feld ankommt, ist eine Stufe -- jede Stufe hat ihren Auftrag, darum ist das Feld
  // pruefbar. Der zweite Weg ist gestrichelt (es gibt ihn nicht) und endet mit einer Kappe vor
  // dem Feld: ein Versuch von Hand kommt bis dorthin, und in der Linie aendert sich nichts.
  const LV5 = [3, 4, 3, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 3, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2];
  const PP5 = [], MW5 = [0, 0, 0, 0], MM5 = new Float32Array(4), HW5 = [0, 0, 0, 0, 0, 0], HM5 = new Float32Array(1);
  for (let i = 0; i < 28; i++) PP5.push(0);
  const FL5 = { fein: false }, FL5H = { gestrichelt: true, fein: true, hohl: true, a: 0.7 };
  function s5(t, zeit, A, s) {
    const a = clamp(t * 1.6, 0, 1), g2 = k.ab(s, 2), g2b = k.ab(s, 2, 0.5, 0.6);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(520), akt = s ? s.akt : 2;
    const kopf = kompakt ? 0 : px(24);
    const xb = A.x + A.b * (schmal ? 0.46 : 0.5), yb = A.y + kopf, bb = A.x + A.b - xb, bh = (A.h - kopf) * (kompakt ? 0.72 : 0.6);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.strokeRect(xb, yb, bb, bh);
    zeitfenster(zeit, schmal ? 8 : 11);
    SPUR.stufen = 7; SPUR.fenster = null; SPUR.kopfPunkt = true;
    // (die Linie hat schon eine Vergangenheit, wenn das Bild kommt: 24 Auftraege davor; auf der
    // niedrigen Tafel bleibt sie weg -- dort zaehlen nur die beiden Wege)
    const N = Math.floor(zeit * 0.8) + 24;
    for (let q = 0; q < 14; q++) { const mm = N - 13 + q; PP5[2 * q] = (mm - 24) / 0.8; PP5[2 * q + 1] = LV5[mm % 32]; }
    if (!kompakt) k.spur(setze(RB, xb + px(10), yb + px(10), bb - px(20), bh - px(20)), PP5, SPUR);
    // der Weg der Maschine
    const ym = yb + bh * 0.5;
    MW5[0] = A.x + px(6); MW5[1] = ym; MW5[2] = xb; MW5[3] = ym;
    for (let i = 0; i < 4; i++) MM5[i] = (zeit * 0.2 + i / 4) % 1;
    k.fluss(MW5, MM5, FL5);
    ctx.fillStyle = F.tinte; ctx.fillRect(A.x, ym - px(4), px(8), px(8));
    punkt(xb, ym, px(3.4), false);
    // der Weg von Hand: gestrichelt, mit einer Kappe vor dem Feld
    const yh = A.y + A.h - px(kompakt ? 6 : 12), xh = xb + bb * 0.5, ye = yb + bh + px(kompakt ? 20 : 34);
    HW5[0] = A.x + px(6); HW5[1] = yh; HW5[2] = xh; HW5[3] = yh; HW5[4] = xh; HW5[5] = ye;
    const lauf = akt === 2 ? (s.seit % 4.6) / 2.8 : -1;
    HM5[0] = lauf >= 0 ? Math.min(1, lauf) : -1;
    FL5H.fein = !kompakt; FL5H.a = kompakt ? 1 : 0.7;
    k.fluss(HW5, HM5, FL5H);
    punkt(A.x + px(6), yh, px(4), true);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(xh - px(8), ye - px(9)); ctx.lineTo(xh + px(8), ye - px(9)); ctx.stroke();
    // die Lampe sitzt an der Kappe, auf der Seite des Versuchs (nie zwischen Kappe und Feld)
    if (lauf >= 1) k.lampe(xh + px(16), ye - px(9) + px(6), "stoer");
    if (kompakt) return;
    wort(T("systematische Konten", "systematic accounts"), xb, A.y + px(8), "name", "l", "m", a, null, 6);
    wort(T("Maschine", "the machine"), A.x, ym - px(17), "name", "l", "m", a, null, 5);
    if (g2 <= 0.01) return;
    if (schmal) {
      wort(T("kein Weg von Hand", "no path by hand"), A.x, yh - px(42), "name", "l", "m", g2, "stoer", 7);
      wort(T("sonst nicht mehr prüfbar", "else no longer testable"), A.x, yh - px(24), "skala", "l", "m", g2b, null, 2);
    } else {
      const br = echt(xb - A.x - px(28));
      wort(T("kein Weg für Handgeschäfte — auch nicht für uns", "no path for manual trades — not for us either"), A.x, ym + px(30), "marginalie", "l", "o", g2, "stoer", 7, br);
      wort(T("sonst wären Maschine und Hand nicht mehr zu trennen", "otherwise machine and hand could no longer be told apart"), A.x, ym + px(96), "anmerkung", "l", "o", g2b, null, 2, br);
    }
  }

  // ---- 06 Wechsel: eine Reihenfolge, kein Schalter ----
  // Fuenf Kontakte untereinander, jeder am Beweis des vorigen verriegelt; rechts schreibt jeder
  // Schritt seine Spur, zusammen eine Treppe. Im Gang fuehrt das Scrollen durch die Schritte. Im
  // Haken beginnt ein zweiter Wechsel und bleibt am zweiten Schritt stehen: der Beweis laesst sich
  // nicht lesen. Die Zeit laeuft weiter (das gesperrte Feld waechst), der Wechsel nicht.
  const SCHRITTE = [T("Einstiege sperren", "block new entries"), T("nachweisen: nichts offen", "prove: nothing open"), T("den laufenden Ablauf beenden", "end the running process"), T("den Stillstand bezeugen", "witness the standstill"), T("Zielzustand starten", "start the target state")];
  const G6 = [], P6 = [];
  for (let i = 0; i < 5; i++) { G6.push({ zu: 0, lampe: "offen" }); P6.push([]); }
  const K6 = { senkrecht: true, puls: 0 }, K6Q = { puls: 0 }, FEN6 = [[-9, -9]];
  const Z6 = { zuletzt: Infinity, halt: -1, b: -1, namen: 0 };
  function s6(t, zeit, A, s) {
    if (zeit < Z6.zuletzt) { for (let i = 0; i < 5; i++) { P6[i].length = 0; P6[i].push(-99, 0); } Z6.halt = -1; }
    Z6.zuletzt = zeit;
    const akt = s ? s.akt : 2, seit = s ? s.seit : zeit;
    const stand = akt === 0 ? 0 : akt === 1 ? Math.min(5, Math.floor(s.u * 5.8)) : seit > 0.7 ? 1 : 0;
    const haelt = akt === 2 && seit > 1.5;
    if (!haelt) Z6.halt = -1; else if (Z6.halt < 0) Z6.halt = zeit;
    for (let i = 0; i < 5; i++) {
      const zu = i < stand ? 1 : 0, g = G6[i];
      lernt(P6[i], zeit, zu);
      g.zu = k.feder(zu, WEICH);
      g.lampe = haelt && i === 1 ? "stoer" : g.zu >= 0.999 ? "frei" : "offen";
    }
    const a = clamp(t * 1.6, 0, 1), g1 = k.ab(s, 1, 0.5, 0.3), g2 = k.ab(s, 2, 0.5, 1.5);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, breit = A.b >= px(540);
    K6.puls = K6Q.puls = ((zeit % 2.6) / 1.7) * 5.6;
    // auf der niedrigen Tafel liegt die Folge quer: fuenf Kontakte untereinander haetten dort keinen Platz
    if (kompakt) { const kh = Math.min(A.h, px(84)); k.kette(setze(RA, A.x, A.y + (A.h - kh) / 2, A.b, kh), G6, K6Q); return; }
    const unten = px(breit ? 100 : 30);
    const kx = A.x + px(34), kb = px(26), khh = A.h - unten;
    const ks = k.kette(setze(RA, kx, A.y, kb, khh), G6, K6);
    const xn = kx + kb / 2 + px(30);
    if (Z6.b !== A.b) { Z6.b = A.b; Z6.namen = 0; for (let i = 0; i < 5; i++) Z6.namen = Math.max(Z6.namen, k.etikettMass(SCHRITTE[i], "name").b); }
    const xl = xn + Z6.namen + px(26), lb = A.x + A.b - px(8) - xl, spuren = breit && lb > px(120);
    const lh = Math.min(px(28), (khh / 5) * 0.5);
    zeitfenster(zeit, 14);
    SPUR.stufen = 2; SPUR.kopfPunkt = true;
    for (let i = 0; i < 5; i++) {
      const y = ks.y(i);
      wort(SCHRITTE[i], xn, y, "name", "l", "m", a * clamp(t * 6 - i, 0, 1), null, 5);
      if (!spuren) continue;
      SPUR.fenster = null;
      if (i === 1 && Z6.halt >= 0) { FEN6[0][0] = Z6.halt; FEN6[0][1] = zeit; SPUR.fenster = FEN6; }
      k.spur(setze(RB, xl, y - lh / 2, lb, lh), P6[i], SPUR);
    }
    SPUR.fenster = null;
    if (spuren) senk(xt(RB, zeit), ks.y(0) - lh, ks.y(4) + lh, 0.3);
    const yu = A.y + A.h + px(2);
    if (breit) {
      wort(T("eine kaputte Datei ist nicht „nichts offen“ → der Wechsel hält an und sagt warum", "a broken file is not “nothing open” → the change halts and says why"), A.x, yu, "marginalie", "l", "u", g2, "stoer", 7);
      wort(T("dazu eine Zeitsperre und Fragen, die vorher beantwortet werden müssen — gegen den eigenen Übermut", "plus a waiting period and questions that have to be answered first — against our own overconfidence"), A.x + A.b, yu, "anmerkung", "r", "u", a * g1, null, 1, echt(A.b * 0.4));   // schmaler gesetzt: neben ihr steht der Satz zum Haken
    } else {
      wort(T("unklar → hält an", "unclear → halts"), xn, ks.y(1) + px(17), "skala", "l", "m", g2, "stoer", 7);
      wort(T("dazu Zeitsperre und Fragen", "plus waiting period and questions"), A.x, yu, "skala", "l", "u", a * g1, null, 1);
    }
  }

  // ---- 07 Zwei Grenzen ----
  // Oben die erste: die offenen Stopp-Risiken von fuenf Konten, aneinandergelegt, gegen einen
  // Anschlag. Ein neuer Trade ist ein gestricheltes Stueck am Ende; passt es nicht mehr davor,
  // gibt es ihn nicht. Unten die zweite: das Ergebnis des Tages gegen die Bremse. Die Bremse
  // haengt mit festem Mass am Stand bei Tagesbeginn -- steigt der Tag am Vormittag, steigt sie
  // nicht mit. Der Kurs des Tages ist erfunden (k.markt); ohne Zahlen, ohne Einheit. Der
  // Vormittag steigt nur wenig und der Tag liegt frueh unter dem Start: das Bild ist kein
  // Gewinntag (es soll nie wie ein Ergebnis aussehen), sondern ein Tag, der in die Bremse laeuft.
  const N7 = 160, BR7 = -0.85, HI7 = 0.78, LO7 = -1.2;
  const TAG7 = k.markt({ saat: 23, n: N7, rund: false, knoten: [[0, 0], [20, 0.3], [34, 0.16], [50, -0.06], [76, -0.32], [98, -0.92], [159, -0.92]] });
  const TOT7 = new Float32Array(N7), REAL7 = new Float32Array(N7);
  let HIT7 = N7 - 1;
  for (let i = 0, aus = false; i < N7; i++) {
    const v = TAG7.C[i] - 100;
    if (!aus && i > 76 && v <= BR7) { aus = true; HIT7 = i; }
    TOT7[i] = aus ? BR7 : clamp(v, BR7 + 0.06, HI7 - 0.1);
    REAL7[i] = aus ? BR7 : TOT7[i - (i % 11)];
  }
  const BASIS7 = [0.1, 0.12, 0.08, 0.11, 0.09], MEHR7 = [0.07, 0.06, 0.08, 0.05, 0.07, 0.06], NEU7 = [0.17, 0.24, 0.13];
  const MARKEN7 = [0, 0, 0, 0], MASS7 = { lo: 0, hi: 1.25, anschlag: 1, zeiger: false, marken: MARKEN7, ziel: 5 };
  const Z7 = { zuletzt: Infinity, kopf: 8 };
  function s7(t, zeit, A, s) {
    const akt = s ? s.akt : 2, seit = s ? s.seit : zeit, u = s ? s.u : 1;
    const dt = zeit < Z7.zuletzt ? -1 : Math.min(0.1, zeit - Z7.zuletzt);
    Z7.zuletzt = zeit;
    // der Tag: sein Kopf laeuft dem Akt nach (vorwaerts gemaechlich, zurueck rasch)
    if (dt < 0) Z7.kopf = akt === 0 ? 10 : akt === 1 ? (u > 0.25 ? 76 : 10) : u > 0.25 ? N7 - 1 : 76;
    else { const ziel = akt === 0 ? 10 : akt === 1 ? 76 : N7 - 1; Z7.kopf = Z7.kopf < ziel ? Math.min(ziel, Z7.kopf + dt * (Z7.kopf < HIT7 && akt === 2 ? 30 : 11)) : Math.max(ziel, Z7.kopf - dt * 80); }
    const schritte = akt === 0 ? 0 : akt === 1 ? Math.min(6, Math.floor(seit / 1.3)) : 6;
    let summe = 0;
    for (let i = 0; i < 5; i++) {
      let r = BASIS7[i];
      for (let q = i; q < schritte; q += 5) r += MEHR7[q];
      summe += k.feder(r, WEICH);
      if (i < 4) MARKEN7[i] = summe;
    }
    let wunsch = 0, prallt = false;   // (ob er abprallt, steht unten weich in Z7.ab)
    if (akt === 1 && schritte < 6) { const p = (seit % 1.3) / 1.3; if (p > 0.4) wunsch = MEHR7[schritte] * clamp((p - 0.4) / 0.25, 0, 1); }
    else if (akt === 2) {
      const p = (seit % 3.4) / 3.4;
      if (p > 0.12 && p < 0.8) { wunsch = NEU7[Math.floor(seit / 3.4) % 3] * clamp((p - 0.12) / 0.14, 0, 1) * (1 - clamp((p - 0.66) / 0.14, 0, 1)); prallt = summe + wunsch > 1; }
    }
    const a = clamp(t * 1.6, 0, 1), g2 = k.ab(s, 2);
    // die Ablehnung kommt sofort und geht weich (ein Etikett, das in einem Bild verschwindet, springt)
    const f7 = k.feder(prallt ? 1 : 0, AUS), ab7 = prallt ? 1 : clamp(f7, 0, 1);
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(520);
    const rand = px(schmal ? 2 : 12), gx = A.x + rand, gb = A.b - 2 * rand, gh = px(34), gy = A.y + (kompakt ? 0 : px(20));
    const m = k.mass(setze(RA, gx, gy, gb, gh), summe, MASS7);
    if (wunsch > 0.004) {
      const x0 = m.x(summe), x1 = m.x(Math.min(1, summe + wunsch));
      if (x1 - x0 > px(2)) { ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.setLineDash(STRICH); ctx.strokeRect(x0, m.y - px(7), x1 - x0, px(14)); ctx.setLineDash(KEIN); }
    }
    if (!kompakt) {
      wort(schmal ? T("Stopp-Risiken, zusammen", "stop risks, added up") : T("offene Stopp-Risiken, zusammen", "open stop risks, added up"), gx, gy - px(3), "name", "l", "u", a, null, 5);
      wort(T("Obergrenze", "upper limit"), schmal ? gx + gb : m.x(1), gy - px(3), "name", schmal ? "r" : "m", "u", a, null, 6);
      wort(schmal ? T("= ein Trade, fünffach", "= one trade, five times") : T("= ein Trade in fünffacher Größe", "= one trade at five times the size"), gx, gy + gh + px(2), "skala", "l", "o", a, null, 2);
      if (ab7 > 0.01) wort(schmal ? T("abgelehnt", "refused") : T("neuer Trade: abgelehnt", "new trade: refused"), gx + gb, gy + gh + px(2), "name", "r", "o", a * ab7, "stoer", 7);
    } else if (prallt) k.lampe(m.x(1), m.y - px(18), "stoer");
    // der Tag
    const cy0 = gy + gh + px(kompakt ? 8 : 34), cy1 = A.y + A.h - px(kompakt ? 0 : schmal ? 36 : 22), ch = cy1 - cy0;
    if (ch < px(40)) return;
    const X = gx + px(24), XB = gb - px(36);
    const yn = cy0 + (HI7 / (HI7 - LO7)) * ch, ybr = cy0 + ((HI7 - BR7) / (HI7 - LO7)) * ch, ys = ch / (HI7 - LO7);
    kasten(gx, cy0, gb, ch);
    waag(gx, gx + gb, yn, 0.34);
    schraff(gx, ybr, gb, cy1 - ybr, 0.2);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.1; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(gx, ybr); ctx.lineTo(gx + gb, ybr); ctx.stroke();
    // das Mass der Bremse: fest, vom Stand bei Tagesbeginn nach unten
    const xm = gx + px(11);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xm, yn); ctx.lineTo(xm, ybr); ctx.moveTo(xm - px(4), yn); ctx.lineTo(xm + px(4), yn); ctx.moveTo(xm - px(4), ybr - px(1)); ctx.lineTo(xm + px(4), ybr - px(1)); ctx.stroke();
    const kopf = Z7.kopf, i0 = Math.floor(kopf), fr = kopf - i0, i1 = Math.min(N7 - 1, i0 + 1);
    const vk = TOT7[i0] + (TOT7[i1] - TOT7[i0]) * fr, xk = X + (kopf / (N7 - 1)) * XB, yk = yn - vk * ys;
    // zwischen realisiert und allem: was noch offen ist
    ctx.beginPath(); ctx.moveTo(X, yn);
    for (let i = 1; i <= i0; i++) ctx.lineTo(X + (i / (N7 - 1)) * XB, yn - TOT7[i] * ys);
    ctx.lineTo(xk, yk); ctx.lineTo(xk, yn - REAL7[i0] * ys);
    for (let i = i0; i >= 1; i--) { const y = yn - REAL7[i] * ys; ctx.lineTo(X + ((i + 1) / (N7 - 1)) * XB, y); ctx.lineTo(X + (i / (N7 - 1)) * XB, y); }
    ctx.closePath();
    ctx.globalAlpha = a * 0.1; ctx.fillStyle = F.tinte; ctx.fill(); ctx.globalAlpha = a;
    ctx.strokeStyle = F.rand2; ctx.lineWidth = 1.1; ctx.lineJoin = "miter";
    ctx.beginPath(); ctx.moveTo(X, yn);
    for (let i = 1; i <= i0; i++) { const x = X + (i / (N7 - 1)) * XB; ctx.lineTo(x, yn - REAL7[i - 1] * ys); ctx.lineTo(x, yn - REAL7[i] * ys); }
    ctx.lineTo(xk, yn - REAL7[i0] * ys);
    ctx.stroke();
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(X, yn);
    for (let i = 1; i <= i0; i++) ctx.lineTo(X + (i / (N7 - 1)) * XB, yn - TOT7[i] * ys);
    ctx.lineTo(xk, yk);
    ctx.stroke();
    punkt(xk, yk, px(3), false);
    const getroffen = kopf >= HIT7;
    if (getroffen) k.lampe(X + (HIT7 / (N7 - 1)) * XB, ybr - px(10), "stoer");
    if (kompakt) return;
    wort(schmal ? T("Verlustbremse", "loss brake") : T("Verlustbremse über alles", "loss brake across everything"), gx + gb - px(8), ybr + px(13), "name", "r", "m", a, null, 5);
    // die beiden Namen haengen an einer Stelle des Tages, an der er schon unter dem Start liegt
    if (!schmal && kopf > 62) {
      const ia = 55, xa = X + (ia / (N7 - 1)) * XB;
      nach(xa, yn - REAL7[ia] * ys);
      wort(T("realisiert", "realised"), xa + px(26), cy1 - px(16), "skala", "l", "m", a, null, 1);
      const ib = 62, xu = X + (ib / (N7 - 1)) * XB;
      nach(xu, yn - (TOT7[ib] + REAL7[ib]) * 0.5 * ys);
      wort(T("+ unrealisiert", "+ unrealised"), xu + px(30), cy0 + px(18), "skala", "l", "m", a, null, 1);
    }
    if (!schmal && g2 > 0.01) wort(T("Tagesbudget: Stand bei Tagesbeginn — ein Gewinn am Vormittag macht es nicht größer", "daily budget: balance at the start of the day — a morning profit does not enlarge it"), gx + gb - px(10), cy0 + px(10), "marginalie", "r", "o", g2, getroffen ? "stoer" : null, 6);
    const zeile = T("fehlt eines dieser Limits, startet nichts", "if one of these limits is missing, nothing starts");
    if (!k.fuss(zeile)) wort(zeile, gx, cy1 + px(8), "skala", "l", "o", a, null, 1, echt(gb));
  }

  // ---- 08 Spuren: Eintraege, die ineinandergreifen ----
  // Jeder Eintrag ist ein Blatt; seine rechte Kante ist aus seinem Inhalt geschnitten, die linke
  // des naechsten ist ihr Gegenstueck. Neue kommen rechts dazu. Ueber den Fugen laeuft die
  // Pruefung von links nach rechts. Im Haken aendert jemand eine Zeile: die Kante des Blatts ist
  // eine andere, das Gegenstueck passt nicht mehr, die Pruefung endet an dieser Fuge.
  const zahn = (saat, q) => Math.floor(streu(saat, q) * 3) - 1;
  // die Kante eines geaenderten Blatts: an jedem Zahn eine andere als zuvor
  const zahnR = (saat, q, anders) => { const z = zahn(saat, q); return anders ? (z === 0 ? 1 : -z) : z; };
  const NUM8 = [];
  const Z8 = { zuletzt: Infinity, lauf: 6, jt: -1 };
  function block8(x, y, b, h, sl, sr, tief, anders) {
    const n = 6, zh = h / n;
    ctx.beginPath();
    ctx.moveTo(x + zahn(sl, 0) * tief, y);
    ctx.lineTo(x + b + zahnR(sr, 0, anders) * tief, y);
    for (let q = 0; q < n; q++) { const xx = x + b + zahnR(sr, q, anders) * tief; ctx.lineTo(xx, y + q * zh); ctx.lineTo(xx, y + (q + 1) * zh); }
    ctx.lineTo(x + zahn(sl, n - 1) * tief, y + h);
    for (let q = n - 1; q >= 0; q--) { const xx = x + zahn(sl, q) * tief; ctx.lineTo(xx, y + (q + 1) * zh); ctx.lineTo(xx, y + q * zh); }
    ctx.stroke();
  }
  function s8(t, zeit, A, s) {
    const akt = s ? s.akt : 2;
    const dt = zeit < Z8.zuletzt ? -1 : Math.min(0.1, zeit - Z8.zuletzt);
    Z8.zuletzt = zeit;
    if (dt < 0) { Z8.lauf = 6 + zeit / 2.6; Z8.jt = -1; }
    else if (akt < 2) Z8.lauf += dt / 2.6;
    else Z8.lauf = Math.min(Math.ceil(Z8.lauf - 1e-6), Z8.lauf + dt / 2.6);   // der laufende Eintrag kommt noch an, dann steht die Kette
    const kompakt = k.kompakt, schmal = A.b < px(480);
    const a = clamp(t * 1.6, 0, 1), g2 = k.ab(s, 2, 0.6, 0.4);
    // die geaenderte Zeile bleibt, bis der Haken ganz zurueckgenommen ist (kein Sprung beim Zurueckscrollen)
    if (akt >= 2) { if (Z8.jt < 0) Z8.jt = Math.ceil(Z8.lauf - 1e-6) - (schmal ? 1 : 3); } else if (g2 <= 0.01) Z8.jt = -1;
    ctx.globalAlpha = a;
    flaeche(A);
    const bw = px(kompakt ? 56 : schmal ? 70 : 104), luft = px(4), teil = bw + luft, tief = px(kompakt ? 4 : 5);
    // die Reihe der Eintraege ist die Mitte der Tafel: hoch genug, dass oben und unten kein leeres Band bleibt
    const bh = kompakt ? A.h * 0.56 : Math.min(A.h * (schmal ? 0.5 : 0.58), px(300)), by = A.y + (kompakt ? A.h * 0.3 : A.h * (schmal ? 0.21 : 0.15));
    const voll = Math.floor(Z8.lauf), fr = Z8.lauf - voll, gl = fr * fr * (3 - 2 * fr);
    const xr = A.x + A.b - bw - px(kompakt ? 24 : schmal ? 30 : 48), yl = by - px(13);
    const nz = kompakt ? 3 : 5, bruch = Z8.jt >= 0 && g2 > 0.5;
    waag(A.x, A.x + A.b, yl, 0.16);
    // nichts verlaesst die Tafel: die Reihe ist auf die Flaeche beschnitten, und der aelteste
    // Eintrag ist schon ausgeblendet, wenn er ihre Kante erreicht
    ctx.save();
    ctx.beginPath(); ctx.rect(A.x, A.y, A.b, A.h); ctx.clip();
    let xb = 0, jl = voll;
    for (let j = voll + 1; j >= 0; j--) {
      const x = xr - (voll + gl - j) * teil + (j === voll + 1 ? (1 - gl) * px(16) : 0) + (Z8.jt >= 0 && j > Z8.jt ? g2 * px(14) : 0);
      if (x < A.x) break;
      jl = j;
      // der neue kommt erst sichtbar herein, wenn er ganz auf der Tafel steht; der aelteste geht links
      const da = j === voll + 1 ? Math.min(clamp(gl * 1.6, 0, 1), clamp((A.x + A.b - x - bw - tief) / (bw * 0.5), 0, 1)) : clamp((x - A.x) / (bw * 0.9), 0, 1), anders = j === Z8.jt && g2 > 0.5;
      // nur der neue und der geaenderte Eintrag tragen volle Tinte (nachts sonst Leuchtschrift)
      ctx.globalAlpha = a * da * (j === voll + 1 || anders ? 1 : 0.7);
      ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineJoin = "miter"; ctx.lineCap = "square";
      block8(x, by, bw, bh, j - 1, j, tief, anders);
      ctx.fillStyle = F.tinte;
      for (let r = 0; r < nz; r++) {
        const neu = anders && r === 2, w = (bw - px(26)) * (0.4 + 0.6 * streu(neu ? j + 31 : j, r + 20));
        ctx.globalAlpha = a * da * (neu ? 1 : 0.4);
        ctx.fillRect(x + px(13), by + bh * (kompakt ? 0.3 + 0.2 * r : 0.36 + 0.115 * r) - px(1.5), w, px(3));
      }
      ctx.globalAlpha = a * da;
      if (!kompakt && da > 0.5) wort(NUM8[j] || (NUM8[j] = String((j + 38) % 1000).padStart(3, "0")), x + px(13), by + bh * 0.17, "skala", "l", "m", a * da, null, -3);
      // die Fuge zum Nachfolger: gruen, wo die Kanten greifen; rot, wo nicht; dahinter ungeprueft
      if (j <= voll) k.lampe(x + bw + luft / 2 + (anders ? g2 * px(7) : 0), yl, anders ? "stoer" : bruch && j > Z8.jt ? "offen" : j === voll && fr > 0.02 && fr < 0.9 ? "offen" : "frei");
      if (j === Z8.jt) xb = x;
    }
    ctx.restore();
    // die Pruefung: ein kurzes Stueck, das ueber die Fugen laeuft und am Bruch endet -- eine Zeile
    // ueber den Lampen, damit es keine verdeckt
    ctx.globalAlpha = a;
    const bis = bruch ? Z8.jt : voll, weit = Math.max(1, bis - jl + 1.6), pv = jl - 0.6 + ((zeit * 2.4) % weit);
    const xp = xr - (voll + gl - pv) * teil + bw + luft / 2, yp = yl - px(8);
    if (pv < bis + 0.5 && xp > A.x + px(8)) { ctx.strokeStyle = F.tinte; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(Math.max(A.x + px(2), xp - px(16)), yp); ctx.lineTo(xp, yp); ctx.stroke(); }
    if (kompakt) return;
    const yt = by + bh + px(18);
    wort(T("jeder Eintrag: Prüfsumme über den Vorgänger", "every entry: a checksum over its predecessor"), A.x, yt, "skala", "l", "m", a, null, 3, echt(A.b));
    wort(T("nur angehängt, nie überschrieben", "appended only, never overwritten"), A.x + A.b, yt + (schmal ? px(34) : 0), "skala", "r", "m", a, null, 2);
    if (Z8.jt >= 0 && g2 > 0.01) {
      wort(T("Zeile geändert", "line changed"), xb + bw / 2, yl - px(24), "name", "m", "m", g2, null, 6);
      wort(T("Kette gebrochen → beim Start gemeldet; ein Beweislauf bricht ab", "chain broken → reported at start-up; an evidence run stops"), A.x, A.y + A.h + px(2), "marginalie", "l", "u", g2, "stoer", 7);
    }
  }

  // ---- 09 Daten: wenig ----
  // Drei Felder, jedes zeigt, was dort liegt. Website: vier Faecher; im Gang nimmt eines eine
  // Anfrage auf und eines einen Spitznamen (je eine Marke), die anderen bleiben leer -- wenig,
  // nicht nichts. Partnerzugang: Kanten wie in Tafel 08 (Pruefsummen statt Klartext) und Ringe,
  // die ablaufen und verschwinden (Anmeldungen). Zahlungsdaten: das Feld selbst ist gestrichelt
  // -- es gibt es nicht; im Haken will etwas hinein und bleibt mit roter Lampe an seiner Kante.
  const SP9 = [
    { titel: T("diese Website", "this website"), zeilen: [T("keine Cookies", "no cookies"), T("keine Tracker", "no trackers"), T("nichts von fremden Servern", "nothing from other servers"), T("keine Fragen, keine Antworten gespeichert", "no questions, no answers stored")], kurz: [0, 1] },
    { titel: T("der Partnerzugang", "the partner access"), zeilen: [T("Code und Passwort nie im Klartext", "code and password never in clear text"), T("Anmeldungen verfallen von selbst", "sign-ins expire by themselves"), T("nur verschlüsselt erreichbar", "reachable only encrypted"), T("verrät nicht, wer dazugehört", "does not reveal who belongs")], kurz: [2, 3] },
    { titel: T("Zahlungsdaten", "payment data"), zeilen: [T("keine Karten, keine Konten", "no cards, no accounts"), T("kein Warenkorb, kein Zahlungsdienst", "no basket, no payment provider"), T("es gibt nichts zu kaufen", "there is nothing to buy")], kurz: [0, 2] },
  ];
  const LEER9 = new Uint8Array(4), MX9 = { spalten: 4 }, MX9Q = { spalten: 2 }, DAUER9 = [9, 13, 11], Z9 = { b: -1, h: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] };
  const FACH9 = new Float32Array(2), WEG9 = [0, 0, 0, 0], MK9 = new Float32Array(1), FL9 = { gestrichelt: true, fein: true, hohl: true };
  // Was ankommt: je Fach eine Marke, die von oben hereinfaellt und liegen bleibt
  function fach9(x, y, z, an) {
    if (an <= 0) return;
    const u = clamp(an, 0, 1), yy = y - z * 0.5 * (1 - u) * (1 - u), al = ctx.globalAlpha;
    ctx.globalAlpha = al * clamp(an * 3, 0, 1);
    punkt(x, yy, px(3.6), u < 1);
    ctx.globalAlpha = al;
  }
  function inhalt9(i, x, y, b, h, zeit, klein, kompakt) {
    if (i === 0) {
      // vier Faecher: in einer Reihe nur auf der niedrigen Tafel, sonst zwei mal zwei (passend in den Kasten)
      const sp = kompakt ? 4 : 2, ze = 4 / sp, rd = px(klein ? 10 : 44), z = Math.min((b - rd) / sp, (h - rd) / ze, px(110));
      const mx = x + (b - sp * z) / 2, my = y + (h - ze * z) / 2;
      const m = k.matrix(setze(RB, mx, my, sp * z, ze * z), LEER9, kompakt ? MX9 : MX9Q);
      for (let q = 0; q < 2; q++) fach9(m.rx + (q + 0.5) * m.zb, m.ry + 0.5 * m.zhh, m.zhh, FACH9[q]);
    } else if (i === 1) {
      // oben die Pruefsummen (Kanten wie in Tafel 08), unten die Anmeldungen, die ablaufen; schmal: nebeneinander
      const n = klein ? 2 : 3, tief = px(klein ? 3 : 4), al = ctx.globalAlpha;
      const bw = klein ? Math.min(px(30), (b * 0.5 - px(14)) / n - px(3)) : Math.min(px(46), (b - px(60)) / n - px(4)), bh = klein ? Math.min(h - px(18), px(48)) : Math.min(px(62), h * 0.3);
      const x0 = klein ? x + px(8) : x + (b - n * bw - (n - 1) * px(4)) / 2, y0 = klein ? y + (h - bh) / 2 : y + h * 0.27 - bh / 2;
      ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineJoin = "miter"; ctx.lineCap = "square";
      for (let j = 0; j < n; j++) block8(x0 + j * (bw + px(klein ? 3 : 4)), y0, bw, bh, 50 + j, 51 + j, tief, false);
      const r = klein ? Math.min(px(13), bh * 0.36, (b * 0.36) / (2.7 * n)) : Math.min(px(17), h * 0.12), xr0 = klein ? x + b * 0.6 : x + b / 2 - r * 3.7;
      for (let q = 0; q < n; q++) {
        const u = ((zeit + q * 4.3) % DAUER9[q]) / DAUER9[q], cx = xr0 + r + q * r * 2.7, cy = klein ? y + h / 2 : y + h * 0.73;
        ctx.globalAlpha = al * 0.3; ctx.strokeStyle = F.tinte; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, KREIS); ctx.stroke();
        if (u < 0.8) {
          ctx.globalAlpha = al * clamp(u / 0.03, 0, 1); ctx.lineWidth = 1.5; ctx.lineCap = "butt";
          ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (1 - u / 0.8) * KREIS); ctx.stroke();
        }
      }
      ctx.globalAlpha = al;
    } else {
      ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.setLineDash(STRICH); ctx.strokeRect(x, y, b, h); ctx.setLineDash(KEIN);
      schraff(x, y, b, h, 0.1);
    }
  }
  // Der Haken: ein Versuch, Zahlungsdaten abzulegen, laeuft auf das Feld zu und endet an seiner
  // gestrichelten Kante -- hinein gibt es keinen Weg; die Lampe bleibt an, solange er dort steht.
  function versuch9(x0, y0, x1, y1, lauf) {
    WEG9[0] = x0; WEG9[1] = y0; WEG9[2] = x1; WEG9[3] = y1;
    MK9[0] = lauf >= 0 ? Math.min(1, lauf) : -1;
    k.fluss(WEG9, MK9, FL9);
    const quer = y0 === y1, c = px(7);
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1.5; ctx.lineCap = "butt"; ctx.beginPath();
    if (quer) { ctx.moveTo(x1, y1 - c); ctx.lineTo(x1, y1 + c); } else { ctx.moveTo(x1 - c, y1); ctx.lineTo(x1 + c, y1); }
    ctx.stroke();
    if (lauf >= 1) k.lampe(quer ? x1 : x1 - px(16), quer ? y1 - px(16) : y1 + px(8), "stoer");
  }
  function s9(t, zeit, A, s) {
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(480), g2 = k.ab(s, 2), akt = s ? s.akt : 2, seit = s ? s.seit : zeit;
    // die beiden Faecher fuellen sich im Gang nacheinander und bleiben im Haken gefuellt
    for (let q = 0; q < 2; q++) FACH9[q] = akt === 0 ? 0 : akt === 2 ? 1 : clamp((seit - 0.6 - q * 1.6) / 0.45, 0, 1);
    const lauf = akt === 2 ? (seit % 4.4) / 2.2 : -1;
    if (schmal && !kompakt) {
      const zh = A.h / 3, fb = px(96);
      for (let i = 0; i < 3; i++) {
        const e = clamp(t * 3.4 - i * 0.7, 0, 1), fy = A.y + i * zh + px(2), fh = zh - px(12), sp = SP9[i];
        ctx.globalAlpha = e;
        if (i < 2) kasten(A.x, fy, fb, fh);
        inhalt9(i, A.x, fy, fb, fh, zeit, true, false);
        if (i === 2 && akt === 2) versuch9(A.x + fb + px(70), fy + fh * 0.8, A.x + fb + px(4), fy + fh * 0.8, lauf);
        wort(sp.titel, A.x + fb + px(12), fy + px(8), "name", "l", "m", e, null, 6);
        for (let j = 0; j < 2; j++) wort(sp.zeilen[sp.kurz[j]], A.x + fb + px(12), fy + px(27) + j * px(16), "skala", "l", "m", e * k.ab(s, 1, 0.4, 0.1 * j + 0.15 * i), null, 2 - j);
      }
      return;
    }
    const steg = px(kompakt ? 10 : 18), fb = (A.b - 2 * steg) / 3, fy = A.y + (kompakt ? 0 : px(24)), fh = kompakt ? A.h : Math.min(A.h * 0.46, px(210));
    if (!kompakt && Z9.b !== A.b) { Z9.b = A.b; for (let i = 0; i < 3; i++) for (let j = 0; j < SP9[i].zeilen.length; j++) Z9.h[i][j] = k.etikettMass(SP9[i].zeilen[j], "skala", echt(fb)).h; }
    for (let i = 0; i < 3; i++) {
      const e = clamp(t * 3.4 - i * 0.7, 0, 1), fx = A.x + i * (fb + steg), sp = SP9[i];
      ctx.globalAlpha = e;
      if (i < 2) kasten(fx, fy, fb, fh);
      inhalt9(i, fx, fy, fb, fh, zeit, kompakt, kompakt);
      // der Versuch kommt von unten, rechts neben den Zeilen, und endet an der Unterkante des Felds
      if (i === 2 && akt === 2 && !kompakt) { const xv = fx + fb - px(14); versuch9(xv, Math.min(A.y + A.h - px(30), fy + fh + px(150)), xv, fy + fh + px(5), lauf); }
      if (kompakt) continue;
      wort(sp.titel, fx, A.y + px(8), "name", "l", "m", e, null, 6);
      let y = fy + fh + px(14);
      for (let j = 0; j < sp.zeilen.length; j++) { wort(sp.zeilen[j], fx, y, "skala", "l", "o", e * k.ab(s, 1, 0.4, 0.1 * j + 0.15 * i), null, 2, echt(fb)); y += Z9.h[i][j] + px(7); }
    }
    if (kompakt || g2 <= 0.5) return;
    const zeile = T("die kürzeste Antwort auf jede Datenfrage: wenig haben", "the shortest answer to any data question: hold very little");
    if (!k.fuss(zeile)) wort(zeile, A.x, A.y + A.h + px(2), "skala", "l", "u", g2, null, 1);
  }

  // ---- 10 Ehrlich gesagt ----
  // Fuenf Rahmen, in denen nichts haengt: die Tafel zeigt die Punkte, die der Text der Seite
  // nennt (FEHLT). Darunter die Kette vom Anfang noch einmal -- der Geldweg mit seinen sieben
  // Sperren. Alle sieben Kontakte schliessen, und trotzdem kommt kein Impuls an: der letzte
  // Kontakt bleibt offen, dahinter ist nur gestrichelt (keine Gegenseite, wie der Text sagt).
  const FEHLT = [T("keine Zertifizierung", "no certification"), T("kein externes Audit", "no external audit"), T("keine Bereitschaft rund um die Uhr", "no cover around the clock"), T("keine Redundanz", "no redundancy"), T("keine Sperre hat je echtes Geld gehalten", "no lock has ever held real money")];
  const GA10 = [], GB10 = [{ zu: 0, lampe: "offen" }];
  for (let i = 0; i < 7; i++) GA10.push({ zu: 0, lampe: "offen" });
  const KA10 = { puls: 0 }, KB10 = { puls: null, nummern: false }, ST10 = [0, 0, 0, 0], FL10 = { gestrichelt: true, fein: true, a: 0.6 };
  function s10(t, zeit, A, s) {
    const akt = s ? s.akt : 2, seit = s ? s.seit : zeit;
    const lauf = akt === 0 ? -1 : akt === 1 ? seit : 99;
    for (let i = 0; i < 7; i++) { const g = GA10[i]; g.zu = k.feder(lauf > 0.3 + i * 0.3 ? 1 : 0, WEICH); g.lampe = g.zu >= 0.999 ? "frei" : "offen"; }
    const a = clamp(t * 1.6, 0, 1), g1 = k.ab(s, 1), g2 = k.ab(s, 2);
    GB10[0].lampe = g2 > 0.5 ? "stoer" : "offen";
    ctx.globalAlpha = a;
    flaeche(A);
    const kompakt = k.kompakt, schmal = A.b < px(480);
    const kh = px(kompakt ? 56 : 74), ky = A.y + A.h - kh - (kompakt ? 0 : px(schmal ? 38 : 22));
    if (!kompakt && !schmal) {
      const steg = px(14), fb = (A.b - 4 * steg) / 5, fy = A.y + px(2), fh = Math.min(px(150), (ky - A.y) * 0.5);
      for (let i = 0; i < 5; i++) {
        const e = clamp(t * 5 - i * 0.8, 0, 1), fx = A.x + i * (fb + steg);
        if (e <= 0) continue;
        ctx.globalAlpha = e;
        ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.setLineDash(STRICH); ctx.strokeRect(fx, fy, fb, fh); ctx.setLineDash(KEIN);
        schraff(fx, fy, fb, fh, 0.12);
        wort(FEHLT[i], fx, fy + fh + px(10), "skala", "l", "o", e, null, 3, echt(fb));
      }
    } else if (!kompakt) {
      const zh = Math.min(px(27), (ky - A.y - px(24)) / 5);
      for (let i = 0; i < 5; i++) {
        const e = clamp(t * 5 - i * 0.8, 0, 1), y = A.y + (i + 0.5) * zh;
        if (e <= 0) continue;
        ctx.globalAlpha = e;
        ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.setLineDash(STRICH); ctx.strokeRect(A.x, y - px(8), px(24), px(16)); ctx.setLineDash(KEIN);
        wort(FEHLT[i], A.x + px(34), y, "skala", "l", "m", e, null, 3, echt(A.b - px(34)));
      }
    }
    ctx.globalAlpha = a;
    // der Geldweg: sieben Kontakte, dann der eine, der offen bleibt
    const kb = A.b * (schmal ? 0.8 : 0.72), feld = kb / 7, p = ((zeit % 2.6) / 1.9) * 8.4;
    // in das letzte Stueck kommt der Impuls nur, wenn alle sieben davor geschlossen sind
    KA10.puls = lauf > 0 ? p : null; KB10.puls = GA10[6].zu >= 0.999 && p >= 7 ? p - 7 : null;
    k.kette(setze(RA, A.x, ky, kb, kh), GA10, KA10);
    k.kette(setze(RB, A.x + kb, ky, feld, kh), GB10, KB10);
    const xe = A.x + kb + feld, ym = ky + kh / 2, rb = px(schmal ? 22 : 40), rh = px(schmal ? 22 : 30);
    ST10[0] = xe; ST10[1] = ym; ST10[2] = A.x + A.b - rb; ST10[3] = ym;
    k.fluss(ST10, null, FL10);
    ctx.globalAlpha = a * 0.7;
    ctx.strokeStyle = F.tinte; ctx.lineWidth = 1; ctx.setLineDash(STRICH); ctx.strokeRect(A.x + A.b - rb, ym - rh / 2, rb, rh); ctx.setLineDash(KEIN);
    ctx.globalAlpha = a;
    if (kompakt) return;
    wort(T("der Geldweg, soweit es ihn gibt", "the money path, as far as it exists"), A.x, ky - px(2), "name", "l", "u", a * g1, null, 5);
    if (g2 <= 0.01) return;
    if (schmal) wort(T("kein Broker angeschlossen: Bereitschaft nein", "no broker attached: readiness says no"), A.x + A.b, A.y + A.h + px(2), "skala", "r", "u", g2, "stoer", 7, echt(A.b));
    else wort(T("keine Gegenseite angeschlossen — die Bereitschaftsprüfung sagt nein", "no counterparty attached — the readiness check says no"), A.x + A.b, ky - px(6), "marginalie", "r", "u", g2, "stoer", 7);
  }

  return { laengen: [2.0, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75, 2.75], zeichner: [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10] };
};
