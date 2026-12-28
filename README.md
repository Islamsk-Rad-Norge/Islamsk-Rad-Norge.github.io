# Bonnetider Open API

Offentlig, statisk datakatalog for standardiserte bønnetider, lokasjoner og Hijrikalender.

- Base URL: `https://open-api.bonnetid.no`
- API-versjon: `v3`
- Format: JSON og WebP
- Autentisering: ingen API-nøkkel for offentlige GET-ressurser

## Bønnetider

Månedlige filer ligger under:

`/api/v3/bonnetid/{year}/{method}/{location_iso}-{year}{month}.json`

Metoder:
- `sor` – Sør-metoden som baserer seg lokal soloppgang og nedgang i ekstremperiode
- `nord` – Nord-metoden som baserer seg på estimerte verdier i ekstemperioden

Eksempler:
```text
https://open-api.bonnetid.no/api/v3/bonnetid/2027/sor/NO0301-202701.json
https://open-api.bonnetid.no/api/v3/bonnetid/2027/nord/NO1804-202701.json
```

## Dekning

| År | Sør | Nord | Totalt |
|---|---:|---:|---:|
| 2027 | 3,060 | 1,236 | 4,296 |\n| 2028 | 3,060 | 1,236 | 4,296 |\n| 2029 | 3,060 | 1,236 | 4,296 |\n| 2030 | 3,060 | 1,236 | 4,296 |\n
Totalt antall månedlige bønnetidsfiler: **17,184**.

Hver fil er et JSON-array med dagsoppføringer. Feltene i kildedataene er beholdt uendret.

## Lokasjoner
- `/api/v3/locations/location_t.json`


## Hijrikalender
- `/api/v3/hijri/hijri_month.json`
- `/api/v3/hijri/hijri_date_mapping.json`
- `/api/v3/hijri/hijri_site_text.json`

## Kart
Kartfiler ligger separat under `/kart/`. PNG-filer med lokasjons-ID som filnavn legges direkte der, for eksempel:
- `/kart/map${locationId}.jpg`

https://open-api.bonnetider.no/kart/mapNO0301.jpg
https://open-api.bonnetider.no/kart/mapNO1101.jpg
https://open-api.bonnetider.no/kart/mapNO1804.jpg

## JavaScript
```javascript
const url = "https://open-api.bonnetid.no/api/v3/bonnetid/2027/sor/NO0301-202701.json";
const response = await fetch(url);

const locationId = "NO0301";
const mapUrl = `https://open-api.bonnetider.no/kart/map${locationId}.jpg`;

if (!response.ok) throw new Error(`HTTP ${response.status}`);
const rows = await response.json();
console.log(rows);
```
