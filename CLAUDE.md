# Grabwacht

Action-Rollenspiel fürs Handy im Querformat. Levelaufbau wie in klassischen Action-Rollenspielen, automatische Angriffe, wenige Gegner, taktische Bosse. Stand: Prototyp ohne Beute und Charakterstufen.

## Befehle

- `npm run bauen` baut nach `dist/` (Einzeldatei und Seite). Direkt aus `src/` läuft das Spiel nicht, der Bilderbogen kommt erst beim Bauen dazu.
- `npm test` alle Tests, einzeln `npm run test:regeln` und `npm run test:oberflaeche`
- `npm run balance` misst die Schwierigkeit mit dem Testspieler, auch mit menschlicher Reaktionszeit. Nach jeder Änderung an Werten ausführen. `npm run balance -- geschenk hammer` zeigt, was jede Karte wert ist.
- `npm run berichte` liest die Berichte, die der Nutzer aus dem Spiel an GitHub geschickt hat (`-- --voll` für jede Einzelheit). Vor Änderungen an der Balance ansehen, echte Nächte zählen mehr als der Testspieler. Einträge erst nach Rücksprache schließen.
- `npm run figuren` rendert den Bilderbogen neu, danach `npm run symbole`

## Zielplattform und Bedienung

- Referenzgerät ist das iPhone 13 Pro Max. Andere Handygrößen müssen ebenfalls gut aussehen.
- Bedienung nur per Touch, mit ausreichend großen Tippflächen. Aussparungen und Bildschirmränder beachten.
- Bei falscher Ausrichtung erscheint ein Hinweis zum Drehen.
- Auf flüssige Darstellung und geringen Akkuverbrauch achten.
- Keine PC-Optimierung, keine exe.

## Aufbau

- Quellcode in übersichtlichen getrennten Dateien. Ein Build-Skript erzeugt daraus eine einzelne HTML-Datei, in die alles eingebettet ist.
- Spielregeln getrennt von Oberfläche und Computergegnern. Spielstand als reines JSON mit eigenem Zufallsgenerator (für Speichern, Tests, Tutorial).
- Der Spielstand wird automatisch gespeichert und enthält eine Versionsnummer. Alte Stände werden nach einem Update umgewandelt oder sauber verworfen, nie stürzt das Spiel ab.

## Inhalt

- Zum Spiel gehören eine Regelübersicht im Spiel und ein Tutorial.
- Sprache im Spiel und in der Doku: Deutsch.
- Bei Spielen nach Vorlage eines bestehenden Spiels bleiben Regeln und Mechanik gleich. Namen, Texte, Regeltexte und Grafiken sind eigene, der Grafikstil imitiert nicht das Original.

## Offline und Lizenzen

- Komplett offline spielbar, keine Netzanfragen. Einzige Ausnahme: Das Spiel darf auf der eigenen Seite nach einer neuen Version suchen. Der Bericht ist nur ein Link, den der Nutzer selbst antippt.
- Schriften lokal in `fonts/`, nur benutzte Schnitte, nur lateinischer Zeichensatz, im Build eingebettet.
- Nur frei lizenzierte Schriften, Töne und Bibliotheken (z. B. SIL Open Font License). Die Lizenzdateien liegen im Repo, die HTML-Datei enthält die Lizenzhinweise als Kommentar.
- Keine Bilder aus fremden Quellen.

## Tests und Veröffentlichung

- Automatische Tests: Regeln per Simulation vieler Partien, Oberfläche per Durchlauf einer ganzen Partie mit Tippen und Wischen, möglichst auch mit der Safari-Technik. Sie laufen nach jeder Änderung.
- GitHub Actions bei jedem Push auf main: erst Tests, dann Build, dann die Seite (Pages-Quelle „GitHub Actions“). Schlagen die Tests fehl, wird nichts veröffentlicht.
- Direkt auf main pushen, keine Pull Requests.
- Das Spiel läuft über die Seite, lässt sich vom Home-Bildschirm wie eine App starten und ist danach offline spielbar. Updates unterbrechen nie eine laufende Partie.

## Freigegebene Entscheidungen

### Spiel
- **Held:** Paladin im Nahkampf, schlägt von selbst zu, auch im Laufen.
- **Waffen:** Man wählt vor der Nacht, die Waffe steht dann fest. Sie ändert, wie man sich bewegt, nicht nur den Schaden. Schwert: breiter, schneller Bogen, immer in Bewegung, prallt vorn an Schilden ab. Kriegshammer: holt weit aus, wirft um, geht durch Schilde. Ein Dash bricht den Schlag ohne Kosten ab. Jede Waffe muss jeden Ort schaffen.
- **Bedienung:** Der erste Finger bewegt, egal wo er aufsetzt. Jedes weitere Antippen ist ein Dash in Laufrichtung, im Stand in Blickrichtung. Kein sichtbarer Knopf dafür. Hebt der Lauffinger ab, übernimmt ein noch liegender Finger die Bewegung nicht.
- **Dash:** kurz unverwundbar, drei Sekunden Pause, weder knappes Ausweichen noch besiegte Gegner verkürzen sie. Das knappe Ausweichen gab es bis v0.1.4, es ist auf Wunsch des Nutzers entfernt.
- **Zauber:** lösen von selbst aus. Jeder wirkt auf alles, aber unterschiedlich stark. Drei Plätze, je zwei Evolutionen. Ist alles voll, ersetzt ein neuer Zauber einen alten und übernimmt dessen Stufe.
- **Karten:** im Level, nur nach besiegten Gruppen, nie nach Zeit. Je Auswahl eine Waffenkarte, ein Zauber und meist eine freie Karte. Nur die erste Auswahl der Nacht bietet stattdessen zwei Zauber. Keine ist als richtige gesetzt. Waffenkarten sind teils für alle Waffen gleich, teils nur für eine (je drei). Jede Karte soll im Test etwa gleich viel bringen, keine überflüssig, keine Pflicht.
- **Gegner:** drei Arten, höchstens zwölf zugleich, jeder Angriff mit Ankündigung am Boden. Schützen schießen nur, wenn sie im Bild sind. Säulen und Bäume fangen Pfeile ab. Gemischte Gruppen arbeiten zusammen: Schildträger decken Schützen, Klingen kommen von der Seite.
- **Zwei Orte statt zwei Gegnermischungen:** Gräberfeld (weit, wenig Deckung, Wächter wirft Splitter) und Gruft (eng, viele Säulen). Die Mischung schwankt nur etwas. Grund: Klare Mischungen verraten sofort, welche Karten besser sind.
- **Pfad:** Ein dezenter, ausgetretener Pfad verbindet die Plätze. Zum Nebenraum zweigt ein schmalerer ab, mit Knochen und Kerzenresten. Nie rot oder leuchtend, damit er nicht wie ein Angriff aussieht.
- **Drei Sorten, drei Farben:** Waffe orange, Zauber blau, für dich selbst grün, bei der Kartenwahl und im Pausenmenü gleich.
- **Boss:** Der Wächter wird gegen Säulen gelockt und ist dann benommen.
- **Tod:** Die Nacht beginnt von vorn, alle Karten sind weg.
- **Bericht:** Nach jeder Nacht kann man einen Bericht als fertigen GitHub-Eintrag öffnen oder kopieren, dazu zwei freiwillige Fragen (Schwierigkeit, Kartenwahl). Er enthält nur Spielwerte, nichts wird von selbst gesendet. Das Spiel merkt sich die letzten 20 Nächte, auch über neue Fassungen hinweg. Ungesendete löscht nur der Nutzer selbst, im Berichtsfenster oder mit „Zurücksetzen“ im Titel. Was die Felder bedeuten, steht in `src/regeln/protokoll.js`. Kommt eine Regel oder ein Angriff dazu, gehört er auch ins Protokoll.
- **Neue Wirkungen** (Zauber, Evolutionen, Karten, Beute, Gegner): Eine Wirkung kommt nur hinein, wenn sie eine Entscheidung verändert oder einen spürbaren Moment schafft. Macht sie nur Zahlen größer, gehört sie in einen Wert, den es schon gibt. Keine versteckten Einzelanpassungen: Was eine Fertigkeit anders macht als die allgemeinen Regeln, steht in ihrem Text. Grund: Viele kleine Sonderwerte machen die Balance unübersichtlich.
- **Später geplant:** Beute (5 bis 6 Plätze, kein Rucksack, Vergleich gesammelt am Ende des Levels), dauerhafte Charakterstufe, Werte wachsen nur mäßig.

### Grafik
- Pixel-Art, gerade Kamera von schräg oben, düsterer Friedhof. Beim Wächter eine Stufe weiter weg.
- Rund 310 Bildpunkte Höhe, vergrößert in ganzen Stufen ohne Weichzeichnen.
- Gegnerarten unterscheiden sich in Farbe und Umriss: Klinge rot, Schütze grün, Schildträger blau mit Hörnern.

### Technik
- **Schlichtes JavaScript ohne Framework.** Karte, Kollision und Gegner sind überschaubar. Ein Framework würde die Datei vervielfachen und wenig Arbeit sparen.
- **Vorab erzeugte Pixelbilder statt SVG**, weil der Stil es verlangt. Quellen sind 3D-Modelle aus Grundformen in `werkzeuge/figuren/`, gerendert mit three.js. So passen alle Blickrichtungen und Bewegungen zusammen. three.js ist nur Werkzeug und nicht im Spiel.
- **WebGL 2**, weil Fackellicht und Farbpalette über das ganze Bild gerechnet werden. Mit Canvas 2D ginge das nicht flüssig.
- **Fester Takt von 60 Schritten je Sekunde**, Bilder werden dazwischengerechnet. Gleiche Eingaben ergeben denselben Verlauf.

## Ideen, noch nicht zum Bauen freigegeben

Erst nach Rücksprache bauen. Zu neuen Ideen des Nutzers vor dem Bauen eine ehrliche Einschätzung geben, auch mit Einwänden. Was freigegeben wird, wandert in den Abschnitt oben.

Für alle Ideen gilt die Regel für neue Wirkungen aus den freigegebenen Entscheidungen oben.

### Weitere Waffen

- **Speer:** lang und schmal, hält Abstand. Erst wenn Schwert und Hammer sich bewährt haben.
- **Vorgabe des Nutzers für den nächsten Umbau:** Man startet nur mit dem Schwert, weitere Waffen werden verdient oder gefunden. Bis dahin sind alle verfügbar.
- **Risiko:** Mehr Waffen vervielfachen die Kombinationen. Deshalb wenige, sehr verschiedene.

### Neue Optik und Abenteuer statt Friedhofsnacht (Wunsch des Nutzers, Einschätzung gegeben, Freigabe steht aus)

- Optik wie in farbenfrohen 16-Bit-Rollenspielen, eigene Figuren und Grafiken. Figuren etwas kleiner, damit man mehr Landschaft sieht.
- Zufällig erzeugte, organische Level, die sich in ihrer Gestaltung unterscheiden. Das erste ist ein Wald: breiter, gewundener Weg mit Hindernissen, die Stellungsspiel, Ausweichen und Deckung fördern.

### Weitere Ideen

Morgenglocke und Stundenglas bauen auf dem entfernten knappen Ausweichen auf. Sie bräuchten einen neuen Auslöser oder fallen weg.

- **Schwarze Kerze** (Stelle auf dem Friedhof): Wer sie anzündet, ruft eine stärkere Gruppe herbei und bekommt dafür mehr. Freiwillig, höchstens eine je Nacht, neben der Truhe am Seitenweg. Solange es keine Beute gibt, ist die Belohnung eine zusätzliche Karte.
- **Morgenglocke** (Ausrüstung): Knappes Ausweichen betäubt alle Gegner im Umkreis von etwa 3 Kacheln für 1 Sekunde. Betäubte Schildträger sind auch von vorn verwundbar, das muss beim Gegenstand stehen.
- **Stundenglas** (Ausrüstung): Nach knappem Ausweichen laufen Gegner, Pfeile und Angriffe 2 Sekunden lang mit halbem Tempo.
- Morgenglocke und Stundenglas teilen sich einen Ausrüstungsplatz: Die eine hilft beim Zuschlagen, das andere beim Überleben.
- Grabritter und Wächter werden von beiden nur kurz verlangsamt, nie betäubt. Sonst ließe sich der Ansturm abbrechen und die Säulen würden unwichtig.

## Aufbau des Codes

- `src/regeln/` Regeln ohne Oberfläche: kein DOM, keine Uhr, kein `Math.random`. `kampf.js` ist der Ablauf. Werte stehen in `waffen.js` (auch die Waffen- und freien Karten, im Code „Gaben“), `zauber.js` und `level.js`. `karten.js` zieht die Auswahl, `protokoll.js` schreibt für den Bericht mit.
- `src/ki/gegner.js` Verhalten und Werte der Gegner, `spieler.js` nur für Tests und Balance, nicht im Spiel enthalten
- `src/oberflaeche/` Zeichnen (`leinwand.js`), Wirkungen, Ton, Finger, Fenster (`menue.js`), Bericht (`auswertung.js`), Ablauf (`app.js`)
- Wer das Format des Spielstands ändert, erhöht `VERSION` in `stand.js` und ergänzt dort eine Umwandlung.
- Wer Bilder ändert, führt `npm run figuren` aus und schaut sich das Ergebnis im Spiel an.
- Bezeichner, Kommentare und Texte sind deutsch.
