/* Prüft alle app.json und fasst sie zu apps.json zusammen.

   node werkzeuge/sammeln.mjs               prüfen und apps.json schreiben (zum lokalen Testen)
   node werkzeuge/sammeln.mjs --pruefen     nur prüfen
   node werkzeuge/sammeln.mjs --site _site  zusätzlich die fertige Website nach _site kopieren */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = resolve(process.env.SAMMLUNG_WURZEL || join(dirname(fileURLToPath(import.meta.url)), '..'));
const KEINE_APPS = new Set(['shared', 'uebersicht', 'app', 'impressum', 'datenschutz', 'werkzeuge', 'extern', 'node_modules']);
const PFLICHT = ['titel', 'kurz', 'autor', 'stufen', 'thema', 'schlagwoerter', 'bild', 'published', 'stand'];
const ERLAUBT = new Set([...PFLICHT, 'lizenz', 'url']);
const KURZ_MAX = 140;
const BILD_MAX_KB = 300;

const args = process.argv.slice(2);
const nurPruefen = args.includes('--pruefen');
const siteIndex = args.indexOf('--site');
const site = siteIndex >= 0 ? args[siteIndex + 1] : null;
if (siteIndex >= 0 && (!site || site.startsWith('--'))) ende(['--site braucht einen Zielordner, zum Beispiel: --site _site']);

const fehler = [];
const hinweise = [];

function ende(liste) {
  for (const f of liste) console.error(process.env.GITHUB_ACTIONS ? `::error::${f}` : `Fehler: ${f}`);
  console.error(`\n${liste.length} Fehler gefunden. Es wurde nichts geschrieben.`);
  process.exit(1);
}
function lies(pfad) {
  const name = relative(WURZEL, pfad).split(sep).join('/');
  try {
    return JSON.parse(readFileSync(pfad, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    fehler.push(`${name}: kein gültiges JSON (${e.message})`);
    return null;
  }
}
const ordnerIn = (pfad) => (existsSync(pfad) ? readdirSync(pfad, { withFileTypes: true }).filter((d) => d.isDirectory() && !/^[._]/.test(d.name)).map((d) => d.name).sort() : []);
const istText = (w) => typeof w === 'string' && w.trim() !== '';
const istTextliste = (w) => Array.isArray(w) && w.length > 0 && w.every(istText);
function istDatum(w) {
  if (typeof w !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(w)) return false;
  const d = new Date(`${w}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === w;
}

function pruefe(pfad, extern, sammlung) {
  const app = lies(join(pfad, 'app.json'));
  if (!app) return null;
  const name = `${relative(WURZEL, pfad).split(sep).join('/')}/app.json`;
  const vorher = fehler.length;
  const melde = (text) => fehler.push(`${name}: ${text}`);
  if (typeof app !== 'object' || Array.isArray(app)) { melde('muss ein Objekt { … } sein'); return null; }

  for (const f of Object.keys(app)) if (!ERLAUBT.has(f)) melde(`unbekanntes Feld „${f}“`);
  const da = (f) => f in app;
  for (const f of PFLICHT) if (!da(f)) melde(`Feld „${f}“ fehlt`);
  for (const f of ['titel', 'kurz', 'lizenz']) if (da(f) && !istText(app[f])) melde(`„${f}“ muss ein Text sein`);
  if (istText(app.kurz) && app.kurz.length > KURZ_MAX) melde(`„kurz“ hat ${app.kurz.length} Zeichen, erlaubt sind ${KURZ_MAX}`);
  for (const f of ['autor', 'schlagwoerter']) if (da(f) && !istTextliste(app[f])) melde(`„${f}“ muss eine Liste von Texten sein, zum Beispiel ["…", "…"]`);
  if (da('stufen') && !(Array.isArray(app.stufen) && app.stufen.length && app.stufen.every((s) => sammlung.stufen.includes(s)))) melde(`„stufen“ muss eine Liste aus diesen Zahlen sein: ${sammlung.stufen.join(', ')}`);
  if (da('thema') && !sammlung.themen.includes(app.thema)) melde(`Thema „${app.thema}“ ist unbekannt. Möglich sind: ${sammlung.themen.join(', ')}`);
  for (const f of ['published', 'stand']) if (da(f) && !istDatum(app[f])) melde(`„${f}“ muss ein Datum wie 2026-12-26 sein`);

  if (da('bild')) {
    if (typeof app.bild !== 'string' || !/^[\w-][\w.-]*\.(webp|png|jpe?g|svg)$/i.test(app.bild)) melde('„bild“ muss ein Dateiname im selben Ordner sein (webp, png, jpg oder svg)');
    // readdir statt existsSync: GitHub unterscheidet Groß- und Kleinschreibung, der Mac nicht.
    else if (!readdirSync(pfad).includes(app.bild)) melde(`Vorschaubild „${app.bild}“ fehlt im Ordner`);
    else if (statSync(join(pfad, app.bild)).size > BILD_MAX_KB * 1024) melde(`Vorschaubild ist größer als ${BILD_MAX_KB} KB`);
  }

  if (extern) {
    let ok = false;
    try { ok = new URL(app.url).protocol === 'https:'; } catch { /* wird unten gemeldet */ }
    if (!ok) melde('„url“ muss mit https:// beginnen');
  } else {
    if (da('url')) melde('„url“ gibt es nur bei verlinkten Apps im Ordner extern/');
    if (!da('lizenz')) melde('Feld „lizenz“ fehlt');
    if (!existsSync(join(pfad, 'index.html'))) melde('im Ordner fehlt index.html');
  }
  if (fehler.length > vorher) return null;

  const ordner = `${extern ? 'extern/' : ''}${encodeURIComponent(basename(pfad))}/`;
  return {
    id: basename(pfad),
    titel: app.titel.trim(),
    kurz: app.kurz.trim(),
    autor: app.autor,
    stufen: [...new Set(app.stufen)].sort((a, b) => a - b),
    thema: app.thema,
    schlagwoerter: app.schlagwoerter,
    bild: ordner + app.bild,
    url: extern ? app.url : ordner,
    extern,
    lizenz: app.lizenz || null,
    published: app.published,
    stand: app.stand,
  };
}

const sammlung = lies(join(WURZEL, 'sammlung.json'));
if (!sammlung) ende(fehler);

const apps = [], appOrdner = [];
for (const o of ordnerIn(WURZEL)) {
  if (KEINE_APPS.has(o)) continue;
  const pfad = join(WURZEL, o);
  if (existsSync(join(pfad, 'app.json'))) { apps.push(pruefe(pfad, false, sammlung)); appOrdner.push(o); }
  else if (existsSync(join(pfad, 'index.html'))) hinweise.push(`${o}/ hat keine app.json und erscheint nicht in der Übersicht`);
}
for (const o of ordnerIn(join(WURZEL, 'extern'))) {
  const pfad = join(WURZEL, 'extern', o);
  if (existsSync(join(pfad, 'app.json'))) apps.push(pruefe(pfad, true, sammlung));
  else hinweise.push(`extern/${o}/ hat keine app.json`);
}
const ids = new Set();
for (const a of apps.filter(Boolean)) {
  if (ids.has(a.id)) fehler.push(`Der Ordnername „${a.id}“ kommt doppelt vor (auch in extern/)`);
  ids.add(a.id);
}

for (const h of hinweise) console.warn(process.env.GITHUB_ACTIONS ? `::warning::${h}` : `Hinweis: ${h}`);
if (fehler.length) ende(fehler);

apps.sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
const { titel, stufen, themen, links = [] } = sammlung;
const ausgabe = `${JSON.stringify({ titel, stufen, themen, links, apps }, null, 2)}\n`;
console.log(`${apps.length} Apps geprüft, alles in Ordnung.`);

if (!nurPruefen) {
  if (site) {
    const ziel = resolve(WURZEL, site);
    if (dirname(ziel) !== WURZEL || !basename(ziel).startsWith('_')) ende(['Der Zielordner muss direkt im Projekt liegen und mit _ beginnen, zum Beispiel _site']);
    rmSync(ziel, { recursive: true, force: true });
    mkdirSync(ziel);
    const filter = (p) => !basename(p).startsWith('.');
    for (const o of ['index.html', 'shared', 'uebersicht', 'app', 'impressum', 'datenschutz', ...appOrdner]) cpSync(join(WURZEL, o), join(ziel, o), { recursive: true, filter });
    if (existsSync(join(WURZEL, 'extern'))) cpSync(join(WURZEL, 'extern'), join(ziel, 'extern'), { recursive: true, filter });
    writeFileSync(join(ziel, 'apps.json'), ausgabe);
    console.log(`Website liegt in ${site}/`);
  } else {
    writeFileSync(join(WURZEL, 'apps.json'), ausgabe);
    console.log('apps.json geschrieben.');
  }
}
