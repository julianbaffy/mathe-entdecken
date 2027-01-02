/* Prüft alle app.json und fasst sie zu apps.json zusammen.

   node werkzeuge/sammeln.mjs               prüfen und apps.json schreiben (zum lokalen Testen)
   node werkzeuge/sammeln.mjs --pruefen     nur prüfen
   node werkzeuge/sammeln.mjs --site _site  die fertige Website nach _site schreiben, mit Vorschau für geteilte Links */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BREITE, HOEHE, teilbild } from './teilbilder.mjs';

const WURZEL = resolve(process.env.SAMMLUNG_WURZEL || join(dirname(fileURLToPath(import.meta.url)), '..'));
const KEINE_APPS = new Set(['shared', 'uebersicht', 'app', 'impressum', 'datenschutz', 'ueber', 'werkzeuge', 'extern', 'node_modules']);
const PFLICHT = ['titel', 'kurz', 'autor', 'stufen', 'thema', 'schlagwoerter', 'bild', 'published', 'stand'];
const ERLAUBT = new Set([...PFLICHT, 'lizenz', 'url', 'ausschnitt', 'beschreibung', 'info']);
const AUSSCHNITTE = ['oben', 'mitte', 'unten'];
const KURZ_MAX = 140;
const BESCHREIBUNG_MAX = 300; // Google nennt keine Grenze, zeigt lange Texte aber gekürzt
const INFO_MAX = 1000;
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
  if (da('beschreibung') && !istText(app.beschreibung)) melde('„beschreibung“ muss ein Text sein');
  else if (da('beschreibung') && app.beschreibung.length > BESCHREIBUNG_MAX) melde(`„beschreibung“ hat ${app.beschreibung.length} Zeichen, erlaubt sind ${BESCHREIBUNG_MAX}`);
  if (da('info')) {
    const i = app.info;
    if (!i || typeof i !== 'object' || Array.isArray(i) || !istText(i.text)) melde('„info“ braucht mindestens { "text": "…" }');
    else {
      for (const f of Object.keys(i)) if (!['text', 'fragen', 'verwandt'].includes(f)) melde(`unbekanntes Feld „${f}“ in „info“`);
      if (i.text.length > INFO_MAX) melde(`„text“ in „info“ hat ${i.text.length} Zeichen, erlaubt sind ${INFO_MAX}`);
      for (const f of ['fragen', 'verwandt']) if (f in i && !(Array.isArray(i[f]) && i[f].every(istText))) melde(`„${f}“ in „info“ muss eine Liste von Texten sein`);
    }
  }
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

  if (da('ausschnitt') && !AUSSCHNITTE.includes(app.ausschnitt)) melde(`„ausschnitt“ muss einer dieser Werte sein: ${AUSSCHNITTE.join(', ')}`);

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

  ausschnitte.set(basename(pfad), app.ausschnitt || 'mitte');
  if (app.info) infos.set(basename(pfad), app.info);
  beschreibungen.set(basename(pfad), (app.beschreibung || app.kurz).trim());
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
if (!/^https:\/\/.+\/$/.test(sammlung.adresse)) fehler.push('sammlung.json: „adresse“ muss mit https:// beginnen und mit / enden');

const apps = [], appOrdner = [], ausschnitte = new Map(), beschreibungen = new Map(), infos = new Map();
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

for (const [id, i] of infos) for (const v of i.verwandt || []) if (v === id || !ids.has(v)) fehler.push(`${id}/app.json: „verwandt“ nennt „${v}“, das ist kein Ordner einer anderen App`);

const weiseHin = (h) => console.warn(process.env.GITHUB_ACTIONS ? `::warning::${h}` : `Hinweis: ${h}`);
hinweise.forEach(weiseHin);
if (fehler.length) ende(fehler);

apps.sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
const { titel, stufen, themen, links = [] } = sammlung;
const geschuetzt = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* Text hinter dem Knopf „Info“. Er steht beim Veröffentlichen fest in der Rahmenseite, damit auch Suchmaschinen ihn lesen.
   Lokal gibt es diese Seiten nicht, dort holt app.js ihn aus der apps.json. */
// Terme wie x − 3 und Wörter wie x-Achse brechen nicht um.
const zusammen = (t) => geschuetzt(t).replace(/ ([=·−+|]) /g, '\u00a0$1\u00a0').replace(/\b([xy])-/g, '$1\u2011').replace(/(\d) (m[²³]?)(?![\p{L}])/gu, '$1\u00a0$2');
function infoHtml(a, link) {
  const i = infos.get(a.id);
  if (!i) return '';
  const liste = (titel, punkte, art) => (punkte.length ? `<h2>${titel}</h2><ul class="${art}">${punkte.map((p) => `<li>${p}</li>`).join('')}</ul>` : '');
  const verwandt = (i.verwandt || []).map((id) => `<a href="${link(encodeURIComponent(id))}">${geschuetzt(apps.find((b) => b.id === id).titel)}</a>`);
  return `<p>${zusammen(i.text)}</p>${liste('Zum Erforschen', (i.fragen || []).map(zusammen), 'fragen')}${liste('Dazu passt', verwandt, 'verwandt')}`;
}
const alsText = (liste) => `${JSON.stringify({ titel, stufen, themen, links, apps: liste }, null, 2)}\n`;
console.log(`${apps.length} Apps geprüft, alles in Ordnung.`);

/* ---------- Vorschau für geteilte Links (Open Graph) ---------- */
/* WhatsApp und andere Dienste führen kein JavaScript aus. Deshalb bekommt jede App beim Veröffentlichen eine eigene
   Rahmenseite app/ordnername/ mit fertigen Angaben und einem PNG im passenden Format. */
function ogTags(seite) {
  const voll = (pfad) => new URL(pfad, sammlung.adresse).href;
  return [
    ['property', 'og:type', 'website'], ['property', 'og:locale', 'de_DE'], ['property', 'og:site_name', titel],
    ['property', 'og:title', seite.titel], ['property', 'og:description', seite.kurz], ['property', 'og:url', voll(seite.pfad)],
    ['property', 'og:image', voll(seite.bild)], ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', String(BREITE)], ['property', 'og:image:height', String(HOEHE)], ['property', 'og:image:alt', seite.alt],
    ['name', 'twitter:card', 'summary_large_image'],
  ].map(([art, name, wert]) => `<meta ${art}="${name}" content="${geschuetzt(wert)}">\n`).join('');
}
// Ersetzt mit Funktionen, damit ein $ im Text nichts auslöst.
const vorKopfende = (html, zusatz) => html.replace(/<\/head>/i, (ende) => zusatz + ende);
function mitTags(html, seite) {
  let h = html;
  // Jedes Applet liegt unter zwei Adressen: im Rahmen und allein. Suchmaschinen sollen nur die im Rahmen zeigen.
  if (seite.ohneSuche) h = vorKopfende(h, '<meta name="robots" content="noindex">\n');
  else if (!/rel=["']?canonical/i.test(h)) h = vorKopfende(h, `<link rel="canonical" href="${geschuetzt(new URL(seite.pfad, sammlung.adresse).href)}">\n`);
  return /property=["']?og:/i.test(h) ? h : vorKopfende(h, ogTags(seite));
}
/* Text unter dem Titel in den Suchergebnissen: „beschreibung“ aus der app.json, sonst „kurz“, dahinter die Klassen. */
function suchtext(a) {
  const s = a.stufen, folge = s.length > 2 && s.at(-1) - s[0] === s.length - 1;
  const klassen = s.length === 1 ? s[0] : folge ? `${s[0]} bis ${s.at(-1)}` : `${s.slice(0, -1).join(', ')} und ${s.at(-1)}`;
  return `${beschreibungen.get(a.id)} ${a.extern ? 'App' : 'Kostenloses Applet'} für Klasse ${klassen}.`;
}

async function schreibeVorschau(ziel) {
  const START = { bild: 'shared/startbild.png', alt: 'Der Graph einer Funktion in Form des Buchstabens M, darunter „Mathe erforschen“' };
  const ergaenze = (datei, seite) => writeFileSync(join(ziel, datei), mitTags(readFileSync(join(ziel, datei), 'utf8'), seite));
  const kurzVon = (...pfad) => /<meta name="description" content="([^"]*)"/.exec(readFileSync(join(ziel, ...pfad, 'index.html'), 'utf8'))[1];
  const kurz = kurzVon();

  mkdirSync(join(ziel, 'teilbilder'));
  const rahmen = readFileSync(join(ziel, 'app', 'index.html'), 'utf8');
  const offen = [...apps];
  const arbeite = async () => {
    for (let a = offen.shift(); a; a = offen.shift()) {
      let bild = { bild: `teilbilder/${encodeURIComponent(a.id)}.png`, alt: `Vorschaubild zu „${a.titel}“` };
      try {
        await teilbild(join(WURZEL, a.extern ? 'extern' : '', a.id, basename(a.bild)), join(ziel, 'teilbilder', `${a.id}.png`), ausschnitte.get(a.id));
      } catch (e) { // Ein fehlendes Bild soll die Veröffentlichung nicht aufhalten.
        weiseHin(`${a.id}: Bild zum Teilen nicht erzeugt, stattdessen gilt das der Startseite (${e.message.split('\n')[0]})`);
        bild = START;
      }
      const seite = { titel: a.titel, kurz: a.kurz, pfad: a.seite, ...bild };
      mkdirSync(join(ziel, 'app', a.id));
      writeFileSync(join(ziel, 'app', a.id, 'index.html'), mitTags(rahmen, seite)
        .replace(/<html /, () => `<html data-app="${geschuetzt(a.id)}" `)
        .replace(/<meta charset="utf-8">/, (m) => `${m}\n<base href="../">`)
        .replace(/<title>.*?<\/title>/, () => `<title>${geschuetzt(`${a.titel} – ${titel}`)}</title>\n<meta name="description" content="${geschuetzt(suchtext(a))}">`)
        .replace(/(<h1 class="titel" id="titel">)(<\/h1>)/, (_, auf, zu) => auf + geschuetzt(a.titel) + zu)
        .replace(/(id="infotext"[^>]*>)(<\/div>)/, (_, auf, zu) => auf + infoHtml(a, (id) => `${id}/`) + zu));
      if (!a.extern) ergaenze(join(a.id, 'index.html'), seite);
    }
  };
  await Promise.all([arbeite(), arbeite(), arbeite()]);

  ergaenze('index.html', { titel, kurz, pfad: '', ...START });
  // Name der Website für die Suchergebnisse
  const website = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: titel, url: sammlung.adresse, inLanguage: 'de' }).replace(/</g, '\\u003c');
  writeFileSync(join(ziel, 'index.html'), vorKopfende(readFileSync(join(ziel, 'index.html'), 'utf8'), `<script type="application/ld+json">${website}</script>\n`));
  ergaenze(join('app', 'index.html'), { titel, kurz, pfad: '', ohneSuche: true, ...START }); // ohne ?id= leer
  const recht = { titel: `Impressum & Datenschutz – ${titel}`, kurz: kurzVon('impressum'), pfad: 'impressum/', ...START };
  for (const ordner of ['impressum', 'datenschutz']) ergaenze(join(ordner, 'index.html'), recht); // datenschutz/ leitet nur weiter
  ergaenze(join('ueber', 'index.html'), { titel: `Über die Seite – ${titel}`, kurz: kurzVon('ueber'), pfad: 'ueber/', ...START });
}

/* ---------- Sitemap für Suchmaschinen ---------- */
/* Die Karten der Übersicht entstehen erst im Browser. Die Sitemap nennt deshalb alle Seiten der Apps direkt,
   mit ihrer Adresse im Rahmen. Verlinkte Apps aus extern/ gehören zu anderen Websites und fehlen hier. */
function schreibeSitemap(ziel) {
  const eigene = apps.filter((a) => !a.extern);
  const seiten = [{ pfad: '', stand: eigene.map((a) => a.stand).sort().at(-1) }, { pfad: 'ueber/' }, ...eigene.map((a) => ({ pfad: a.seite, stand: a.stand }))];
  const eintrag = (s) => `  <url>\n    <loc>${geschuetzt(new URL(s.pfad, sammlung.adresse).href)}</loc>\n${s.stand ? `    <lastmod>${s.stand}</lastmod>\n` : ''}  </url>\n`;
  writeFileSync(join(ziel, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${seiten.map(eintrag).join('')}</urlset>\n`);
  writeFileSync(join(ziel, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', sammlung.adresse).href}\n`);
}

if (!nurPruefen) {
  if (site) {
    const ziel = resolve(WURZEL, site);
    if (dirname(ziel) !== WURZEL || !basename(ziel).startsWith('_')) ende(['Der Zielordner muss direkt im Projekt liegen und mit _ beginnen, zum Beispiel _site']);
    rmSync(ziel, { recursive: true, force: true });
    mkdirSync(ziel);
    const filter = (p) => !basename(p).startsWith('.');
    for (const o of ['index.html', 'favicon.ico', 'shared', 'uebersicht', 'app', 'impressum', 'datenschutz', 'ueber', ...appOrdner]) cpSync(join(WURZEL, o), join(ziel, o), { recursive: true, filter });
    if (existsSync(join(WURZEL, 'extern'))) cpSync(join(WURZEL, 'extern'), join(ziel, 'extern'), { recursive: true, filter });
    for (const a of apps) a.seite = `app/${encodeURIComponent(a.id)}/`;
    await schreibeVorschau(ziel);
    schreibeSitemap(ziel);
    writeFileSync(join(ziel, 'apps.json'), alsText(apps));
    console.log(`Website liegt in ${site}/`);
  } else {
    writeFileSync(join(WURZEL, 'apps.json'), alsText(apps.map((a) => ({ ...a, info: infoHtml(a, (id) => `?id=${id}`) }))));
    console.log('apps.json geschrieben.');
  }
}
