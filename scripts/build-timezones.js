// Builds public/timezones.json from the CLDR time zone file in data-sources.
//
//   npm run build:timezones
//
// Each time zone gets CLDR's short id (e.g. gblon), a description and the
// current IANA name, which is what Intl.DateTimeFormat understands.
//
// The CLDR file is very regular (one self-closing <type .../> element per time
// zone, under a single <key name="tz">), so it is read with regular
// expressions rather than an XML parser. The checks below stop the build if a
// new CLDR release ever breaks those assumptions.

import { readFileSync, writeFileSync } from 'node:fs'

const sourcePath = 'data-sources/cldr/timezone.xml'
const outputPath = 'public/timezones.json'

// Stops the build with a message, for anything the script can't trust
function fail(message) {
  console.error(`build-timezones: ${message}`)
  process.exit(1)
}

// The attributes of one element, e.g. { name: 'gblon', alias: 'Europe/London GB' }
function readAttributes(attributeText) {
  const attributes = {}
  for (const [, name, value] of attributeText.matchAll(/([\w:-]+)="([^"]*)"/g)) {
    attributes[name] = value
  }
  return attributes
}

const xml = readFileSync(sourcePath, 'utf8')

// The assumptions that make reading it without a parser safe
if (xml.includes('&')) {
  fail('the file contains XML entities (&...;), which this script does not decode')
}
const allTypeTags = xml.match(/<type\b[^>]*>/g) ?? []
const selfClosingTypeTags = xml.match(/<type\b[^>]*\/>/g) ?? []
if (allTypeTags.length !== selfClosingTypeTags.length) {
  fail('some <type> elements are not self-closing')
}
if ((xml.match(/<key\b/g) ?? []).length !== 1) {
  fail('expected exactly one <key> element (the tz key)')
}

const types = selfClosingTypeTags.map((tag) => readAttributes(tag.slice('<type'.length, -'/>'.length)))
if (types.length === 0) {
  fail('no time zones found')
}

// Deprecated ids are left out; each names its replacement, which is included
const timeZones = types
  .filter((t) => t.deprecated !== 'true')
  .map((t) => {
    // The iana attribute, where present, has the current spelling (Asia/Kolkata
    // rather than Asia/Calcutta); otherwise the first alias is the current name
    const iana = t.iana ?? t.alias?.split(' ')[0]
    if (!t.name || !iana) {
      fail(`entry without an id or IANA name: ${JSON.stringify(t)}`)
    }
    return { code: t.name, name: t.description, iana }
  })
  // A plain comparison rather than localeCompare, so the order can't depend on
  // the machine's language settings (the CI check needs identical output)
  .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))

// Codes must be unique: they will be what airports refer to
const seenCodes = new Set()
for (const tz of timeZones) {
  if (seenCodes.has(tz.code)) {
    fail(`duplicate code ${tz.code}`)
  }
  seenCodes.add(tz.code)
}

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

console.log(`build-timezones: wrote ${timeZones.length} time zones to ${outputPath} (${types.length - timeZones.length} deprecated left out)`)
