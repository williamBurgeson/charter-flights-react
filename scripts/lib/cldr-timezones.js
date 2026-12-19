// Reads the CLDR time zone file (data-sources/cldr/timezone.xml), shared by
// build-timezones.js and build-airports.js.
//
// The file is very regular (one self-closing <type .../> element per time
// zone, under a single <key name="tz">), so it is read with regular
// expressions rather than an XML parser. The checks below throw if a new CLDR
// release ever breaks those assumptions.

import { readFileSync } from 'node:fs'

// The attributes of one element, e.g. { name: 'gblon', alias: 'Europe/London GB' }
function readAttributes(attributeText) {
  const attributes = {}
  for (const [, name, value] of attributeText.matchAll(/([\w:-]+)="([^"]*)"/g)) {
    attributes[name] = value
  }
  return attributes
}

// Returns
//   timeZones: the current (not deprecated) time zones, sorted by code, as
//     { code: 'gblon', name: 'London, United Kingdom', iana: 'Europe/London' }
//   codeForIanaName: every IANA name CLDR knows for a time zone, old spellings
//     included (Asia/Calcutta as well as Asia/Kolkata), mapped to its current
//     code; names of deprecated ids map to their replacement's code
//   deprecatedCount: how many deprecated ids were left out of timeZones
export function readCldrTimeZones(path) {
  const xml = readFileSync(path, 'utf8')

  // The assumptions that make reading it without a parser safe
  if (xml.includes('&')) {
    throw new Error('the CLDR file contains XML entities (&...;), which are not decoded')
  }
  const allTypeTags = xml.match(/<type\b[^>]*>/g) ?? []
  const selfClosingTypeTags = xml.match(/<type\b[^>]*\/>/g) ?? []
  if (allTypeTags.length !== selfClosingTypeTags.length) {
    throw new Error('some <type> elements in the CLDR file are not self-closing')
  }
  if ((xml.match(/<key\b/g) ?? []).length !== 1) {
    throw new Error('expected exactly one <key> element (the tz key) in the CLDR file')
  }

  const types = selfClosingTypeTags.map((tag) => readAttributes(tag.slice('<type'.length, -'/>'.length)))
  if (types.length === 0) {
    throw new Error('no time zones found in the CLDR file')
  }

  // Deprecated ids are left out; each names its replacement, which is included
  const timeZones = types
    .filter((t) => t.deprecated !== 'true')
    .map((t) => {
      // The iana attribute, where present, has the current spelling (Asia/Kolkata
      // rather than Asia/Calcutta); otherwise the first alias is the current name
      const iana = t.iana ?? t.alias?.split(' ')[0]
      if (!t.name || !iana) {
        throw new Error(`CLDR entry without an id or IANA name: ${JSON.stringify(t)}`)
      }
      return { code: t.name, name: t.description, iana }
    })
    // A plain comparison rather than localeCompare, so the order can't depend on
    // the machine's language settings (the CI checks need identical output)
    .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))

  // Codes must be unique: they are what airports refer to
  const seenCodes = new Set()
  for (const tz of timeZones) {
    if (seenCodes.has(tz.code)) {
      throw new Error(`duplicate CLDR code ${tz.code}`)
    }
    seenCodes.add(tz.code)
  }

  // Every name CLDR lists for each id, pointing at the current code
  const codeForIanaName = new Map()
  for (const t of types) {
    const code = t.deprecated === 'true' ? t.preferred : t.name
    if (!code) {
      continue
    }
    for (const ianaName of [...(t.alias?.split(' ') ?? []), ...(t.iana ? [t.iana] : [])]) {
      if (!codeForIanaName.has(ianaName)) {
        codeForIanaName.set(ianaName, code)
      }
    }
  }

  return { timeZones, codeForIanaName, deprecatedCount: types.length - timeZones.length }
}
