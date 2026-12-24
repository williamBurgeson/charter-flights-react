import { describe, expect, it } from 'vitest'
import { flightMinutes } from './flight-minutes'

describe('flightMinutes', () => {
  it.each([
    ['London to Paris', 348, 1, 8],
    ['London to Madrid', 1245, 2, 10],
    ['London to Tokyo', 9592, 11, 26],
  ])('is about right for %s', (_, distanceKm, hours, minutes) => {
    expect(flightMinutes(distanceKm)).toBe(hours * 60 + minutes)
  })

  it('is just the time on the ground for no distance', () => {
    expect(flightMinutes(0)).toBe(30)
    expect(flightMinutes(NaN)).toBe(30)
  })
})
