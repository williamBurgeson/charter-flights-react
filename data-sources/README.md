# Data sources

Raw files that the scripts in `scripts/` turn into the JSON the app loads from
`public/`. They are not served by the site (only `public/` is). Edit the
generated JSON by rerunning the scripts, not by hand: the deploy workflow
checks that the committed JSON matches what the scripts produce.

| File | Source | Taken | Licence |
| --- | --- | --- | --- |
| `cldr/timezone.xml` | Unicode CLDR, `common/bcp47/timezone.xml` at tag `release-49` — https://github.com/unicode-org/cldr | 2026-12-19 | Unicode licence (see the file header) |
| `ourairports/airports.csv` | OurAirports, official mirror — https://davidmegginson.github.io/ourairports-data/airports.csv | 2026-12-19 (file dated 2026-12-19 02:54 GMT) | Public domain |
| `openflights/airports.dat` | OpenFlights — https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat | 2026-12-19 | Open Database License (attribution required) |

OurAirports is updated nightly and has no version numbers, so its file is a
snapshot as of the date above. Refreshing it means downloading it again,
rerunning the scripts, and updating the date here.
