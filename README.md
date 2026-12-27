# Mathe entdecken

Interaktive Applets für den Mathematikunterricht mit einer durchsuchbaren Übersicht.

## Eine App aufnehmen

1. Lege im Hauptverzeichnis einen Ordner an, zum Beispiel `strahlensaetze/`. Der Name wird Teil der Adresse, also am besten nur Kleinbuchstaben, Ziffern und Bindestriche.
2. Lege die App hinein. Die Startseite heißt `index.html`.
3. Lege ein Vorschaubild im Format 8:5 dazu (etwa 640 × 400 Pixel, höchstens 300 KB).
4. Lege eine `app.json` dazu:

```json
{
  "titel": "Strahlensätze",
  "kurz": "Streckenverhältnisse an zwei Parallelen entdecken.",
  "autor": ["Vorname Nachname"],
  "stufen": [9],
  "thema": "Geometrie",
  "schlagwoerter": ["Ähnlichkeit", "Verhältnis", "zentrische Streckung"],
  "bild": "vorschau.webp",
  "lizenz": "CC BY-SA 4.0",
  "published": "2026-12-26",
  "stand": "2026-12-26"
}
```

| Feld | Bedeutung |
|---|---|
| `kurz` | ein Satz, höchstens 140 Zeichen |
| `autor` | Liste; nur Namen, deren Nennung zugestimmt wurde |
| `stufen` | alle passenden Klassen als Zahlen |
| `thema` | genau eines: Zahlen und Rechnen, Terme und Gleichungen, Funktionen, Geometrie, Analysis, Analytische Geometrie, Stochastik |
| `schlagwoerter` | auch Synonyme, nach denen jemand suchen könnte |
| `bild` | Dateiname im selben Ordner: webp, png, jpg oder svg |
| `published` | Datum der ersten Veröffentlichung, Jahr-Monat-Tag; bleibt bei Änderungen gleich. Die drei neuesten Apps tragen 30 Tage lang das Schild „Neu“ |
| `stand` | Datum der letzten Änderung, Jahr-Monat-Tag |

### Die App im Rahmen

Die Übersicht öffnet jede App in der Rahmenseite `app/?id=ordnername` mit Navigation, Impressum und Datenschutz. Für Links und QR-Codes nimm immer diese Adresse. Die App läuft dort abgeschottet in einem `iframe`. Deshalb gilt:

- Cookies und `localStorage` stehen nicht zur Verfügung. Eine App, die sie ohne Absicherung verwendet, kann stehen bleiben.
- Links zu anderen Websites brauchen `target="_blank"`.
- Im Vollbild liegt oben links ein X-Knopf über der App (44 × 44 Pixel, 8 Pixel vom Rand). Dort sollte nichts Wichtiges stehen. Wer die Ecke sonst nutzt, bindet `../shared/applet.css` und `../shared/rahmen.js` ein und gibt der obersten Leiste die Klasse `ecke-frei`, dann rückt sie im Vollbild zur Seite.
- JavaScript-Module (`type="module"`) funktionieren auf GitHub Pages, aber nicht mit dem einfachen lokalen Server unten.
- Soll eine Einstellung als Link weitergegeben werden können, meldet die App sie dem Rahmen: `parent.postMessage({ typ: 'adresse', hash: '#a=2' }, '*')`. Beim Öffnen steht sie wieder in `location.hash`. Beispiel: `scheitelpunktform/`.

### Eine App nur verlinken

Lege den Ordner unter `extern/` an. Er enthält nur das Vorschaubild und die `app.json`, zusätzlich mit `"url": "https://…"`. Das Feld `lizenz` ist hier freiwillig.

### Vor der Aufnahme prüfen

- Der Code läuft unter der Adresse der Sammlung: Was tut er, und lädt er etwas von fremden Servern nach?
- Lizenz und Namensnennung sind mit der Autorin oder dem Autor geklärt.
- Die App lässt sich am iPad mit dem Finger bedienen.

## Lokal ansehen

```bash
node werkzeuge/sammeln.mjs
python3 -m http.server 8123
```

Danach `http://localhost:8123/` öffnen. Nach jeder Änderung an einer `app.json` den ersten Befehl wiederholen.

## Veröffentlichen

Bei jedem Push auf `main` prüft GitHub alle Einträge, erzeugt die `apps.json` und veröffentlicht die Website. Ist ein Eintrag fehlerhaft, bricht der Ablauf mit einer Meldung ab und die bisherige Seite bleibt online. Bei Pull Requests wird nur geprüft.

Einmalig nötig: auf GitHub unter **Settings → Pages → Source** „GitHub Actions“ auswählen.

## Einstellungen

`sammlung.json` enthält Titel, Klassen und Themen. Die Übersicht zeigt als Filter nur Themen, zu denen es Apps gibt. Neue Themen dort eintragen und oben in der Tabelle ergänzen. Die animierte Überschrift der Übersicht steht in `index.html`. Unter `links` stehen die Links der Fußzeile.

Impressum und Datenschutzerklärung liegen in `impressum/` und `datenschutz/`. Prüfe sie, wenn sich etwas Wesentliches ändert, zum Beispiel wenn eine App Daten speichert oder Inhalte von fremden Servern lädt.
