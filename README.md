# Bønnetid Open API

Åpne data fra Islamsk Råd Norge: bønnetider, lokasjoner og hijrikalender for Norge.

- Nettsted: <https://open-api.bonnetid.no>
- Swagger: <https://open-api.bonnetid.no/swagger-ui.html>
- OpenAPI 3.0: [`/api/v3/openapi.json`](https://open-api.bonnetid.no/api/v3/openapi.json) (norsk) og [`/api/v3/openapi.en.json`](https://open-api.bonnetid.no/api/v3/openapi.en.json) (engelsk)
- Bare GET, svar i JSON, ingen API-nøkkel

## Adresser

| Adresse | Innhold |
|---|---|
| `/api/v3/bonnetid/{year}/{method}/{location_iso}-{year}{month}.json` | Bønnetider for ett sted og én måned |
| `/api/v3/locations/location_t.json` | Alle lokasjoner |
| `/api/v3/locations/{location_iso}.json` | Én lokasjon |
| `/kart/map{location_iso}.jpg` | Kart over stedet (JPEG) |
| `/api/v3/dates/special/{year}.json` | Månedsstarter og merkedager i et gregoriansk år |
| `/api/v3/dates/{year}/{month}.json` | Alle datoene i en måned med hijridato |
| `/api/v3/hijri/hijri_date_mapping.json` | Første dag i hver hijrimåned |
| `/api/v3/hijri/hijri_month.json` | Månedsnavn |
| `/api/v3/hijri/hijri_yearly_events.json` | Faste merkedager |
| `/api/v3/hijri/hijri_site_text.json` | Avtaletekst |
| `/api/v3/manifest.json` | Hva API-et inneholder |

Eksempler:

```text
https://open-api.bonnetid.no/api/v3/bonnetid/2027/sor/NO0301-202701.json
https://open-api.bonnetid.no/api/v3/bonnetid/2027/nord/NO1804-202701.json
https://open-api.bonnetid.no/api/v3/dates/special/2027.json
https://open-api.bonnetid.no/kart/mapNO0301.jpg
```

Metoder:
- `sor`: Sør-metoden, som baserer seg på lokal soloppgang og solnedgang i ekstremperioden
- `nord`: Nord-metoden, som baserer seg på estimerte verdier i ekstremperioden

`prayer_method` i lokasjonen sier hvilken metode stedet bruker: 3 er sør, 2 er nord.

## Dekning

Antall steder med bønnetider (12 filer per sted og år):

| År | Sør | Nord |
|---|---:|---:|
| 2024 | 141 | 0 |
| 2025 | 141 | 217 |
| 2026 | 255 | 103 |
| 2027–2030 | 255 | 359 |

## Fra api.bonnetid.no

| Før, med `api-token` | Nå, uten nøkkel |
|---|---|
| `/dates/special/{year}/` | `/api/v3/dates/special/{year}.json` |
| `/dates/{year}/{month}/` | `/api/v3/dates/{year}/{month}.json` (måned med to sifre) |
| `/locations/` | `/api/v3/locations/location_t.json` |
| `/locations/{id}/` | `/api/v3/locations/{location_iso}.json` |
| `/prayertimes/{id}/{year}/{month}/` | `/api/v3/bonnetid/{year}/{method}/{location_iso}-{year}{month}.json` |

Feltene i `dates` har samme navn som før (`gregorian_date`, `hijri_month_text`, `hijri_date`, `special_date_name`), pluss `special_date_name_en` og `special_date_name_ar`. Skrivemåten for måneder og merkedager følger tabellene `hijri_month` og `hijri_yearly_events`. Lokasjonene har feltnavnene fra `location_t`.

## Når dataene endres

Filene under `api/v3/dates/`, filene per lokasjon, `manifest.json` og OpenAPI-filene lages av et skript. Kjør det etter at en tabell i `api/v3/hijri/`, `location_t.json` eller bønnetidene er endret, og legg inn resultatet:

```bash
node tools/build.mjs   # Node 22 eller nyere, ingen pakker
```

Skriptet regner ikke ut datoer. En måned starter der `hijri_date_mapping` sier og varer til neste måned i tabellen. Det stopper hvis en måned mangler eller ikke har 29 eller 30 dager, og det holder rader merket «Forslag til imamkomiteen» utenfor.

Prøv nettstedet lokalt med `python3 -m http.server 8000` og åpne <http://localhost:8000>.

Swagger UI 5.36.0 ligger i `assets/swagger/` (Apache 2.0).
