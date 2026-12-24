import { describe, expect, it } from 'vitest'
import { placeUnderSun } from './sun-position'

const at = (time: string) => placeUnderSun(new Date(time))

describe('placeUnderSun', () => {
  it('is over the equator at the equinoxes', () => {
    expect(at('2026-03-20T14:46Z').lat_decimal).toBeCloseTo(0, 1)
    expect(at('2026-09-23T00:05Z').lat_decimal).toBeCloseTo(0, 1)
  })

  it('is over the tropics at the solstices', () => {
    expect(at('2026-06-21T08:24Z').lat_decimal).toBeCloseTo(23.44, 1)
    expect(at('2026-12-21T20:50Z').lat_decimal).toBeCloseTo(-23.44, 1)
  })

  it('is near Greenwich at noon, and the date line at midnight', () => {
    expect(Math.abs(at('2026-12-24T12:00Z').lon_decimal)).toBeLessThan(1)
    expect(Math.abs(at('2026-12-24T00:00Z').lon_decimal)).toBeGreaterThan(179)
  })

  it('runs ahead of the clock in November and behind it in February', () => {
    // By about 16 and 14 minutes, at 4 minutes for each degree
    expect(at('2026-11-03T12:00Z').lon_decimal).toBeCloseTo(-4.1, 1)
    expect(at('2026-02-11T12:00Z').lon_decimal).toBeCloseTo(3.55, 1)
  })

  it('moves west by 15 degrees an hour', () => {
    expect(at('2026-12-24T15:00Z').lon_decimal - at('2026-12-24T18:00Z').lon_decimal).toBeCloseTo(45, 1)
  })
})
