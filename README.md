# KlotzQuest

Lern-App im Block-Stil für die Grundschule. Erstes Fach: Mathe im Zahlenraum bis 1000 (3. Klasse).
Sechs Welten mit je vier Levels, fünf Tests, eine gemischte Kniffel-Runde und ein Elternbereich mit Verlauf.

Die App ist eine reine Web-App ohne Server und ohne Datenbank. Der Lernstand liegt nur auf dem Gerät und lässt sich im Elternbereich als Datei sichern. Nach dem ersten Öffnen läuft sie auch offline.

## Aufbau

| Ort | Inhalt |
|---|---|
| `js/subjects/` | Fächer. `index.js` meldet sie an, `mathe/` enthält Welten, Aufgaben-Generatoren und Fehler-Erkennung |
| `js/subjects/mathe/grund.js`, `js/screens/grund.js` | Tricks (Grundprinzipien): kurze Lektionen mit Mini-Aufgaben, optional je Fach (`grund`) |
| `js/screens/koennen.js` | „Mein Können“: was klappt, was als Nächstes dran ist |
| `js/rounds.js` | Stellt Level, Tests und die Kniffel-Runde zusammen |
| `js/stats.js` | Auswertungen für Kinder- und Elternansicht |
| `js/store.js` | Speichern, Sichern, Zurückholen |
| `js/figur.js` | Aussehen der Spielfigur: Haare, Kleidung, Ausrüstung, Tiere. Neue Sache: Eintrag in `js/items.js`, Bauplan in `js/figur.js`, Bild mit `tools/bilder.html` (`ware(...)`) nach `assets/shop/` |
| `js/stadt.js`, `js/screens/stadt.js` | Die Stadt: ein Stadtteil je Welt (`TEILE`, nach `theme`). Neues `theme` braucht dort einen Bauplan |
| `js/master.js` | Master-Level: drei je Fach, für die fertige Stadt, für alle Sterne und für den besiegten Klotz-König |
| `js/mega.js`, `js/screens/mega.js` | Mega-Spiel für Master: freie 3D-Wiese mit der eigenen Stadt. Regeln, Punkte und Dauer stehen oben in `js/mega.js`, Steuerung und Anzeigen im Bildschirm |
| `js/stimme.js`, `js/sprache.js`, `assets/stimme/` | Vorlesen mit aufgenommener Stimme. `sprache.js` macht aus angezeigtem Text gesprochenen, `stimme.js` spielt die Aufnahmen ab. Nach jeder Textänderung neu aufnehmen: `tools/stimme.py` (Anleitung steht oben in der Datei). Ohne Aufnahme spricht die Gerätestimme |
| `js/druck.js` | T-Shirts mit Sprüchen: Motiv und Schrift |
| `js/stage.js` | 3D-Figur und Welten (three.js) |
| `js/update.js` | Holt neue Versionen von selbst und lädt sie, aber nie mitten in einer Runde |
| `js/scenes.js` | Spielszenen je Level: Hüpfen, Turm, Rakete, Rennen, Tiere, Riese |
| `js/scenes-drin.js`, `js/ui/wahl.js` | Levels in der 3D-Welt: Tore-Lauf, Haus und Burg, mit antippbaren Antworten |
| `js/subjects/mathe/auswahl.js` | Zwei falsche Antworten aus typischen Denkfehlern |
| `js/effekte.js` | Spieleffekte für die ganze App: Sterne, Konfetti, fliegende Münzen, Zähler |
| `js/runner.js`, `js/chopper.js`, `js/bogen.js`, `js/armdruecken.js`, `js/sprint.js` | Bonusspiele ohne Lerninhalt (Münzen-Lauf, Baum hacken, Bogenschießen, Armdrücken, Sprint), frei nach allen Levels einer Welt |
| `js/ui/`, `js/screens/` | Aufgabenkarte, Anschauungen, Bildschirme |

## Neues Fach hinzufügen

1. `js/subjects/deutsch/index.js` anlegen, mit derselben Form wie `mathe/index.js`: `id`, `name`, `about`, `worlds`, `tests`, `diagnose`, `fehler` und wahlweise `beispiel` (vorgerechnetes Beispiel für den Knopf in der Aufgabe).
2. In `js/subjects/index.js` in die Liste `subjects` eintragen. Start, Tests und Elternbereich zeigen es dann von selbst.
3. Aufgaben nutzen die Eingaben `slots` (Zahlenfeld), `choice` (Auswahl) oder `line` (Zahlenstrahl). Neue Anschauungen kommen in `js/ui/views.js`. Für Wörter zum Eintippen braucht `js/ui/task.js` noch eine Buchstaben-Eingabe.

## Entwickeln

```
npm start     # http://localhost:8080
npm test      # Aufgaben, Speicher und Offline-Liste prüfen
npm run sw    # nach jeder Änderung: Offline-Liste neu schreiben, sonst sehen Geräte die alte Version
```

Titelbilder und Levelbilder: `tools/bilder.html` (nach einer neuen Szene oder Änderung an `spiel` neu erzeugen, abgelegt in `assets/` und `assets/level/`). three.js neu bündeln: `npx esbuild tools/three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js`.

Eigene Grafiken. KlotzQuest gehört nicht zu Roblox und steht nicht damit in Verbindung. three.js (MIT) und Montserrat (OFL), Lizenzen in `vendor/`.
