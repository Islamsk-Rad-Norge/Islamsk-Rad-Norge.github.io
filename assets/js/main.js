import { start, t, lang, copy } from './ui.js';

const HOST = 'https://open-api.bonnetid.no';
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const COLUMNS = [['fajr', 'fajr'], ['sun', 'shuruq_sunrise'], ['duhr', 'duhr'], ['asr', 'asr'], ['maghrib', 'maghrib'], ['isha', 'isha']];
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date());

let locations = [], years = [], arabicMonths = [];
const state = { iso: 'NO0301', year: '', month: today.slice(5, 7), method: 'sor', view: 'table' };
let rows = null, hijri = new Map(), request = 0;

const place = () => locations.find((l) => l.location_iso === state.iso);
const timesPath = () => `/api/v3/bonnetid/${state.year}/${state.method}/${state.iso}-${state.year}${state.month}.json`;
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
async function getJson(path) {
  const r = await fetch(path);
  if (!r.ok) throw Object.assign(new Error(path), { status: r.status });
  return r.json();
}

function drawControls() {
  const locale = { nb: 'nb-NO', en: 'en-GB', ar: 'ar' }[lang()];
  $('month').replaceChildren(...Array.from({ length: 12 }, (_, i) => {
    const name = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, i, 1)));
    return el('option', { value: pad(i + 1), textContent: name[0].toUpperCase() + name.slice(1) });
  }));
  $('month').value = state.month;
  const l = place(), south = l.prayer_method === 3;
  for (const b of document.querySelectorAll('[data-method]')) {
    b.setAttribute('aria-pressed', b.dataset.method === state.method);
    b.disabled = b.dataset.method === 'sor' && !south;
    b.title = b.disabled ? t('noSor') : '';
  }
  $('plName').textContent = l.location_name;
  $('plCounty').textContent = l.fylke_name.replace(/^\S+ - /, '');
  $('plId').textContent = l.location_iso;
  $('plCoord').textContent = `${l.lat_n_s.toFixed(4)}, ${l.long_e_w.toFixed(4)}`;
  $('plMethod').textContent = t(south ? 'sor' : 'nord');
  const map = $('plMap'), src = `/kart/map${l.location_iso}.jpg`;
  map.alt = `${t('mapAlt')} ${l.location_name}`;
  if (map.getAttribute('src') !== src) { map.hidden = false; map.src = src; }
  $('plJson').href = `/api/v3/locations/${l.location_iso}.json`;
  $('plSpecial').href = `/api/v3/dates/special/${state.year}.json`;
  $('plSpecial').textContent = `${t('specialJson')} ${state.year}`;
  $('plDates').href = `/api/v3/dates/${state.year}/${state.month}.json`;
  $('url').textContent = HOST + timesPath();
}

function drawResult(status, ms) {
  if (status !== undefined) {
    const bad = status !== 200;
    $('stat').className = `stat${bad ? ' bad' : ''}`;
    $('stat').replaceChildren(el('b', { textContent: status ? `HTTP ${status}` : '–', dir: 'ltr' }), ' ',
      ...(bad ? [t(status === 404 ? 'missing' : 'failed')] : [el('bdi', { textContent: `${rows.length} ${t('days')}` }), ' · ', el('bdi', { textContent: `${ms} ms` })]));
  }
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-selected', b.dataset.view === state.view);
  if (!rows) return $('out').replaceChildren();
  if (state.view === 'json') return $('out').replaceChildren(el('pre', { dir: 'ltr', textContent: JSON.stringify(rows, null, 2) }));
  const head = el('tr', {}, ...['date', ...COLUMNS.map((c) => c[0])].map((k) => el('th', { scope: 'col', textContent: t(k) })));
  const body = rows.map((r) => {
    const h = hijri.get(r.date);
    const ar = lang() === 'ar', dot = ar ? '' : '.';
    const first = el('td', {}, `${Number(r.date.slice(8))}${dot}`);
    if (h) {
      const [, m, d] = h.hijri_date.split('-');
      first.append(el('small', { textContent: `${d}${dot} ${(ar && arabicMonths[m - 1]) || h.hijri_month_text}` }));
    }
    return el('tr', { className: r.date === today ? 'now' : '' }, first, ...COLUMNS.map(([, k]) => el('td', { textContent: r[k] ?? '–' })));
  });
  $('out').replaceChildren(el('table', {}, el('thead', {}, head), el('tbody', {}, ...body)));
}

async function load() {
  const mine = ++request;
  drawControls();
  $('stat').className = 'stat';
  $('stat').textContent = t('loading');
  const begin = performance.now();
  let status = 200, data = null;
  // Hijridatoene er et tillegg i tabellen. Mangler de, vises bønnetidene uten.
  const dates = getJson(`/api/v3/dates/${state.year}/${state.month}.json`).catch(() => []);
  try { data = await getJson(timesPath()); } catch (e) { status = e.status ?? 0; }
  const ms = Math.round(performance.now() - begin);
  const list = await dates;
  if (mine !== request) return; // et nyere valg er allerede gjort
  rows = data;
  hijri = new Map(list.map((d) => [d.gregorian_date, d]));
  drawResult(status, ms);
  $('out').scrollTop = 0;
  $('out').querySelector('tr.now')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const CODE = {
  js: `const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo" }).format(new Date());
const [year, month] = today.split("-");

const response = await fetch(\`${HOST}/api/v3/bonnetid/\${year}/sor/NO0301-\${year}\${month}.json\`);
if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

const days = await response.json();
console.log(days.find((day) => day.date === today).maghrib);`,
  py: `from datetime import datetime
from zoneinfo import ZoneInfo
import requests

today = datetime.now(ZoneInfo("Europe/Oslo"))
url = f"${HOST}/api/v3/bonnetid/{today:%Y}/sor/NO0301-{today:%Y%m}.json"

response = requests.get(url, timeout=10)
response.raise_for_status()
print(next(day["maghrib"] for day in response.json() if day["date"] == f"{today:%Y-%m-%d}"))`,
  curl: `export TZ=Europe/Oslo
curl -sf "${HOST}/api/v3/bonnetid/$(date +%Y)/sor/NO0301-$(date +%Y%m).json" \\
  | jq -r --arg d "$(date +%F)" '.[] | select(.date == $d) | .maghrib'`,
};
function drawCode(key) {
  $('code').textContent = CODE[key];
  for (const b of document.querySelectorAll('[data-code]')) b.setAttribute('aria-selected', b.dataset.code === key);
}

function drawCoverage(manifest) {
  $('covBody').replaceChildren(...Object.entries(manifest.years).map(([y, n]) =>
    el('tr', {}, el('th', { scope: 'row', textContent: y }), ...[n.sor, n.nord].map((c) => el('td', { textContent: c ? c / 12 : '–' })))));
}

start(() => { if (locations.length) { drawControls(); load(); } });
drawCode('js');
for (const b of document.querySelectorAll('[data-code]')) b.addEventListener('click', () => drawCode(b.dataset.code));
$('codeCopy').addEventListener('click', (e) => copy(e.currentTarget, $('code').textContent));
$('urlCopy').addEventListener('click', (e) => copy(e.currentTarget, $('url').textContent));
$('plMap').addEventListener('error', (e) => { e.currentTarget.hidden = true; });

try {
  const [table, manifest, names] = await Promise.all(['locations/location_t', 'manifest', 'hijri/hijri_month'].map((p) => getJson(`/api/v3/${p}.json`)));
  arabicMonths = names.hijri_month.map((m) => m.ar.split(' – ')[0].trim());
  locations = table.location_t.sort((a, b) => a.location_name.localeCompare(b.location_name, 'nb'));
  years = Object.keys(manifest.years);
  drawCoverage(manifest);
  state.year = years.includes(today.slice(0, 4)) ? today.slice(0, 4) : years.at(-1);
  $('place').replaceChildren(...locations.map((l) => el('option', { value: l.location_iso, textContent: l.location_name })));
  $('year').replaceChildren(...years.map((y) => el('option', { value: y, textContent: y })));
  $('place').value = state.iso;
  $('year').value = state.year;
  $('place').addEventListener('change', (e) => { state.iso = e.target.value; state.method = place().prayer_method === 3 ? 'sor' : 'nord'; load(); });
  $('year').addEventListener('change', (e) => { state.year = e.target.value; load(); });
  $('month').addEventListener('change', (e) => { state.month = e.target.value; load(); });
  for (const b of document.querySelectorAll('[data-method]')) b.addEventListener('click', () => { state.method = b.dataset.method; load(); });
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { state.view = b.dataset.view; drawResult(); });
  await load();
} catch {
  $('stat').className = 'stat bad';
  $('stat').textContent = t('failed');
}
