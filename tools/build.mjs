// Lager de avledede filene i API-et fra IRNs tabeller. Kjør på nytt når en tabell eller nye bønnetider er lagt inn:
//
//   node tools/build.mjs
//
// Leser:   api/v3/hijri/hijri_date_mapping.json, hijri_month.json, hijri_yearly_events.json
//          api/v3/locations/location_t.json, og filnavnene under api/v3/bonnetid/
// Skriver: api/v3/dates/{år}/{måned}.json, api/v3/dates/special/{år}.json, api/v3/locations/{location_iso}.json,
//          api/v3/manifest.json, api/v3/openapi.json (norsk) og api/v3/openapi.en.json (engelsk)
//
// Ingen dato beregnes: en måned starter der tabellen sier, og varer til neste måned i tabellen starter.
import fs from 'node:fs';
import path from 'node:path';
import { openapi } from './openapi.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const V3 = path.join(ROOT, 'api/v3');
const read = (p) => JSON.parse(fs.readFileSync(path.join(V3, p), 'utf8'));
const write = (p, data, space) => {
  const f = path.join(V3, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data, null, space) + '\n');
};
const pad = (n) => String(n).padStart(2, '0');
const DAY = 86400000;

// ---- datoer ----
const months = new Map(read('hijri/hijri_month.json').hijri_month.map((m) => [m.hijri_date_month, m]));
const events = new Map(read('hijri/hijri_yearly_events.json').hijri_yearly_events
  .map((e) => [`${e.hijri_date_month}-${e.hijri_date_day}`, e]));
// Rader merket «Forslag til imamkomiteen» er ikke vedtatt. Alt fra og med det første forslaget holdes utenfor,
// slik hijrikalender.no gjør.
let starts = read('hijri/hijri_date_mapping.json').hijri_date_mapping
  .map((r) => ({ y: r.hijri_date_year, m: r.hijri_date_month, d: r.hijri_date_day, t: Date.parse(r.gregorian_date), remark: r.remark }))
  .sort((a, b) => a.t - b.t);
const proposal = starts.findIndex((s) => /^\s*forslag til imamkomit/i.test(s.remark ?? ''));
if (proposal >= 0) starts = starts.slice(0, proposal);

const days = [];
starts.forEach((s, i) => {
  const next = starts[i + 1];
  // Lengden på den siste måneden er ikke kjent ennå, så den får bare de 29 dagene alle måneder har.
  const length = next ? (next.t - s.t) / DAY : 29;
  if (s.d !== 1 || (length !== 29 && length !== 30)) throw new Error(`hijri_date_mapping: ${s.m}/${s.y} har ${length} dager`);
  if (next && (next.y * 12 + next.m) !== (s.y * 12 + s.m) + 1) throw new Error(`hijri_date_mapping: måneden etter ${s.m}/${s.y} mangler`);
  const month = months.get(s.m);
  for (let n = 1; n <= length; n++) {
    const label = n === 1 ? month : events.get(`${s.m}-${n}`);
    days.push({
      gregorian_date: new Date(s.t + (n - 1) * DAY).toISOString().slice(0, 10),
      hijri_month_text: month.name_long.trim(),
      hijri_date: `${s.y}-${s.m}-${n}`,
      special_date_name: label ? label.no.trim() : null,
      special_date_name_en: label ? label.en.trim().replace(/\s+/g, ' ') : null,
      special_date_name_ar: label ? label.ar.trim() : null,
    });
  }
});
fs.rmSync(path.join(V3, 'dates'), { recursive: true, force: true });
const group = (rows, key) => Map.groupBy(rows, key);
for (const [ym, rows] of group(days, (d) => d.gregorian_date.slice(0, 7))) write(`dates/${ym.replace('-', '/')}.json`, rows, 1);
const special = group(days.filter((d) => d.special_date_name), (d) => d.gregorian_date.slice(0, 4));
for (const [y, rows] of special) write(`dates/special/${y}.json`, rows, 1);

// ---- lokasjoner ----
const locations = read('locations/location_t.json').location_t;
for (const f of fs.readdirSync(path.join(V3, 'locations'))) if (f !== 'location_t.json') fs.rmSync(path.join(V3, 'locations', f));
for (const l of locations) write(`locations/${l.location_iso}.json`, l, 1);

// ---- manifest: telles fra filene som faktisk finnes ----
const years = {};
let files = 0, bytes = 0;
for (const y of fs.readdirSync(path.join(V3, 'bonnetid')).sort()) {
  years[y] = { nord: 0, sor: 0 };
  for (const m of fs.readdirSync(path.join(V3, 'bonnetid', y))) {
    const list = fs.readdirSync(path.join(V3, 'bonnetid', y, m));
    years[y][m] = list.length;
    files += list.length;
    for (const f of list) bytes += fs.statSync(path.join(V3, 'bonnetid', y, m, f)).size;
  }
}
const dates = { first: days[0].gregorian_date, last: days.at(-1).gregorian_date };
write('manifest.json', {
  api_version: 'v3',
  prayer_time_files: files,
  prayer_time_bytes: bytes,
  years,
  methods: { sor: 'Sør-metoden', nord: 'Nord-metoden' },
  locations: locations.length,
  hijri_dates: dates,
  base_path: '/api/v3',
  maps_path: '/kart/',
  openapi: '/api/v3/openapi.json',
  supporting_files: ['locations/location_t.json', ...fs.readdirSync(path.join(V3, 'hijri')).sort().map((f) => `hijri/${f}`)],
}, 2);

const ctx = { years: Object.keys(years).map(Number), dates, sample: { date: days.filter((d) => d.gregorian_date.startsWith('2027-02')).slice(7, 8)[0], location: locations.find((l) => l.location_iso === 'NO0301'), times: read('bonnetid/2027/sor/NO0301-202701.json')[0] } };
write('openapi.json', openapi('no', ctx), 2);
write('openapi.en.json', openapi('en', ctx), 2);
console.log(`${files} bønnetidsfiler, ${locations.length} lokasjoner, ${days.length} datoer (${dates.first} til ${dates.last})`);
