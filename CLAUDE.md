# Farnkrone

Action-Rollenspiel fürs Handy im Querformat. Levelaufbau wie in klassischen Action-Rollenspielen, automatische Angriffe, wenige Gegner, taktische Bosse. Stand: Prototyp mit einem Level, ohne Beute und Charakterstufen. Hieß bis v0.1.5 „Grabwacht“ und spielte auf Friedhöfen, davon ist nichts mehr im Spiel. Das Repository heißt noch `grabwacht`. Benennt der Nutzer es in `farnkrone` um, wechselt die Adresse der Seite, dann README anpassen.

## Befehle

- `npm run bauen` baut nach `dist/` (Einzeldatei und Seite). Direkt aus `src/` läuft das Spiel nicht, der Bilderbogen kommt erst beim Bauen dazu.
- `npm test` alle Tests, einzeln `npm run test:regeln` und `npm run test:oberflaeche`
- `npm run balance` misst die Schwierigkeit mit dem Testspieler, auch mit menschlicher Reaktionszeit. Nach jeder Änderung an Werten ausführen. `npm run balance -- geschenk schwert` zeigt, was jede Karte wert ist. Ein Wort für Ort oder Waffe grenzt ein, `--laeufe 100` misst genauer.
- `npm run berichte` liest die Berichte, die der Nutzer aus dem Spiel an GitHub geschickt hat (`-- --voll` für jede Einzelheit). Vor Änderungen an der Balance ansehen, echte Reisen zählen mehr als der Testspieler. Einträge erst nach Rücksprache schließen.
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
- **Held:** Ein junger Knappe im Nahkampf, schlägt von selbst zu, auch im Laufen. Später wird er vielleicht zum Ritter.
- **Waffen:** Vorerst nur das Schwert, alle Arbeit gilt ihm: breiter, schneller Bogen, immer in Bewegung, prallt an harter Rinde vorn ab. Eine neue Waffe gibt es frühestens mit dem zweiten Level. Der Kriegshammer (holt weit aus, wirft um, geht durch jede Rinde, ein Dash bricht den Schlag ab) liegt fertig im Code, kommt im Spiel aber nicht vor. `DABEI` in `waffen.js` sagt, was es gibt. Waffen ändern, wie man sich bewegt, nicht nur den Schaden. Jede muss jeden Ort schaffen.
- **Bedienung:** Der erste Finger bewegt, egal wo er aufsetzt. Jedes weitere Antippen ist ein Dash in Laufrichtung, im Stand in Blickrichtung. Kein sichtbarer Knopf dafür. Hebt der Lauffinger ab, übernimmt ein noch liegender Finger die Bewegung nicht.
- **Dash:** kurz unverwundbar, drei Sekunden Pause, weder knappes Ausweichen noch besiegte Gegner verkürzen sie. Das knappe Ausweichen gab es bis v0.1.4, es ist auf Wunsch des Nutzers entfernt.
- **Zauber:** lösen von selbst aus. Jeder wirkt auf alles, aber unterschiedlich stark. Drei Plätze, je zwei Evolutionen. Ist alles voll, ersetzt ein neuer Zauber einen alten und übernimmt dessen Stufe.
- **Karten:** im Level, nur nach besiegten Gruppen, nie nach Zeit. Je Auswahl eine Waffenkarte, ein Zauber und meist eine freie Karte. Nur die erste Auswahl der Reise bietet stattdessen zwei Zauber. Keine ist als richtige gesetzt. Waffenkarten sind teils für alle Waffen gleich, teils nur für eine (je drei). Jede Karte soll im Test etwa gleich viel bringen, keine überflüssig, keine Pflicht.
- **Gegner:** drei Arten, höchstens zwölf zugleich, jeder Angriff mit Ankündigung am Boden. Der Keiler stürmt und lässt sich gegen Hindernisse locken. Der Sporling schießt von weitem, aber nur, wenn er im Bild ist. Den Wurzelwicht schützt vorn seine Rinde. Gemischte Gruppen arbeiten zusammen: Wurzelwichte decken Sporlinge, Keiler kommen von der Seite.
- **Benommen:** Wer benommen ist, wehrt sich nicht und nimmt doppelten Schaden, egal wovon. Das gilt für alle Gegner gleich.
- **Der Alte Wald, bisher der einzige Ort:** Die Wege sind von Hand vorgegeben (`WEGE` in `wald.js`), die Kampfplätze daran werden bei jedem Aufbruch neu gewürfelt: Thema, Form, Hindernisse, Krüge. Gewundener Weg, Bach mit Brücke und Furt, auf halbem Weg der Raubritter, am Ende der Wurzelkönig.
- **Deckung:** Hohes (Findlinge, Birken, Ruinen) fängt Geschosse und Blicke ab. Über Niedriges und Wasser fliegen Geschosse hinweg.
- **Seitenweg:** schmaler als der Hauptweg, führt zu einer starken Gruppe und einer Truhe. Er ist nie rot oder leuchtend, damit er nicht wie ein Angriff aussieht.
- **Mischung der Gegner:** schwankt je Platz nur etwas. Grund: Klare Mischungen verraten sofort, welche Karten besser sind.
- **Drei Sorten, drei Farben:** Waffe orange, Zauber blau, für dich selbst grün, bei der Kartenwahl und im Pausenmenü gleich.
- **Boss:** Der Wurzelkönig wird gegen Findlinge gelockt. Der Findling zerbricht, der König ist benommen. Beim Raubritter und beim Wurzelkönig schließen Dornen den Platz, bis der Kampf vorbei ist.
- **Tod:** Die Reise beginnt von vorn, alle Karten sind weg. Vor einem neuen Aufbruch fragt das Spiel nach, solange noch eine Reise läuft.
- **Neuanfang:** Mit dem neuen Namen wurden auf Wunsch des Nutzers alle alten Spielstände und Berichte fallen gelassen.
- **Bericht:** Nach jeder Reise kann man einen Bericht als fertigen GitHub-Eintrag öffnen oder kopieren, dazu zwei freiwillige Fragen (Schwierigkeit, Kartenwahl). Er enthält nur Spielwerte, nichts wird von selbst gesendet. Das Spiel merkt sich die letzten 20 Reisen, auch über neue Fassungen hinweg. Ungesendete löscht nur der Nutzer selbst, im Berichtsfenster oder mit „Zurücksetzen“ im Titel. Was die Felder bedeuten, steht in `src/regeln/protokoll.js`. Kommt eine Regel oder ein Angriff dazu, gehört er auch ins Protokoll.
- **Neue Wirkungen** (Zauber, Evolutionen, Karten, Beute, Gegner): Eine Wirkung kommt nur hinein, wenn sie eine Entscheidung verändert oder einen spürbaren Moment schafft. Macht sie nur Zahlen größer, gehört sie in einen Wert, den es schon gibt. Keine versteckten Einzelanpassungen: Was eine Fertigkeit anders macht als die allgemeinen Regeln, steht in ihrem Text. Grund: Viele kleine Sonderwerte machen die Balance unübersichtlich.
- **Später geplant:** Beute (5 bis 6 Plätze, kein Rucksack, Vergleich gesammelt am Ende des Levels), dauerhafte Charakterstufe, Werte wachsen nur mäßig.

### Grafik
- Pixel-Art, gerade Kamera von schräg oben. Farbenfroh wie die großen 16-Bit-Rollenspiele, aber mit eigenen Figuren und Bildern. Abenteuerlust statt Düsternis.
- Rund 420 Bildpunkte Höhe, vergrößert in ganzen Stufen ohne Weichzeichnen. Die Figuren sind dadurch kleiner und man sieht mehr Landschaft.
- Gegnerarten unterscheiden sich in Farbe und Umriss: Keiler braun und flach, Sporling mit lila Hut, Wurzelwicht aus grünbraunem Holz.
- Baumkronen werden durchsichtig, sobald jemand dahinter steht.

### Technik
- **Schlichtes JavaScript ohne Framework.** Karte, Kollision und Gegner sind überschaubar. Ein Framework würde die Datei vervielfachen und wenig Arbeit sparen.
- **Vorab erzeugte Pixelbilder statt SVG**, weil der Stil es verlangt. Quellen sind 3D-Modelle aus Grundformen in `werkzeuge/figuren/`, gerendert mit three.js. So passen alle Blickrichtungen und Bewegungen zusammen. three.js ist nur Werkzeug und nicht im Spiel.
- **WebGL 2**, weil Boden, Wasser, Schatten und Licht über das ganze Bild gerechnet werden. Mit Canvas 2D ginge das nicht flüssig.
- **Wald aus Abstandsfeldern statt Kacheln:** Für jede Stelle steht fest, wie weit es zum Waldsaum, zum Ufer und zum Rand des Begehbaren ist. Daraus entstehen runde Wege, Ufer und Böschungen, die Kollision und die Bodengrafik. Hindernisse sind runde Körper.
- **Fester Takt von 60 Schritten je Sekunde**, Bilder werden dazwischengerechnet. Gleiche Eingaben ergeben denselben Verlauf.

## Ideen, noch nicht zum Bauen freigegeben

Erst nach Rücksprache bauen. Zu neuen Ideen des Nutzers vor dem Bauen eine ehrliche Einschätzung geben, auch mit Einwänden. Was freigegeben wird, wandert in den Abschnitt oben.

Für alle Ideen gilt die Regel für neue Wirkungen aus den freigegebenen Entscheidungen oben.

### Weitere Waffen

- **Speer:** lang und schmal, hält Abstand. Erst wenn Schwert und Hammer sich bewährt haben.
- **Risiko:** Mehr Waffen vervielfachen die Kombinationen. Deshalb wenige, sehr verschiedene.

### Weitere Level

- **Zweites Level** mit einer neuen Waffe als Fund oder Belohnung. Was für ein Ort es wird, ist offen.
- **Aufstieg zum Ritter:** Der Knappe könnte später sichtbar zum Ritter werden.
- **Dash über den Bach:** Wasser hält bisher auch beim Dash auf.

### Weitere Ideen

Morgenglocke und Stundenglas bauen auf dem entfernten knappen Ausweichen auf. Sie bräuchten einen neuen Auslöser oder fallen weg.

- **Schwarze Kerze** (Stelle im Level, stammt noch aus der Friedhofszeit und bräuchte im Wald eine andere Gestalt): Wer sie anzündet, ruft eine stärkere Gruppe herbei und bekommt dafür mehr. Freiwillig, höchstens eine je Reise, neben der Truhe am Seitenweg. Solange es keine Beute gibt, ist die Belohnung eine zusätzliche Karte.
- **Morgenglocke** (Ausrüstung): Knappes Ausweichen betäubt alle Gegner im Umkreis von etwa 3 Kacheln für 1 Sekunde. Betäubte Wurzelwichte sind auch von vorn verwundbar, das muss beim Gegenstand stehen.
- **Stundenglas** (Ausrüstung): Nach knappem Ausweichen laufen Gegner, Pfeile und Angriffe 2 Sekunden lang mit halbem Tempo.
- Morgenglocke und Stundenglas teilen sich einen Ausrüstungsplatz: Die eine hilft beim Zuschlagen, das andere beim Überleben.
- Raubritter und Wurzelkönig werden von beiden nur kurz verlangsamt, nie betäubt. Sonst ließe sich der Ansturm abbrechen und die Findlinge würden unwichtig.

## Aufbau des Codes

- `src/regeln/` Regeln ohne Oberfläche: kein DOM, keine Uhr, kein `Math.random`. `kampf.js` ist der Ablauf. Werte stehen in `waffen.js` (auch die Waffen- und freien Karten, im Code „Gaben“), `zauber.js` und `level.js` (Orte und Wellen). `wald.js` baut den Wald, `raum.js` macht Bewegung, Sicht und Wegsuche. `karten.js` zieht die Auswahl, `protokoll.js` schreibt für den Bericht mit.
- `src/ki/gegner.js` Verhalten und Werte der Gegner, `spieler.js` nur für Tests und Balance, nicht im Spiel enthalten
- `src/oberflaeche/` Zeichnen (`leinwand.js`, der Wald selbst in `wald.js`), Wirkungen, Ton, Finger, Fenster (`menue.js`), Bericht (`auswertung.js`), Ablauf (`app.js`)
- Wer das Format des Spielstands ändert, erhöht `VERSION` in `stand.js` und ergänzt dort eine Umwandlung.
- `werkzeuge/figuren/` Modelle für den Bilderbogen: `knappe.js`, `waldwesen.js`, `landschaft.js`, `grund.js` (Bodenflächen) und gemeinsame Bausteine. Welche Bilder es gibt, steht in `alles.js`.
- Wer Bilder ändert, führt `npm run figuren` aus und schaut sich das Ergebnis im Spiel an.
- Bezeichner, Kommentare und Texte sind deutsch.
