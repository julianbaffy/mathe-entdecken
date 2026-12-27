/* Erzeugt die Vorschaubilder, die beim Teilen eines Links erscheinen (WhatsApp, Signal, Teams …).
   1200 × 630 Pixel ist das Format, das WhatsApp groß und ohne Beschnitt zeigt. SVG kann es nicht lesen, deshalb PNG.
   Gezeichnet wird mit einem installierten Chrome; auf den Rechnern von GitHub Actions ist er vorhanden.

   node werkzeuge/teilbilder.mjs --startbild   shared/startbild.png aus werkzeuge/startbild.html neu erzeugen */
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BREITE = 1200, HOEHE = 630;
const MAX_KB = 600; // größere Bilder zeigt WhatsApp nicht zuverlässig

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => p && existsSync(p));

async function fotografiere(seite, ziel) {
  if (!CHROME) throw new Error('kein Chrome gefunden (Pfad über die Umgebungsvariable CHROME angeben)');
  const profil = mkdtempSync(join(tmpdir(), 'teilbild-'));
  try {
    await new Promise((ok, nein) => execFile(CHROME, [
      '--headless', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1',
      `--user-data-dir=${profil}`, `--window-size=${BREITE},${HOEHE}`, `--screenshot=${ziel}`, pathToFileURL(seite).href,
    ], { timeout: 60000 }, (e) => (e ? nein(e) : ok())));
  } finally {
    rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (!existsSync(ziel)) throw new Error('Chrome hat kein Bild geschrieben');
  const kb = Math.round(statSync(ziel).size / 1024);
  if (kb > MAX_KB) { rmSync(ziel); throw new Error(`Bild hat ${kb} KB, erlaubt sind ${MAX_KB}`); }
}

/* Schneidet ein Vorschaubild (8:5) auf 1200 × 630 zu; ausschnitt sagt, welcher Teil in der Höhe stehen bleibt. */
export async function teilbild(bild, ziel, ausschnitt = 'mitte') {
  const ordner = mkdtempSync(join(tmpdir(), 'teilbild-')), seite = join(ordner, 'bild.html');
  writeFileSync(seite, `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:#fff}img{display:block;width:${BREITE}px;height:${HOEHE}px;object-fit:cover;object-position:50% ${{ oben: '0', mitte: '50%', unten: '100%' }[ausschnitt]}}</style><img src="${pathToFileURL(bild).href}">`);
  try { await fotografiere(seite, ziel); } finally { rmSync(ordner, { recursive: true, force: true }); }
}

if (process.argv.includes('--startbild')) {
  const hier = dirname(fileURLToPath(import.meta.url));
  await fotografiere(join(hier, 'startbild.html'), resolve(hier, '../shared/startbild.png'));
  console.log('shared/startbild.png geschrieben.');
}
