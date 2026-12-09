// ---------- Kino: die Bahn, der Zeitplan und die Kamera ----------
// Dieselben Werte wie in js/universum.js:
// die Bahn durch den Raum, das Tempo der Fahrt, wo die Planeten stehen und wann was geschieht.
// Alle Szenen des Kinos rechnen mit DIESER Kamera, damit Sterne, Nebel, Planeten und Erde im
// selben Raum stehen.
(function () {
  "use strict";
  const K = window.JKHDKino;
  if (!K || K.bahn) return;
  const V = K.v3, clamp = K.clamp, glatt = K.glatt, stueck = K.stueck, misch = K.misch;

  // ---- Die Bahn: Catmull-Rom durch Stuetzpunkte, die Kamera fliegt nach -z ----
  const LAENGE = 24000, STUECKE = 40;
  const STUETZEN = [];
  for (let i = 0; i <= STUECKE; i++) {
    const z = 300 - i * (LAENGE / STUECKE);
    const ruhe = i >= STUECKE - 1 ? 0 : 1;   // zum Ziel hin gerade
    STUETZEN.push([(Math.sin(i * 0.5) * 300 + Math.sin(i * 1.1 + 0.7) * 60) * ruhe, Math.sin(i * 0.35 + 1.2) * 120 * ruhe, z]);
  }
  function ort(u) {
    const n = STUETZEN.length - 1;
    const f = clamp(u, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(f));
    const t = f - i;
    const p0 = STUETZEN[Math.max(0, i - 1)], p1 = STUETZEN[i], p2 = STUETZEN[i + 1], p3 = STUETZEN[Math.min(n, i + 2)];
    const t2 = t * t, t3 = t2 * t;
    const r = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      r[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
    }
    return r;
  }
  // Die Kamera nickt und rollt nie, sie giert nur: vorn ist die Flugrichtung, waagerecht genommen
  function waagerecht(richtung) {
    const vorn = V.norm([richtung[0], 0, richtung[2]]);
    return { vorn, rechts: [-vorn[2], 0, vorn[0]], oben: [0, 1, 0] };
  }
  function rahmen(u) { return waagerecht(V.minus(ort(Math.min(1, u + 0.004)), ort(Math.max(0, u - 0.004)))); }
  // Ein Ort neben der Bahn: bei u, seitlich (rechts) und hoch (oben) um die Weite, dazu voraus
  function neben(u, seite, hoch, weite, voraus) {
    const m = ort(u), r = rahmen(u);
    return [0, 1, 2].map((k) => m[k] + (r.rechts[k] * seite + r.oben[k] * hoch) * weite + r.vorn[k] * (voraus || 0));
  }
  const ZIEL_U = 1;            // dort steht die Erde
  const KAMERA_ENDE = 0.955;   // so weit fliegt die Kamera
  // Die Fahrt: Ort u auf der Bahn ueber dem Fortschritt q im Flug (stueckweise kubisch, nie rueckwaerts)
  const FAHRT = [[0, 0, 0.5], [0.15, 0.08, 0.8], [0.86, 0.9, 1.3], [1, KAMERA_ENDE, 0]];
  function fahrt(q) {
    q = clamp(q, 0, 1);
    let i = 0;
    while (i < FAHRT.length - 2 && q > FAHRT[i + 1][0]) i++;
    const a = FAHRT[i], b = FAHRT[i + 1];
    const h = b[0] - a[0], t = (q - a[0]) / h, t2 = t * t, t3 = t2 * t;
    // Die Steigungen bleiben unter dem Dreifachen der Sehne (Schranke von Fritsch und Carlson):
    // sonst schwingt das letzte Stueck ueber, und die Kamera glitte am Ende ein Stueck zurueck
    const grenze = (2.9 * (b[1] - a[1])) / h;
    const ma = Math.min(a[2], grenze), mb = Math.min(b[2], grenze);
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * ma + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * mb;
  }

  // ---- Zeitplan (p2 = Anteil an der Reise nach dem Vorspann, 0..1) ----
  const Z = {
    FLUG: 0.7,                        // bis hier fliegt die Kamera (q = p2 / FLUG)
    ZOOM_VON: 0.71, ZOOM_BIS: 0.86,   // der Zoom von der Erde bis in die Halle ...
    ZOOM_ENDE: 8,                     // ... ueber so viele e-fache Vergroesserungen (L = 0..8)
    // Der Schnitt von den Lichtern der Stadt auf die Lichter der Schraenke, in Vergroesserungen L:
    // erst wird das Bild unscharf, dann blendet die Erde ins Rechenzentrum ueber, dann wird es
    // wieder scharf. Szenen, die diese Stellen brauchen, nehmen sie von hier (nicht abschreiben).
    UNSCHARF_VON: 4.8, UNSCHARF_BIS: 5.4,   // unscharf stellen
    HALLE_AB_L: 5.4, HALLE_BIS_L: 5.9,      // ueberblenden: ab hier uebernimmt das Rechenzentrum
    SCHARF_VON: 5.9, SCHARF_BIS: 6.4,       // wieder scharf stellen
    UNSCHARF_WEIT: 0.035,                   // groesster Radius der Unschaerfe als Anteil der kleineren Bildkante
    GLAS_VON: 0.86, GLAS_BIS: 0.89,   // das Gehaeuse wird durchsichtig
    FORMELN_VON: 0.87, FORMELN_BIS: 0.93,   // der Monitor rechnet
    ZEICHEN_VON: 0.93, ZEICHEN_BIS: 0.95,   // das Zeichen erscheint
    DUNKEL_VON: 0.955, DUNKEL_BIS: 0.978,   // Licht aus
    SPRUCH_VON: 0.981, SPRUCH_BIS: 0.995,   // der Spruch
  };
  // Vergroesserung beim Zoom (0..ZOOM_ENDE), in e-fachen Schritten
  function zoom(p2) { return Z.ZOOM_ENDE * glatt(clamp((p2 - Z.ZOOM_VON) / (Z.ZOOM_BIS - Z.ZOOM_VON), 0, 1)); }

  // ---- Die Welt ----
  const ERDE_R = 110;                              // Radius der Erde in Einheiten der Bahn
  const ZIEL_LAENGE = 7.85, ZIEL_BREITE = 47.995;  // Ziel des Zooms: Freiburg im Breisgau
  // DAS EINE LICHT: Richtung ZUR Sonne (im Raum). Sie steht seitlich der Flugrichtung, etwas hoeher
  // und ein wenig hinter der Kamera (110 Grad seitlich, 20 Grad hoch) -- nie im Bild. So bekommt jeder
  // Koerper eine Lichtgrenze, die seine Kugelform zeigt, und sie wandert beim Vorbeiflug. (Licht
  // genau von hinten wuerde aus jeder Kugel eine flache Scheibe machen.) Jede Szene nimmt ihr
  // Licht von HIER, keine setzt ein eigenes.
  // IM BILD steht die Sonne LINKS: die Kamera nimmt den Raum seitenverkehrt auf (siehe kamera()).
  // Planeten, die im Bild rechts stehen, sind zu drei Vierteln beleuchtet und werden fast voll;
  // Planeten links sind halb beleuchtet und werden zur Sichel. Die Erde voraus zeigt etwa zwei
  // Drittel Tag, die Nacht mit ihren Lichtern liegt am RECHTEN Rand, im Osten: ueber dem Atlantik
  // ist Nachmittag, ueber Europa steht die Sonne tief im Westen, in Asien ist es schon Nacht --
  // so kommt der Abend ueber Europa wirklich.
  const SONNE = V.norm([0.883, 0.342, 0.321]);
  // Ausschnitte der NASA-Bilder: Laenge, Breite der linken unteren Ecke, Spannen (Grad)
  const EUROPA = [-14, 34, 50, 30], ZIEL_BOX = [4, 45, 7, 5.5];
  // Die Planeten stehen fest im Raum neben der Bahn: u = wo, seite/hoch = Richtung, r = Radius,
  // abst = Abstand in Radien (bestimmt, wie gross er hoechstens im Bild wird), sicht = ab dieser
  // Entfernung kommt er aus dem Dunst. Kleine zuerst, die grossen zuletzt; die Abstaende sind gross,
  // damit kein Planet der Kamera zu nah kommt oder ploetzlich im Bild steht.
  const PLANETEN = [
    { name: "fels", art: "fels", u: 0.6, seite: -1, hoch: -0.05, r: 240, abst: 3.5, sicht: 6000, tempo: 2.5, neigung: 25 },
    { name: "eis", art: "eis", u: 0.72, seite: 1, hoch: 0.15, r: 400, abst: 4.0, sicht: 6500, tempo: 5, neigung: 28 },
    { name: "gas", art: "gas", u: 0.84, seite: -1, hoch: 0.1, r: 650, abst: 5.0, sicht: 7500, tempo: 3, neigung: 8 },
    { name: "ring", art: "ring", u: 0.96, seite: 1, hoch: -0.1, r: 520, abst: 5.5, sicht: 7500, tempo: 4, neigung: 22 },
  ];
  const MOND = { name: "mond", art: "mond", r: 30, tempo: 0.5, neigung: 6 };
  // (auf dem Handy, mit schmalerem Blick, stehen die Planeten naeher an der Bahn)
  // (wo die Szene der Planeten einen Koerper anders gestellt hat, gilt ihr Ort -- K.planeten.orte --,
  // damit alle Szenen denselben Raum sehen)
  function planetOrt(pl, klein) {
    const o = K.planeten && K.planeten.orte && K.planeten.orte(!!klein);
    return (o && o[pl.art]) || neben(pl.u, pl.seite, pl.hoch, pl.r * pl.abst * (klein ? 0.55 : 1), 0);
  }
  function mondOrt() {
    const o = K.planeten && K.planeten.orte && K.planeten.orte(false);
    return (o && o.mond) || neben(0.97, -1, 0.3, 430, -250);
  }

  // ---- Die Kamera ----
  // Brennweite in CSS-Bildpunkten: auf dem schmalen Schirm 0,95 der Breite, auf dem breiten 0,66
  function brennweite(B, H) { return Math.max(Math.min(B, H) * 0.95, B * 0.66); }
  // Kamera beim Flugfortschritt q (0..1): Ort, Achsen, u.
  // Die Kamera nimmt den Raum SEITENVERKEHRT auf: ihre Achse `rechts` (was im Bild rechts liegt)
  // zeigt im Raum nach links. Alles, was im Raum steht -- Sterne, Planeten, Mond, die Sonne --,
  // erscheint dadurch gespiegelt; die Orte im Raum selbst (ort, rahmen, neben, planetOrt) bleiben,
  // wie sie sind. Der Grund: die Karte der Erde wird NICHT gespiegelt (Norden oben, Osten rechts),
  // und mit der Sonne links im Bild steht sie fuer Europa im Westen. Dann stimmt der Abend: die
  // Nacht kommt von Osten, die Lichter gehen zuerst im Osten an. Stuende die Sonne rechts, ginge
  // sie im Osten unter. Wer mit den Achsen rechnet, rechnet mit dot() -- das gilt gespiegelt
  // genauso; nur ein Kreuzprodukt aus Kamera-Achsen wuerde das Vorzeichen wechseln.
  function kamera(q) {
    const u = fahrt(q);
    const pos = ort(u);
    const ziel = ort(Math.min(ZIEL_U, u + 0.035));
    const r = waagerecht(V.minus(ziel, pos));
    return { pos, vorn: r.vorn, rechts: V.mal(r.rechts, -1), oben: r.oben, u };
  }
  // Punkt im Raum -> Bildpunkt (CSS, Ursprung oben links); null, wenn hinter der Kamera
  function projiziere(k, p, f, B, H) {
    const rel = V.minus(p, k.pos);
    const zc = V.dot(rel, k.vorn);
    if (zc < 8) return null;
    return { x: B / 2 + (V.dot(rel, k.rechts) / zc) * f, y: H / 2 - (V.dot(rel, k.oben) / zc) * f, z: zc };
  }
  // Richtung im Raum -> Richtung aus Sicht der Kamera (x rechts, y oben, z zum Betrachter)
  function inSicht(k, d) { return [V.dot(d, k.rechts), V.dot(d, k.oben), -V.dot(d, k.vorn)]; }
  // Der Blick auf einen Punkt im Raum: was von ihm aus im Bild rechts, oben und zum Betrachter hin
  // liegt (drei Einheitsvektoren im Raum). Wer einen Koerper beleuchtet oder seine Karte ausrichtet,
  // nimmt DIESEN Rahmen -- nie ein Kreuzprodukt aus Achsen: die Kamera nimmt seitenverkehrt auf,
  // ein Kreuzprodukt zeigte auf die falsche Seite, und die Lichtgrenze laege verkehrt.
  function blickRahmen(k, punkt) {
    const zuUns = V.norm(V.minus(k.pos, punkt));
    const rechts = V.norm(V.minus(k.rechts, V.mal(zuUns, V.dot(k.rechts, zuUns))));
    const o = V.minus(V.minus(k.oben, V.mal(zuUns, V.dot(k.oben, zuUns))), V.mal(rechts, V.dot(k.oben, rechts)));
    return { rechts, oben: V.norm(o), zuUns };
  }
  // Fuer Shader: die drei Achsen der Kamera als mat3 (Spalten rechts, oben, vorn) -- ein Strahl
  // durch den Bildpunkt (x, y in CSS-Bildpunkten ab Bildmitte, y nach oben) hat die Richtung
  // normalize(rechts * x + oben * y + vorn * f)
  function achsen(k) { return new Float32Array([k.rechts[0], k.rechts[1], k.rechts[2], k.oben[0], k.oben[1], k.oben[2], k.vorn[0], k.vorn[1], k.vorn[2]]); }

  // Alles Abgeleitete fuer ein Bild: was jede Szene ueber den Stand der Reise wissen muss.
  // p2 = Fortschritt der Reise (0..1), v = Fortschritt des Vorspanns (0..1, 1 = vorbei)
  function stand(p2, v, B, H) {
    const q = Math.min(1, p2 / Z.FLUG);
    const L = zoom(p2);
    const k = kamera(q);
    const f = brennweite(B, H);
    const auftauchen = Math.max(stueck(v, 0.5, 1), stueck(q, 0, 0.03));    // Galaxie und Sterne kommen schon im Vorspann hervor
    const innen = stueck(q, 0.2, 0.4);                                     // in der Milchstrasse
    const himmel = auftauchen * (1 - stueck(L, 1.4, 2.8));                 // Sterne weichen, wenn die Erde das Bild fuellt
    // Die Erde: wo sie im Bild steht und wie gross; beim Zoom wandert sie in die Mitte
    const ep = projiziere(k, ort(ZIEL_U), f, B, H);
    const zurMitte = stueck(p2, 0.7, 0.76);
    const erde = {
      x: misch(ep ? ep.x : B / 2, B / 2, zurMitte),
      y: misch(ep ? ep.y : H / 2, H / 2, zurMitte),
      R: (ep ? (ERDE_R * f) / ep.z : 1) * Math.exp(L),
      sicht: stueck(q, 0.6, 0.7) * (1 - stueck(L, Z.HALLE_AB_L, Z.HALLE_BIS_L)),
      dreh: stueck(p2, 0.7, 0.77),   // 0 = Blick ueber dem Atlantik, 1 = Europa in der Mitte
    };
    return { p2, v, q, L, k, f, B, H, auftauchen, innen, himmel, erde, halle: stueck(L, Z.HALLE_AB_L, Z.HALLE_BIS_L), klein: B < 700 };
  }

  K.bahn = {
    LAENGE, ZIEL_U, KAMERA_ENDE, Z, ERDE_R, ZIEL_LAENGE, ZIEL_BREITE, SONNE, EUROPA, ZIEL_BOX, PLANETEN, MOND,
    ort, rahmen, neben, fahrt, zoom, planetOrt, mondOrt, brennweite, kamera, projiziere, inSicht, blickRahmen, achsen, stand,
  };
})();
