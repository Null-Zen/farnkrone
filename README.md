# Farnkrone

Der Knappe Jost soll ein Hirschkalb zum König bringen. Halte nicht an, frag nicht. Action-Rollenspiel fürs Handy im Querformat, spielbar mit zwei Fingern und ohne Internet.

**Spielen:** https://null-zen.github.io/farnkrone/

Auf dem iPhone in Safari öffnen, dann Teilen und „Zum Home-Bildschirm“. Danach startet Farnkrone wie eine App, auch offline. Neue Fassungen bietet das Spiel im Titelbild an, nie mitten im Spiel. Es braucht iOS 15 oder neuer.

## Stand

Prototyp. Im Titel liegen zwei Spiele nebeneinander, dazu ein Übungsplatz:

**Die Geschichte** ist der Anfang des eigentlichen Abenteuers. Spielbar sind der Prolog und die ersten beiden Abschnitte, vom letzten ruhigen Morgen auf der Farnlichtung über die Rastlinde bis zum Kampf gegen Hasso Schlinge.

- Quendel, ein Hirschkalb mit eigenem Kopf. Seinetwegen kann man nie verlieren
- sechs feste Orte, dazwischen gewürfelte Kampfplätze
- acht Glücksfunde, ein versteckter Pfad, rutschende Stämme
- drei Gaben von Wilda, der Falknerin, und Leute, die man etwas fragen kann
- wer fällt, wacht an der Rastlinde auf und verliert nichts

Der Plan für das ganze erste Kapitel steht in `doku/plan-kapitel-1.md`. Er verrät, was geschieht.

**Die Reise** ist der frühere Prototyp für Kampf und Bosse, ohne Fortschritt zwischen den Reisen.

- zwölf Orte: Alter Wald, Kornland und Grenzbrücke, jedes Mal neu gewürfelt
- ein Schwert, das von selbst zuschlägt, mit Hieb, Abschluss und Stich
- vier Fürsprecher mit 24 Gaben, dazu sechs Bündnisse und fünf Schwertkünste
- sechs Gegnerarten und ihre Hauptleute, der Zöllner auf halbem Weg und Ritter Dornfels am Ende
- Tutorial und Regelübersicht im Spiel

**Der Übungsplatz** ist zum Ausprobieren: Schwert oder Zweihänder, Rundumschlag oder Rempler nach dem Dash, Stoßen und Ausholen, alles einzeln schaltbar. Verlieren kann man dort nicht, und an den beiden Spielen ändert er nichts.

## Bericht senden

Nach einer Reise und jederzeit in der Geschichte (Pause, dann „Bericht“) lässt sich im Spiel ein Bericht öffnen: ein fertig ausgefüllter Eintrag hier auf GitHub, den man nur noch abschickt. Er ist öffentlich und enthält nur Werte aus dem Spiel. Von selbst sendet das Spiel nie etwas.

## Entwickeln

Braucht Node 22.

```
npm ci
npm run bauen      # baut nach dist/
npm test           # alle Tests
npm run balance    # misst die Schwierigkeit
npm run berichte   # liest gesendete Berichte von GitHub
npm run figuren    # rendert die Bilder neu
```

Jeder Push auf `main` läuft durch die Tests in Chromium und in der Safari-Technik. Nur wenn alles besteht, wird die Seite veröffentlicht. Regeln für die Arbeit am Projekt stehen in `CLAUDE.md`.

## Lizenzen

Code, Bilder und Töne sind eigene Arbeit. Die Schriften Jacquard 12 und Jersey 20 stehen unter der SIL Open Font License 1.1, die Texte liegen in `fonts/`.
