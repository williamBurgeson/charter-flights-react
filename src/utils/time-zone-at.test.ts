import { describe, expect, it } from 'vitest'
import { makeTimeZoneLookup } from './time-zone-at'
import type { Airport } from '../models/airport.model'
import type { TimeZone } from '../models/timezone.model'

const airport = (timeZone: string, lat_decimal: number, lon_decimal: number) =>
  ({ timeZone, lat_decimal, lon_decimal }) as Airport

const timeZoneAt = makeTimeZoneLookup(
  [airport('gblon', 51.47, -0.46), airport('frpar', 49.01, 2.55), airport('npktm', 27.7, 85.36), airport('missing', 45, -35)],
  [
    { code: 'gblon', name: 'London', iana: 'Europe/London' },
    { code: 'frpar', name: 'Paris', iana: 'Europe/Paris' },
    { code: 'npktm', name: 'Kathmandu', iana: 'Asia/Katmandu' },
  ] as TimeZone[],
)
const at = (lat_decimal: number, lon_decimal: number) => timeZoneAt({ lat_decimal, lon_decimal })

describe('makeTimeZoneLookup', () => {
  it('uses the nearest airport over land', () => {
    expect(at(48.86, 2.35)).toBe('Europe/Paris')
    expect(at(52.2, 0.1)).toBe('Europe/London')
    expect(at(28, 84)).toBe('Asia/Katmandu') // not a whole number of hours from UTC
  })

  it('goes by longitude in the middle of the ocean', () => {
    expect(at(45, -35)).toBe('Etc/GMT+2') // 2 behind
    expect(at(-40, 80)).toBe('Etc/GMT-5') // 5 ahead
    expect(at(-45, -2)).toBe('Etc/GMT')
  })

  it('copes with longitudes that carry on past the date line', () => {
    expect(at(-50, 215)).toBe(at(-50, -145))
  })

  it('always gives a zone that browsers know', () => {
    for (let lat = -90; lat <= 90; lat += 10) {
      for (let lon = -180; lon <= 180; lon += 10) {
        expect(() => new Intl.DateTimeFormat('en-GB', { timeZone: at(lat, lon) })).not.toThrow()
      }
    }
  })
})
