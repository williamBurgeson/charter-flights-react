import { describe, expect, it } from 'vitest'
import { animationSeconds, distanceFlown, placeAlong } from './route-progress'
import { angleBetween, greatCirclePath, headingAlongGreatCircle, pointAlongGreatCircle } from '../../utils/great-circle'
import type { GeoPoint } from '../../models/geo-types'

const LONDON: GeoPoint = { lat_decimal: 51.471, lon_decimal: -0.46 }
const PARIS: GeoPoint = { lat_decimal: 49.013, lon_decimal: 2.55 }
const TOKYO: GeoPoint = { lat_decimal: 35.55, lon_decimal: 139.787 }
const SINGAPORE: GeoPoint = { lat_decimal: 1.35, lon_decimal: 103.994 }

describe('placeAlong', () => {
  it.each([0, 0.123, 0.5, 0.9, 1])('follows the great circle at %d', (fraction) => {
    const { position, heading } = placeAlong(greatCirclePath(LONDON, TOKYO), fraction)

    expect(angleBetween(position, pointAlongGreatCircle(LONDON, TOKYO, fraction))).toBeLessThan(1e-6)
    expect(heading).toBeCloseTo(headingAlongGreatCircle(LONDON, TOKYO, fraction), 1)
  })

  it('goes through a stop on the way', () => {
    const route = [LONDON, SINGAPORE, TOKYO]
    const toStop = angleBetween(LONDON, SINGAPORE)
    const { position } = placeAlong(route, toStop / (toStop + angleBetween(SINGAPORE, TOKYO)))

    expect(angleBetween(position, SINGAPORE)).toBeLessThan(1e-6)
  })

  it('manages a route that goes nowhere', () => {
    expect(placeAlong([LONDON, LONDON], 0.5).position).toEqual(LONDON)
  })
})

describe('animationSeconds', () => {
  it('is between 12 and 40 seconds, and longer for longer flights', () => {
    const paris = animationSeconds([LONDON, PARIS])
    const tokyo = animationSeconds([LONDON, TOKYO])

    expect(paris).toBeGreaterThan(12)
    expect(tokyo).toBeGreaterThan(paris)
    expect(tokyo).toBeLessThan(40)
  })
})

describe('distanceFlown', () => {
  it('starts at 0, is halfway at half time, and ends at 1', () => {
    expect(distanceFlown(0)).toBe(0)
    expect(distanceFlown(0.5)).toBeCloseTo(0.5)
    expect(distanceFlown(1)).toBe(1)
  })

  it('is slower at the ends than in the middle, with no jumps', () => {
    const steps = Array.from({ length: 100 }, (_, i) => distanceFlown((i + 1) / 100) - distanceFlown(i / 100))

    expect(steps[0]).toBeLessThan(steps[50] / 10)
    expect(steps[99]).toBeCloseTo(steps[0])
    steps.slice(1).forEach((step, i) => expect(Math.abs(step - steps[i])).toBeLessThan(0.001))
  })
})
