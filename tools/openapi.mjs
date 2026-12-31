// OpenAPI-beskrivelsen av API-et på norsk og engelsk. Skrives til api/v3/openapi*.json av build.mjs.

// Feltene i en bønnetidsfil: [navn, type, norsk, engelsk]. t = klokkeslett, n = tall som tekst, ? = kan være null.
const FIELDS = [
  ['istiwa_noon', 't', 'Solen på sitt høyeste (istiwa)', 'Solar noon (istiwa)'],
  ['duhr', 't', 'Dhuhr', 'Dhuhr'],
  ['asr', 't', 'Asr', 'Asr'],
  ['shadow_1x', 't', 'Asr når skyggen er én gang lengden', 'Asr at one shadow length'],
  ['shadow_2x', 't', 'Asr når skyggen er to ganger lengden', 'Asr at two shadow lengths'],
  ['wusta_noon_sunset', 't', 'Midt mellom solens høyeste punkt og solnedgang', 'Midpoint between solar noon and sunset'],
  ['asr_endtime', 't', 'Slutt på asr', 'End of asr'],
  ['ghrub_sunset', 't', 'Solnedgang', 'Sunset'],
  ['maghrib', 't', 'Maghrib', 'Maghrib'],
  ['isha', 't', 'Isha', 'Isha'],
  ['shafaqal_ahmar_end_redlight', 't?', 'Det røde skumringslyset er borte', 'End of the red twilight'],
  ['shafaqal_abyadh_end_whitelight', 't?', 'Det hvite skumringslyset er borte', 'End of the white twilight'],
  ['muntasafallayl_midnight', 't', 'Midnatt (muntasaf al-layl)', 'Midnight (muntasaf al-layl)'],
  ['fajr_sadiq', 't?', 'Fajr sadiq', 'Fajr sadiq'],
  ['fajr', 't', 'Fajr', 'Fajr'],
  ['fajr_endtime', 't', 'Slutt på fajr', 'End of fajr'],
  ['shuruq_sunrise', 't', 'Soloppgang (shuruq)', 'Sunrise (shuruq)'],
  ['laylat_falakia_one3rd', 't', 'Første tredel av natten, astronomisk natt', 'First third of the night, astronomical night'],
  ['laylat_falakia_two3rd', 't', 'Andre tredel av natten, astronomisk natt', 'Second third of the night, astronomical night'],
  ['laylatal_shariea_one3rd', 't', 'Første tredel av natten, islamsk natt', 'First third of the night, Islamic night'],
  ['laylatal_shariea_two3rd', 't?', 'Andre tredel av natten, islamsk natt', 'Second third of the night, Islamic night'],
  ['prayer_after_sunrise', 't', 'Tidligste bønn etter soloppgang', 'Earliest prayer after sunrise'],
  ['altitude_noon', 'n?', 'Ikke i bruk', 'Not in use'],
  ['altitude_midnight', 'n?', 'Ikke i bruk', 'Not in use'],
  ['sun_shadow_noon', 'n', 'Skyggelengde når solen er høyest', 'Shadow length at solar noon'],
  ['sun_shadow_wusta', 'n', 'Skyggelengde ved wusta', 'Shadow length at wusta'],
  ['elevation_noon', 'n', 'Solhøyde i grader når solen er høyest', 'Solar elevation in degrees at solar noon'],
  ['elevation_asrwusta', 'n', 'Solhøyde i grader ved wusta', 'Solar elevation in degrees at wusta'],
  ['elevation_shadow_1x', 'n', 'Solhøyde i grader ved én skyggelengde', 'Solar elevation in degrees at one shadow length'],
  ['elevation_shadow_2x', 'n', 'Solhøyde i grader ved to skyggelengder', 'Solar elevation in degrees at two shadow lengths'],
  ['elevation_midnight', 'n', 'Solhøyde i grader ved midnatt', 'Solar elevation in degrees at midnight'],
];

export function openapi(lang, { years, dates, sample }) {
  const L = (no, en) => (lang === 'en' ? en : no);
  const str = (description, extra = {}) => ({ type: 'string', description, ...extra });
  const orNull = (s) => ({ ...s, nullable: true });
  const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
  const param = (n) => ({ $ref: `#/components/parameters/${n}` });
  const list = (n) => ({ type: 'array', items: ref(n) });
  const wrapped = (key, n) => ({ type: 'object', required: [key], properties: { [key]: list(n) } });
  const get = (tag, id, summary, description, schema, { params = [], example, notFound = true } = {}) => ({
    get: {
      tags: [tag], operationId: id, summary, description,
      ...(params.length ? { parameters: params.map(param) } : {}),
      responses: {
        200: { description: 'OK', content: { 'application/json': { schema, ...(example ? { example } : {}) } } },
        ...(notFound && params.length ? { 404: { $ref: '#/components/responses/NotFound' } } : {}),
      },
    },
  });

  const TIMES = L('Bønnetider', 'Prayer times'), PLACES = L('Lokasjoner', 'Locations'), DATES = L('Datoer', 'Dates'),
    TABLES = L('Hijri-tabeller', 'Hijri tables'), CATALOG = L('Katalog', 'Catalogue');
  const first = years[0], last = years.at(-1);
  const dateYears = [Number(dates.first.slice(0, 4)), Number(dates.last.slice(0, 4))];

  return {
    openapi: '3.0.3',
    info: {
      title: L('Bønnetid Open API', 'Bønnetid Open API'),
      version: '3.0.0',
      description: L(
        `Åpne data fra Islamsk Råd Norge: bønnetider, lokasjoner og hijrikalender for Norge.\n\nAlt er GET, svarene er JSON, og du trenger ingen API-nøkkel. Dataene ligger som ferdige filer, så en adresse uten fil gir HTTP 404 med en HTML-side.\n\nKlokkeslett er lokal norsk tid (HH:MM), med sommertid der den gjelder.`,
        `Open data from the Islamic Council of Norway: prayer times, locations and the Hijri calendar for Norway.\n\nEverything is GET, answers are JSON, and no API key is needed. The data are ready-made files, so an address without a file gives HTTP 404 with an HTML page.\n\nTimes are local Norwegian time (HH:MM), with daylight saving where it applies.`),
      contact: { name: 'Islamsk Råd Norge', url: 'https://irn.no', email: 'post@irn.no' },
    },
    servers: [{ url: 'https://open-api.bonnetid.no' }],
    tags: [
      { name: TIMES, description: L('Én fil per sted, metode og måned', 'One file per place, method and month') },
      { name: PLACES, description: L('Kommuner med koordinater, metode og kart', 'Municipalities with coordinates, method and map') },
      { name: DATES, description: L('Gregorianske datoer med hijridato og merkedager', 'Gregorian dates with Hijri date and special dates') },
      { name: TABLES, description: L('Tabellene datoene bygger på', 'The tables the dates are built from') },
      { name: CATALOG, description: L('Hva som finnes i API-et', 'What the API holds') },
    ],
    paths: {
      '/api/v3/bonnetid/{year}/{method}/{location_iso}-{year_month}.json': get(TIMES, 'getPrayerTimes',
        L('Bønnetider for én måned', 'Prayer times for one month'),
        L(`Alle dagene i måneden for ett sted. \`year\` og de fire første sifrene i \`year_month\` må være samme år.\n\nMetoden som gjelder for stedet, står i \`prayer_method\` hos lokasjonen: 3 er sør, 2 er nord. Fra ${last - 3} finnes nord-filer for alle steder, mens sør-filer finnes for stedene som bruker sør. Tidligere år dekker færre steder.`,
          `Every day of the month for one place. \`year\` and the first four digits of \`year_month\` must be the same year.\n\nThe method that applies to a place is in the location's \`prayer_method\`: 3 is south (sor), 2 is north (nord). From ${last - 3} there are nord files for every place, and sor files for the places that use sor. Earlier years cover fewer places.`),
        list('PrayerTimeDay'), { params: ['year', 'method', 'location_iso', 'year_month'], example: [sample.times] }),
      '/api/v3/locations/location_t.json': get(PLACES, 'listLocations',
        L('Alle lokasjoner', 'All locations'), L('Hele lokasjonstabellen i én fil.', 'The whole location table in one file.'), wrapped('location_t', 'Location')),
      '/api/v3/locations/{location_iso}.json': get(PLACES, 'getLocation',
        L('Én lokasjon', 'One location'), L('Samme rad som i tabellen, for ett sted.', 'The same row as in the table, for one place.'), ref('Location'),
        { params: ['location_iso'], example: sample.location }),
      '/kart/map{location_iso}.jpg': {
        get: {
          tags: [PLACES], operationId: 'getLocationMap', summary: L('Kart over stedet', 'Map of the place'),
          description: L('Kartbilde (JPEG). Finnes for alle steder unntatt Svalbard (NO2100).', 'Map image (JPEG). Available for every place except Svalbard (NO2100).'),
          parameters: [param('location_iso')],
          responses: { 200: { description: 'OK', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } } } }, 404: { $ref: '#/components/responses/NotFound' } },
        },
      },
      '/api/v3/dates/special/{date_year}.json': get(DATES, 'listSpecialDates',
        L('Merkedagene i et år', 'Special dates in a year'),
        L('Månedsstarter og merkedager i et gregoriansk år. Tilsvarer `/dates/special/{år}/` i api.bonnetid.no, men uten nøkkel. De fire første feltene heter det samme; navn på engelsk og arabisk er lagt til.',
          'Month starts and special dates in a Gregorian year. Corresponds to `/dates/special/{year}/` in api.bonnetid.no, without a key. The first four fields have the same names; English and Arabic names are added.'),
        list('Date'), { params: ['date_year'] }),
      '/api/v3/dates/{date_year}/{month}.json': get(DATES, 'listDates',
        L('Alle datoene i en måned', 'All dates in a month'),
        L(`Hver dag med hijridato. Tilsvarer \`/dates/{år}/{måned}/\` i api.bonnetid.no, men uten nøkkel. Dekker ${dates.first} til ${dates.last}.`,
          `Every day with its Hijri date. Corresponds to \`/dates/{year}/{month}/\` in api.bonnetid.no, without a key. Covers ${dates.first} to ${dates.last}.`),
        list('Date'), { params: ['date_year', 'month'], example: [sample.date] }),
      '/api/v3/hijri/hijri_date_mapping.json': get(TABLES, 'listMonthStarts',
        L('Første dag i hver hijrimåned', 'First day of each Hijri month'), L('Vedtatt gregoriansk dato for den første dagen i hver måned.', 'The decided Gregorian date of the first day of each month.'), wrapped('hijri_date_mapping', 'MonthStart')),
      '/api/v3/hijri/hijri_month.json': get(TABLES, 'listHijriMonths',
        L('Månedsnavn', 'Month names'), L('De tolv månedene på norsk, engelsk og arabisk.', 'The twelve months in Norwegian, English and Arabic.'), wrapped('hijri_month', 'HijriMonth')),
      '/api/v3/hijri/hijri_yearly_events.json': get(TABLES, 'listYearlyEvents',
        L('Faste merkedager', 'Yearly events'), L('Merkedagene som kommer på samme hijridato hvert år.', 'The special dates that fall on the same Hijri date every year.'), wrapped('hijri_yearly_events', 'YearlyEvent')),
      '/api/v3/hijri/hijri_site_text.json': get(TABLES, 'listSiteTexts',
        L('Avtaletekst', 'Agreement text'), L('Tekstene om hijrikalenderavtalen, slik hijrikalender.no viser dem.', 'The texts about the Hijri calendar agreement, as shown on hijrikalender.no.'), wrapped('hijri_site_text', 'SiteText')),
      '/api/v3/manifest.json': get(CATALOG, 'getManifest',
        L('Innholdet i API-et', 'What the API holds'), L('Antall bønnetidsfiler per år og metode, og hvilke andre filer som finnes.', 'Number of prayer-time files per year and method, and which other files exist.'), ref('Manifest')),
    },
    components: {
      parameters: {
        year: { name: 'year', in: 'path', required: true, description: L('År', 'Year'), schema: { type: 'integer', minimum: first, maximum: last }, example: last - 3 },
        method: { name: 'method', in: 'path', required: true, description: L('Beregningsmetode: `sor` følger lokal soloppgang og solnedgang i ekstremperioden, `nord` bruker estimerte verdier i ekstremperioden', 'Calculation method: `sor` follows local sunrise and sunset in the extreme period, `nord` uses estimated values in the extreme period'), schema: { type: 'string', enum: ['sor', 'nord'] }, example: 'sor' },
        location_iso: { name: 'location_iso', in: 'path', required: true, description: L('NO og kommunenummer, for eksempel NO0301 for Oslo', 'NO and the municipality number, for example NO0301 for Oslo'), schema: { type: 'string', pattern: '^[A-Z]{2}\\d{4}$' }, example: 'NO0301' },
        year_month: { name: 'year_month', in: 'path', required: true, description: L('År og måned, ÅÅÅÅMM', 'Year and month, YYYYMM'), schema: { type: 'string', pattern: '^\\d{4}(0[1-9]|1[0-2])$' }, example: `${last - 3}01` },
        date_year: { name: 'date_year', in: 'path', required: true, description: L('Gregoriansk år', 'Gregorian year'), schema: { type: 'integer', minimum: dateYears[0], maximum: dateYears[1] }, example: last - 3 },
        month: { name: 'month', in: 'path', required: true, description: L('Måned med to sifre', 'Month, two digits'), schema: { type: 'string', pattern: '^(0[1-9]|1[0-2])$' }, example: '02' },
      },
      responses: {
        NotFound: { description: L('Filen finnes ikke. Sjekk år, metode og sted.', 'The file does not exist. Check year, method and place.'), content: { 'text/html': { schema: { type: 'string' } } } },
      },
      schemas: {
        PrayerTimeDay: {
          type: 'object',
          required: ['location', 'date', 'district_code', 'kommune', ...FIELDS.map((f) => f[0])],
          properties: {
            location: str(L('Intern id fra den tidligere API-en', 'Internal id from the earlier API')),
            date: str(L('Dato', 'Date'), { format: 'date' }),
            district_code: str(L('Samme verdi som `location_iso`', 'The same value as `location_iso`')),
            kommune: str(L('Kommunenavn', 'Municipality name')),
            ...Object.fromEntries(FIELDS.map(([name, type, no, en]) => {
              const s = str(L(no, en), { pattern: type[0] === 't' ? '^[0-2]\\d:[0-5]\\d$' : '^-?\\d+(\\.\\d+)?$' });
              return [name, type.endsWith('?') ? orNull(s) : s];
            })),
          },
        },
        Location: {
          type: 'object',
          required: ['location_iso', 'location_name', 'lat_n_s', 'long_e_w', 'prayer_method'],
          properties: {
            location_iso: str(L('Id-en som brukes i adressene', 'The id used in the addresses')),
            location_name: str(L('Navn', 'Name')),
            lat_n_s: { type: 'number', description: L('Breddegrad', 'Latitude') },
            long_e_w: { type: 'number', description: L('Lengdegrad', 'Longitude') },
            location_info: orNull(str(L('Tilleggsinformasjon', 'Additional information'))),
            fylke_name: orNull(str(L('Fylke med nummer', 'County with number'))),
            kommune_name: orNull(str(L('Kommunenavn', 'Municipality name'))),
            country_name: orNull(str(L('Land', 'Country'))),
            location_map: orNull(str(L('Ikke i bruk. Kart ligger under /kart/', 'Not in use. Maps are under /kart/'))),
            kommune_no: orNull(str(L('Kommunenummer', 'Municipality number'))),
            asr_method: orNull(str(L('Asr-metode', 'Asr method'))),
            prayer_method: { type: 'integer', enum: [2, 3], description: L('3 = sør, 2 = nord', '3 = south, 2 = north') },
            extremeperiod_start: orNull(str(L('Start på ekstremperioden', 'Start of the extreme period'))),
            extremeperiod_end: orNull(str(L('Slutt på ekstremperioden', 'End of the extreme period'))),
            extremeperiod_startdate: orNull(str(L('Startdato for ekstremperioden', 'Start date of the extreme period'))),
            extremeperiod_enddate: orNull(str(L('Sluttdato for ekstremperioden', 'End date of the extreme period'))),
            height: { type: 'number', nullable: true, description: L('Høyde', 'Height') },
          },
        },
        Date: {
          type: 'object',
          required: ['gregorian_date', 'hijri_month_text', 'hijri_date', 'special_date_name', 'special_date_name_en', 'special_date_name_ar'],
          properties: {
            gregorian_date: str(L('Gregoriansk dato', 'Gregorian date'), { format: 'date' }),
            hijri_month_text: str(L('Navnet på hijrimåneden', 'Name of the Hijri month')),
            hijri_date: str(L('Hijridato som år-måned-dag, uten ledende nuller', 'Hijri date as year-month-day, without leading zeros'), { pattern: '^\\d{4}-\\d{1,2}-\\d{1,2}$' }),
            special_date_name: orNull(str(L('Merkedag på norsk', 'Special date in Norwegian'))),
            special_date_name_en: orNull(str(L('Merkedag på engelsk', 'Special date in English'))),
            special_date_name_ar: orNull(str(L('Merkedag på arabisk', 'Special date in Arabic'))),
          },
        },
        MonthStart: {
          type: 'object', required: ['hijri_date_day', 'hijri_date_month', 'hijri_date_year', 'gregorian_date'],
          properties: {
            hijri_date_day: { type: 'integer' }, hijri_date_month: { type: 'integer', minimum: 1, maximum: 12 }, hijri_date_year: { type: 'integer' },
            gregorian_date: { type: 'string', format: 'date' }, remark: orNull(str(L('Merknad', 'Remark'))),
          },
        },
        HijriMonth: {
          type: 'object', required: ['hijri_date_month', 'name_short', 'name_long', 'no', 'en', 'ar'],
          properties: { hijri_date_month: { type: 'integer', minimum: 1, maximum: 12 }, name_short: { type: 'string' }, name_long: { type: 'string' }, no: { type: 'string' }, en: { type: 'string' }, ar: { type: 'string' } },
        },
        YearlyEvent: {
          type: 'object', required: ['hijri_date_month', 'hijri_date_day', 'no', 'en', 'ar'],
          properties: { hijri_date_month: { type: 'integer', minimum: 1, maximum: 12 }, hijri_date_day: { type: 'integer', minimum: 1, maximum: 30 }, no: { type: 'string' }, en: { type: 'string' }, ar: { type: 'string' } },
        },
        SiteText: {
          type: 'object', required: ['section', 'slug', 'sort_order'],
          properties: {
            section: { type: 'string' }, slug: { type: 'string' }, sort_order: { type: 'integer' },
            ...Object.fromEntries(['title', 'body'].flatMap((k) => ['no', 'en', 'ar'].map((l) => [`${k}_${l}`, { type: 'string', nullable: true }]))),
          },
        },
        Manifest: {
          type: 'object', required: ['api_version', 'prayer_time_files', 'years'],
          properties: {
            api_version: { type: 'string' }, prayer_time_files: { type: 'integer' }, prayer_time_bytes: { type: 'integer' },
            years: { type: 'object', additionalProperties: { type: 'object', properties: { nord: { type: 'integer' }, sor: { type: 'integer' } } } },
            methods: { type: 'object', additionalProperties: { type: 'string' } }, locations: { type: 'integer' },
            hijri_dates: { type: 'object', properties: { first: { type: 'string', format: 'date' }, last: { type: 'string', format: 'date' } } },
            base_path: { type: 'string' }, maps_path: { type: 'string' }, openapi: { type: 'string' }, supporting_files: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
  };
}
