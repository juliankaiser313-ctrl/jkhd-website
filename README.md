# JKHD-Website — jkhd.de

Statische Webseite für JKHD (HTML/CSS/JS, keine Build-Tools nötig).
Design: monochrom Schwarz/Weiß, Serifen-Headlines (Playfair Display),
Markenzeichen (drei Balken), Hell/Dunkel-Umschaltung. Zweisprachig:
Deutsch in der Wurzel, Englisch unter `/en/`.

## Struktur

```
index.html         Startseite: Hero mit Überschrift in der Grotesk, dem Zeichen (drei Balken, 104 px) und zwei Knöpfen auf der Bühne der
                   Universum-Animation (js/universum.js; das Marken-Lockup im Hero ist seit 31.10.2026 weg);
                   die Laufleiste ist seit 10.10.2026 weg
was-wir-machen.html  Was wir machen (Julians Fassung vom 28.11.2026, Wortlaut unverändert, aus seinen Dateien gebaut):
                   Kopf (ein Satz, drei Absätze), zwei Kernaufgaben (Kartenfeld), Hinweis zur Offenlegung,
                   Kapitelübersicht, fünf Kapitel 01–05 mit großer Ziffer (Bausteine, Stufen, Zeilen, Ablauf,
                   vier Felder), „Risikoprofil & Kontakt“ mit Kontaktkasten
system.html        Die Grundarten — als Animation beim Scrollen (js/bildlauf.js + js/bilder-system.js): acht Grundarten
                   automatischer Handelssysteme, je ein Bild, das den Mechanismus und den Haken zeigt, dazu
                   „Und bei uns?“; je Bild zwei Sätze (11.10.2026; die Textfassung vom 23.09.2026 liegt in der Git-Historie)
pruefung.html      Wie wir das EIGENE System prüfen — als Animation beim Scrollen (js/bildlauf.js + js/bilder-pruefung.js):
                   5 Stufen, 6 Belastungsproben, die Grenze; je Bild drei Zeilen Text, am Ende
                   fliesst alles ins Zeichen mit dem Spruch (11.10.2026; die Textfassung vom
                   23.09.2026 mit Lehren und Empfehlung liegt in der Git-Historie)
sicherheit.html    Sicherheit am EIGENEN System — als Animation beim Scrollen (js/bildlauf.js + js/bilder-sicherheit.js):
                   7 Sperren am Geldweg, Spuren, Daten, „Was wir nicht vorweisen können"; je Bild drei
                   Zeilen Text, am Ende das Lockup aus Punkten (11.10.2026; die Textfassung vom
                   24.09.2026 mit allen Karten liegt in der Git-Historie)
simulation.html    Spiel „Sie gegen den JKHD-Algo“ (27.09.2026): erfundener Goldmarkt, beide
                   starten mit 100.000 $, wer zuerst 1.000.000 $ hat, gewinnt (siehe unten)
mathematik.html    Verfahren und Formeln, je mit Nutzen und Fallstrick
zertifikate.html   Seit 31.10.2026: Urkunden der Firmen (FundedNext Futures „Rising Trader“, Lucid Trading
                   „Lucid Funded Account“ vom 16.09. und „Funded Account“ vom 09.11.2026, GFT „Challenge Completed“
                   für die 100K Challenge vom 04.11. und die 25K Challenge vom 13.11.2026), je eine Karte mit Bild
                   und Fakten; Bilder in assets/zertifikate (ein Klick auf das Bild öffnet die volle Datei; je
                   Urkunde zusätzlich eine Fassung mit 800 px Breite, *-800.jpg, über srcset).
unternehmen.html   Unternehmen (Julians Textfassung vom 31.10.2026, Wortlaut unverändert): Kopf, „Profil“ (vier
                   Labels: Gebaut aus eigenem Bedarf, Name, Regulatorische Abgrenzung, Fachlicher Austausch;
                   daneben „Auf einen Blick“), „Grundsätze“ (4 Karten), „Der Gründer“, Kontaktkasten
kontakt.html       Drei Kacheln (kontakt@ / service@ / info@) + Partnerzugang (siehe unten)
partnerzugang.html Partnerzugang (Julians Entwurf vom 28.11.2026): Kopf mit zwei Knöpfen, „Was im Partnerbereich
                   stattfindet“ (4 Karten), Zugangskreis (2 Karten mit Nachweisen, Hinweis), Sicherheitsstandards
                   (3 Karten), Portal mit zwei Kästen nebeneinander (Anmelden / Zugang anfragen, js/main.js),
                   Rechtlicher Vorbehalt über der Fußzeile; im Menü, in Fußzeile und Sitemap
partner.html       Partnerseite: nur nach Anmeldung, noindex, nicht im Menü (siehe unten)
impressum.html     Impressum (§ 5 DDG)
datenschutz.html   Datenschutzerklärung
404.html           Fehlerseite (zweisprachig)
ueber/leistungen/projekte/technologie/ansatz.html   Weiterleitungen auf die neuen Seiten
holding/           Alte Deckseite (bis 20.09.2026); seit 10.10.2026 nur noch Weiterleitungen auf Startseite, Impressum, Datenschutz
fehlerberichte/    Fehlerberichte zur Website, eine Datei je Fehler, auch direkt auf GitHub anlegbar (Regeln, Vorlage und
                   Pflege-Hinweis in fehlerberichte/README.md; behobene unter fehlerberichte/behoben/; per robots.txt nicht indexiert)

en/index.html      Englische Fassung der Startseite
en/system.html     "How a system tries to make money" (die Grundarten als Animation)
en/testing.html    "How we test our own system"
en/security.html   "There are no client files here"
en/simulation.html "You against the JKHD Algo"
en/mathematics.html
en/company.html
en/contact.html
en/partner-access.html
en/imprint.html    Servicefassung, deutsche Fassung ist maßgeblich
en/privacy.html    Servicefassung, deutsche Fassung ist maßgeblich

robots.txt         Suchmaschinen-Regeln (Sitemap-Verweis auf jkhd.de)
sitemap.xml        Sitemap inkl. hreflang-Paare DE/EN
assets/og-image.png  Vorschaubild für Link-Teilen
assets/fonts/      Self-hosted Schriften (DSGVO)
assets/marken.svg  Drei Zeichen für die Fußzeile (Adler, die drei Balken, Schriftzug ELITE), je ein <symbol>
css/style.css      Gesamtes Design (Farben oben als CSS-Variablen)
js/main.js         Mobile-Nav, Hell/Dunkel, Fragen-Blase, Partnerzugang
js/spiel-motor.js  Spielmotor der Simulation (Regeln, Markt, Konten, JKHD-Algo), ohne DOM
js/spiel.js        Oberfläche der Simulation (nur auf simulation.html / en/simulation.html)
js/bildlauf.js     Der Motor fuer Seiten als Folge lebender Bilder beim Scrollen (Pruefungen, Sicherheit): klebende Buehne, je Bild Text + Zeichnung, die sich hereinschieben, aufbauen, lange stehen (und sich dabei weiter bewegen) und nach oben hinausschieben; am Ende steigen Punkte von unten auf und werden zum Lockup der Startseite; ohne JavaScript eine Liste (Julian, 11.10.2026)
js/bilder-pruefung.js   die Bilder der Pruefungen-Seite: Ueberschrift, fuenf Stufen, Belastungsproben, Grenze
js/bilder-sicherheit.js die Bilder der Sicherheitsseite: Ueberschrift, sieben Sperren, Spuren, Daten, "Ehrlich gesagt"
js/bilder-system.js     die Bilder der System-Seite: Ueberschrift, die acht Grundarten mit ihrem Haken, "Und bei uns?"
js/universum.js    Startseite: der Hero liegt auf der Buehne und wird beim Scrollen zu Punkten, die sich in die Milchstrasse drehen (Vorspann, 11.10.2026; seit 23.10.2026 2,5 Buehnenhoehen lang und weicher nachgefuehrt); dann der Flug in die Milchstrasse, mit waagerechter Kamera durch ein dichtes Sternfeld unter dem Band der Milchstrasse, weit auseinander an fest stehenden Planeten vorbei (Kugeln in WebGL, Karten aus Rauschen) zur Erde (WebGL, NASA-Bilder), der Zoom auf eine Stadt, in ein Rechenzentrum bis zum Computer, dessen Gehaeuse durchsichtig wird (Platine); der Monitor rechnet die Formeln durch, Zeile fuer Zeile beim Scrollen, dann erscheint dort das Zeichen, am Ende Schwarz und der Spruch der Fusszeile (nur index.html / en/index.html)
assets/erde/       Erdbilder der NASA fuer js/universum.js (Blue Marble Tag, Black Marble Nacht, Wolken; Welt, Europa, Oberrhein; *-k.jpg = kleine Fassung fuers Handy). Gemeinfrei, Bildnachweis im Impressum. Werden erst geladen, wenn jemand bis zur Animation scrollt (2,3 MB bzw. 0,7 MB)
favicon.svg        Browser-Tab-Icon (drei Balken)
site.webmanifest   Web-Manifest: Name und Symbole, wenn jemand die Seite auf den Startbildschirm legt
```

## Zweisprachigkeit — was beim Ändern zu beachten ist

Es gibt keine Übersetzungsschicht: jede Seite existiert zweimal als echte
Datei. Wer einen Text ändert, ändert ihn in **beiden** Fassungen.

- **Die Kopfzeile verhält sich nach Breite unterschiedlich:**
  - **bis 1140 px:** alles hinter dem Menüknopf, das Feld klappt über die volle
    Breite auf — Seitenlinks, Sprache, Darstellung, Kontakt.
  - **ab 1141 px:** die Seitenlinks und der Kontakt-Knopf stehen offen in der
    Kopfzeile; hinter dem Menüknopf liegen nur noch Sprache und Darstellung,
    als 264-px-Feld bündig unter ihm (dafür ist `.nav-wrap` dort
    `position: relative`, das Feld hängt mit `right: 48px` am Innenabstand des
    Rahmens).
  Die Schwelle steht in em (`71.3125em`, bei 16 px Grundschrift 1141 px; in
  `css/style.css` und `js/main.js`): mit größerer Browserschrift schaltet die
  Kopfzeile früher auf den Menüknopf um, statt über den Rand zu laufen.
  Das Menü schließt per Escape und Klick daneben; ein Klick auf ein Segment
  darin lässt es offen. Ab 1141 px schließt das Klappfeld auch, sobald der
  Fokus es und den Knopf verlässt; bis 1140 px ist bei offenem Menü alles
  außer der Kopfzeile `inert`. Offen zeigt der Knopf × statt ☰.
- **Sprache und Darstellung** (`.nav-lang`, `.nav-theme`) stecken zusammen in
  `.nav-prefs` — nur dieser Behälter lässt sich auf breiten Schirmen aus der
  Menüzeile herauslösen. Jeweils Beschriftung links, Segmentpaar rechts:
  „Sprachen"/„Languages" und „Darstellung"/„Appearance".
- **Impressum und Datenschutz** stehen im Klappfeld als `.nav-legal` und sind
  **nur ab 1141 px sichtbar** — auf dem Handy führt sie die Fußzeile, das
  Menü bliebe sonst unnötig lang. In der Fußzeile hat beides eine eigene
  Spalte (`.footer-legal-nav`, „Rechtliches"/„Legal"); die schmale Zeile ganz
  unten trägt nur noch das Copyright. Die Rechtsseiten selbst
  (impressum/datenschutz/404) haben weiterhin ihre verkürzte Fußzeile mit
  `.footer-links`.
- **Sprachschalter** (`.nav-lang`): aktive Sprache als
  `<span class="lang-current">`, die andere ein Link auf das Gegenstück. Kein
  JavaScript, keine automatische Weiterleitung, keine Spracherkennung — und
  dadurch auch nichts, was gespeichert wird.
- **Hell/Dunkel** (`.nav-theme`): zwei Knöpfe mit `data-theme-set="light|dark"`,
  der geltende trägt `.is-on`. Gewählt wird in `localStorage` unter
  `jkhd-theme` gemerkt; ohne eigene Wahl folgt die Seite dem Betriebssystem.
- **Zwei Ebenen der Navigation:** In der offenen Kopfzeile stehen nur die
  Seiten, die zuerst gesehen werden sollen (derzeit Startseite, System,
  Prüfungen, Sicherheit, Simulation + Kontakt-Knopf). Alles Weitere liegt im Klappfeld: `<a>`-Zeilen als
  direkte Kinder von `.nav-prefs`, oberhalb von Sprache und Darstellung. Auf
  dem Handy ändert das nichts — dort steht ohnehin alles untereinander in
  derselben Reihenfolge.
- **Kommen neue Seitenlinks in die Kopfzeile**, wird sie ab 1141 px breiter —
  dann entweder einen Punkt ins Klappfeld verschieben oder die Schwelle im
  Block `@media (min-width: 71.3125em)` anheben (mit dem Gegenstück
  `not all and (min-width: …)` und `breit` in `js/main.js`), sonst schiebt die Zeile die
  Seite waagerecht hinaus. Stand 27.09.2026 (inkl. Simulation, gemessen im
  Browser mit Scrollleiste) bleiben bei 1141 px zwischen Marke und Leiste
  136 px (DE) bzw. 194 px (EN), davon 24 px fester Abstand; die Leiste bleibt
  von 1141 bis 1400 px einzeilig. Ein weiterer Eintrag (Text + 28 px Abstand)
  passt auf Deutsch nur, wenn er kürzer als etwa 80 px ist.
- **Inhaltliche Zusagen auf `sicherheit.html`** sind bewusst so formuliert,
  dass sie ohne Zertifikat haltbar sind: nichts zusagen, was nicht im eigenen
  Quelltext belegt ist, keine behaupteten Audits, und ein eigener Abschnitt
  „Was wir nicht vorweisen können" — dort steht seit dem 23.09.2026 auch, dass
  keine der Sperren je echtes Geld gehalten hat. Zweite Linie: **Prinzip statt
  Bauplan.** Keine Pfade, keine Fristen, keine Code-Formate, keine
  Ablagearten, keine Kopfzahl, kein Meldeweg, kein Betriebsort — eine
  Gegenprüfung aus der Sicht eines Angreifers hat am 23.09. genau dort vier
  Stellen gefunden. Beim Ändern diese Linie halten — eine Zusage zu viel fällt
  im Prüffall auf die Seite zurück. Sprache und
  Darstellung kosten dort keine Breite mehr, die liegen im Feld. Der Block ist
  von den übrigen 940-px-Umbrüchen getrennt.
- **Seitenpaare:** `was-wir-machen.html ↔ en/what-we-do.html`, `pruefung.html ↔ en/testing.html`,
  `sicherheit.html ↔ en/security.html`,
  `mathematik.html ↔ en/mathematics.html`, `mathematik-grundlagen.html ↔ en/mathematics-basics.html`,
  `unternehmen.html ↔ en/company.html`, `zertifikate.html ↔ en/certificates.html`, `kontakt.html ↔ en/contact.html`,
  `partnerzugang.html ↔ en/partner-access.html`,
  `impressum.html ↔ en/imprint.html`, `datenschutz.html ↔ en/privacy.html`,
  `index.html`, `system.html` und `simulation.html` heißen in beiden Sprachen
  gleich.
- **hreflang:** drei `<link rel="alternate">` im `<head>` jeder Seite
  (de, en, x-default) — plus dieselben Paare in `sitemap.xml`. Bei einer neuen
  Seite beides mitziehen.
- **Texte aus dem JavaScript** (Fragen-Blase, Formular-Hinweise) stehen in `js/main.js` doppelt und werden über
  `T("deutsch", "english")` ausgewählt. Maßgeblich ist das `lang`-Attribut
  der Seite.
- **Anker-IDs bleiben deutsch** (`#leistungen`, `#anfrage`), damit
  Verweise in beiden Sprachen identisch funktionieren. Nicht umbenennen.
  Den Anker `#leistungen` gibt es seit 19.09.2026 nicht mehr: der Menüpunkt
  heißt „Was wir machen" und führt auf `was-wir-machen.html` (EN
  `en/what-we-do.html`); `leistungen.html` leitet dorthin weiter. Seit
  demselben Tag gibt es keine Preise und keinen Konfigurator mehr — JKHD
  bietet nichts zum Kauf an.
- **Nach Änderungen an `css/style.css` oder `js/main.js`** den Versionsstempel
  `?v=...` in allen HTML-Dateien hochzählen, sonst bekommen wiederkehrende
  Besucher die alte Datei aus dem Browser-Cache.
- **Die KI der Fragen-Blase kennt Texte dieser Website wörtlich** (Startseite,
  Was wir machen, System, Unternehmen, Partnerzugang, Kontakt, Impressum — je
  DE/EN — und die festen Antworten in `js/main.js`). Nach Textänderungen dort das
  Wissen im Repo JKHD-Partner-Server neu bauen (`pruefung/wissen_bauen.py`, siehe
  dessen README, Abschnitt „KI-Fragen") und `api/ki_wissen.md` hochladen — sonst
  antwortet die KI mit dem alten Stand.
- **`mathematik-grundlagen.html`, `en/mathematics-basics.html`, `quant-formelsammlung.html`
  und `monster-formelsammlung.html` werden gebaut**, ebenso die Formeln im Hintergrund des
  Seitenkopfs von `mathematik.html` / `en/mathematics.html` (zwischen den Marken
  `<!-- FORMELHINTERGRUND -->`) — nicht von Hand bearbeitet: Quellen und `bauen.js` liegen in `C:\Quant Arbeit\JKHD-Arbeit`
  (README dort). Die Formeln sind mit KaTeX vorgerendert; `css/katex/` (Stil, woff2-
  Schriften, MIT-LICENSE) gehört dazu und wird vom Bau mitkopiert. Nach einem neuen
  Versionsstempel die beiden Seiten neu bauen (sie übernehmen Stempel, Kopf und Fuß aus
  `mathematik.html`). Nur Deutsch; `en/mathematics.html#formula-collections` verlinkt sie.

## Simulation — Spiel gegen den JKHD-Algo (27.09.2026)

Julians Wunsch: ein kleiner Markt, auf dem man Gold kauft und verkauft, und der
JKHD-Algo spielt mit. Beide starten mit 100.000 $; wer zuerst 1.000.000 $ hat,
gewinnt, wer unter 10.000 $ fällt, ist pleite und verliert. Kein Zeitlimit.
Eigene Seite `simulation.html` / `en/simulation.html`, im Menü nach
„Sicherheit“ und in der Fußnavigation.

- **`js/spiel-motor.js`** ist die einzige Stelle der Regeln: Markt (erfunden,
  mit Saat reproduzierbar), Konten, Ausführung und der JKHD-Algo. Er sieht je
  Takt nur, was auch der Mensch sieht, und handelt über dieselbe Ausführung.
  Schnittstelle im Kopf der Datei (`JKHDSpiel.neuesSpiel(saat)`, `REGELN`,
  `ALGO`, `schritt()`, `order()`, `zustand()`).
- **`js/spiel.js`** ist nur die Oberfläche: Takt über `requestAnimationFrame`,
  Chart auf `<canvas>` (Farben aus den CSS-Variablen), Tafeln, Handel, Protokoll
  des Algos, Start- und Endschicht. Beide Dateien werden nur auf den zwei
  Simulationsseiten geladen, nach `main.js`.
- **Zahlen im Regeltext** stehen in `<span data-sp-zahl="REGELN.…" data-sp-art="…">`
  und werden aus dem Motor neu gesetzt; der Text im HTML ist derselbe Wert für
  Besucher ohne JavaScript. Wer eine Regel im Motor ändert, zieht den Text im
  HTML mit — sonst sehen Besucher ohne JavaScript den alten Wert.
- **Tasten** (B, S, X, Leertaste) wirken nur, solange das Spiel den Fokus hat,
  nie beim Tippen in der Fragen-Blase oder mit Strg/Alt/Meta. Die Knöpfe im
  Spiel sind deshalb `aria-disabled` statt `disabled`.
- **Nachkaufen:** Die Positionsgrenze wächst mit dem Kapital, also kann man in
  einem laufenden Trend immer wieder „Max“ drücken. Der Algo tut das auch
  (`ALGO.NACHKAUF`, Protokoll „Stockt auf“) — solange er es nicht tat, gewann
  ein Mensch, der das macht, über 90 % der Spiele. Voreingestellt ist deshalb
  „Max“: Mit einer festen kleinen Menge gewinnt man praktisch nie.
- **Spielnummer (Saat)** erst auf der Ergebniskarte: Der Motor ist über
  `window.JKHDSpiel` erreichbar und rechnet mit gleicher Saat denselben Markt —
  wer die Nummer während des Spiels kennt, kann jede Nachricht vorab ausrechnen.
- **„Neues Spiel“** mitten im Spiel hält erst an und fragt nach („Wirklich
  neu?“), erst der zweite Druck verwirft das Spiel.
- **Zusagen:** Das Spiel speichert nichts im Browser (kein Cookie, kein
  Web-Speicher) und lädt nichts von fremden Servern; an api.jkhd.de gehen seit
  der Bestenliste (11.10.2026) nur die Spielmarke beim Start, seit der
  Statistik (14.10.2026) am Ende jeder zu Ende gespielten Partie Marke und
  Ergebnis (beim ersten Sieg seit dem Öffnen der Seite die Zahl der Partien)
  und – nach einem Sieg mit Eintrag – Spitzname, Spielzeit, Spielnummer und
  Tempo, wie auf `simulation.html` und in `datenschutz.html` beschrieben.
- **Darstellung ohne neuen Text** (05.–09.12.2026, Stempel 20261205a): Gestaltung und Bedienung, kein neuer Wortlaut.
  „Vorher“ ist der veröffentlichte Stand (Release 6e09c02, Stempel 20261202a). System-Grafik: die acht Beschriftungen
  des ersten Bildes stehen nicht mehr ineinander – bei 320 px las man „ArbitrageMarktmachen“ und
  „PaarhandelHalteprämieEreignisse“ (englisch „arbitrage“/„market making“ 6 px übereinander), zu eng waren sie bis
  360 px und bei 700 px; der Spaltenabstand richtet sich jetzt nach den gemessenen Wortbreiten (mindestens 10 px Luft,
  wo die Leinwand breit genug ist – englisch bei 320 px 8,7 px), die Zeichen bleiben gleich groß (sechs Bildlauf-Seiten
  bei je 18 Breiten von 320 bis 1920 px: vorher 11 von 108 Lagen mit weniger als 6 px zwischen zwei Beschriftungen,
  jetzt 0). Tastatur: ein fokussiertes Element, das der Browser am unteren Rand ins Bild holt, liegt nicht mehr unter
  der Fragen-Blase – der Platz der Blase plus 16 px hängt als `scroll-margin-bottom` an den Elementen in `main` und in
  der Fußzeile, Bild-ab und Leertaste rollen weiter eine ganze Bildschirmseite. Auf 33 Seiten, Laptop und Handy, Tab
  vor und zurück waren vorher 42 von 3536 Halten teilweise verdeckt, auf en/contact.html bei 1366 × 768 „Enquiry“ zu
  38 %; jetzt 4 – das Nachrichtenfeld des Partnerzugangs mit 3–6 % unten rechts, denn in einem Textfeld holt Chrome nur
  die Einfügemarke ins Bild. Alle 572 gemessenen Sprungziele landen wie vorher.
  Partnerseite: die Fußzeile mit Impressum und Datenschutz erscheint mit dem Inhalt – vorher rutschte sie beim Laden
  weg, sobald die Karte kam (von je 8 Ladungen, Laptop und Handy, in zwei Messungen: angemeldet mit 400 ms bis zur
  Antwort des Servers 6 bis 8, Sprung bis 0,298; mit 300 ms später geladenem `js/main.js` 6 bis 7, bis 0,115; ohne
  Verzögerung 0 bis 1, 0,042); jetzt springt sie nicht mehr (höchstens 0,0003). Lädt `js/main.js` nicht (404 oder
  Netzfehler), steht sie wie vorher sofort da; bleibt die Antwort des Servers oder `js/main.js` aus, erscheint sie
  erst nach 4 s (vorher sofort) – kommt der Inhalt noch später, rutscht sie dann einmal nach unten.
  „E-Mail“ bricht auch in den Meldungen, Passwort-Fehlern und Kartentexten der Partnerseite nicht mehr am Bindestrich
  um (vorher in 154 Lagen an 56 Fensterbreiten von 320 bis 636 px, im VIP-Bereich an 18 Breiten, mit größerer
  Browserschrift in 91 weiteren Lagen an 34 Breiten). Ein gewählter Eintrag, der nicht ins Auswahlfeld passt, endet
  mit „…“ („Professioneller Quant / Researcher“ bei 320–375 px). Die Titel der Formelsammlungen stehen bis 396 px
  eine Stufe kleiner (bei 375–387 px stand „Formeln“ allein in der zweiten Zeile).
  Fußzeilen-Marke: bis 344 px nutzt sie 12 px des Seitenrands, bis 327 px stehen ihre Teile je 4 px enger – so bleibt
  ihr Inhalt bei 16 px Grundschrift im Kasten (vorher ragte er bei 320–338 px bis 18,9 px hinaus) und ihr Fokusrahmen
  im Fenster (mindestens 3 px Luft, nur bei 32 px Grundschrift mit Touch 2,6 px; vorher mit Touch bei 320–323 px bis
  3,9 px außerhalb); die zweite Zeile bleibt einzeilig.
  Größere Browserschrift: die Fußzeile wechselt in em statt px auf zwei Spalten (bei 32 px Grundschrift
  ragte „Rechtliches“ auf 1280 px über den Rand) und bei sehr großer Schrift auf eine, die zweite Zeile der Marke darf
  dort umbrechen (mit den Textabständen aus WCAG 1.4.12 machte sie bei 320 px 28 Seiten 339 px breit). Die kurze
  Fußzeile der Rechtsseiten und der 404-Seite bricht um (bei 375 px mit 32 px Grundschrift endete sie auf Impressum
  und Datenschutz 101 px hinter dem Fensterrand). Ein Seitenkopf-Kicker mit Link bricht bei großer Schrift um, statt
  über den Rand zu ragen, und die Simulation stellt Brett und Bestenliste wie die Kopfzeile erst ab 71.3125em
  nebeneinander (bei 16 px Grundschrift unverändert 1141 px). Über 33 Seiten bei 375 und 1280 px mit 16, 20, 24 und
  32 px Grundschrift waren vorher 101 von 264 Lagen breiter als das Fenster, jetzt 18 (alle bei 375 px mit 24 oder
  32 px: lange Wörter in Überschriften und Fließtext, Formeln, Raster, Knöpfe und Preise der Simulation). Patches
  `JKHD-Pruefwerkzeuge/patch4_1_darstellung.py`, `patch4_1b_darstellung.py`, `patch4_1c_abnahme.py`,
  `patch4_1d_readme_rahmenluft.py` und `patch4_1e_readme_zahlen.py`, Messungen `fotos/runde4/darstellung`,
  `darstellung_1b`, `abnahme`, `abschluss/pruefung` und `abschluss/website`.
- **Zertifikate: Link zum öffentlichen Tradesyncer-Profil** (05.12.2026, nur HTML, Stempel bleibt 20261202a): Julian
  wollte den Link zu seiner Trader-Historie auf Tradesyncer auf der Website. Die Tradesyncer-Karte der Zertifikate-Seite
  hat eine Zeile „Profil“ / „Profile“ mit dem Link `https://app.tradesyncer.com/p/juliankaiser` („Öffentliches Profil
  auf Tradesyncer“ / „Public profile on Tradesyncer“) – ein gewöhnlicher Link wie der PDF-Link der FundedNext-Karte,
  nichts von Tradesyncer wird in die Seite geladen. Öffentlich zeigt das Profil, was Julian dort anpinnt. `sitemap.xml`:
  lastmod beider Seiten 2026-12-05. Patch `JKHD-Pruefwerkzeuge/patch_tradesyncer_profil.py`.
- **Abnahme: Zeilenhöhe der Stand-Zeile** (02.12.2026, Stempel 20261202a): Gestaltung, kein neuer Text. Die Zeile
  „Stand: August 2026“ der beiden Formelsammlungen steht wieder in 13 px mit 20,8 px Zeilenhöhe wie jede
  13-px-Mono-Auszeichnung; die Lead-Zeilenhöhe des Seitenkopfs aus „Was wir machen, Druckansicht und Feinschliff“
  hatte sie auf 19,5 px gesetzt – die einzige Schrift-Kombination, die es vorher nicht gab (`design_inventar.js`
  über 33 Seiten). Patch `JKHD-Pruefwerkzeuge/patch3_abnahme_fs_stand.py`, Messungen `fotos/runde3/abnahme`.
- **Kopfdaten: Vorschaubild, Sitemap, Strukturdaten, Web-Manifest** (02.12.2026, Stempel 20261202a): Technik, kein
  neuer Text. Alle 28 Seiten mit Vorschaubild nennen jetzt dessen Maße und einen Alt-Text: `og:image:width` 1200 und
  `og:image:height` 630 (aus der Datei `assets/og-image.png` gemessen), `og:image:alt` „JKHD“ (vorher auf keiner
  Seite). Die beiden Formelsammlungen melden keine englische Fassung mehr (`og:locale:alternate` en_GB entfernt – es
  gibt sie nur auf Deutsch). Die Strukturdaten der Startseiten (DE/EN) haben neben dem Organization-Eintrag einen
  WebSite-Eintrag (Name „JKHD“, Adresse `https://www.jkhd.de/`), und die Adresse der Firma steht wie die kanonische
  Adresse mit Schrägstrich; die Beschreibung bleibt. Neu ist `site.webmanifest` (Name „JKHD“, die vorhandenen
  Symbole mit 96, 192 und 512 px, Farben aus dem Papier-Ton `#f7f6f3` wie `theme-color`), eingebunden mit
  `<link rel="manifest">` in allen 33 Seiten mit Symbol-Block; Chrome liest es auf allen 33 Seiten ohne Fehler. In
  `sitemap.xml` stimmt `lastmod` bei allen 26 Einträgen mit der letzten Änderung von Inhalt (`<main>`), Titel,
  Beschreibung oder Strukturdaten überein (vorher 14 Einträge älter, darunter beide Startseiten mit 2026-10-11).
  Das Spitznamen-Feld der Simulation (DE/EN) trägt `autocomplete="off"` wie die beiden Preisfelder dort; den Wert
  `nickname` meldete Chrome im Reiter „Issues“ (vorher je Seite 2 Meldungen, jetzt keine). Patch
  `JKHD-Pruefwerkzeuge/patch3_5_kopfdaten.py`, Messungen `fotos/runde3/3_5_kopfdaten`.
- **Nachbesserung zu Seitentiteln am Handy, Druck und Meldungen** (02.12.2026, Stempel 20261202a): Gestaltung, kein
  neuer Text. Unter 375 px steht jeder Seitentitel in der h2-Stufe (28 px), nicht nur der Seitenkopf: auch der Titel
  des Partnerzugangs und die Titel der Bildlauf-Seiten System, Prüfungen und Sicherheit (vorher 36 px – unter 375 px
  trug dasselbe Bauteil drei Größen; über alle 33 Seiten bei 320, 340, 360 und 374 px je Breite vorher 20 × 28,
  8 × 36 und 2 × 24 px, jetzt 28 × 28 und 2 × 24 px: der Satz-Titel von „Was wir machen“ steht weiter eine Stufe
  darunter, die großen Titel der Startseiten und der 404-Seite bleiben). Auf „Sicherheit“ ragte „keine Kundenakten.“
  bei 320 px 29 px über den Kasten, der Punkt war abgeschnitten; jetzt endet die Zeile 35 px vor seinem Rand.
  Druck: Kontakt, Unternehmen, Contact und Company endeten mit einem Blatt nur mit Rechtshinweis und Copyright.
  Gedruckt sind die Kacheln der Kontaktseite so hoch wie ihr Inhalt (am Bildschirm mindestens 152 px), und der
  Rechtshinweis steht 16 px unter dem Inhalt, ohne Linie (vorher 56 px Luft, die Linie und 16 px): alle 34 Seiten
  frisch geöffnet 177 statt 181 Druckseiten, kein Blatt nur mit der Fußzeile mehr (vorher 4). Die Zwischenmarken im
  Profil von „Unternehmen“ bleiben bei ihrem Text („Regulatorische Abgrenzung (Was JKHD nicht tut)“ stand allein am
  Fuß der ersten Seite). „E-Mail“ bricht auch in den Meldungen der Formulare von Partnerzugang und Kontaktseite nicht
  mehr am Bindestrich um (`<span class="kein-umbruch">` wie im festen Text, der Text der Meldungen bleibt gleich):
  sieben Meldungen echt ausgelöst und bei 18 Breiten von 320 bis 1920 px gemessen, vorher 12 Umbrüche „E-“/„Mail“
  bzw. „e-“/„mail“ (die englische Meldung nach einem falschen Passwort bei sieben Breiten von 560 bis 1920 px),
  jetzt keiner. Patch `JKHD-Pruefwerkzeuge/patch3_4_was_wir_machen_druck_nachbesserung.py`, Messungen
  `fotos/runde3/3_4_nachbesserung`.
- **„Was wir machen“, Druckansicht und Feinschliff** (02.12.2026, Stempel 20261202a): Gestaltung und Bedienung,
  kein neuer Text. Der Titel von „Was wir machen“ – ein ganzer Satz – steht eine Stufe kleiner (h2-Stufe, unter
  375 px die h3-Stufe; Klasse `.statement-satz`): am Laptop 4 statt 5 Zeilen (201 statt 324 px hoch), am Handy 7
  statt 8, bei 320 px 7 statt 9; dort ragte „Kapitalbereitsteller.“ 23 px über seinen Kasten und 3 px über den
  Fensterrand, jetzt passt es, auch mit den Textabständen aus WCAG 1.4.12. Kapitel 05 steht auf der Stufe der
  anderen (Titel 21 statt 28 px, Text 15 px grau statt 17 px in Textfarbe), und alle Punkte der Seite tragen dieselbe
  13-px-Ziffer in Grau (vorher vier Schriftformen für Nummern; die Kreise des Ablaufs und die große Kapitelziffer
  bleiben). Unter 375 px steht im Ablauf die Ziffer über dem Titel (neben dem Kreis ragte „Produktionsüberwachung“
  bei 320 px über die Spalte).
  Neu ist eine Druckansicht für alle Seiten (`@media print`): alle Einblendungen stehen, Startseite und Bildlauf-Seiten
  ohne Scrollweg und ohne Leinwand, Kopfzeile, Menü, Fragen-Blase, Sprunglink, Knöpfe und Formulare fallen weg
  (Mail-Adressen in Knöpfen stehen als Text da), gedruckt wird immer hell (die dunklen Farben gelten nur am
  Bildschirm), Karten, Kästen und Abschnittsköpfe bleiben ungeteilt, die Fußzeile nur mit Rechtshinweis und
  Copyright, Urkunden zweispaltig. Gemessen mit Chrome auf A4 über alle 34 Seiten, frisch geöffnet: vorher 452
  Druckseiten, davon 259 leer (Startseite 35 Seiten, 32 leer; „Was wir machen“ 13, 9 leer), jetzt 181 Seiten,
  keine leer; im Dunkelmodus Überschriften in Tinte statt grau (dunkelstes Pixel 16 statt 159); Urkunden mit 221
  statt 134 dpi auf dem Papier.
  Sprünge zu einem Anker landen 16 px unter der Kopfzeile: `[id] { scroll-margin-top }` ist weg – es addierte sich
  zu `html { scroll-padding-top }`, Sprungziele lagen 180 statt 90 px unter dem Rand. Die Kapitel von „Was wir
  machen“ ziehen ihren oberen Innenabstand ab (Kapitelüberschrift bei 1366 × 768 auf 123 statt 309 px, am Handy auf
  178 statt 340 px; „Zur Anmeldung“ im Partnerzugang: Kasten bei 90 statt 164 px), Formularfelder halten Platz für
  ihre Beschriftung; der Fokus in der Kopfzeile rollt die Seite weiter nicht, Fehlermeldungen nach dem Absenden stehen
  wie vorher. Fußzeile: 24 px zwischen Rechtshinweis und Linie (vorher 2 px); die Rechtsseiten tragen statt eines
  Inline-Stils die Klasse `.ohne-linie`. „E-Mail“ bricht
  nicht mehr am Bindestrich um (`<span class="kein-umbruch">`; vorher 32 Umbrüche „E-“/„Mail“ bzw. „e-“/„mail“
  auf sechs Seiten, gemessen bei acht Breiten von 320 bis 1920 px). Seitentitel unter 375 px eine Stufe kleiner
  (bei 320 px stand „haben.“ allein in der letzten Zeile der Zertifikate), englische Absätze auf „What we do“ und
  „Company“ in 54 Zeichenbreiten (vorher 77–81 Zeichen je Zeile). Abstände auf dem Raster (10 → 8 bzw. 12,
  18 → 16, 6 → 8, 20 und 28 → 24 px), fette Auszeichnung in Hinweisen 600 wie im Fließtext, der Lead überall mit
  1,5 Zeilenhöhe, der Zusatz einer Beschriftung im Schnitt der Beschriftung, Textknöpfe 15/24. Textlinks,
  Textknöpfe und „KI Fragen“ blenden beim Drücken (Deckkraft in der transition, vorher sprang sie). Auf
  Touch-Geräten ab 1141 px (Touch-Laptop, Tablet quer) sind die Spielknöpfe 44 statt 40 px hoch, und die Seitenlinks
  der Kopfzeile haben eine unsichtbare, 44 px hohe Tippfläche (vorher 21 px; Kopfzeile pixelgleich). Eine
  Fehlermeldung, die beim Ausfüllen unter das nächste markierte Feld wandert, verliert dabei `role="alert"` (keine
  zweite Ansage; über `aria-describedby` bleibt sie hörbar). Patch
  `JKHD-Pruefwerkzeuge/patch3_4_was_wir_machen_druck.py`, Messungen `fotos/runde3/3_4_was_wir_machen_druck`.
- **Nachbesserung zu Formularen, dunklem Kasten, Zertifikaten und Tippzielen** (02.12.2026, Stempel 20261130d):
  Bedienung und Gestaltung, kein neuer Text. Wer ein Formular absendet, während die Seite noch weich rollt (etwa mit
  Tab auf „Senden“ und gleich danach Enter), sieht das markierte Feld samt Beschriftung und Meldung trotzdem im Bild:
  Rollt die Seite noch – oder läuft ein schon angestoßenes Rollen erst danach an –, löst ein neues Rollen es ab und
  bringt das Feld unter die Kopfzeile; sonst rollt sie wie bisher nur so weit wie nötig und bleibt stehen, wenn alles
  im Bild ist (vorher schob das laufende Rollen das Feld hinaus, auf der Kontaktseite am Laptop bis 96 px über den
  oberen Rand). Füllt man das Feld mit der Meldung aus,
  während weiter unten noch Felder markiert sind, wandert die Meldung unter das nächste markierte Feld (derselbe
  Hinweis, nicht neu angelegt). Im Kontrastdesign tragen markierte Felder einen Umriss in der Systemfarbe (vorher
  sahen sie dort aus wie unmarkierte). Der Rechtliche Vorbehalt im Partnerzugang hat die Zeilenhöhe der Hinweise
  (15/24 px) und bis 560 px dieselben 16 px Seitenpolster wie die dunklen Kästen darüber. Die dunklen Kästen sehen in
  beiden Darstellungen gleich aus: Ränder der Geisterknöpfe und Unterstriche aus den Linien des Kastens (im
  Dunkelmodus vorher 1,9:1 gegen den Kasten, jetzt wie die Feldränder 3,2:1), der Fokusschein der Felder auch im
  Hellmodus sichtbar. Zertifikate in einer Spalte (unter 704 px Breite des Rasters) stehen in einem Rahmen in der
  Form der Urkunde statt in einem Quadrat (keine leeren Bänder über und unter den Querformaten). Auf Touch-Geräten
  sind Knöpfe, Felder und der Knopf der Fragen-Blase 48 px hoch wie mit der Maus (die Regel für 44-px-Tippziele
  hatte sie auf 44 px verkleinert). Patch `JKHD-Pruefwerkzeuge/patch3_nachbesserung.py`, Messungen
  `fotos/runde3/3_n_nachbesserung`.
- **Formulare: Fehler am Feld, Passwortfeld, Kategorie, Zeichenzähler, Feldränder, Kästen am Handy und am Laptop**
  (01.12.2026, Stempel 20261130d): Bedienung und Gestaltung, kein neuer Text. Fehlt beim Absenden eine Angabe oder
  stimmt die Adresse nicht (Partnerzugang: Anmelden, Code, Zugang anfragen; Kontaktseite: Anmelden, Code, Anfrage),
  tragen die betroffenen Felder `aria-invalid` und einen Rand in Textfarbe, die Meldung steht direkt unter dem ersten
  davon und ist per `aria-describedby` mit ihnen verbunden, der Fokus geht dorthin, und das Feld rollt samt
  Beschriftung ins Bild; wer ein markiertes Feld ausfüllt, nimmt dessen Markierung zurück. Vorher stand die Meldung
  unter den Knöpfen — auf der Kontaktseite außerhalb des Bildes (am Handy bei 1271 px auf einem 812 px hohen Schirm,
  am Laptop bei 980 px auf 768 px) — und kein Feld war markiert. Fehlermeldungen tragen den Strich der Fehler in der
  Fragen-Blase. Das Passwortfeld des Partnerzugangs zeigt keine zwölf Punkte mehr als Platzhalter (sie sahen aus wie
  ein gespeichertes Passwort). Die Partnerkategorie ist nicht mehr vorbelegt: erste Option „Bitte wählen“ wie im
  Fragebogen der Kontaktseite, Pflicht (vorher ging eine Anfrage, deren Absender das Feld übersah, als „Externer
  Kapitalbereitsteller“ hinaus). Unter den Nachrichtenfeldern steht ein Zähler wie im KI-Feld (`0 / 1400`,
  `0 / 1500`, die letzten 50 Zeichen hervorgehoben); vorher kürzte die Grenze eingefügten Text still. Feldränder in
  den dunklen Kästen `#68686e` statt `#5a5a60` (3,2:1 statt 2,6:1, WCAG 1.4.11). Bis 560 px haben die dunklen Kästen
  16/24 px Innenabstand statt 32/40, Knöpfe über die volle Breite 12 px Seitenpolster, und der Zusatz einer
  Beschriftung bricht als Ganzes um: „Einmalcode anfordern“ und „Anfrage einreichen“ bleiben bis 320 px einzeilig
  (vorher zweizeilig bis 375 px), zu lange Platzhalter enden mit „…“. In Zeilen mit zwei Feldern stehen die Felder
  unten bündig (vorher bei 600 px ein Auswahlfeld 57 statt 48 px hoch). Am Laptop sind beide Kästen des
  Partnerzugangs gleich hoch, die Notiz steht unten bündig (vorher 667 gegen 843 px); der Rechtliche Vorbehalt
  reicht über die volle Breite des Portals, in 15 px und höchstens 58 Zeichenbreiten je Zeile (vorher endete er auf
  keiner Kante, 91 Zeichen je Zeile in 13 px). Patch `JKHD-Pruefwerkzeuge/patch3_3_formulare.py`, Messungen
  `fotos/runde3/3_3_formulare`.
- **Nachbesserung zu Menü und Fragen-Blase: Sprunglink, Fußzeile, Höhe der Blase, Leseposition** (01.12.2026,
  Stempel 20261130c): Gestaltung und Bedienung, kein neuer Text. Der versteckte Sprunglink liegt 4 px über dem
  oberen Rand (`translateY(calc(-100% - 4px))`): genau am Rand malte Chrome seine Unterkante als Haarlinie in die
  oberste Pixelzeile jeder Seite (bei Pixeldichte 1 bis 3, hell und dunkel; bei einfacher Dichte Helligkeit 202
  statt 245, dunkel am Handy 97 statt 11). In der kurzen Fußzeile der Rechtsseiten und der 404-Seite stehen
  Copyright und Links auf einer Mitte (`align-items: center`; auf Touch-Geräten stand das Copyright 11,6 px über
  der Mitte der 44 px hohen Links). Die Fragen-Blase ist mindestens 440 px hoch: Ist das Fenster zu niedrig, um
  16 px unter der Kopfzeile zu enden (am Handy unter 606 px, sonst unter 614 px Höhe), reicht sie über die
  Kopfzeile, aber höchstens so weit wie vor dem 30.11. (Oberkante 44 px am Handy, 56 px sonst). So bleiben bei
  375 × 553 px (iPhone SE in Safari) 92 statt 47 px für den Verlauf, bei 1280 × 600 px 145 statt 131 px, und quer
  am Handy steht der KI-Hinweis wieder ganz im Feld. Marke, Menüknopf und ab 1141 px die Seitenlinks der
  klebenden Kopfzeile rollen die Seite nicht mehr, wenn sie den Fokus bekommen (`scroll-margin-top` als
  Gegenstück zu `scroll-padding-top`; vorher sprang die Seite z. B. mit dem Klappfeld von 2000 auf 1608 und
  1216 px); das Handy-Menü, das in sich rollt, ist ausgenommen. Patch
  `JKHD-Pruefwerkzeuge/patch3_2_menue_blase_nachbesserung.py`, Messungen `fotos/runde3/3_2_nachbesserung`.
- **Menü, Klappfeld und Fragen-Blase: Tastatur, Knopf, Lage, Tippziele, größere Schrift** (01.12.2026, Stempel
  20261130c): Bedienung und Gestaltung, kein neuer Text. Bis 1140 px ist bei offenem Menü alles außer der
  Kopfzeile `inert`: Tab bleibt in Kopfzeile und Menü (vorher lief der Fokus nach dem Menüknopf unsichtbar hinter
  dem Menü weiter und rollte die Seite bis ans Ende), und die Seite bleibt an ihrer Stelle (`js/main.js` hält sie,
  solange das Menü offen ist — ein Fokus in der klebenden Kopfzeile verschob sie sonst je Tab um bis zu 90 px).
  Ab 1141 px führt Enter auf dem Menüknopf in das Klappfeld
  (vorher auf „Startseite“), und Klappfeld wie Fragen-Blase schließen, sobald der Fokus sie verlässt (vorher lagen
  z. B. „Impressum“/„Datenschutz“ unsichtbar unter der Blase). Offen zeigt der Menüknopf × statt ☰. Die Blase
  endet 16 px unter der Kopfzeile (vorher am Handy 30 px, bei 768 px Fensterhöhe 18 px darüber). Im Handy-Menü
  stehen „DE“/„EN“ und „Hell“/„Dunkel“ mittig in 46 px hohen Rahmen (vorher „EN“ 4 px tiefer als „DE“); auf
  Touch-Geräten sind auch Kontakt im Menü, „KI Fragen“, Schließen, Hinweiszeile, Senden und Mail-Links der Blase
  und die kurze Fußzeile der Rechtsseiten und der 404-Seite mindestens 44 px hoch. Die Schwelle der Kopfzeile
  steht in em (`71.3125em` = 1141 px bei 16 px Grundschrift): bei größerer Browserschrift läuft die Kopfzeile
  nicht mehr über den Rand (vorher bei 24 px Grundschrift und 1280 px 26 px), der Sprunglink liegt um seine
  eigene Höhe über dem Rand. Die 404-Seite hat den Sprunglink der anderen Seiten (wegen `<base href="/">` mit
  `404.html#main`, `js/main.js` setzt die aufgerufene Adresse ein). Felder zeigen den Fokus auch im
  Kontrastdesign (durchsichtiger Umriss statt `outline: none`). Patch
  `JKHD-Pruefwerkzeuge/patch3_2_menue_blase.py`, Fotos und Messungen `fotos/runde3/3_2_menue_blase`.
- **Zertifikate: Bildrahmen, Großansicht, Gliederung, kleinere Bilder** (30.11.2026, Stempel 20261130b): Gestaltung
  und Technik, kein neuer Text. Jede Urkunde steht in einem quadratischen Rahmen auf der zweiten Fläche (`.zert-bild`),
  ganz und mit dem Innenabstand der Karte; so stehen die Titel einer Reihe auf einer Linie (vorher bei 1366 px bis
  115 px, bei 1920 px bis 144 px versetzt), und die Urkunde beginnt an der Kante von Kicker und Titel. Der Rahmen ist
  ein Link auf die volle Bilddatei (Linkname ist der Alt-Text, Zeiger zum Vergrößern). Der Auszug unter „Nachweise“
  wird höchstens 576 px breit gezeigt, der halben Pixelbreite des Bilds (vorher 898 px, bei doppelter Pixeldichte
  1,56-fach hochgerechnet); die Karte ist nur so breit wie Bild und Rahmen. Der PDF-Link der FundedNext-Karte ist
  unterstrichen wie jeder Textlink. Die Titel der fünf Urkunden sind `h2` statt `h3` (Gliederung h1 → h2 ohne
  Sprung), gesetzt wie zuvor. Je Urkunde eine Fassung mit 800 px Breite (`assets/zertifikate/*-800.jpg`, aus dem
  bisherigen Bild verkleinert, JPEG 85 ohne Metadaten) über `srcset`/`sizes`, dazu `decoding="async"`; in der
  kleinen Fassung wiegen die fünf Urkunden zusammen 369.594 statt 895.991 Byte, das Original lädt bei hoher
  Pixeldichte und per Klick. `sizes` rechnet mit Raster, Seitenrand, Kartenrand und `--pad-card` — bei Änderungen
  dort mitziehen.
  Sitemap-Datum beider Seiten 30.11. Patch `JKHD-Pruefwerkzeuge/patch3_1_zertifikate.py`, Fotos und Messungen
  `fotos/runde3/3_1_zertifikate`.
- **Fragen an die KI: OVH-Angaben nach dem Vertrag vom 18.11.2026** (30.11.2026, Stempel 20261130a): OVH hat
  seinen Vertrag für AI Endpoints neu gefasst (Besondere Bedingungen Public Cloud, Stand 18.11.2026,
  Anhang 10). `datenschutz.html`/`en/privacy.html`: der Absatz zu OVHcloud ist jetzt in drei
  geteilt -- Weiterleitung und unsere Aussage zur IP (OVHcloud sieht nur die unseres Servers); OVHs
  Vertragsangaben (Rechenzentren in der EU, Standort nicht wählbar, statt Gravelines; kein Zugriff, kein
  Training, keine Speicherung; API-Logs 1 Jahr, für Abrechnung und Statistik 24 Monate als eigener
  Verantwortlicher; Unterauftragsverarbeiter auch in Kanada und im Vereinigten Königreich, Fernzugriff nur soweit
  erforderlich) und danach getrennt die Angemessenheitsbeschlüsse der EU-Kommission; die festen Antworten und
  Grenzen des Servers (unverändert). Stand 30. November 2026. Der KI-Hinweis der Blase (`js/main.js`) sagt
  „(laut OVHcloud in Rechenzentren der EU)“ statt „(Frankreich)“. Belege unten im Block „Fragen an die KI“.
  Patch `JKHD-Pruefwerkzeuge/patch_ki_ovh_vertrag.py`, vorher gegengeprüft (drei unabhängige Prüfer).
- **Partnerzugang: Knopf „Passwort vergessen?“** (29.11.2026, Stempel 20261129a): Julian, zeichengenau: „Bau den
  Knopf ,Passwort vergessen,“. Im Anmelde-Kasten steht jetzt wie auf der Kontaktseite unter dem Passwortfeld der
  Textknopf „Passwort vergessen?“ / „Forgot password?“ (bisheriger Wortlaut und Ablauf: Code mit Merker, Schritt 2
  mit dem Satz zum neuen Passwort, danach `partner.html#neues-passwort` mit der Passwortkarte oben; ein „Abbrechen“,
  das den Merker zurücknimmt, gibt es im Anmelde-Kasten nicht). Die Meldung für `#partner-passwort` ist wieder in
  beiden Kastenarten die bisherige. Patch `JKHD-Pruefwerkzeuge/patch_partnerzugang_passwort_vergessen.py`, Prüfung
  `partnerzugang/pruefung/pruefen.sh`.
- **Partnerzugang komplett neu nach Julians Entwurf** (28.11.2026, Stempel 20261128c): Julian schickte einen Entwurf
  einer anderen KI (DE, danach EN) zum Übernehmen „und die Funktionen einfügen“; Kopf- und Schlussleiste des
  Entwurfs ausdrücklich nicht. Texte unverändert aus dem Entwurf (Patch liest ihn mit `partnerzugang/entwurf.py`),
  gesetzt in den Bauteilen der Website (Karten `.felder`, drei Spalten `.felder-3`, Liste `.feld-liste`, Hinweis
  `.note`, Portal `.portal` mit zwei `.partner.portal-feld`, `.vorbehalt` über der Fußzeile; keine Google-Fonts).
  Anmelden und Anfragen funktionieren (js/main.js, Modus je Kasten; Anfrage über den bestehenden Server-Weg;
  Server-Aufrufe der Kästen mit Zeitlimit, auch auf kontakt.html: 12 s, `/code` und `/anfrage` 30 s).
  Ohne Serverteil nicht möglich: der Datei-Upload — das Feld fehlt, und je Sprache drei Stellen, die ihn voraussetzen,
  sind gekürzt (siehe Herkunft); der Hinweis „Obligatorische Nachweispflicht …“ steht unverändert und passt nicht
  mehr zum Formular (Julian gemeldet). Datenschutzerklärung: Bezeichnungen der Kästen und Knöpfe, ein Satz zum
  Fragebogen des Partnerzugangs (Kategorie → Rolle und erste Zeile, Anliegen fest), Stand 28.11.2026. Noch offen
  (auf dem Server, braucht einen Upload): Die Eingangsbestätigung nennt nur kontakt.html als Formular, und das
  KI-Wissen kennt den neuen Partnerzugang nicht. Sitemap 28.11. Patch `JKHD-Pruefwerkzeuge/patch_partnerzugang_neu.py`,
  Quellen `partnerzugang/quellen`, Prüfung `partnerzugang/wortlaut_pruefen.py` und `partnerzugang/pruefung/pruefen.sh`,
  Fotos `fotos/partnerzugang-neu`.
- **„Was wir machen“ komplett neu** (28.11.2026, Stempel 20261128b): Julian schickte einen neuen deutschen und
  danach einen englischen Text und bat, die Seite damit komplett neu zu gestalten und das alte „Was wir machen“
  ganz zu löschen (Wortlaut unter Herkunft, Dateien `JKHD-Pruefwerkzeuge/was-wir-machen/quellen/*_2026-11-28_*.md`).
  Beide Seiten werden aus diesen Dateien gebaut (Patch zerlegt sie anhand der Überschriften und bricht bei jeder
  Abweichung ab), das alte „Was wir machen“ ist ganz entfernt. Neue Gestaltung: Kartenfeld (`.felder`),
  Kapitelübersicht (`.kapitel-index`), Kapitelkopf mit großer Ziffer (`.kapitel-kopf`), Stufen (`.stufen`), Ablauf
  (`.ablauf`), Risikosatz (`.risiko-satz`); die neuen Bauteile gleiten herein (js/main.js); tote Regeln der alten
  Seite entfernt (`.statement-liste`, `.statement + .note`, `.creed + .note`, `.creed-say + .creed-say`); der
  Kontaktsatz aller Kontaktkästen höchstens 58ch breit. Sein neuer Rechtshinweis steht in der Fußzeile ALLER Seiten
  mit diesem Bauteil (18 DE, 15 EN, auch Impressum und Datenschutz). Meta-Beschreibung = sein erster Satz; Sitemap 28.11. Patch
  `JKHD-Pruefwerkzeuge/patch_was_wir_machen_neu.py`, Prüfer `was-wir-machen/wortlaut_pruefen.py`, Fotos
  `fotos/was-wir-machen-neu`.
- **Zertifikate: zwei Urkunden von GFT** (28.11.2026, Stempel 20261128a): Julian schickte zwei Bilder in den Chat
  („kannst du die auch hochladen ?“; Wortlaut unter Herkunft). Beide „Certificate — Challenge Completed“, „presented
  to Julian Kaiser“, einmal „100K Challenge“ (Date 2026-11-04), einmal „25K Challenge“ (Date 2026-11-13); Aussteller
  nur als Logo „GFT“, deshalb Kicker „GFT“. Vierte und fünfte Karte am Ende des Rasters (Firmen in der Reihenfolge
  ihrer ersten Urkunde, je Firma nach Datum), DE und EN gleich gebaut, Felder nur Konto und Ausgestellt. Bilder aus
  den Chat-Anhängen (WebP 1060 × 1060) als JPEG 90 ohne Metadaten: `assets/zertifikate/gft-challenge-100k-2026-11-04.jpg`
  und `gft-challenge-25k-2026-11-13.jpg`. Das Raster hat jetzt höchstens drei Spalten (`.zert-raster`): mit vier
  Spalten ab 1528 px stand die 25K-Karte allein in der zweiten Reihe; jetzt 3 + 2 wie bei 1164–1527 px, schmaler
  unverändert. Sitemap-Datum beider Seiten 28.11. Patch
  `JKHD-Pruefwerkzeuge/patch_zertifikate_gft.py`, Quellen `zertifikate/quellen`, Fotos `fotos/zertifikate-gft`.
- **Zertifikate: zweite Lucid-Urkunde** (09.11.2026, Stempel 20261109a): Julian schickte das Bild aus seinen
  Downloads („Kannst du … das auch bei Zertifikate Hinzufügen ?“; Wortlaut unter Herkunft). Lucid Trading „Funded
  Account — Evaluation completed by Julian Kaiser“, Account Type LucidPro 25K, 2026-11-09, unter dem QR-Code die
  Kennung YCZC-RND3-FCPN-TNX1-0H1G. Dritte Karte im Raster, direkt nach der ersten Lucid-Urkunde (16.09.2026), DE und
  EN gleich gebaut, die Kennung in der Mono-Schrift (`.zert-code`; passt auch in die schmalste zweispaltige Karte
  von 340 px in eine Zeile, bricht bei größerer Schrift an einem Bindestrich um). Bild neu kodiert wie die erste
  Lucid-Urkunde (JPEG 85, 1500 × 1075, ohne Metadaten): `assets/zertifikate/lucid-funded-account-lucidpro-25k-2026-11-09.jpg`.
  Sitemap-Datum beider Seiten 09.11. Patch `JKHD-Pruefwerkzeuge/patch_zertifikat_lucid2.py`, Quelle
  `zertifikate/quellen`, Fotos `fotos/zertifikate-lucid2`.
- **Handy-Menü: rollt in sich, Seite steht still, „KI Fragen“ statt Blase** (01.11.2026, Stempel 20261101a):
  Julian am Handy: „wenn ich oben aufs Menü drücke, ist erstens die KI-Frageblase im Weg, und wenn ich
  runterscrolle, scrollt der Hintergrund, aber nicht die Menüleiste“ (Wortlaut unter Herkunft). Gemessen: das
  Menü ist 761 px hoch und hängt an der klebenden Kopfzeile — bei 375 × 812 lag der Kontakt-Knopf unter dem
  Rand (818 px), auf einem iPhone SE (667 px) fehlten 165 px, und die Blase (748–796 px) stand über den unteren
  Zeilen. Seither: `.site-nav` unter 1141 px mit `max-height: calc(100dvh − Kopfzeile)` und `overflow-y: auto`
  (rollt in sich); solange das Menü offen ist, trägt `<html>` die Klasse `menue-offen` — die Seite dahinter
  steht still (`overflow: hidden`, `touch-action: none`, `--menue-rand` ersetzt eine verschwindende Rollleiste)
  und die Blase ist ausgeblendet. Dafür legt js/main.js im Menü vor Impressum/Datenschutz den Punkt
  „KI Fragen“ / „AI questions“ an (`.nav-ki`, Symbol der Blase): ein Tipp schließt das Menü und öffnet die
  Blase wie der Knopf unten rechts. Ab 1141 px ändert sich nichts (Klappfeld, Blase bleibt, Punkt
  ausgeblendet). Patch `JKHD-Pruefwerkzeuge/patch_menue_handy.py`, Fotos `fotos/menue/`.
- **Startseite, Hero nach Julians Vorgaben** (31.10.2026, Stempel 20261031k): er reichte eine Gestaltungsbewertung
  mit drei Punkten ein. (1) Die Hauptüberschrift „Quantitative Systeme.“ steht jetzt in der Hausschrift Manrope
  (`.hero-voll h1`: var(--sans), 700, -0.035em) statt in der Serife — nur der volle Hero der Startseite (DE/EN), die
  404-Seite und alle Seitentitel bleiben in der Serife. (2) Das Marken-Lockup unter der Überschrift ist weg („doppelt
  gemoppelt“ zur Kopfzeile); an seiner Stelle der Spruch der Fußzeile als `.hero-sub`; js/universum.js tastet den
  Spruch mit ab, die Abtastung von Zeichen und Strich des Lockups und die `.hero-brand`-Regeln sind entfernt.
  Julian danach: „es fehlt jetzt irgendwie das Logo“ — seitdem stehen die drei Balken allein (ohne Wortmarke,
  `.hero-zeichen`, 52 px = das Doppelte der Kopfzeile) zwischen Überschrift und Spruch; universum.js tastet sie
  mit ab (Patch `patch_startseite_zeichen.py`). Nach dem Live-Blick dann: „der Spruch wieder weg und dafür das
  Logo nochmal 50 % größer“ — Spruch raus, Zeichen 78 px (Patch `patch_startseite_zeichen_gross.py`). Und nach
  dem nächsten Live-Blick: „die Striche noch etwas größer“ — Zeichen 104 px, das Vierfache der Kopfzeile, Abstände
  unverändert (Patch `patch_startseite_zeichen_groesser.py`).
  (3) Favicon: war bereits eingebunden (favicon.ico/.svg/-96/-192, apple-touch-icon; live 200) — keine Änderung.
  Patch `JKHD-Pruefwerkzeuge/patch_startseite_hero.py`, Fotos `fotos/startseite/`.
- **„Unternehmen“ komplett in Julians Textfassung** (31.10.2026, Stempel 20261031g): Julian lieferte beide Texte
  als Dateien (`unternehmen_de.md`, `company_en.md`; Kopien in `JKHD-Pruefwerkzeuge/unternehmen/quellen/`): „und das
  bei Unternehmen bitte ersetzen“. Wortlaut unverändert (zwei Tippfehler korrigiert: „Propriatäre“ → „Proprietäre“,
  „; Autorisierte Partner“ → „; autorisierte Partner“). Verpackung: Kopf `.page-head`, „Profil“ als `.about` mit
  seinen vier H3 als `.founder-subhead`-Labels, Dreierliste und Abgrenzungsliste als `ul`, seine Tabelle „Auf einen
  Blick“ als `.about-facts`; „Grundsätze“ `.creed`, „Der Gründer“ `.founder-card`; Überschriften ohne Kicker; Links
  auf Kontaktformular/Partnerzugang sind Verpackung. Weg: der Hinweis-Kasten auf Prüfungen/Sicherheit (alte Fassung
  in der Git-Historie, b32fdb9). Beschreibungen (meta/og) aus seinen Sätzen gekürzt, Sitemap lastmod. Patch
  `JKHD-Pruefwerkzeuge/patch_unternehmen_text.py`, Fotos `fotos/unternehmen/`.
- **„Was wir machen“ komplett in Julians Textfassung** (31.10.2026, Stempel 20261031f): Julian lieferte beide Texte
  als Dateien (`was_wir_machen_jkhd.md`, `what_we_do_jkhd.md`; Kopien in `JKHD-Pruefwerkzeuge/was-wir-machen/quellen/`):
  „ändere den Text in das, was hier steht … verpacke es schön, damit es gut aussieht, aber ändere nicht den Text.“
  Wortlaut unverändert übernommen (zwei Tippfehler korrigiert: „Tikebene“ → „Tickebene“, „Handeltag“ → „Handelstag“).
  Verpackung: Kopf als `.statement` mit Absätzen und Zweierliste (`.statement-liste`), IP-Kasten als `.note`, „Das
  Projekt“ und „Fail-Safe & Sicherheit“ als `.creed`-Karten, „Regeln der Firmen“ und „Weg einer Idee“ als `.steps`,
  „Risikoprofil“ als `.section-head` + `.prose`; seine Überschriften sind die Abschnittstitel (ohne Kicker). Damit
  ersetzt: Bäcker-Kasten, Annahme-Kasten, „Sperren“ und „Wie groß ist das Risiko?“ (Fassung in der Git-Historie,
  c142fa8). Beschreibungen (meta/og) aus seinen Sätzen gekürzt. Patch `JKHD-Pruefwerkzeuge/patch_was_wir_machen_text.py`,
  Fotos `fotos/was-wir-machen/neu-*`.
- **Abschnitt „Wie groß ist das Risiko?“** (31.10.2026, Stempel 20261031e): Julian: „JKHD wird oft gefragt, wie
  hoch das Risiko ist …“ (vollständig unter Herkunft); auf was-wir-machen.html + en/what-we-do.html nach den
  Sperren, `.section-head` + `.prose`, Anker `#risiko`; die Sätze auf seinen Wunsch geglättet, Inhalt seiner.
  Patch `JKHD-Pruefwerkzeuge/patch_was_wir_machen_risiko.py`, Fotos `fotos/was-wir-machen/risiko-*`.
- **Neue Seite „Zertifikate“** (31.10.2026): Julian: „eine neue Seite mit Zertifikaten, die das System bereits
  von den Firmen erhalten hat.“ zertifikate.html + en/certificates.html: je Urkunde eine Karte — FundedNext
  Futures „Certificate of Appreciation — Rising Trader“ (Futures Rapid Pro Challenge $100K, Issue Date
  05/09/2026, aus seiner PDF gerendert, Original-PDF verlinkt) und Lucid Trading „Lucid Funded Account —
  Evaluation completed“ (LucidPro 25K, 2026-09-16); dazu der Abschnitt „Nachweise“ mit der Tradesyncer-Karte
  vom 29.10. (fünf Konten bei Apex, MNQ — ausdrücklich kein Zertifikat, die Zahlen sind die der Plattform).
  Neuer Bauteil `.zert*` im CSS, Menüpunkt und Fußzeile auf allen Seiten, Sitemap, Stempel 20261031d. Patch
  `JKHD-Pruefwerkzeuge/patch_zertifikate.py`, Quellen `zertifikate/quellen`, Fotos `fotos/zertifikate`.
- **„Was wir machen“ erklärt das ganze Projekt** (31.10.2026): Julian: „wirklich erklären, was wir machen —
  das komplette Projekt, dass wir Prop-Firmen-Gelder verwalten, mit einer Kaufkraft bis zu 28 Mio, und dass
  der Algo die Regeln einhalten muss, jede auch so kleine AGB-Bedingung.“ Dazu: „alle Firmen aufzählen:
  FundedNext, Topstep, Apex, Lucid, The5ers, TPT und FTMO; alle Konten zusammen 28.000.000 €; Konten von
  50.000 $ bis 300.000 $, die ich durch ein System handle und mich dabei an jede Regel halte.“ Und: „eine
  einzige vollständig ausgelastete Position bewegt 560.000.000 € Marktvolumen, eine abgeschlossene Transaktion
  mehr als 1 Milliarde US-Dollar, täglich mehrere Milliarden Dollar — oft nicht am echten Markt, weil die internen
  Systeme der Firmen die Trades nicht live schicken; nur ein Vorteil.“ was-wir-machen.html und
  en/what-we-do.html: neuer Kopfsatz und Absatz (Prop-Firma, Konto, Gewinnteilung, die sieben Firmen, die
  Kontogrößen, 28.000.000 € Wert, die zwei Aufgaben des Systems), neuer Abschnitt „Das Projekt“ (vier
  Creed-Karten, darunter das Marktvolumen) und neuer
  Abschnitt „Regeln der Firmen“ (sechs Schritte: Verlustgrenzen, Konsistenz, Mengen/Märkte/Zeiten, Verbotenes,
  Auszahlungen, Regeländerungen mit dem AGB-Wächter); „Weg einer Idee“ und „Sperren“ unverändert, jetzt mit
  den Ankern `#weg` und `#sperren`; Beschreibungen (meta/og) und sitemap-lastmod neu. Kein neues CSS.
  Nachtrag (vierte Nachricht, Stempel 20261031c): Kasten „Was davon den echten Markt erreicht — eine Annahme,
  keine Messung“ unter den Projekt-Karten (interner Ausgleich bei den Firmen; etwa 20 von 28 Millionen bzw. 400 von
  560 Millionen intern, etwa 8 bzw. 160 Millionen am echten Markt über verschiedene Broker; Co-Location der Firmen;
  Marktwert und Besitzrecht bei den Firmen; Ausführung über mehrere Börsen), neue Regel `.creed + .note`,
  Patch `patch_was_wir_machen_annahme.py`.
  Messgerät/Fotos: `JKHD-Pruefwerkzeuge/fotos/was-wir-machen`, Patch `patch_was_wir_machen.py`.
- **Der Name ausgeschrieben** (31.10.2026): Julian: „JKHD bedeutet Just Know How to Dominate.“ In jeder Marke
  (Kopfzeile, Hero, Fußzeile, Ohne-JS-Zeichen, 32 Seiten) tragen die Anfangsbuchstaben J, K, H, D der zweiten
  Zeile jetzt die Textfarbe (`.brand-line2 b`, nur Farbe — die Punktkopie des Heros bleibt zeichengenau); das
  Wort JKHD ist ein `<abbr title="Just Know How to Dominate">`; die Marken-Links heißen für Vorleser „JKHD
  (Just Know How to Dominate) — Startseite/Home“; Unternehmen/Company bekamen die Zeile „Name“ in „Auf einen
  Blick“ und den Satz „JKHD steht für …“ / „JKHD stands for …“; die Strukturdaten der Startseiten `alternateName`
  und `slogan`; die beiden Leinwand-Zeichen (Schluss der Bildlauf-Seiten, Monitor im Universum) zeichnen die
  Initialen ebenso hell. Messgerät/Fotos: `JKHD-Pruefwerkzeuge/fotos/name-jkhd`, Patch `patch_name_jkhd.py`.
- **Zeilenhöhen der 28-px-Titel, KaTeX-Schriften vorgeladen** (Loop 2, 5.1, 30.10.2026): Creed-Karten-h3 und
  Partnerkasten-/Partnerkarten-h2 mit der Zeilenhöhe ihrer Größe (`--lh-h3`) statt der ihrer Tag-Stufe; die sechs
  Formelseiten laden `KaTeX_Main-Regular` und `KaTeX_Math-Italic` vor (kein 2-px-Sprung der Kopfformeln beim Laden).
- **Restposten aus dem Nachher-Inventar** (Loop 2, 5.1, 30.10.2026): Partner-Kicker und 404-Marke im Label-Muster
  (600), alle Serifen-Titel in h3-Größe mit einer Laufweite (`--ls-h3`) und Schnitt 500 (Prose-h2, Start-Schicht,
  Kontakt-Kacheln, Profil-Lead), Gründername mit Titel-Zeilenhöhe.
- **Universum, zwei Kanten** (Loop 2, A4/A8/4.3, 30.10.2026): die Punktkopie der Hero-Schrift sitzt jetzt auf der
  Grundlinie (textBaseline alphabetic + fontBoundingBoxAscent) statt 0,1 em zu hoch — kein Doppelbild mehr beim
  Auflösen; am Nordpol der Erde blenden Tag- und Wolkentextur ab 74° Breite auf eine längenunabhängige Farbe
  (keine Sternstreifen).
- **Hover und Druck je Bauteil** (Loop 2, A4/4.2, 30.10.2026; Messgerät `hover_messung.js`): Druck überall
  Skalierung 0,98 in 0,08 s (Knöpfe, Kacheln, Spielknöpfe, Menüknopf — vorher 0,99 / 0,97 / ohne), Links überall
  Deckkraft 0,7 in 0,08 s (vorher nur Fußzeilen-Navigation), Kopfzeilen-Knopf ohne Link-Deckkraft, Menüknopf
  mit Hover-Fläche.
- **Einblendungen** (Loop 2, A4/4.1, 30.10.2026): der Beobachter staffelt, was zusammen ins Bild kommt (70 ms je
  Stufe, höchstens fünf), ein Element allein erscheint sofort (vorher fester Versatz aus der Rasterreihenfolge);
  Seitenköpfe zeigen Kicker, Titel, Lead und Aktion nacheinander wie der Hero (80-ms-Stufen); Hero-Stufen
  0,08/0,16/0,24/0,32 s.
- **Englische Seiten gespiegelt geprüft** (Loop 2, 3.9, 30.10.2026): 14 Seiten × 4 Kombinationen, Typografie,
  Ruhe, Bildlauf (3 × 2) und Startseite ohne Befund; gefunden und behoben (DE wie EN): Formelkasten-Titel schmal
  15 statt 13 px, Witwe in zweizeiligen Kastentiteln (`text-wrap: balance`).
- **Impressum, Datenschutz, 404** (Loop 2, A2/A5/A6/3.8, 30.10.2026): Prose-h2 mit 48 px Luft (die erste ohne),
  404-Hero und -Fußzeile über Klassen statt Inline-Stilen (`.hero-404`, `.ohne-linie`), Marke `.pill` als 32-px-
  Element mit Gap 8.
- **Kontakt, Partnerzugang, Partnerseite im Raster** (Loop 2, A2/A5/3.7, 30.10.2026): Formular (Feld-Gap 8,
  Feldzeile 24, Textfeld 128, Auge-Icon 16), Kacheln 192 / 152, Schritt-Balken 24, Module und Dateien (Gaps 8,
  Abzeichen 1/8), Krone 32 × 24 wie ihr viewBox — vorher 15 Werte neben dem Raster.
- **Unternehmen** (Loop 2, A2/A5/A6/3.6, 30.10.2026): alle Mono-Auszeichnungen der Seite (Auf einen Blick,
  Rolle, Zwischentitel) im Label-Muster 11 / 600; Eckdaten-Kasten `--pad-panel`; Rollenzeile 8, Zwischentitel 24,
  Creed-Kostenlabel 8, Geisterziffer −16 (Raster); Profil-Lead schmal in h4-Größe statt h3.
- **Mathematik-Seiten** (Loop 2, A2/A5/A6/3.5, 30.10.2026): schmal maskiert eine senkrechte Maske die
  Hintergrundformeln des Kopfs hinter Kicker, Titel und Lead (oben bleiben sie klar; vorher liefen sie unter dem
  Titel hindurch); Inhaltskarte 32 px, Listenpunkte 8 px, Einstiegskarten `--pad-card`, Inhalts-Titel im
  Label-Muster. Formelkästen (Haarlinie, Mono-Titel, KaTeX) blieben wie seit Loop 1.
- **Simulation im Raster** (Loop 2, A2/A3/A5/3.4, 30.10.2026): Brett, Tafeln, Handel, SL/TP, Protokoll,
  Bestenliste, Podest und Statistik ohne Werte neben dem 4-px-Raster (vorher 41: 6, 20, 28, 46, 62, 76, 92 …),
  Brett-Innenabstand `--pad-card`, SL/TP-Fokusring wie jedes Feld, Start-/Ende-Schicht mit Schatten-3 + Kante,
  Podest 80 / 96 px mit Pokal 32 / 40.
- **Bildlauf-Seiten: eine Strichstärke je Rolle** (Loop 2, A8/3.3, 30.10.2026): in `js/bildlauf.js` und
  `js/bilder-*.js` nur noch 1 (Haarlinie), 1,5 (Kurve, Linie, Icon) und 2 (Rahmen) statt sieben Werten; der
  Prozess-Chip nimmt die Caption wie jede Beschriftung. Farben aus den Tokens, Beschriftungen skaliert, DPR ≤ 2.
- **Was wir machen** (Loop 2, A6/3.2, 30.10.2026): Seitentitel (`.statement-lead`) auf h1-Stufe wie jeder
  Seitenkopf (vorher h2-Stufe, so groß wie die Abschnitte darunter), Kicker 16 px; auf dem Handy steht die
  Schritt-Ziffer über dem Titel und der Text nimmt die volle Breite (vorher 235 px neben der 76-px-Spalte).
- **Startseite: Kopfzeile über dem All** (Loop 2, A6/3.1, 30.10.2026): sobald der Vorspann den Grund dunkel
  gemacht hat (`v ≥ 0,3`), setzt `js/universum.js` `html.ist-im-all`; Kopfzeile und Fragen-Blase tragen dann die
  Nacht-Töne (Tokens am Element, weich überblendet) statt als Papierbalken über dem Universum zu stehen;
  zurück, sobald der Abschnitt den Schirm verlässt. Marken-Lockups (Kopfzeile, Hero) und `.hero-sub` aus der
  Skala, Hero-Ränder aus dem Raster.
- **Fußzeile und Fragen-Blase** (Loop 2, A4/A5/2.8–2.9, 30.10.2026): Fußzeile als eigene ruhige Fläche
  (`--wash-1`), Links als Caption in 32-px-Zeilen, Rechtstext und Schlusszeile aus dem Raster, unten 96 px;
  schmal zwei Spalten statt einer 1.300 px langen. Fragen-Blase gleitet auf (400 ms, Auslauf) und zu (240 ms,
  Einlauf; `hidden` erst nach `transitionend`, bei reduzierter Bewegung sofort), Kopf 56 px mit 32-px-
  Schließen-Knopf, Eingabe aus der Skala, Senden wie jeder Primär-Knopf, FAQ-Link im Textlink-Muster.
- **Labels, Felder, Hinweiskästen** (Loop 2, A5/2.4–2.6, 30.10.2026): ein Label-Muster (Mono 11 px, 600, gesperrt,
  Großbuchstaben — auch die Fußzeilen-Titel und alle dt), Felder 48 px fest mit weichem Fokusring (3 px, Tinte 6 %),
  Hinweiskasten 16/24 aus dem Raster.
- **Menü gleitet** (Loop 2, A4/2.7, 30.10.2026): Menüfeld (schmal) und Klappfeld (breit) öffnen mit Deckkraft + 8 px
  in 400 ms (Auslauf-Kurve) und schließen mit Einlauf-Kurve, Schatten-3; unsichtbar = `visibility: hidden`
  (nicht fokussierbar), ohne JavaScript offen wie bisher. Kopfzeile bleibt 74 px — eine Verdichtung beim
  Scrollen würde die klebende Universum-Bühne und die Ankerziele verschieben.
- **Textlinks und Karten** (Loop 2, A5/2.2–2.3, 30.10.2026): ein Textlink-Muster (Unterstrich 1 px, 4 px Versatz,
  ruhige Linienfarbe, Hover Tinte; `.textlink` für neue Stellen) statt neun border-bottom-Regeln; Karten-
  Innenabstände `--pad-card` 24 px, `--pad-card-sm` 16 px, `--pad-panel` 32 px.
- **Knöpfe** (Loop 2, A5, 30.10.2026): drei Stufen (`.btn-primary`, `.btn-ghost`, `.btn-text`/`.partner-textknopf`)
  in zwei Größen (48 / 40 px feste Höhe), Icon 16 px, Hover 2 px + Schatten, Druck 0,98; Fragen-Knopf, Senden,
  Kopfzeile und Spiel-Knöpfe nehmen dieselben Höhen (vorher 15 Varianten, Höhen 36–54 px).
- **Feinheiten** (Loop 2, A7, 30.10.2026): Tap-Highlight aus, `scroll-margin-top` für Ankerziele, deutsche
  Silbentrennung im Fließtext (`:lang(de)`, nicht in Titeln/Knöpfen/Code), typografische Anführungszeichen für
  `<q>`, Tabellenziffern in Zahlenspalten, Safe-Area-Ränder (Container, Fragen-Blase), Touch-Ziele ≥ 44 px bei
  grobem Zeiger.
- **Bewegung** (Loop 2, A4, 30.10.2026): Dauern 160/240/400/700 ms (`--t-kurz/-mittel/-feld/-lang`), drei
  Kurven (`--ease`, `--ease-out` für Erscheinendes, `--ease-in` für Verschwindendes), Einblenden 16 px mit
  Auslauf-Kurve, Staffelung 70 ms, Druckzustand 0,98 auf Knöpfen/Kacheln/Spiel-Knöpfen (`:active`).
- **Flächen, Haarlinien, Schatten** (Loop 2, A3, 30.10.2026): `--line`/`--line-strong`, `--shadow-1…3` (zwei
  Lagen, je Modus), `--edge` (Lichtkante): Karten ruhen mit Haarlinie + Schatten-1, heben sich im Hover
  2 px mit Schatten-2 (vorher Tintenrahmen + 3 px); Knöpfe und Fragen-Blase ebenso. Radius bleibt 2 px.
- **Raster und Zeilenhöhen** (Loop 2, A1/A2, 30.10.2026): Abstands-Token `--s-1` … `--s-11` (4–160 px), alle
  padding/margin/gap-Werte auf das 8-px-Raster (21 Fremdwerte wie 10, 14, 18, 22, 26, 30, 44, 54, 90, 110 px
  gerundet), Zeilenhöhen und Laufweiten aus den Token der Skala (`--lh-*`, `--ls-*`, `--ls-wide`).
- **Typografie-Skala** (Loop 2, A1, 30.10.2026): zehn Größen als Token im `:root` (`--fs-display` … `--fs-label`,
  fließend 375–1920 px) mit Zeilenhöhen/Laufweiten je Rolle; alle `font-size`-Deklarationen nehmen ein Token
  (`design_inventar.js`: vorher 67 Schrift-Kombinationen auf dem Laptop). Ausgenommen Marken-Lockup, Geisterziffern,
  KaTeX, 16-px-Eingabefeld der Fragen-Blase.
- **Zeilenlängen** (Loop 29.10.2026, Punkt 4.1): Fließtext höchstens ~75 Zeichen je Zeile — `.step-row p`,
  `.founder-card p`, `.about-text p`, `.about-lead`, `.statement-more`, `.prose`, `.fs-absatz`/`.fs-liste`,
  `.sp-regel-algo` mit Maximalbreiten in ch (vorher 76–111 Zeichen, `typografie_messung.js`); Witwe
  „Hier liegen keine Kundenakten.“ mit geschütztem Leerzeichen.
- **Kontrast der Kaufen/Verkaufen-Unterzeile** (Loop 29.10.2026, Punkt 4.2): reines Weiß statt 85 % —
  vorher 4,0–4,4:1 auf Blau/Rot, jetzt ≥ 5:1 (`tastatur_messung.js`, 87 Ladungen: einziger echter
  Kontrastbefund; Tab-Weg, Fokusrahmen und Vorlesetexte überall in Ordnung).
- **Partnerkasten: Kopf je Zustand** (Loop 29.10.2026, Punkt 2.1): `kopfZustand()` in js/main.js — im
  Ruhezustand der Einleitungsabsatz, in den Schritten eine Zeile mit zwei Balken („Schritt 1 von 2 ·
  Ihre Adresse“ / „Schritt 2 von 2 · Code aus der E-Mail“), beim Fragebogen der Titel „Anfrage“
  (`.partner.is-schritt`, `.partner-schritt`). Zustände fotografiert mit `zustaende.js` +
  `partner_schritte.json` (nachgebauter Server als fetch-Stub) in JKHD-Pruefwerkzeuge.
- **Übergänge vereinheitlicht** (Loop 29.10.2026, Punkt 1.8): drei Dauern als Token (`--t-kurz` 0,2 s,
  `--t-mittel` 0,3 s, `--t-lang` 0,8 s) und überall die Hauskurve `--ease`; `.btn` nennt seine
  Eigenschaften statt `all`. Vorher 26 verschiedene Angaben.
- **Spielregeln gegliedert** (Loop 29.10.2026, Punkt 1.5): jede Regel trägt eine Mono-Nummer über dem
  Titel (CSS-Zähler `regel`, kein HTML), mehr Luft je Karte, Absatz mit Zeilenhöhe 1,65 — Texte
  unverändert.
- **Geisterziffern der Creed-Raster** (Loop 29.10.2026, Punkt 1.7): die Überschrift hält rechts den
  Platz der Ziffer frei (`padding-right` 5,2 rem, schmal 4 rem) — vorher lief sie auf dem Handy unter
  die Ziffer.
- **Formelkästen** (Loop 29.10.2026, Punkt 1.4): `.fs-box` mit Haarlinie und Mono-Titelzeile statt
  Tintenrahmen und gefülltem Kopfbalken — nur CSS, die vier Formelseiten bleiben unangetastet;
  Mathe in einem Titel bleibt ungesperrt (`.fs-box-titel .katex`).
- **Schluss des Universums** (Loop 29.10.2026, Punkt 1.3): Halle, Tisch, Monitor und Rechner mit
  Licht und Material; am Ende gehen erst die Formeln aus, dann das Zeichen; das Schwarz kommt
  von den Rändern her und der Schirm geht als Letztes aus, der Spruch erst auf Schwarz
  (`startseite_fotos.js`, Stellen q und e).
- **Brett von Anfang an sichtbar** (Loop 29.10.2026, Punkt 1.15): das Brett steht nicht mehr auf
  `hidden`, bis js/spiel.js läuft — sonst sprangen die Regeln beim ersten Bild um 16 % der
  Bildschirmhöhe (`ruhe_messung.js`). Ohne JavaScript versteckt es `html:not(.js) .sp`.
- **Statistik über der Bestenliste** (14.10.2026, Julian: „wie viele es
  schaffen, und wie viele Versuche man braucht“): zu Ende gespielte Partien,
  Siege mit Anteil und die mittlere Zahl der Anläufe bis zum ersten Sieg —
  Summen aus der Antwort von `bestenliste` (`statistik`), die der Server aus
  den Ergebnis-Meldungen (`bestenliste_ende`) zählt. Ohne Server oder ohne
  eine einzige Partie bleibt der Block (`.sp-besten-statistik`) verborgen.
  Die Anläufe zählen nur innerhalb eines Seitenaufrufs (nichts wird im
  Browser gespeichert), das Mittel ist also eher zu klein als zu groß.
- **Kein Vergleichssatz mit Simulationszahlen** (14.10.2026): Julian wollte erst
  1.000 simulierte Partien in der Statistik, dann den Satz wieder weg — unter der
  Statistik steht nichts Simuliertes. Erfundene Partien oder ausgedachte Gewinner
  kommen nicht in Statistik oder Liste (Messung dazu liegt in
  `C:\Quant Arbeit\JKHD-Spiel\messungen\`).
- **Gold, Silber, Bronze und Podest** (14.10.2026, Julian): die drei Schnellsten
  tragen in der Liste einen Pokal vor dem Rang in Gold, Silber oder Bronze
  (`--gold`, `--silber`, `--bronze`, Klassen `ist-gold` …); daneben steht ein
  Podest (`.sp-podest`, am Laptop rechts neben der Liste, am Handy darüber)
  mit Kranz, Pokal, Name und Zeit je Platz. Pokal und Kranz sind SVG-Symbole
  in `simulation.html` (`.sp-symbole`), eingesetzt über `use href`; ein Platz
  ohne Eintrag zeigt einen Strich, ohne jeden Eintrag bleibt das Podest
  verborgen. Das Podest ist für Vorleser ausgeblendet (die Liste sagt dasselbe). Die Texte sagen nicht,
  dass JKHD Gold oder einen anderen Markt handelt, und der Gegner ist
  ausdrücklich ein vereinfachter Spiel-Algorithmus, nicht das Handelssystem.
- **Messung und Abstimmung** liegen außerhalb dieses Repositorys in
  `C:\Quant Arbeit\JKHD-Spiel` (README dort): `balance.js` belegt mit
  Tausenden simulierten Runden, wie stark der Algo ist (seit 10.10.2026 fast
  unschlagbar: menschenaehnliche Strategien gewinnen im Mittel unter 3 %),
  `pruefung.js` prüft den Motor. Nach jeder Änderung am Motor beide laufen
  lassen, dann den Versionsstempel hochzählen.
- Die KI der Fragen-Blase kennt die Simulation seit 11.10.2026 (eigener
  Abschnitt im Wissen des Servers).

## Partnerzugang — Server läuft unter https://api.jkhd.de

**Seit 10.12.2026 (Stempel 20261210b) laufen Anmeldung und Anfrage in einem Fenster über der Seite** (siehe „Partnerzugang
im Fenster“ im Abschnitt zur High-End-Fassung): Die Kästen des Partnerzugangs zeigen unten je einen Knopf, und die
Formulare und Schritte, die dieser Abschnitt beschreibt, stehen im Fenster. Abläufe, Texte und Server-Aufrufe sind
dieselben geblieben.

Seit 28.11.2026 stehen auf `partnerzugang.html` / `en/partner-access.html` ZWEI Kästen nebeneinander:
`data-modus="anmelden"` (zeigt sofort das Anmeldeformular aus Julians Entwurf: Adresse, Passwort optional,
„Anmelden“ = Passwort- bzw. Code-Weg wie unten, „Einmalcode anfordern“ = Code-Weg direkt) und
`data-modus="anfrage"` (Fragebogen des Entwurfs: Kategorie, Name & Organisation, geschäftliche Adresse,
Kurzbeschreibung → `POST {api}/anfrage` mit Rolle `firma`/`quant`, Anliegen `zugang`, Kategorie als erste Zeile
der Nachricht; kein Datei-Upload, den der Server nicht annimmt; ohne Server das Mailprogramm). `js/main.js`
bedient jeden Kasten für sich (feste Feld-IDs: je Seite höchstens ein Anmelde-Kasten und ein Fragebogen). Die
Server-Aufrufe aller Kästen (auch auf der Kontaktseite) haben ein Zeitlimit: 12 s, `/code` und `/anfrage` 30 s
(dort sendet der Server Mails selbst per SMTP); `zeitlimitSignal()` ersetzt `AbortSignal.timeout`, wo es fehlt.
Aus dem Zurück-Cache baut sich ein Kasten neu auf (ohne Fokus); der offene Fragebogen bleibt mit seinen Eingaben
stehen. Bekannt und wie bisher (auch auf der Kontaktseite): Kommt die Seite nach `#partner-passwort` aus dem
Zurück-Cache, ist der Merker weg — nach der Anmeldung steht die Passwortkarte dann nicht oben.
Ohne `data-modus` bleibt der Kasten wie früher — so auf `kontakt.html` / `en/contact.html`. Bis 28.11.2026 stand
derselbe Kasten „Nur für Partner“ auch auf dem Partnerzugang (eigene Seite seit 26.09.2026, unten nach
„Mindestvoraussetzungen“). Das Folgende beschreibt den Kasten der Kontaktseite. Für den Anmelde-Kasten des
Partnerzugangs gilt es ebenso, mit drei Unterschieden: Dort steht gleich das Formular (ohne „Schritt 1 von 2“,
im Code-Schritt dann „Schritt 2 von 2“). Statt „Abbrechen“ gibt es „Einmalcode anfordern“ — den Code-Weg, der
selbst keinen Merker setzt (ein gesetzter bleibt stehen: nach `#partner-passwort` oder nach „Passwort vergessen?“
und „Andere Adresse“; ein „Abbrechen“, das ihn zurücknimmt, gibt es dort nicht). „Passwort vergessen?“ steht seit
29.11.2026 auch dort unter dem Passwortfeld (Code-Weg mit Merker, danach die Passwortkarte oben), nur ohne den
Satz „Noch kein Passwort? …“. Und nach einem falschen Passwort kommt kein Zusatzknopf „Code per E-Mail schicken“.
Wer schon
angemeldet ist, sieht statt „Anmelden" den Knopf „Zur Partnerseite". Der Kasten (ein
Knopf „Anmelden", in Tinte gesetzt) führt den Ablauf **E-Mail eingeben → Code
per E-Mail → Code eingeben → weiter auf `partner.html`**. Seit 25.09.2026 steht
im selben Formular ein freiwilliges Passwortfeld: leer = genau der Code-Weg von
vorher, gefüllt = `POST {api}/passwort_login`. „Passwort vergessen?" ist der
Code-Weg mit einem Merker (Modulvariable, kein Speicher), danach öffnet
`partner.html#neues-passwort` die Passwortkarte oben. Festlegen, ändern und
entfernen geschieht auf der Partnerseite (Karte „Anmeldung"); ohne das bisherige
Passwort nur in den ersten 15 Minuten nach einer Anmeldung per Code.
`partnerzugang.html#partner-passwort` öffnet den Kasten mit gesetztem Merker (dorthin
führt „Abmelden und Code anfordern" von der Partnerseite). Die Partnerseite
(`partner.html` / `en/partner.html`, `noindex`, nicht im Menü und nicht in der
Sitemap) zeigt die hinterlegten Daten und darunter in einem roten Kasten die
**VIP-E-Mail-Adresse** — verdeckt, bis der Partner sie aufdeckt. Die Adresse
steht in keiner Datei dieser Website; sie kommt nur vom Server an Angemeldete.
Dazwischen der **VIP-Bereich „Zugänge"**: der Katalog aus `api-daten/vip.json`
des Servers (je Modul `id`, `name`, `kurz`, `kurz_en`, `neu`, `status`
`anfrage`|`bald`, optional `link`), je Partner die `freigaben` aus
`partner.json`. Freigeschaltete Module zeigen „Öffnen" (wenn `link` gesetzt),
anforderbare ein Häkchen, `bald` nur den Status (`bald` schlägt eine Freigabe);
„Auswahl anfordern" öffnet per `mailto:` das E-Mail-Programm mit den gewählten
Modulen an die VIP-Adresse. Der Server gibt `link` nur für freigeschaltete
Module heraus.
Frontend: `js/main.js`, Abschnitte „Partnerzugang" und „Partnerseite".
Daneben „Anfrage": ein fester Fragebogen (Name, E-Mail, Rolle, Anliegen,
Profil, Nachricht — `FRAGEN()` in `js/main.js`). **Seit 24.09.2026 geht er an
den Server** (`POST {api}/anfrage`): der leitet die Anfrage an `service@`
weiter und schickt dem Einsender sofort eine Eingangsbestätigung mit der
Zusage von 24 Stunden (Julians Wunsch; Absender `service@`). Die Auswahlfelder
senden **stabile Schlüssel** (`quant|trader|firma|anderes` bzw.
`partnerschaft|austausch|zugang|anderes`), nicht die übersetzten
Beschriftungen — sonst könnte die Prüfung auf der englischen Seite nie
greifen. Der alte Weg über das E-Mail-Programm ist der **Rückfall**: ohne
`data-api`, bei Netzfehler, Zeitüberschreitung (12 s) oder `502` öffnet sich
wie früher das Mailprogramm mit dem fertigen Text, dazu ein „Text
kopieren"-Knopf — so verliert niemand, was er geschrieben hat. Die
Erfolgskachel behält den Kopier-Knopf und sagt ehrlich, ob eine Bestätigung
rausgegangen ist (der Server meldet `{"bestaetigung": true|false}`).
Der Server dazu liegt im eigenen (nicht veröffentlichten) Repo
`JKHD-Partner-Server` (PHP auf IONOS Webhosting) und ist als
`https://api.jkhd.de` angebunden (`data-api` am `.partner`-Element, seit
20.09.2026). Steht `data-api` leer, wird nichts gesendet und der Kasten sagt
das dem Besucher offen.

Schnittstelle (so gebaut, Stand 25.09.2026 — Einzelheiten im README des Server-Repos):

- `POST {api}/code` mit `{"email": "…"}` — prüft die Adresse gegen die
  Partnerliste, erzeugt einen kurzlebigen Code (z. B. 6 Ziffern, 10 Minuten,
  einmal gültig), schickt ihn von der Partner-Adresse und antwortet mit `204` —
  auch für unbekannte Adressen, damit niemand ausprobieren kann, wer Partner
  ist. Nur wenn die Grenze des eigenen Netzes voll ist: `429 {"grenze": "netz"}`
  (hängt nicht an der Adresse; die Seite sagt dann, dass auch kein Code käme).
- `POST {api}/login` mit `{"email": "…", "code": "…"}` — bei gültigem Code
  `200` mit `{"token": "…"}` (64 Hex-Zeichen, eine Stunde gültig), sonst `401`;
  `429`, wenn die IP-Grenze erreicht ist. Das Zeichen liegt im Browser nur im
  `sessionStorage` (`jkhd-partner`).
- `POST {api}/passwort_login` mit `{"email": "…", "passwort": "…"}` — `200`
  `{"token"}`; `401 {"fehler": "falsch"}` für unbekannte Adresse, Partner ohne
  Passwort und falsches Passwort gleichermaßen, `401 {"fehler": "bestaetigen"}`
  wenn die letzte Code-Anmeldung über 180 Tage her ist; `429 {"grenze": "netz" |
  "konto" | "last"}`. Außer bei `netz` bietet die Seite immer „Code per E-Mail
  schicken" an.
- `POST {api}/daten` mit `{"token": "…"}` — `200` mit `{"name": "…",
  "email": "…", "felder": [{"label": "…", "wert": "…"}, …], "vip": "…",
  "module": [...], "freigaben": ["…"], "dateien": [...], "ansicht": {...},
  "passwort": {"gesetzt", "seit", "ohne_altes_bis"} | null}`, sonst `401`; `429`, wenn unbekannte Zeichen die
  IP-Grenze erreicht haben. Was in `felder` und `freigaben` steht, pflegt
  Julian je Partner; `module` ist der Katalog aus `vip.json`.
- `POST {api}/passwort_setzen` mit `{"token", "passwort", "altes_passwort"?}` —
  `200 {"ok", "passwort"}`; `400 {"fehler": zu_kurz|zu_lang|zu_einfach|
  gleich_adresse|ungueltig}`, `403 {"fehler": neu_anmelden|altes_passwort_noetig|
  altes_passwort_falsch}`, `409 {"fehler": "geaendert"}`, `429 {"grenze":
  aenderung|konto|last|netz}`, `401`. `POST {api}/passwort_entfernen` mit
  `{"token", "altes_passwort"?}` — `200 {"entfernt", "passwort"}`, Fehler ebenso.
  Die Passwortregeln (10–128 Zeichen nach NFC, nicht nur Leerraum, nicht ein
  Zeichen wiederholt, nicht in der kleinen Liste, nicht die eigene Adresse)
  prüft `passwortRegel()` in `js/main.js` genau wie der Server.
- `POST {api}/abmelden` mit `{"token": "…"}` — `204`, Zeichen ist weg
  (`429` wie bei /daten).
- `POST {api}/anfrage` mit `{name, email, rolle, anliegen, profil, nachricht,
  sprache}` — `200` mit `{"ok": true, "bestaetigung": true|false}`, `400` bei
  fehlender Angabe, `429` wenn eine der vier Bremsen greift (Netz, Adresse,
  Mail-Domain, Gesamt), `403` ohne erlaubten `Origin`, `502` wenn die Anfrage
  nicht rausgeht. **Anders als /code antwortet diese Route ehrlich** — es gibt
  hier kein Geheimnis zu schützen, jeder darf anfragen. Nur die Bestätigung
  fällt still aus, wenn dieselbe Adresse in derselben Stunde schon eine
  bekommen hat (`bestaetigung: false`); sonst wäre die Antwort ein Messgerät
  für jemanden, der fremde Postfächer zumüllen will.
- CORS für `https://www.jkhd.de`, `https://jkhd.de` und die lokale Vorschau
  `http://localhost:8090`, sonst nichts.

Partner pflegen = `api-daten/partner.json` auf dem Webspace (siehe README des
Server-Repos). Die Datenschutzerklärung beschreibt die Verarbeitung im
Abschnitt „Partnerzugang".

## Schriften vorgeladen (29.10.2026)

Jede Seite lädt `Manrope-variabel.woff2` und `PlayfairDisplay-variabel.woff2` per
`<link rel="preload" as="font">` vor dem Schrift-Stylesheet — mit `font-display: swap` allein
kamen die Schriften nach dem ersten Bild und Texte rutschten um 2–31 px (Loop, Punkt 1.16,
gemessen mit `ruhe_messung.js`). Die kursive Playfair wird nicht vorgeladen (selten).

## Herkunft der Seiteninhalte (aus den Quelltext-Kommentaren hierher verschoben, 11.10.2026)

GitHub Pages liefert HTML-Kommentare mit aus; Arbeitsnotizen stehen deshalb hier und nicht
in den Seiten (Vollprüfung 11.10.2026, Bericht „interne-html-kommentare-oeffentlich“).

- **Startseite (Hero im Universum):** Julian, 11.10.2026: „nicht erst schwarz, sondern das
  Logo, der Text und die Vierecke im Hintergrund sollen sich in eine Galaxie verwandeln, und
  dann geht es weiter.“ Der Hero liegt seither auf der Bühne der Animation (js/universum.js).
  Julian, 23.10.2026: „diesen Übergang etwas länger machen, weil das geht zu schnell, und
  bitte bisschen smoother“ — seither zweieinhalb Bühnenhöhen Scrollweg statt einer
  (`VORSPANN_BUEHNEN`), der Abschnitt ist um diesen Weg länger, und im Vorspann folgt das
  Bild dem Scrollen weicher nach.
- **Prüfungen:** Julian, 11.10.2026: „alles wegmachen und stattdessen eine Animation, die beim
  Runterscrollen erklärt, was genau geprüft wird und wie — wenig Text, mehr Animation; ganz am
  Ende soll alles in Form des Zeichens und des Spruchs fließen.“ Texte je Bild: Überschrift,
  fünf Stufen, Belastungsproben, Grenze — die Textseite vom 23.09.2026, gekürzt.
- **Sicherheit:** Julian, 11.10.2026: „Kannst du dasselbe bei Sicherheit auch machen?“ Texte:
  die Seite vom 24.09.2026, gekürzt; Prinzip statt Bauplan (keine Pfade, Formate, Orte).
- **System:** Julian, 11.10.2026: „bei System auch sowas machen — dort eher weniger Text und
  eher mehr Animation.“ Texte: die Seite vom 23.09.2026, gekürzt; keine Anleitung, nur die Idee.
- **Startseite, Hero (31.10.2026):** Julians Vorgaben aus einer eingereichten Gestaltungsbewertung (Sans-Serif für
  die Überschrift, Lockup im Hero weg, stattdessen Slogan oder kurze Beschreibung). Der Spruch der Fußzeile
  („Nirgends und doch überall.“ / „Nowhere and yet everywhere.“) stand kurz im Hero (Stempel 20261031i) und ist
  auf Julians Wunsch wieder weg; im Hero stehen Überschrift, Zeichen und Knöpfe.
- **Handy-Menü und „KI Fragen“ (01.11.2026):** Julian: „wenn ich auf der Handy-Version oben auf die 3 Striche
  drücke, also aufs Menü, dann ist erstens die KI-Frageblase im Weg, und wenn ich runterscrolle, dann scrollt
  der Hintergrund, aber nicht die Menüleiste — kannst du erstens das verbessern; und sobald man nur auf dem
  Handy das Menü öffnet, soll dort die KI-Frageblase verschwinden und ein zusätzlicher Punkt im Menü dafür
  erscheinen, auf dem steht ‚KI Fragen‘. Wenn man dann auf den drückt, ist das, wie wenn man auf die KI-Blase
  jetzt drückt, aber dieser weiße Kasten erscheint nicht, wenn das Menü auf dem Handy offen ist.“ Der Punkt
  heißt „KI Fragen“ (sein Wortlaut); die englische Fassung „AI questions“ ist nicht von ihm.
- **Unternehmen (Textfassung 31.10.2026):** beide Seiten Wort für Wort aus Julians Dateien `unternehmen_de.md` und
  `company_en.md` (Kopien in `JKHD-Pruefwerkzeuge/unternehmen/quellen/`). Meine Anteile: die Verpackung, der
  Kicker „// Unternehmen“, die Nummern 01–04 der Karten, die Initialen-Auszeichnung des Namens wie in der Marke,
  die Links, geschützte Leerzeichen, die beiden Tippfehler-Korrekturen und die Beschreibungen (meta/og). Davor:
  Überschrift Julians Satz vom 19.09.2026 (Kehrtwende: JKHD verkauft nichts); seit 26.09.2026 ohne das alte
  Angebot (Kunden, Leistungen, Aufträge) und ohne die leeren Bildkästen.
- **Der Name (alle Marken, Unternehmen/Company):** Julian, 31.10.2026: „JKHD bedeutet Just Know How to
  Dominate.“ Der Satz „JKHD steht für Just Know How to Dominate.“ / „JKHD stands for …“ und die Zeile „Name“
  in „Auf einen Blick“ sind sein Wortlaut, nichts dazu erfunden; in der Marke sind seither die
  Anfangsbuchstaben J, K, H, D hell, damit die zweite Zeile als Auflösung der vier Buchstaben lesbar ist.
- **Was wir machen (das Projekt, die Regeln der Firmen):** Julian, 31.10.2026: „wirklich erklären, was wir
  machen — das komplette Projekt, dass wir Prop-Firmen-Gelder verwalten, mit einer Kaufkraft bis zu 28 Mio,
  und dass der Algo die Regeln einhalten muss, jede auch so kleine AGB-Bedingung.“ Und: „alle Firmen aufzählen:
  FundedNext, Topstep, Apex, Lucid, The5ers, TPT und FTMO; alle Konten zusammen 28.000.000 €; Konten von
  50.000 $ bis 300.000 $, die ich durch ein System handle und mich dabei an jede Regel halte.“ Die sieben Firmen,
  die Kontogrößen und die 28.000.000 € sind seine Angaben; „handeln“ ist sein Wort („die ich durch ein System
  handle“); „TPT“ steht, wie er es schrieb. Dritte Nachricht: „eine einzige vollständig ausgelastete Position
  bewegt 560.000.000 € Marktvolumen, eine abgeschlossene Transaktion mehr als 1 Milliarde US-Dollar, täglich
  mehrere Milliarden Dollar — oft nicht am echten Markt, weil die internen Systeme der Firmen die Trades nicht
  live schicken, aber das ist nur ein Vorteil.“ Deshalb „28.000.000 € wert“ statt „Kaufkraft“ (die wäre das
  Marktvolumen); der Halbsatz „Ein Volumen dieser Größe bewegt dann keinen Preis gegen uns“ ist meine Begründung
  für sein „nur ein Vorteil“ und steht zur Streichung, wenn er es anders meint. Vierte Nachricht: „die Trades
  werden oft nur intern bei den Firmen ausgeglichen; das System von JKHD kann das nicht sicher bestätigen, aber wir
  gehen davon aus, dass etwa 20 Mio Marktwert bzw. bei voller Belastung 400 Mio intern bleiben und keine echten
  Marktbewegungen erzeugen, und etwa 8 Mio bzw. 160 Mio am echten Markt bewegt werden, über unterschiedliche
  Broker; die Firmen bezahlen teure Co-Location direkt vor der Börse und sparen uns Millionen an Gebühren;
  Marktwert und Besitzrecht entfallen uns komplett, was uns Verstöße ausschließt; die Trades kommen über mehrere
  Börsen weltweit verteilt — das Problem der Firmen, nicht das von JKHD.“ Die Teilbeträge stehen ohne
  Währungszeichen, weil 400 + 160 die 560.000.000 € ergeben müssen (er schrieb „$“); „zwischen ihren eigenen
  Konten“ und „es sieht nur den Preis, nicht den Weg der Order“ sind meine Erklärungen.
  „Handelt Kapital von Prop-Firmen“ statt „verwaltet“, weil Unternehmen/Fußzeile sagen, dass JKHD kein fremdes
  Vermögen verwaltet. Die Regeln der Firmen stammen aus
  deren Verträgen und Regelseiten (ohne Firmennamen, ohne deren Zahlen); die Aussagen über das System
  (Prüfung vor jedem Einstieg, eine Richtung je Markt, Glattstell-Fenster, Auszahlungsgründe, AGB-Wächter)
  sind aus dem Quelltext des Systems belegt — Prinzip, kein Bauplan.
- **Partnerzugang (Entwurf 28.11.2026):** Julian, zeichengenau: „Und jetzt möchte ich noch den Kommpletten
  ,,Partnerzugang,, erneuern. eine andere KI hat das Design bereits gemacht du musst es nur noch übernehmen und auf
  der seite hochladen und die Funktionen einfügen. Achtung: nicht alles soll übernommen werden, z.b. Gnaz oben die
  leite ist nur vereinfacht dargestellt und soll nicht übernommen werden, ganz unten soll der Rechtliche hinweiß
  überhalb dem Schlussbar sein, und die Schlussbar soll nicht übernommen werden also dort wo sowas steht wie :
  NAVIGATION, usw. Ich hab dior hier die Deutsche version und die englische kommt später. […]“ (danach der Pfad
  der Entwurfsdatei), dann die englische. Entwürfe unverändert in
  `JKHD-Pruefwerkzeuge/partnerzugang/quellen/entwurf_de.html` / `entwurf_en.html`. Alle Texte im `<main>` der Seite
  stehen so im Entwurf, mit drei Kürzungen je Sprache, weil der Datei-Upload ohne Serverteil nicht geht:
  „… Prüfungsformular inklusive Dokumenten-Upload.“ → „… Prüfungsformular.“, „… und fügen Sie einen belastbaren
  Nachweis bei.“ entfällt, Knopf „Anfrage mit Nachweis einreichen“ → „Anfrage einreichen“ (EN entsprechend).
  Unverändert steht der Hinweis „Obligatorische Nachweispflicht bei Anfragen …“; er setzt einen Anhang voraus, den
  das Formular nicht hat (Julian gemeldet, ein Wortlaut muss von ihm kommen). Der Seitentitel folgt der Regel der
  Website („Partnerzugang — JKHD“ / „Partner access — JKHD“; Entwurf „… — JKHD Quant Systems“). Kicker, Knöpfe
  und Feldbeschriftungen stehen wie überall auf der Website in Versalien. Meine Zutaten: die Verweise der Knöpfe
  (#partner, #partner-anfrage); Meta- und Vorschau-Beschreibung = erster Satz des Kopftexts (der Entwurf hat
  keine); der noscript-Satz (von der alten Seite); die Status- und Fehlermeldungen der Formulare (die bisherigen;
  für #partner-passwort gilt seit 29.11. wieder die bisherige Meldung, meine eigene Fassung vom 28.11. entfällt);
  der Datenschutz-Satz unter der Anfrage (wie bisher); in der
  Datenschutzerklärung (DE/EN) die Bezeichnungen der Kästen und Knöpfe („Anmelden“, „Zugang anfragen“, Knopf
  „Anfrage einreichen“), ein Satz, wie die Kategorie übermittelt wird, und der Stand. Am 29.11.2026 Julian,
  zeichengenau: „Bau den Knopf ,Passwort vergessen,“ — seitdem steht der Textknopf „Passwort vergessen?“ (bisheriger
  Wortlaut der Website, nicht aus dem Entwurf) auch im Anmelde-Kasten.
- **Was wir machen (Fassung 28.11.2026, ersetzt alle früheren):** Julian, zeichengenau: „Als nächsten Schritt will
  ich die seite : ,,Was wir machen,, kommplett neu gestalten. Ich schicke dir hier den Deutschen Text. der Englische
  kommt danach. du kannst das alte ,,Was wir amchen,, Kommplett raus löschen.“ und danach „hier das englische :“.
  Seine Texte stehen unverändert in `JKHD-Pruefwerkzeuge/was-wir-machen/quellen/was_wir_machen_2026-11-28_de.md`
  und `what_we_do_2026-11-28_en.md`; auf der Seite steht jeder Satz daraus und kein anderer (Prüfer in beide
  Richtungen). Meine Zutaten sind nur Gestaltung: Kicker „// Was wir machen“, die Ziffern 01/02 der Kernaufgaben,
  die Form 01–06 statt „1.“–„6.“ im Ablauf, die Ziffern der Kapitelübersicht, „//“, Fettsatz und geschütztes
  Leerzeichen bei den zwei Beträgen, der weggelassene Doppelpunkt hinter Titeln, die als Überschrift stehen, und die
  unsichtbaren Beschriftungen „Kapitel dieser Seite“ / „Chapters on this page“. Die Kapitel- und Punktnummern
  („01 — …“) stehen so in seinen Dateien. Die Zeile „(Rechtlicher Hinweis im Footer: …)“ ist als neuer
  Fußzeilen-Hinweis auf allen Seiten umgesetzt.
- **Was wir machen (Textfassung 31.10.2026, ersetzt am 28.11.2026):** beide Seiten Wort für Wort aus Julians Dateien `was_wir_machen_jkhd.md`
  und `what_we_do_jkhd.md` (Kopien in `JKHD-Pruefwerkzeuge/was-wir-machen/quellen/`). Meine Anteile: die Verpackung,
  der Kicker „// Was wir machen“, die Nummern 01–06 der Schritte und Karten, geschützte Leerzeichen, typografische
  Anführungszeichen, die beiden Tippfehler-Korrekturen und die Beschreibungen (meta/og). Die Aussagen über das System
  sind seine; nicht aus dem Quelltext belegt sind: Trailing-Drawdown „auf Tickebene“ (die Engine rechnet je Bar),
  Glattstellen „vor News-Events“, „Automatischer Ausschluss von Latency-Arbitrage … Mikrokontrakten“ (das System
  handelt selbst einen Micro-Future), dynamische Drosselung der Positionsgröße nach Konsistenzklausel (geprüft wird
  an der Auszahlung), Startverweigerung bei fehlender Risikogrenze (der Deckel für offenes Risiko ist optional).
- **Risiko (Was wir machen):** Julian, 31.10.2026: „JKHD wird oft gefragt, wie hoch das Risiko ist, und auch
  behauptet, dass das Risiko enorm sei. Das hört sich erstmal logisch an und klingt vielleicht bestätigend, ist
  aber ein klassischer Fehler. JKHD kennt jedes einzelne Risiko in jeder Millisekunde bis in die kleinsten
  rechenbaren Bereiche berechnet; ich kann Ihnen also exakt erklären, was passiert, wenn ich über die Straße
  laufe und ein Auto mich überfährt (in Bezug auf das System); die Risiken sind in Centbeträgen kalkuliert und
  hinterfragen jede mögliche Chance, die schlecht gehen kann. … Wenn also jemand behauptet, dass das System von
  JKHD riskant ist, hast du dich mal gefragt, wie riskant es ist, über eine gewöhnliche Straße zu laufen? Ist
  dieser Person überhaupt bewusst, auf was für Gefahren sie sich einlässt, ohne jegliches Wissen darüber, und es
  dann einen ‚Fehler‘ nennt, nur weil das Wissen darüber fehlte; dieses Fehlen jedoch nur eine Verschönredung der
  Niederlage darstellt, damit sich eine Person nicht schlecht fühlen muss. Denn dies ist oft die Wahrheit in den
  Systemen des Menschen und denen der Maschinen. Kannst du aber die Sätze schöner machen und besser?“ — Die
  Fassung auf der Seite ist meine Glättung seiner Sätze (Inhalt und Reihenfolge seine; „in Cent, nicht in
  Gefühlen“ und „die freundlichere Beschreibung einer Niederlage“ sind meine Wendungen für „in Centbeträgen
  kalkuliert“ und „Verschönredung der Niederlage“; „ich“ wurde zu „der Gründer“, der Leser bleibt beim „Sie“).
- **Zertifikate:** Julian, 31.10.2026: „eine neue Seite mit Zertifikaten, die das System bereits erhalten hat
  von den Firmen“; er schickte `Prop Zertifikat.zip` (PDF FundedNext Futures, Rising Trader, 05/09/2026 — Format
  des Datums offen, deshalb „Datum wie auf der Urkunde“), einen Bild-Link mit der Lucid-Urkunde (2026-09-16) und
  die Tradesyncer-Karte aus seinen Downloads („das hier“; Jahr 2026 aus dem Dateidatum 29.10.2026). Alle Angaben
  auf den Karten stehen so auf Urkunde bzw. Karte; Überschriften, Einleitungen, die Erklärung „das finanzierte
  Konto nach bestandener Prüfung“ und der Satz, dass die Zahlen die der Plattform sind, sind meine Formulierung.
  Julian, 09.11.2026: „Kannst du rest-86696135bea4c010c6c3f43fb9269e5e-kw7xtbju das auch bei Zertifikate
  Hinzufügen ?“ — das Bild dieses Namens aus seinen Downloads, die zweite Lucid-Urkunde (Funded Account,
  LucidPro 25K, 2026-11-09). Der QR-Code ist nicht ausgelesen und nichts ist nach außen verlinkt; die Kennung
  steht als Text auf der Karte, so wie sie unter dem QR-Code gedruckt ist.
  Julian, 28.11.2026, mit zwei Bildern im Chat: „kannst du die auch hochladen ?“ — zwei Urkunden „Certificate —
  Challenge Completed“ an Julian Kaiser (100K Challenge, 2026-11-04; 25K Challenge, 2026-11-13). Auf den Urkunden steht
  als Aussteller nur das Logo „GFT“; ein ausgeschriebener Firmenname steht nirgends und ist deshalb nicht auf den Karten.
  Die Firmenliste auf „Was wir machen“ (sieben Anbieter) nennt GFT nicht; sie ist Julians Text und blieb unverändert.
- **Impressum, zweiter Kontaktweg:** Neben der E-Mail verlangt § 5 Abs. 1 Nr. 2 DDG (EuGH
  C-298/07) einen zweiten schnellen Kontaktweg; das ist der Knopf „Anfrage“ im Kasten
  `#partner` auf kontakt.html. Wer den Kasten dort entfernt oder verschiebt, muss den Verweis
  im Impressum (und en/imprint.html) mitziehen (26.09.2026).
- **Partnerkasten (kontakt.html, partnerzugang.html, partner.html):** Ablauf E-Mail + Passwort
  → Anmeldung, ohne Passwort E-Mail → Code → Anmeldung; leeres `data-api` = kein Server, der
  Kasten sagt das offen. Die Partner-Adresse steht in keiner Datei der Website, sie erscheint
  erst auf der Partnerseite; die VIP-Adresse liefert nur der Server (Katalog `vip.json`,
  Freigaben `partner.json`). `#partner-passwort` öffnet den Kasten gleich zum Festlegen eines
  Passworts (dorthin führt „Abmelden und Code anfordern“ von der Partnerseite). Der Fragebogen — auf
  kontakt.html hinter „Anfrage“, auf partnerzugang.html seit 28.11.2026 der Kasten „Zugang anfragen“ — geht an
  den Server; nur wenn der nicht erreichbar ist, öffnet sich das E-Mail-Programm. partnerzugang.html trägt seit
  28.11.2026 zwei Kästen mit `data-modus` (Abschnitt „Partnerzugang“).

## Lokal ansehen

```
python -m http.server 8090 --directory "C:\Quant Arbeit\JKHD-Website"
```

Dann im Browser: http://localhost:8090

## Live seit 20.09.2026 — und der Offline-Schalter

**Stand: die Seite ist live** (`path: .` im Workflow). Vom 03.09. bis 20.09.2026 stand
unter `www.jkhd.de` nur ein Platzhalter; der Mechanismus bleibt im Repository,
damit die Seite jederzeit wieder abgeschaltet werden kann.

So ist das gemacht:

- `offline/index.html` — der Platzhalter. Eigenständig: Farben, Maße und
  Gestaltung der Website inline (seit 10.10.2026 im Stil der Website:
  Kopfzeile mit Lockup, Kicker, Kästen mit schwarzem Kopfbalken), kein
  Stylesheet und kein Skript von außen; die zwei Schriften (Manrope,
  Playfair Display) und das Favicon kommen über absolute Pfade vom eigenen
  Server. Enthält das Impressum nach § 5 DDG, damit die Pflichtangaben trotz
  abgeschalteter `impressum.html` erreichbar bleiben.
- `offline/robots.txt` — erlaubt Crawlen **absichtlich weiter**. Nur so lesen
  Suchmaschinen das `noindex` des Platzhalters und den 404 der alten Adressen
  und nehmen die Seite aus dem Index. Ein `Disallow: /` würde das verhindern
  und die alten Treffer länger stehen lassen.
- `.github/workflows/pages.yml` — lädt `./offline` hoch statt `.` und kopiert
  vorher `CNAME`, `favicon.svg`, die zwei Schriften und `index.html` →
  `404.html` hinein. Dadurch bleibt die Domain am Repository und jede
  beliebige Adresse zeigt den Platzhalter.

**Wieder offline:** im Workflow `path: .` auf `path: ./offline` setzen und davor
diesen Schritt einsetzen, dann auf `main` pushen:

```yaml
      - name: Platzhalter vervollstaendigen
        run: |
          cp CNAME       offline/CNAME          # Domain bleibt am Repository
          cp favicon.svg offline/favicon.svg
          mkdir -p offline/assets/fonts           # Schriften unter demselben Pfad wie live
          cp assets/fonts/Manrope-variabel.woff2 assets/fonts/PlayfairDisplay-variabel.woff2 offline/assets/fonts/
          cp offline/index.html offline/404.html  # jede Adresse zeigt den Platzhalter
```

**Wieder live:** den Schritt löschen, `path: .` — das ist alles. Der Ordner
`offline/` bleibt liegen (wird mit ausgeliefert, ist über keinen Link erreichbar
und trägt `noindex`).

Nicht vergessen: der Deploy hängt an Pushes auf `main`. Ein Commit auf einem
Arbeitsbranch ändert an der Live-Seite nichts, bis er in `main` liegt.

## Livegang: GitHub Pages + IONOS-Domain (jkhd.de)

Live seit 20.09.2026 (siehe Abschnitt oben). Repo
`juliankaiser313-ctrl/jkhd-website`, GitHub Pages auf Branch `main`, Custom
Domain `www.jkhd.de` (CNAME-Datei im Repo), IONOS-DNS zeigt auf GitHub.

Erledigt:
- [x] Impressum ausgefüllt (§ 5 DDG, Name + ladungsfähige Anschrift)
- [x] Datenschutzerklärung inkl. GitHub-Pages-Hosting
- [x] Fonts self-hosted (assets/fonts + css/fonts.css, DSGVO erledigt)
- [x] Englische Fassung unter /en/ mit hreflang

Offen:
- [ ] USt-IdNr. bzw. Wirtschafts-Identifikationsnummer (§ 139c AO) ins Impressum, SOBALD eine
      zugeteilt ist (§ 5 Abs. 1 Nr. 6 DDG) — Julian prüft ELSTER-Postfach/BZSt-Post; die W-IdNr.
      kommt ohne Antrag. Zweiter Kontaktweg steht seit 26.09.2026 (Anfrageformular)
- [ ] Fotos für die Unternehmensseite — der Platzhalter-Abschnitt „Einblicke" ist seit 26.09.2026 weg
- [x] `holding/` verwies auf `css/…` statt `../css/…` (ohne Design) und beschrieb das alte Modell — seit 10.10.2026 Weiterleitungen, 404.html und sitemap.xml dort entfernt

## Belege zur Datenschutzerklärung: KI-Fragen (Stand 30.11.2026) und Zugriffsprotokolle (26.09.2026)

Stand aus den früheren HTML-Kommentaren von `datenschutz.html` / `en/privacy.html` — hier statt
im Quelltext, weil GitHub Pages Kommentare öffentlich mit ausliefert. **Offen:** im Verzeichnis
`logs/` des IONOS-Webspace prüfen, ob die IP-Adressen dort wirklich gekürzt sind und wie weit die
Protokolle zurückreichen (der Text sagt „Laut IONOS“ und stützt sich auf deren Hilfeseite).

```
<!-- Zugriffsprotokolle von api.jkhd.de (Zweig ki-chat, 26.09.2026). Die
           Angaben stammen aus der IONOS-Hilfe „Datenverarbeitung durch Webhosting
           Produkte" (https://www.ionos.com/help/data-protection/data-processing-of-website-visitors-of-your-ionos-product/data-processing-by-web-hosting-products/,
           abgerufen 26.09.2026), nicht aus einer eigenen Messung. Vor dem
           Livegang im Verzeichnis logs/ des Webspace nachsehen, ob die
           IP-Adressen dort wirklich gekuerzt sind und wie weit die Protokolle
           zurueckreichen; weicht etwas ab, diesen Absatz und en/privacy.html
           anpassen. -->
```

```
<!-- Fragen an die KI (Stand 30.11.2026; vorher 26.09.2026). Anbieter: OVHcloud AI Endpoints.
           Belege, alle abgerufen am 30.11.2026 (Textkopien der PDFs: JKHD-Pruefwerkzeuge/ovh/quellen):
           - OVH GmbH, Oskar-Jaeger-Str. 173/K6, 50825 Koeln: AGB Stand 17.01.2025 (DE-10.0,
             seit 26.09. unveraendert), Abschnitt „Vertragsgegenstand" und Widerrufsformular in 12.4
             (https://contract.eu.ovhapis.com/1.0/pdf/contrat_genServices-de.pdf).
           - Auftragsverarbeitung: AVV Version 17.10.2025 (DE-8.0, unveraendert), nach den AGB
             Teil jedes Vertrags; Ziff. 6.2 Fernverarbeitung, soweit fuer die Dienste erforderlich
             (Sicherheit und Wartung als Beispiele), 6.3 Drittland nur nach Art. 44 ff., 7.2 Liste
             (https://contract.eu.ovhapis.com/1.0/pdf/OVH_Data_Protection_Agreement-de.pdf).
             Liste der Unterauftragsverarbeiter Stand 16.10.2025 (DE-3.0), Teil A: OVH Hebergement
             Inc (Kanada) und OVH Limited (Vereinigtes Koenigreich) fuer alle Dienste ausser
             SecNumCloud und Trusted Cloud
             (https://contract.eu.ovhapis.com/1.0/pdf/OVH_Sub_processors-de.pdf). Abweichend nennt
             der SCC-Anhang des AVV (Annex I) die kanadischen und britischen Gesellschaften nur
             fuer APAC- oder ausdruecklich vorgesehene Dienste (bei OVHcloud offen).
             Angemessenheitsbeschluesse der EU-Kommission: Vereinigtes Koenigreich (erneuert
             19.12.2025), Kanada (kommerzielle Organisationen)
             (https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en).
           - Vertragsbedingungen: Besondere Vertragsbedingungen Public Cloud, Stand 18.11.2026
             (DE-27.0, ersetzt 26.08.2026; fuer laufende Dienste 30 Tage nach OVHs Mitteilung,
             AGB 14.8 -- deshalb nennt die Seite die Fassung), Anhang 10
             (https://contract.eu.ovhapis.com/1.0/pdf/Conditions_particulieres_OVH_Stack-de.pdf):
             Nr. 1 und Nr. 7 „Standort": Modelle in Rechenzentren der EU, den Standort waehlt
             nicht der Kunde, Fernzugriff nach AVV moeglich. Nr. 2, Nr. 5 und Nr. 7
             „Aufbewahrungsdauer der Daten": kein Zugriff auf den Inhalt, Nutzung nur zur
             Erbringung des Dienstes, kein Training, Retraining oder Verbesserung, Inputs und
             Outputs nur fuer die Dauer der Anfrage, weder gespeichert noch gesichert (Ausnahmen
             Batch API und Speech-to-Text, die der Server nicht nutzt). Ebenda, Punkt API-Logs:
             Metadaten ohne Inputs und Outputs, mit Ursprungs-IP (hier die unseres Servers: der
             Server schickt OVH weder Besucher-IP noch Kennung, api/index.php, geprueft 30.11.2026),
             1 Jahr Sicherheit und Betrieb, 24 Monate Abrechnung; Abrechnung und Statistiken als
             Verantwortlicher, ausserhalb des AVV. Nr. 7 „Unterauftragsverarbeiter": verbundene
             Unternehmen laut Liste; Shadow nur fuer auf der Website so gekennzeichnete Modelle (am
             30.11.2026 traegt kein Modell im Katalog eine solche Kennzeichnung, auch Llama 3.3
             nicht; bei OVHcloud offen) -- deshalb steht Shadow nicht auf der Seite.
           - Standort in der Doku: seit 29.10.2026 Europa statt Gravelines (ovh/ovhcloud-docs
             PR #1097);
             https://docs.ovhcloud.com/en/guides/public-cloud/ai-machine-learning/ai-endpoints-capabilities
             (Last updated 10.11.2026).
           - Modell: Meta-Llama-3_3-70B-Instruct laut Katalog „Wird eingestellt", Ende der
             Lebensdauer 10.02.2027 (https://www.ovhcloud.com/de/public-cloud/ai-endpoints/catalog/);
             beim Modellwechsel js/main.js (Hinweis der Blase) und diesen Abschnitt nachziehen.
           Weitere Hinweise: README des Repos JKHD-Partner-Server, Abschnitt
           „KI-Fragen". Jeder Satz hier haengt an api/index.php (Aktion frage,
           Repo JKHD-Partner-Server) und js/main.js -- wer dort etwas aendert,
           prueft diesen Abschnitt und en/privacy.html mit. -->
```

## High-End-Fassung: Reise in WebGL, Tafeln, Feinschliff (09.12.2026, Stempel 20261209a)

Gestaltung und Technik; die Texte der Seiten bleiben unverändert. Sichtbar neue Zeilen sind erzeugt: aus Kicker,
Überschrift, Menünamen und Leitsatz der jeweiligen Zielseite (siehe „Register“).

- **Reise der Startseite** (`js/kino/*.js`, gestartet von `js/universum-start.js`): dieselbe Geschichte wie
  `js/universum.js`, als gerechnetes Bild in WebGL 2 (hoher Helligkeitsumfang, Lichthöfe, Filmkurve, Korn).
  `kern.js` ist Kern und Nachbearbeitung, `bahn.js` Bahn, Zeitplan, Kamera und Sonne, `ablauf.js` der Ablauf;
  die Szenen sind `vorspann.js`, `raum.js`, `planeten.js`, `erde.js`, `halle.js`, `schirm.js`. Ohne WebGL 2,
  ohne Grafikkarte oder bei einem Fehler läuft `js/universum.js` wie bisher. Die Kamera nimmt den Raum
  seitenverkehrt auf, damit die Sonne für Europa im Westen steht: der Abend kommt von Osten. Bei reduzierter
  Bewegung steht ein einzelnes Bild. Nach der Reise folgt auf der Startseite der „Abspann“, ein
  Inhaltsverzeichnis auf Schwarz.
- **Scroll-Bilder als Tafeln** (`js/bildlauf.js` mit dem Instrumentenkasten, `js/bilder-system.js`,
  `js/bilder-pruefung.js`, `js/bilder-sicherheit.js`, `css/bildlauf.css`): eine gerahmte Tafel neben dem Text,
  je Bild drei Akte nach dem Scrollweg (Aufbau, Gang, Haken). Kurse sind erfunden und stammen aus fester Saat;
  beschriftet wird nur mit den bisherigen Texten desselben Bilds; Farbe gibt es nur als Lampe und Grenzlinie.
- **Feinschliff** (`css/feinschliff.css`, `js/zeichen.js`): Seitenwechsel mit drei Blenden, Papierkorn,
  Schnittmarken und Maßlinie am Seitenkopf, Zustände von Knöpfen und Feldern.
- **Nur auf einzelnen Seiten geladen:** `css/schiene.css` und `js/schiene.js` (Kapitelschiene, auf schmaleren
  Fenstern ein Maßstab in der Kopfzeile), `css/rechenwerk.css` und `js/rechenwerk.js` (die Figur auf der
  Mathematik-Seite), `css/vitrine.css` und `js/vitrine.js` (Zertifikate groß ansehen), `css/suchlauf.css` und
  `js/suchlauf.js` (die 404-Seite sucht im Register nach ähnlichen Seiten).
- **Register** (`assets/register.de.json`, `assets/register.en.json`) und die erzeugten Blöcke zwischen
  `<!-- REGISTER:… -->` (der Abspann der Startseite und die Zeile zur nächsten Seite am Ende von 14 Seiten)
  entstehen aus den Seiten selbst (der Erzeuger `register_bauen.py` und der Prüfer `register_pruefen.py`
  liegen nicht in diesem Repository). Nach Änderungen an Kicker, Überschrift, Leitsatz oder Menü neu erzeugen.
- **Zusagen unverändert:** Die neue Schicht bringt keine Bibliothek, keinen fremden Server, kein Cookie und
  keinen Web-Speicher mit. Neu sind zwei Abrufe von der eigenen Adresse (die Bilder der Erde über `fetch`,
  das Register auf der 404-Seite) und ein Helfer im Hintergrund (ein Worker aus der Seite selbst), der beim
  Laden der Startseite die Grafikkarte weckt, damit die Seite dabei nicht stockt.
- **Messpunkte der Reise:** `JKHDKino.fortschritt()` und `JKHDKino.letzter` geben den Stand des Ablaufs, an
  der Leinwand stehen `data-bildabstand` und `data-qualitaet`. Sonden in `js/universum.js` erfassen nur die
  gezeichnete Fassung.
- **Drei Zeichen in der Fußzeile** (09.12.2026; Stempel 20261209b: Adler und ELITE, klein und links; 20261209c: mittig,
  größer, in der Textfarbe; 20261209d: dazwischen das Zeichen der Seite; 20261209e: Schriftzug nach der geänderten
  Zeichnung; 20261209f: das Zeichen der Seite 1,65-mal so hoch wie der Adler, damit so breit wie die beiden anderen): der Adler, die drei Balken und der Schriftzug
  ELITE stehen auf allen Seiten mit Fußzeile als letzte Reihe unter der Copyright-Zeile, in der Mitte (`.footer-marken`
  in `css/style.css`; `assets/marken.svg` mit je einem `<symbol>`, eingebunden über `<use>`, die Farbe kommt über
  `currentColor`). Alle Maße hängen an der Höhe des Adlers (`--marke`: 4rem, auf schmalen Fenstern weniger), so bleiben
  die drei immer in einer Zeile. Seit 17.12.2026 (Stempel 20261217a) sind sie Ziele: das Zeichen der Seite führt zur
  Startseite der jeweiligen Sprache (`index.html`, wie die Marke im Seitenkopf), der Schriftzug zu
  https://the-only-elite.com/ (im selben Fenster, wie die übrigen Verweise nach außen); den Adler macht `js/zeichen.js`
  zum Knopf, ein Druck zeigt fünf Sekunden lang „Folgt in Kürze“ („Coming soon“) klein auf dem Zeichen, das so lange
  zurücktritt (in einer Statuszeile, damit Vorlesegeräte es ansagen; ohne JavaScript bleibt er ein Bild). Alle drei
  wachsen unter dem Zeiger und mit dem Tastaturfokus auf das 1,1-Fache, die Farbe bleibt; jedes Ziel ist mindestens
  44 px hoch. Für Vorlesegeräte heißen sie „JKHD Adler-Logo“, „JKHD-Logo — Startseite“ und „ELITE — the-only-elite.com“
  (englisch „JKHD eagle logo“, „JKHD logo — Home“), die Reihe „Marken“ („Brands“). Im Druck ausgeblendet;
  `offline/index.html` bleibt ohne die Reihe.
- **Auftakt der Startseite** (10.12.2026, Stempel 20261210a): beim Öffnen ist die Bühne schwarz, Punkte gehen auf,
  drehen sich als Scheibe und finden sich zum Hero – der Vorspann rückwärts, nach der Uhr statt nach dem Scrollweg
  (`js/kino/ablauf.js`, `js/kino/vorspann.js`; Beginn und Ende regelt `js/universum-start.js`, der Zustand beim ersten
  Bild steht in `css/style.css`). Vom Sichtbarwerden der Seite bis zum fertigen Hero vergehen höchstens 3,9 s; kann das
  Kino 1,75 s nach dem Sichtbarwerden noch nicht zeichnen, blendet der Hero ohne Punkte aus dem Schwarz ein. Gescrollt
  werden kann jederzeit: es gilt die größere Stelle aus Uhr und Scrollweg. Der Auftakt endet auf jedem Weg genau einmal
  (Klasse `auftakt-aus` am Abschnitt `#universum`, Ereignis `jkhd-auftakt-ende` am Dokument); läuft das Startskript gar
  nicht, holt das Stylesheet den Hero nach 4 s zurück. Bei reduzierter Bewegung und ohne JavaScript steht der Hero
  sofort. Wie es ausging, steht in `JKHDKino.auftaktMass` (`wie`, `bisT`, `bisEnde` in ms). Zum Prüfen gibt es
  `K.entw.auftakt` (feste Zeit in Sekunden), `K.entw.auftaktSpaet` und `K.entw.auftaktFrist` (Millisekunden).
- **Zeile unter den Knöpfen** (10.12.2026; `css/kuerzel.css`, `js/kuerzel.js`, nur auf den beiden Startseiten): nach dem
  Auftakt erscheint „JKHD“, schreibt sich in 1,6 s zu „Just Know How to Dominate“ aus, steht 10 s, rutscht wieder
  zusammen und verblasst in 2 s; einmal je Seitenaufruf. Sie liegt außerhalb des Flusses (der Hero rückt nicht), ist für
  Vorlesegeräte ausgeblendet (die Kopfzeile nennt Marke und Bedeutung) und erscheint nicht bei reduzierter Bewegung,
  ohne JavaScript, im Druck und dort, wo sie die Fragen-Blase berühren würde. Zum Prüfen: `JKHDKuerzel.zeige(sekunden)`.
- **Partnerzugang im Fenster** (10.12.2026, Stempel 20261210b; `js/main.js`, `css/style.css`): Anmeldung und Anfrage
  öffnen sich in einem modalen `<dialog class="partner-fenster">` über der Seite, einer Doppelseite – links der Kopf des
  Kastens (Marke, Titel, Text, Schritt), rechts derselbe Ablauf wie bisher im Kasten, mit denselben Feldern, Texten und
  Server-Aufrufen. Auf der Kontaktseite öffnen die beiden Knöpfe „Anmelden“ und „Anfrage“ das Fenster; auf dem
  Partnerzugang steht in jedem der zwei Kästen unten ein Knopf („Anmelden“, „Anfrage“), der es öffnet. Wer angemeldet
  ist, sieht wie bisher den Weg zur Partnerseite; ohne Server bleibt der Hinweis im Kasten. Geschlossen wird mit dem
  Kreuz, mit Escape, mit einem Klick neben das Fenster und auf der Kontaktseite mit „Abbrechen“; der Fokus geht zurück
  auf den Knopf, der geöffnet hat, und das nächste Öffnen beginnt frisch. Die Seite dahinter steht still
  (`html.partner-fenster-offen`; `--fenster-rand` hält den Platz der Rollleiste). Unter 720 px Breite oder 500 px Höhe
  füllt das Fenster den Schirm in einer Spalte, links bleibt nur der Titel. `#partner-passwort` öffnet das Fenster
  gleich. Ohne JavaScript sind die Seiten unverändert, Browser ohne `showModal` behalten den Ablauf im Kasten; im Druck
  erscheint das Fenster nicht.
