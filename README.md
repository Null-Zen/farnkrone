# Farnkrone

Ein junger Knappe trägt die Krone aus Farn durchs Königsland bis über die Grenzbrücke. Action-Rollenspiel fürs Handy im Querformat, spielbar mit zwei Fingern und ohne Internet.

**Spielen:** https://null-zen.github.io/farnkrone/

Auf dem iPhone in Safari öffnen, dann Teilen und „Zum Home-Bildschirm“. Danach startet Farnkrone wie eine App, auch offline. Neue Fassungen bietet das Spiel im Titelbild an, nie mitten in einer Reise. Es braucht iOS 15 oder neuer.

## Stand

Prototyp. Er soll zeigen, ob Bewegung, Ausweichen, die Wahl der Gaben und die Bosskämpfe Spaß machen. Fortschritt zwischen den Reisen fehlt noch.

- eine Reise über zwölf Orte: Alter Wald, Kornland und Grenzbrücke, jedes Mal neu gewürfelt
- ein Schwert, das von selbst zuschlägt, mit Hieb, Abschluss und Stich
- vier Fürsprecher mit 24 Gaben, dazu sechs Bündnisse und fünf Schwertkünste
- sechs Gegnerarten und ihre Hauptleute, der Zöllner auf halbem Weg und Ritter Dornfels am Ende
- Tutorial und Regelübersicht im Spiel

## Bericht senden

Nach einer Reise lässt sich im Spiel ein Bericht öffnen: ein fertig ausgefüllter Eintrag hier auf GitHub, den man nur noch abschickt. Er ist öffentlich und enthält nur Werte aus dem Spiel. Von selbst sendet das Spiel nie etwas.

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
