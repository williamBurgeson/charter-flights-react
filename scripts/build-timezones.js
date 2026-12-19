// Builds public/timezones.json from the CLDR time zone file in data-sources.
//
//   npm run build:timezones
//
// Each time zone gets CLDR's short id (e.g. gblon), a description and the
// current IANA name, which is what Intl.DateTimeFormat understands. Reading
// and checking the CLDR file is shared with build-airports.js (lib/).

import { writeFileSync } from 'node:fs'
import { readCldrTimeZones } from './lib/cldr-timezones.js'

const sourcePath = 'data-sources/cldr/timezone.xml'
const outputPath = 'public/timezones.json'

// Stops the build with a message, for anything the script can't trust
function fail(message) {
  console.error(`build-timezones: ${message}`)
  process.exit(1)
}

let cldr
try {
  cldr = readCldrTimeZones(sourcePath)
} catch (e) {
  fail(e.message)
}
const { timeZones, deprecatedCount } = cldr

// Names this Node version doesn't recognise only get a warning: Node's own
// time zone data can lag behind CLDR's, which isn't a fault in the data
const unrecognised = timeZones.filter((tz) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz.iana })
    return false
  } catch {
    return true
  }
})
for (const tz of unrecognised) {
  console.warn(`build-timezones: warning: this Node version does not recognise ${tz.iana} (${tz.code})`)
}

// One time zone per line: compact, but still easy to read and diff
const json = '[\n' + timeZones.map((tz) => '  ' + JSON.stringify(tz)).join(',\n') + '\n]\n'
writeFileSync(outputPath, json, 'utf8')

console.log(`build-timezones: wrote ${timeZones.length} time zones to ${outputPath} (${deprecatedCount} deprecated left out)`)
