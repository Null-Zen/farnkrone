# Farnkrone

Action-Rollenspiel fürs Handy im Querformat: Ein Knappe trägt die Krone aus Farn durchs Königsland. Schnelle Kämpfe auf einzelnen Plätzen, automatische Angriffe, wenige Gegner, taktische Bosse. Das Spielgefühl orientiert sich auf Wunsch des Nutzers an Hades, Thema und Figuren sind eigene (keine Unterwelt). Stand: Im Titel liegen zwei Spiele nebeneinander, die Geschichte (Prolog und Etappe 1 und 2 von Kapitel 1) und die Reise (der Prototyp, ohne Fortschritt zwischen den Reisen). Die Geschichte ist die Zukunft des Spiels, siehe „Der nächste große Schritt“. Bis v0.1.7 war es ein langer Waldweg mit Zaubern, Karten und einem fertigen Kriegshammer, wer davon etwas braucht, findet es in der Git-Geschichte.

## Befehle

- `npm run bauen` baut nach `dist/` (Einzeldatei und Seite). Direkt aus `src/` läuft das Spiel nicht, der Bilderbogen kommt erst beim Bauen dazu.
- `npm test` alle Tests, einzeln `npm run test:regeln` und `npm run test:oberflaeche`. `LANGSAM=250 node --test tests/steuerung.test.js` stellt einen langsamen Rechner nach. So lassen sich Tests prüfen, die nur auf GitHub durchfallen. Für die ganzen Durchläufe (`partie`, `erzaehlung`) ist das zu langsam, sie brauchen damit über zehn Minuten.
- `npm run balance` misst die Schwierigkeit mit dem Testspieler, auch mit menschlicher Reaktionszeit. Nach jeder Änderung an Werten ausführen. `npm run balance -- gaben` zeigt, was jede Gabe wert ist (dauert einige Minuten), `-- boss` misst nur den letzten Kampf, `-- geschichte` die Geschichte bis zum zweiten Abend (knapp zwei Minuten, mit `--laeufe 16` eine), `--laeufe 100` misst genauer, `--voll` zeigt, wovon der Schaden kommt.
- `npm run berichte` liest die Berichte, die der Nutzer aus dem Spiel an GitHub geschickt hat (`-- --voll` für jede Einzelheit). Vor Änderungen an der Balance ansehen, echte Reisen und Kämpfe der Geschichte zählen mehr als der Testspieler. Einträge erst nach Rücksprache schließen.
- `npm run figuren` rendert den Bilderbogen neu, danach `npm run symbole`. `node werkzeuge/ansehen.js ziel.png teil1,teil2` zeigt einzelne Modelle, ohne alles neu zu rendern.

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
- **Waffe:** In Geschichte und Reise vorerst nur Schwert und Schild. Den Zweihänder gibt es bisher nur auf dem Übungsplatz, in der Geschichte kommt er am Ende von Kapitel 3.
- **Übungsplatz:** Dritter Eintrag im Titel. Waffe (Schwert, Zweihänder), Nach dem Dash (Stich, Rundumschlag, Rempler), Stoßen und Ausholen lassen sich einzeln schalten, dazu die Gegner (Strohpuppen und fünf Gruppen). Hier wird ausprobiert und abgestimmt, was später in die Geschichte kommt (siehe „Techniken“ unten). Geschichte und Reise ändert er nicht, ein Test prüft das. Er wird nicht gespeichert (nur die Schalter), schreibt keinen Bericht, und verlieren kann man nicht.
  - **Zweihänder:** reicht einen halben Schritt weiter und trifft härter, schlägt dafür langsamer, bremst beim Schlagen und schützt nicht (kein Schild). Ohne Techniken ist er etwa gleich stark wie das Schwert, mit allen etwas schneller fertig.
  - **Ausholen** (gefällt dem Nutzer): Wer steht, schlägt nicht, sondern lädt einen Wuchthieb, in der Geschichte nur, wenn Gegner da sind oder gleich kommen. Voll geladen kommt er von selbst, sobald jemand nah genug ist. Im Laufen trägt Jost ihn noch bis zu anderthalb Sekunden mit. So bleibt es beim einen Finger. Ein Ring um Jost zeigt beides: Er füllt sich im Stehen (silbern, solange es nicht reicht, dann golden) und leert sich im Laufen, genau so lange, wie der Wuchthieb noch hält. Rot gehört den Gegnern.
  - **Schild** (Wunsch des Nutzers, das Wie hat er abgegeben): Mit Schwert und Schild deckt sich Jost beim Ausholen nach vorn. Ist der Ring golden, fängt der Schild einen Treffer von vorn ab, und der Ring ist leer. Wer gegen den Schild springt oder rennt, prallt ab und ist benommen. Große drücken ihn weg, dann geht der halbe Schaden durch. Gegen Seiten, Rücken, Feuer am Boden und alles von oben hilft er nicht. Es gibt kein Timing, also kein Parieren. Nur stehen zu bleiben soll ab der Mitte des ersten Tages nicht reichen.
  - **Stoßen:** Schwere Schläge schleudern fort. Wer gegen etwas oder jemanden prallt, ist benommen.
  - **Stich, Rundumschlag, Rempler** schließen sich aus, sonst wäre es keine Wahl. Auf Wunsch des Nutzers hat jeder sein Feld: Der Stich trifft hart, aber schmal, und taugt gegen einzelne Starke. Der Rundumschlag trifft alle rundum, jeden schwächer. Wölfe springen einem Stich aus, den sie kommen sehen (halber Kreis vor der Nase), aber nicht geduckt, im Sprung oder kurz nach dem letzten Ausweichen. Sie sollen schwerer zu treffen sein, nicht unmöglich: Sie drehen sich langsam, also sitzt der Stich, wenn man mitten durch sie hindurchstürmt. In der Geschichte gilt das seit dem Prolog auch. Nur die Reise kennt weder Techniken noch Schild, dort haben Stich und Wölfe das alte Verhalten.
- **Kapitel wählen** (nur für die Testphase, Wunsch des Nutzers): Im Titel lässt sich an jede Stelle der Geschichte springen und gegen Hasso, den Zöllner oder Ritter Dornfels sofort antreten. Der Sprung ersetzt den angefangenen Stand. Es gilt als erlebt, was davor liegt, mit Kirsche, Funden und Gaben. Nach einer Niederlage beginnt ein so gewählter Bosskampf gleich neu. Solche Läufe zählen nicht für Bestzeiten, und der Bericht nennt den Sprung (`sprung`). Kommt ein Ort oder Boss dazu, gehört er in `auswahl.js`.
- **Schlagfolge:** Zwei Hiebe, dann der Abschluss. Er trifft härter und weiter und bricht Angriffe kleiner Gegner ab. Gleich nach einem Dash wird der nächste Schlag ein Stich, lang und schmal. So bestimmt die Bewegung, welcher Schlag kommt, obwohl niemand auf Angriff tippt.
- **Bedienung:** Der erste Finger bewegt, egal wo er aufsetzt. Jedes weitere Antippen ist ein Dash in Laufrichtung, im Stand in Blickrichtung. Kein sichtbarer Knopf dafür. Hebt der Lauffinger ab, übernimmt ein noch liegender Finger die Bewegung nicht. Sichtbare Knöpfe gibt es nur für den Ruf (unten rechts, erst mit einer Gabe dafür) und zum Kaufen (nur vor einer Ware).
- **Dash:** kurz unverwundbar, geht durch Gegner hindurch. Zwei auf Vorrat, jeder lädt in 1,2 Sekunden nach. Das knappe Ausweichen gab es bis v0.1.4, es ist auf Wunsch des Nutzers entfernt.
- **Die Reise:** zwölf Orte, jeder ein eigener Kampfplatz. Alter Wald, Kornland, Grenzbrücke. Ist ein Platz gewonnen, erscheint die Belohnung, danach öffnen sich ein bis drei Wege. Tafeln zeigen, was es am nächsten Ort zu holen gibt. Auf halbem Weg wartet der Zöllner, am Ende Ritter Dornfels. Zwei Rastplätze mit Brunnen und Krämer. Welche Orte es gibt, steht in `REISE` in `level.js`.
- **Orte** werden bei jedem Aufbruch neu gewürfelt: Umriss, Weg, Thema, Hindernisse, Gegner. Während des Kampfes schließen Dornen den Platz (auf der Brücke Zinnen).
- **Gunst:** Vier Leute im Königsland bieten Gaben an: Meister Brand (Glut), Wilda (Jagd, kritische Treffer), Ava (Wind, Wegstoßen), Bruder Odo (Klang, Nachhall). Je Begegnung drei zur Wahl, eine nimmt man. Hieb, Abschluss, Dash und Ruf fassen je eine Gabe, eine neue ersetzt die alte. Alles andere wirkt nebenher. Wer Gaben von zweien hat, bekommt manchmal ein Bündnis angeboten. Jede Gabe soll im Test etwa gleich viel bringen, keine überflüssig, keine Pflicht.
- **Ränge:** schlicht, edel, königlich. Sie heben nur den Wert der Gabe. Honigbrot hebt eine Gabe um eine Stufe.
- **Ruf:** lädt sich beim Kämpfen und durch Treffer auf und wird von Hand ausgelöst.
- **Schleifstein:** fünf Schwertkünste, jede verändert, wie sich das Schwert führt. Eine sicher beim Zöllner, höchstens eine weitere auf einem Weg.
- **Gegner:** sechs Arten, höchstens zwölf zugleich, jeder Angriff mit Ankündigung am Boden. Grauwolf, Strolch, Wilderer, Zündler, ab dem Kornland Schildknecht und Vogelscheuche. Hauptleute tragen eine Rüstung, die erst brechen muss. Solange sie hält, lässt sich ihr Angriff nicht abbrechen.
- **Benommen:** Wer benommen ist, wehrt sich nicht und nimmt doppelten Schaden, egal wovon. Das gilt für alle Gegner gleich.
- **Deckung:** Hohes (Findlinge, Birken, Ruinen, Heuballen, Grenzsteine) fängt Geschosse und Blicke ab. Über Niedriges und Wasser fliegen Geschosse hinweg.
- **Boss:** Ritter Dornfels wird gegen Grenzsteine gelockt. Der Stein zerbricht, der Ritter ist benommen.
- **Farben:** Jeder Fürsprecher hat seine Farbe, überall gleich: Auswahl, Anzeige, Wege, Wirkungen. Rot gehört nur den Angriffen der Gegner.
- **Tod:** Die Reise beginnt von vorn, alle Gaben sind weg. Vor einem neuen Aufbruch fragt das Spiel nach, solange noch eine Reise läuft.
- **Bericht:** Nach jeder Reise kann man einen Bericht als fertigen GitHub-Eintrag öffnen oder kopieren, dazu zwei freiwillige Fragen (Schwierigkeit, Auswahl). Er enthält nur Spielwerte, nichts wird von selbst gesendet. Das Spiel merkt sich die letzten 20 Reisen, auch über neue Fassungen hinweg. Ungesendete löscht nur der Nutzer selbst, im Berichtsfenster oder mit „Zurücksetzen“ im Titel. Was die Felder bedeuten, steht in `src/regeln/protokoll.js`. Kommt eine Regel oder ein Angriff dazu, gehört er auch ins Protokoll.
- **Neue Wirkungen** (Gaben, Schwertkünste, Beute, Gegner): Eine Wirkung kommt nur hinein, wenn sie eine Entscheidung verändert oder einen spürbaren Moment schafft. Macht sie nur Zahlen größer, gehört sie in einen Wert, den es schon gibt. Keine Sonderregeln an Waffen und Schlägen (Vorgabe des Nutzers, „das führt nur zu Flickwerk“): Soll ein Schlag gegen jemanden schlechter oder besser sein, ändert man lieber, wie sich dieser Gegner bewegt oder ausweicht, erst danach seine Widerstandskraft. Keine versteckten Einzelanpassungen: Was eine Gabe anders macht als die allgemeinen Regeln, steht in ihrem Text. Grund: Viele kleine Sonderwerte machen die Balance unübersichtlich.

### Grafik
- Pixel-Art, gerade Kamera von schräg oben. Farbenfroh wie die großen 16-Bit-Rollenspiele, aber mit eigenen Figuren und Bildern. Abenteuerlust statt Düsternis.
- Rund 420 Bildpunkte Höhe, vergrößert in ganzen Stufen ohne Weichzeichnen. Die Figuren sind dadurch kleiner und man sieht mehr Landschaft.
- Gegnerarten unterscheiden sich in Farbe und Umriss: Wolf grau und flach, Strolch mit rotem Tuch, Wilderer in grüner Kapuze, Zündler mit Topf, Schildknecht mit breitem Schild, Vogelscheuche auf der Stange.
- Fürsprecher erscheinen bei der Auswahl als großes Brustbild, auch das aus Pixeln und aus 3D-Modellen gerendert.
- Baumkronen werden durchsichtig, sobald jemand dahinter steht.

### Technik
- **Schlichtes JavaScript ohne Framework.** Karte, Kollision und Gegner sind überschaubar. Ein Framework würde die Datei vervielfachen und wenig Arbeit sparen.
- **Vorab erzeugte Pixelbilder statt SVG**, weil der Stil es verlangt. Quellen sind 3D-Modelle aus Grundformen in `werkzeuge/figuren/`, gerendert mit three.js. So passen alle Blickrichtungen und Bewegungen zusammen. three.js ist nur Werkzeug und nicht im Spiel.
- **WebGL 2**, weil Boden, Wasser, Schatten und Licht über das ganze Bild gerechnet werden. Mit Canvas 2D ginge das nicht flüssig.
- **Landschaft aus Abstandsfeldern statt Kacheln:** Für jede Stelle steht fest, wie weit es zum Saum, zum Ufer und zum Rand des Begehbaren ist. Daraus entstehen runde Wege, Ufer und Böschungen, die Kollision und die Bodengrafik. Hindernisse sind runde Körper.
- **Fester Takt von 60 Schritten je Sekunde**, Bilder werden dazwischengerechnet. Gleiche Eingaben ergeben denselben Verlauf.

### Der nächste große Schritt: die Geschichte

Der Abschnitt „Spiel“ beschreibt die Reise. Dieser hier sagt, wohin es geht, und gilt bei Widersprüchen für die Geschichte und alles Neue.

**Gebaut sind der Prolog (Etappe 3) und Etappe 1 und 2.** Der Prolog hat vier Orte: Farnlichtung (Dornfels übt mit Jost: laufen, schlagen, Dash, Ausholen, Schild), Schulterau am Tag (Horchtag, Gans, zwei Herzen), Schulterau am Abend (die Birke stürzt, Wölfe) und die Birkenwurzel (Jost findet Quendel, Auftrag). Er ist auf Wunsch des Nutzers kürzer als geplant, und der Nutzer hat ihn noch nicht gespielt. Etappe 1 führt vom Nackensteig über Hang, Kirschlichtung, Birkensteg und Kamm zur Rastlinde und hat dem Nutzer gefallen. Etappe 2 beginnt am nächsten Morgen: Wildas Hochsitz, Ohrenbach, Gesas Haus, Köhlerlichtung mit Moosquelle, Kampf gegen Hasso Schlinge, zweiter Abend mit Wilda am Feuer. Dazu Gaben von Menschen und das Fragen. Der Nutzer hat Etappe 2 noch nicht gespielt. Es fehlen: der Beistand, das übrige Lager und Etappe 4.

- **Geschichte und Welt** stehen in `doku/geschichte.md` (zweite Fassung, freigegeben): Das Königreich lebt auf schlafenden, riesigen Hirschen. Der Knappe Jost bringt das Hirschkalb Quendel zum König. Erst tut er gehorsam das Falsche, dann ungehorsam das Richtige. Die Königsstadt geht am Ende verloren.
- **Erster Abschnitt:** nur Prolog und Kapitel 1, in vier spielbaren Etappen. Der Plan steht in `doku/plan-kapitel-1.md` und ist freigegeben.
- **Der Kampf bleibt.** Seine Grundlagen sind für den Nutzer in Ordnung.
- **Gunst** (der Nutzer hat die Entscheidung abgegeben, sie ersetzt das Ziehen aus drei Gaben): Das Spiel ist keine Reise zum Wiederholen mehr, deshalb würfelt niemand mehr Gaben aus. Gaben bekommt man von Menschen und behält sie, auch nach einer Niederlage. Jede der vier Figuren hat je eine für Hieb, Abschluss, Dash und Beistand, zusammen 16. Wie viele man tragen darf, wächst mit der Geschichte von einer auf vier. Gewechselt wird an der Rastlinde und an Brunnen. Ränge, Stufen und Honigbrot entfallen, Bündnisse werden Freundschaften im Lager. Gebaut sind Wildas drei Gaben für Hieb, Abschluss und Dash: eine trägt man nach dem Hochsitz, zwei nach Hasso.
- **Falkenauge in der Geschichte:** Jeder dritte Treffer hintereinander auf denselben Gegner macht doppelten Schaden. Im Plan stand „kritisch“, also dreifach, das wäre eine zweite Regel neben „benommen heißt doppelt“. In der Reise bleibt es bei der Trefferchance.
- **Die Linde ist die Mitte:** Ab dem zweiten Tag führen drei Wege von ihr weg. Oben Wilda, unten Ohrenbach und Gesa, in beliebiger Reihenfolge, danach in der Mitte die Köhler. Gewonnene Waldplätze werden übersprungen.
- **Fragen:** Neben jemandem erscheint unten rechts ein Knopf, bei allen gleich. Jede Frage gibt es einmal, sie hilft nie im Kampf. Auf eine verpasste Frage weist das Spiel nicht hin.
- **Hasso Schlinge:** Seine Schlingen bleiben liegen und halten fest, ein Dash reißt los. Rennt Hasso selbst hinein, hängt er kopfüber und ist benommen. Er stirbt nicht, sondern flieht ohne Hose.
- **Der Hirsch atmet:** Auf dem Hang und dem Kamm rutschen bei jedem Atemzug Stämme hinab, erst rot angekündigt. Sie treffen alle, auch Gegner, und machen sie benommen. Hinter Findlingen ist man sicher. Man kann Gegner also in die Bahn locken.
- **Verschnaufen:** Jeder gewonnene Kampf heilt 25 Leben. In der Geschichte gibt es keine Münzen und keinen Krämer.
- **Bericht der Geschichte:** Auch die Geschichte schreibt mit: jeder Kampf, jeder Treffer, jeder Fund und wie lange man wo war, dazu zwei freiwillige Fragen (Schwierigkeit, „Weißt du immer, wohin?“). Senden kann man ihn jederzeit, in der Pause, am Feuer und im Titel. Ein späterer Stand ersetzt den früheren.
- **Nur vorwärts:** Auf dem Weg zur Linde wächst der Pfad hinter Jost zu, niemand läuft durch leere Orte. Umkehren geht nur, wo es etwas bringt: aus der Kirschlichtung, nach einer Niederlage zum verlorenen Kampf und von der Linde zu verpassten Kirschen. Zerschlagene Krüge bleiben an gewonnenen Orten zerschlagen.
- **Niemand muss raten, ob er warten soll:** Bleibt Quendel irgendwo stehen, sagt Jost, wie es weitergeht, und das Kalb kommt von selbst nach.
- **Techniken** (freigegeben, in der Geschichte gebaut sind Stich und Ausholen): Gaben verändern, was ein Schlag bewirkt, Techniken, wie Jost kämpft. Er lernt sie an festen Stellen und behält sie. Ausholen lernt er im Prolog bei Dornfels und kann es dann immer. Den Rundumschlag zeigt ihm Kuni in Kapitel 3, den Rempler lernt er in Kapitel 6, beides Kapitel ohne neue Gabe (vorerst so freigegeben). Nach dem Dash trägt er einen davon oder den Stich, gewechselt wird an der Rastlinde und an Brunnen. Den Zweihänder bekommt er als großen Moment am Ende von Kapitel 3 zum Ritterschlag. Stoßen ist keine eigene Technik, das ist Avas Besonderheit. Mehr kommt nicht dazu. Einzelheiten im Plan.
- **Glücksfunde:** „Menschen bleiben, Glück vergeht.“ Nach einem Kampf scharrt Quendel zwei Funde frei, man läuft zu einem, der andere versinkt. Kein Fenster, das Spiel hält nicht an. Funde sind gewürfelt, halten bis zum nächsten Morgen, auch nach einer Niederlage, und sind schwächer als Gaben. Wenn die Hirsche erwachen, gibt es keine mehr. Aus den acht Gaben nebenher wurden acht Funde.
- **Feste Orte, gewürfelte Wege:** Orte der Geschichte sehen immer gleich aus. Die Kampfplätze dazwischen und ihre Gegner werden gewürfelt.
- **Keine leeren Wege:** Nach höchstens 20 Sekunden Laufen geschieht etwas. Ein Test prüft das.
- **Keine Beute, keine Ausrüstung, keine dauerhafte Charakterstufe.** Gaben, Freundschaften, Funde und eine Herzkirsche je Kapitel übernehmen das.
- **Träume:** Gleich nach Kapitel 1 wird die heutige Reise ein freiwilliger Traum an der Rastlinde, beliebig oft spielbar. Er macht in der Geschichte nicht stärker. Bis dahin bleibt sie im Titel.
- **Beistand** heißt, was bisher Ruf heißt. In der Geschichte gibt es nur Quendels Ruf.
- **Scheitern:** Der Knappe wacht an der Rastlinde auf. Im Prolog gibt es sie noch nicht, dort beginnt der Kampf am Abend gleich neu, ohne die Szene davor. Nur der verlorene Kampf beginnt neu, alles andere bleibt. Keine Szene darf davon abhängen, dass man verliert.
- **Quendel:** Wegen Quendel kann man nie verlieren, es hat keinen Lebensbalken und bleibt nie hängen. Im Kampf horcht es dorthin, wo die nächste Gruppe herauskommt. Wer stehen bleibt, zu dem kommt es, und Jost kniet sich hin. Das hat keinen Nutzen und soll auch keinen bekommen.
- **Reden:** Jost spricht in Sprechblasen, das Spiel hält dabei nie an. Wer da ist, hat eine eigene Blase mit Namen, und die Kamera schaut zu beiden. Wer nicht da ist, erscheint mit Gesicht und Namen am Himmel, bisher nur Dornfels als Erinnerung, und nie im Kampf. Jeder Satz nennt beim Namen, wen oder was er meint. Höchstens zwei Sätze am Stück.

## Ideen, noch nicht zum Bauen freigegeben

Erst nach Rücksprache bauen. Zu neuen Ideen des Nutzers vor dem Bauen eine ehrliche Einschätzung geben, auch mit Einwänden. Was freigegeben wird, wandert in den Abschnitt oben.

Für alle Ideen gilt die Regel für neue Wirkungen aus den freigegebenen Entscheidungen oben.

### Offenes Königsland

Frage des Nutzers war eine offene Welt mit natürlichen Grenzen, die mit der Zeit fallen, oder mit zu starken Gegnern abseits des Auftrags. Vorschlag dazu ist ein Mittelweg: verbundene Orte statt einer nahtlosen Welt. Was wann offen steht, sagt Abschnitt 12 der Geschichte. Kapitel 1 kommt mit Wegweisern aus, eine Karte braucht es erst danach.

- **Karte:** Man sieht das Land, wählt den Weg frei und kann umkehren. Gekämpft wird weiter auf einzelnen, geschlossenen Plätzen.
- **Auftrag und Abwege:** Der Auftrag führt geradeaus. Abseits warten Figuren, Geheimnisse und stärkere Gegner. Vom Weg abzuweichen ist in der Geschichte schon Ungehorsam.
- **Grenzen** fallen durch neue Möglichkeiten, nicht durch höhere Werte: Jemand zeigt einen Pfad durchs Moor, oder der Knappe lernt den Dash über Wasser. Zu starke Gegner sind als Grenze gut, wenn man die Gefahr vorher erkennt.
- **Warum nicht ganz offen:** Der Kampf lebt von dichten Plätzen, in offener Landschaft läuft man weg. Außerdem braucht eine offene Welt überall etwas Lohnendes, der Aufwand steckt im Inhalt.
- **Technik:** Kein Grund für einen Wechsel auf PC. Gezeichnet wird nur der Bildausschnitt, die Landschaft wird berechnet statt gespeichert. Eine nahtlose Welt müsste die Umgebung beim Laufen nachladen, verbundene Orte brauchen das nicht.

### Weitere Waffen

- **Kriegshammer:** holt weit aus, wirft um, ein Dash bricht den Schlag ab. War bis v0.1.7 fertig gebaut und müsste an Schlagfolge und Gaben angepasst werden.
- **Speer:** lang und schmal, hält Abstand. Erst nach dem Hammer.
- **Waffenwechsel während der Reise, dafür einfachere Boni** (Wunsch des Nutzers, erst darüber nachdenken): Die Waffe soll hauptsächlich die eigene Bewegung und das Angriffsmuster ändern, Gaben und Boni treten dahinter zurück. Dafür spricht: Hieb, Abschluss, Dash und Ruf gibt es bei jeder Waffe, die Gaben dafür könnten also für alle gelten. Die Schwertkünste gelten nur fürs Schwert und könnten in den Waffen aufgehen. Zu klären: Wechsel mitten im Kampf (ein weiterer Knopf) oder nur zwischen den Plätzen, wie viele Waffen man trägt, welche Gaben wegfallen und ob ohne sie jede Reise noch anders verläuft. Jede Waffe braucht Lagen, in denen sie die beste ist, sonst wechselt niemand.
- **Empfehlung zum Waffenwechsel** (noch nicht freigegeben): Wie bei den Gaben wird an der Rastlinde und an Brunnen gewechselt, das braucht keinen neuen Knopf im Kampf. Die Wegweiser kündigen dann auch die Gegner an, damit die Waffenwahl eine Entscheidung wird. Die 16 Gaben gelten für jede Waffe. Die Schwertkünste fallen weg, die besten werden zu eigenen Waffen. Beispiele für den Moment einer Waffe: Hammer gegen Rüstung, Speer gegen Schützen. Fest steht inzwischen nur: Die zweite Waffe ist der Zweihänder, am Ende von Kapitel 3.
- **Risiko:** Mehr Waffen vervielfachen die Kombinationen. Deshalb wenige, sehr verschiedene. Waffen ändern, wie man sich bewegt, nicht nur den Schaden.

### Bewegung

- **Dash über Wasser:** Wasser hält bisher auch beim Dash auf. Könnte im offenen Königsland eine Grenze öffnen.

### Weitere Ideen

- **Mehr zu erzählen:** Die Fürsprecher könnten auf den Verlauf der Reise eingehen, zum Beispiel darauf, woran man zuletzt gescheitert ist.
- **Schwarze Kerze** (stammt aus der Friedhofszeit und bräuchte eine andere Gestalt): Wer sie anzündet, ruft eine stärkere Gruppe herbei und bekommt dafür mehr. Hauptleute erfüllen inzwischen einen ähnlichen Zweck.

## Aufbau des Codes

- `src/regeln/` Regeln ohne Oberfläche: kein DOM, keine Uhr, kein `Math.random`. `kampf.js` ist der Ablauf. Werte stehen in `schwert.js` (Held, Schläge, Schwertkünste), `gunst.js` (Fürsprecher, Gaben, Auswahl) und `level.js` (Reise, Gruppen, Wege, Preise). `wald.js` baut die Orte, `raum.js` macht Bewegung, Sicht und Wegsuche. Ausgänge gelten auf der ganzen Breite des Weges und dahinter (`Level.ausgang`). Der Testspieler läuft immer durch die Mitte, neue Auslöser deshalb auch abseits davon prüfen. `geschichte.js` enthält die Orte, Szenen und den Ablauf der Geschichte, `prolog.js` die vier Orte davor (`S.szene` sagt, bei welchem Schritt die Handlung steht), `begegnungen.js` die Menschen ab der Rastlinde: ihre Szenen, Fragen, Gaben und Hassos Schlingen, `quendel.js` das Verhalten des Kalbs, `auswahl.js` die Sprünge der Testphase (`FOLGE` sagt, was nach jedem Ort als erlebt gilt). Alles, was in der Geschichte bleibt, steht in `S.g`. Ohne `S.g` ist es eine Reise. `uebung.js` ist der Übungsplatz (`S.uebung`). `S.technik`, also Waffe und Techniken, gibt es dort und in der Geschichte, in der Reise nicht. Ihre Werte stehen in `WAFFEN` und `TECHNIK` in `schwert.js`. `protokoll.js` schreibt für den Bericht mit.
- `src/ki/gegner.js` Verhalten und Werte der Gegner, `spieler.js` nur für Tests und Balance, nicht im Spiel enthalten
- `src/oberflaeche/` Zeichnen (`leinwand.js`, die Landschaft in `land.js`), Wirkungen, Ton, Finger, Fenster (`menue.js`), Bericht (`auswertung.js`), Ablauf (`app.js`). `A.spielt` sagt, ob gerade die Geschichte, die Reise oder die Übung läuft. Geschichte und Reise liegen nebeneinander im Spielstand, die Übung nur in `A.uebung`
- Wer das Format des Spielstands ändert, erhöht `VERSION` in `stand.js` und ergänzt dort eine Umwandlung.
- `werkzeuge/figuren/` Modelle für den Bilderbogen: `knappe.js`, `leute.js`, `menschen.js` (Wilda, Hasso, Gesa und ihre Orte), `dorf.js` (Schulterau: Leute, Gans, Häuser, Birke), `tiere.js`, `portraet.js` (Brustbilder), `geschichte.js` (Quendel, Rastlinde, Funde), `landschaft.js`, `grund.js` (Bodenflächen), `zeichen.js` (Symbole) und gemeinsame Bausteine. Welche Bilder es gibt, steht in `alles.js`.
- Wer Bilder ändert, führt `npm run figuren` aus und schaut sich das Ergebnis im Spiel an.
- Bezeichner, Kommentare und Texte sind deutsch.
