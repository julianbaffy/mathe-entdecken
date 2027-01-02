# Mathe erforschen

Interaktive Applets für den Mathematikunterricht mit einer durchsuchbaren Übersicht.

## Eine App aufnehmen

1. Lege im Hauptverzeichnis einen Ordner an, zum Beispiel `strahlensaetze/`. Der Name wird Teil der Adresse, also am besten nur Kleinbuchstaben, Ziffern und Bindestriche.
2. Lege die App hinein. Die Startseite heißt `index.html`.
3. Lege ein Vorschaubild im Format 8:5 dazu (etwa 640 × 400 Pixel, höchstens 300 KB). Nimm einen weißen Hintergrund: Die Übersicht lässt ihn in einem hellen Grau aufgehen.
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
| `beschreibung` | freiwillig: Text für Suchmaschinen, am besten bis 140, höchstens 300 Zeichen, siehe „Suchmaschinen“; sonst gilt `kurz` |
| `info` | freiwillig: Text hinter dem Knopf „Info“, siehe unten |
| `autor` | Liste; nur Namen, deren Nennung zugestimmt wurde |
| `stufen` | alle passenden Klassen als Zahlen |
| `thema` | genau eines: Zahlen und Rechnen, Terme und Gleichungen, Funktionen, Geometrie, Analysis, Analytische Geometrie, Stochastik |
| `schlagwoerter` | auch Synonyme, nach denen jemand suchen könnte |
| `bild` | Dateiname im selben Ordner: webp, png, jpg oder svg |
| `ausschnitt` | freiwillig: `oben`, `mitte` (Standard) oder `unten`; welcher Teil des Bildes beim Teilen stehen bleibt, siehe unten |
| `published` | Datum der ersten Veröffentlichung, Jahr-Monat-Tag; bleibt bei Änderungen gleich. Die drei neuesten Apps tragen 30 Tage lang das Schild „Neu“ |
| `stand` | Datum der letzten Änderung, Jahr-Monat-Tag |

### Der Text hinter „Info“

Mit dem Feld `info` erscheint in der Leiste über der App ein Knopf „Info“. Der Text hilft bei der Planung und beim Einstieg, und Suchmaschinen erkennen daran, worum es geht.

```json
"info": {
  "text": "Drei bis fünf Sätze: Was sieht man, was kann man verändern, was lässt sich entdecken?",
  "fragen": ["Eine Forscherfrage, die sich mit der App beantworten lässt?"],
  "verwandt": ["ordnername-einer-anderen-app"]
}
```

`text` hat am besten bis 600, höchstens 1000 Zeichen. `fragen` und `verwandt` sind freiwillig und dürfen leer sein.

### Die App im Rahmen

Die Übersicht öffnet jede App in der Rahmenseite `app/ordnername/` mit Navigation, Impressum und Datenschutz. Ältere Links der Form `app/?id=ordnername` führen dorthin weiter; lokal gibt es nur diese Form. Für Links und QR-Codes nimm immer diese Adresse. Die App läuft dort abgeschottet in einem `iframe`. Deshalb gilt:

- Cookies und `localStorage` stehen nicht zur Verfügung. Eine App, die sie ohne Absicherung verwendet, kann stehen bleiben.
- Links zu anderen Websites brauchen `target="_blank"`.
- Im Vollbild liegt oben links ein X-Knopf über der App (44 × 44 Pixel, 8 Pixel vom Rand). Dort sollte nichts Wichtiges stehen. Wer die Ecke sonst nutzt, bindet `../shared/applet.css` und `../shared/rahmen.js` ein und gibt der obersten Leiste die Klasse `ecke-frei`, dann rückt sie im Vollbild zur Seite.
- JavaScript-Module (`type="module"`) funktionieren auf GitHub Pages, aber nicht mit dem einfachen lokalen Server unten.
- Soll eine Einstellung als Link weitergegeben werden können, meldet die App sie dem Rahmen: `parent.postMessage({ typ: 'adresse', hash: '#a=2' }, '*')`. Beim Öffnen steht sie wieder in `location.hash`. Beispiel: `scheitelpunktform/`.

Der Knopf „Teilen“ in der Leiste zeigt genau diese Adresse samt Einstellung, kopiert sie und erzeugt dazu einen QR-Code als PNG-Datei. Der Code entsteht im Browser (`app/qr.js`), ohne fremden Dienst.

### Aussehen der eigenen Applets

`shared/applet.css` enthält Farben und Grundlagen, `shared/bedienung.css` das Bedienfeld mit Schaltern, Auswahlen und Reglern, `shared/raster.css` die Schriftgrößen und Abstände (Vielfache von 8 px). `bedienung.css` und danach `raster.css` werden nach der CSS-Datei des Applets eingebunden, `shared/bedienung.js` vor seinem Skript. Zeigt ein Schalter ein Element, das in der Zeichnung eine Farbe hat, bekommt er sie als `--ton`; sonst bleibt er dunkel.

### Eine App nur verlinken

Lege den Ordner unter `extern/` an. Er enthält nur das Vorschaubild und die `app.json`, zusätzlich mit `"url": "https://…"`. Das Feld `lizenz` ist hier freiwillig.

### Vor der Aufnahme prüfen

- Der Code läuft unter der Adresse der Sammlung: Was tut er, und lädt er etwas von fremden Servern nach?
- Lizenz und Namensnennung sind mit der Autorin oder dem Autor geklärt.
- Die App lässt sich am iPad mit dem Finger bedienen.

## Vorschau beim Teilen

Beim Veröffentlichen erhält jede Seite Open-Graph-Angaben, damit WhatsApp und andere Dienste zu einem Link Titel, Beschreibung und Bild zeigen. Bei Apps sind das `titel`, `kurz` und das Vorschaubild, automatisch als PNG auf 1200 × 630 Pixel zugeschnitten. Dabei fallen von einem Bild im Format 8:5 insgesamt 16 % der Höhe weg, normalerweise oben und unten je zur Hälfte. Stört das, hilft das Feld `ausschnitt`.

Das Bild der Startseite ist `shared/startbild.png`. Nach einer Änderung an `werkzeuge/startbild.html` neu erzeugen:

```bash
node werkzeuge/teilbilder.mjs --startbild
```

Die Adresse der Website steht in `sammlung.json` unter `adresse`. Nach einem Umzug dort ändern. Dienste merken sich eine Vorschau oft tagelang, Änderungen erscheinen dort also verzögert.

## Suchmaschinen

Unter dem Titel zeigen Suchmaschinen oft die Beschreibung einer Seite. Sie entsteht aus `beschreibung` (sonst `kurz`) und den Klassen. Eine gute Beschreibung sagt in ein bis zwei Sätzen, was man in genau dieser App tut und lernt. Das Wichtigste steht vorn, und eine bloße Aufzählung von Begriffen hilft nicht.

Jede App liegt unter zwei Adressen, im Rahmen (`app/ordnername/`) und allein (`ordnername/`). Beide nennen beim Veröffentlichen die Adresse im Rahmen als maßgeblich (`rel="canonical"`).

Beim Veröffentlichen entstehen auch `sitemap.xml` und `robots.txt`, damit Suchmaschinen alle Apps finden. Sie richten sich nach den `app.json`-Dateien und nach `adresse` in `sammlung.json`. Von Hand ist nichts zu pflegen, nur `stand` sollte stimmen.

## Lokal ansehen

```bash
node werkzeuge/sammeln.mjs
python3 werkzeuge/server.py
```

Danach `http://localhost:8123/` öffnen. Nach jeder Änderung an einer `app.json` den ersten Befehl wiederholen.

## Veröffentlichen

Bei jedem Push auf `main` prüft GitHub alle Einträge, erzeugt die `apps.json` und veröffentlicht die Website. Ist ein Eintrag fehlerhaft, bricht der Ablauf mit einer Meldung ab und die bisherige Seite bleibt online. Bei Pull Requests wird nur geprüft.

Einmalig nötig: auf GitHub unter **Settings → Pages → Source** „GitHub Actions“ auswählen.

## Einstellungen

`sammlung.json` enthält Titel, Klassen und Themen. Die Übersicht zeigt als Filter nur Themen, zu denen es Apps gibt. Neue Themen dort eintragen und oben in der Tabelle ergänzen. Die animierte Überschrift der Übersicht steht in `index.html`. Unter `links` stehen die Links der Fußzeile.

Die Seite „Über die Seite“ mit den didaktischen Prinzipien liegt in `ueber/`.

Impressum und Datenschutzerklärung stehen zusammen in `impressum/`; `datenschutz/` leitet nur alte Links dorthin weiter. Prüfe die Seite, wenn sich etwas Wesentliches ändert, zum Beispiel wenn eine App Daten speichert oder Inhalte von fremden Servern lädt.
