// Builds public/airports.json from the airport data in data-sources.
//
//   npm run build:airports
//
// In SQL terms:
//
//   select ...
//   from OurAirports a                              -- the master list
//   join territories t on t.code = map(a.iso_country)  -- GB becomes UK
//   where a.type in ('large_airport', 'medium_airport')
//     and a.icao_code <> '' and a.iata_code <> ''
//     and a.name not like '[Duplicate]%'
//
// plus, for each airport, a time zone: the IANA zone containing its position
// (from the time zone boundaries bundled with geo-tz), turned into CLDR's short
// code. OpenFlights is only used to cross-check, in the report: airports whose
// time zone or position disagrees with it are listed, not changed.
//
// The script stops without writing anything if an airport's country has no
// territory, if a time zone has no CLDR code, or if a code is duplicated.
//
// Each airport's code is its ICAO code (EGLL); its IATA code (LHR) is in iata.

import { readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
// geo-tz/all: one zone per country (Atlantic/Reykjavik for Iceland). The
// default dataset merges zones that have kept the same time since 1970, and
// would give Iceland Africa/Abidjan
import { find as findTimeZone } from 'geo-tz/all'
import { readCldrTimeZones } from './lib/cldr-timezones.js'

const ourAirportsPath = 'data-sources/ourairports/airports.csv'
const openFlightsPath = 'data-sources/openflights/airports.dat'
const cldrPath = 'data-sources/cldr/timezone.xml'
const territoriesPath = 'public/territories.json'
const outputPath = 'public/airports.json'

// Where OurAirports' country code differs from our territory code
const territoryCodeForIsoCountry = { GB: 'UK' }

// Airport positions further apart than this from OpenFlights' are reported
const positionReportThresholdKm = 10

// An OpenFlights airport matched only by IATA code must be this close to count
const iataMatchMaxKm = 100

// How many examples to show for each kind of problem in the report
const examplesShown = 15

const errors = []
const warnings = []

// Stops the build with a message, for anything the script can't trust
function fail(message) {
  console.error(`build-airports: ${message}`)
  process.exit(1)
}

// Great circle distance in km between two positions given in degrees
function distanceKm(lat1, lon1, lat2, lon2) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

// Adds a problem to the report with up to examplesShown examples
function report(list, title, examples) {
  if (examples.length === 0) {
    return
  }
  const shown = examples.slice(0, examplesShown).map((e) => `    ${e}`).join('\n')
  const more = examples.length > examplesShown ? `\n    ... and ${examples.length - examplesShown} more` : ''
  list.push(`${title} (${examples.length}):\n${shown}${more}`)
}

// --- Read the sources ---

let cldr
try {
  cldr = readCldrTimeZones(cldrPath)
} catch (e) {
  fail(e.message)
}

const ourAirports = parse(readFileSync(ourAirportsPath, 'utf8'), { columns: true })

// OpenFlights has no header row; \N means a missing value
const openFlights = parse(readFileSync(openFlightsPath, 'utf8'), { relax_quotes: true }).map((r) => ({
  name: r[1],
  iata: r[4] === '\\N' ? '' : r[4],
  icao: r[5] === '\\N' ? '' : r[5],
  lat: Number(r[6]),
  lon: Number(r[7]),
  tz: r[11] === '\\N' ? '' : r[11],
}))
const openFlightsByIcao = new Map(openFlights.filter((r) => r.icao).map((r) => [r.icao, r]))
const openFlightsByIata = new Map(openFlights.filter((r) => r.iata).map((r) => [r.iata, r]))

const territoryCodes = new Set(JSON.parse(readFileSync(territoriesPath, 'utf8')).map((t) => t.code))

// --- Choose the airports ---

const chosen = ourAirports.filter((r) =>
  (r.type === 'large_airport' || r.type === 'medium_airport') &&
  r.icao_code !== '' &&
  r.iata_code !== '' &&
  !r.name.startsWith('[Duplicate]')
)

// --- Build each airport ---

const unmappedCountries = new Map()
const timeZonesWithoutCode = []
const atSea = []
const timeZoneDisagreements = []
const positionDisagreements = []
let withoutOpenFlights = 0

const airports = chosen.map((r) => {
  const lat = Number(r.latitude_deg)
  const lon = Number(r.longitude_deg)

  const country = territoryCodeForIsoCountry[r.iso_country] ?? r.iso_country
  if (!territoryCodes.has(country)) {
    unmappedCountries.set(country, [...(unmappedCountries.get(country) ?? []), r.iata_code])
  }

  // The zone whose boundary contains the airport. Out at sea (beyond any
  // country's waters) the boundaries only have plain offset zones like
  // Etc/GMT+5: a real airport can't be there, so its position is suspect
  const ianaName = findTimeZone(lat, lon)[0]
  const timeZone = cldr.codeForIanaName.get(ianaName)
  if (!timeZone) {
    timeZonesWithoutCode.push(`${r.iata_code} ${r.name}: ${ianaName}`)
  }
  if (ianaName.startsWith('Etc/')) {
    atSea.push(`${r.iata_code} ${r.name} (${r.iso_country}) at ${lat}, ${lon}: ${ianaName}`)
  }

  // Cross-check against OpenFlights, matching on any of OurAirports' ICAO-style
  // codes, or else on IATA. IATA codes get reused (OpenFlights' BTZ is Bursa,
  // OurAirports' is Betong in Thailand), so an IATA-only match far away is a
  // different airport, not a disagreement
  const openFlightsByIataNearby = openFlightsByIata.get(r.iata_code)
  const openFlightsMatch =
    openFlightsByIcao.get(r.icao_code) ?? openFlightsByIcao.get(r.ident) ?? openFlightsByIcao.get(r.gps_code) ??
    (openFlightsByIataNearby && distanceKm(lat, lon, openFlightsByIataNearby.lat, openFlightsByIataNearby.lon) <= iataMatchMaxKm
      ? openFlightsByIataNearby
      : undefined)
  if (!openFlightsMatch) {
    withoutOpenFlights++
  } else {
    const openFlightsTimeZone = cldr.codeForIanaName.get(openFlightsMatch.tz)
    if (openFlightsMatch.tz && openFlightsTimeZone !== timeZone) {
      timeZoneDisagreements.push(`${r.iata_code} ${r.name}: boundaries say ${ianaName}, OpenFlights says ${openFlightsMatch.tz}`)
    }
    const apart = distanceKm(lat, lon, openFlightsMatch.lat, openFlightsMatch.lon)
    if (apart > positionReportThresholdKm) {
      positionDisagreements.push(`${r.iata_code} ${r.name}: ${Math.round(apart)} km from OpenFlights' ${openFlightsMatch.name}`)
    }
  }

  // code is the ICAO code, the airport's identity across the app: IATA codes
  // get reused and changed, so they are kept only for display
  const airport = {
    code: r.icao_code,
    iata: r.iata_code,
    name: r.name,
    city: r.municipality,
    country,
    lat_decimal: Math.round(lat * 1000) / 1000,
    lon_decimal: Math.round(lon * 1000) / 1000,
    type: r.type === 'large_airport' ? 'large' : 'medium',
    scheduledService: r.scheduled_service === 'yes',
    timeZone,
  }
  if (r.elevation_ft !== '') {
    airport.elevationFt = Number(r.elevation_ft)
  }
  return airport
})

// Both codes must be unique: the ICAO code identifies airports across the app,
// and two airports showing the same IATA code would confuse the user
for (const key of ['code', 'iata']) {
  const seen = new Map()
  for (const a of airports) {
    seen.set(a[key], [...(seen.get(a[key]) ?? []), a.name])
  }
  report(errors, `Duplicate ${key === 'code' ? 'ICAO' : 'IATA'} codes`,
    [...seen].filter(([, names]) => names.length > 1).map(([value, names]) => `${value}: ${names.join(' / ')}`))
}

// A plain comparison rather than localeCompare, so the order can't depend on
// the machine's language settings (a CI check needs identical output)
airports.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))

// --- Report ---

report(errors, 'Countries with no territory in territories.json (add them, or map them in territoryCodeForIsoCountry)',
  [...unmappedCountries].map(([country, codes]) => `${country}: ${codes.length} airport(s), e.g. ${codes.slice(0, 5).join(', ')}`))
report(errors, 'Time zones with no CLDR code', timeZonesWithoutCode)
report(warnings, 'Airports out at sea, so their position is suspect', atSea)
report(warnings, 'Time zone differs from OpenFlights', timeZoneDisagreements)
report(warnings, `Position more than ${positionReportThresholdKm} km from OpenFlights'`, positionDisagreements)

console.log(`build-airports: ${ourAirports.length} rows in OurAirports, ${chosen.length} large or medium airports with both codes`)
console.log(`build-airports: OpenFlights matched ${airports.length - withoutOpenFlights}, not found ${withoutOpenFlights} (newer airports)`)
for (const w of warnings) {
  console.warn(`build-airports: warning: ${w}`)
}
if (errors.length > 0) {
  for (const e of errors) {
    console.error(`build-airports: error: ${e}`)
  }
  fail(`${errors.length} problem(s) above; ${outputPath} was not written`)
}

// One airport per line: compact, but still easy to read and diff
const json = '[\n' + airports.map((a) => '  ' + JSON.stringify(a)).join(',\n') + '\n]\n'
writeFileSync(outputPath, json, 'utf8')

console.log(`build-airports: wrote ${airports.length} airports to ${outputPath}`)
