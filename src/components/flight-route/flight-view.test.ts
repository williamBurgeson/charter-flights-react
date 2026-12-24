import { describe, expect, it } from 'vitest'
import { flightView } from './flight-view'
import { angleBetween, greatCirclePath } from '../../utils/great-circle'
import type { GeoPoint } from '../../models/geo-types'

const LONDON: GeoPoint = { lat_decimal: 51.471, lon_decimal: -0.46 }
const PARIS: GeoPoint = { lat_decimal: 49.013, lon_decimal: 2.55 }
const TOKYO: GeoPoint = { lat_decimal: 35.55, lon_decimal: 139.787 }
const NEW_YORK: GeoPoint = { lat_decimal: 40.64, lon_decimal: -73.779 }
const SINGAPORE: GeoPoint = { lat_decimal: 1.35, lon_decimal: 103.994 }

const degrees = (a: GeoPoint, b: GeoPoint) => angleBetween(a, b) * (180 / Math.PI)

describe('flightView', () => {
  it('centres a short route and fits it all in', () => {
    const { center, radius } = flightView(greatCirclePath(LONDON, PARIS))

    expect(degrees(center, LONDON)).toBeCloseTo(degrees(center, PARIS), 1)
    expect(radius).toBeGreaterThan(degrees(center, LONDON))
    expect(radius).toBeLessThan(3)
  })

  it('shows the whole globe for a long route, the usual way up', () => {
    const { center, radius } = flightView(greatCirclePath(LONDON, TOKYO))

    expect(radius).toBe(90)
    expect(center.lat_decimal).toBeLessThanOrEqual(45)
    expect(degrees(center, LONDON)).toBeLessThanOrEqual(55)
  })

  it('tips towards the pole for a route that goes over it', () => {
    const { center } = flightView(greatCirclePath(NEW_YORK, SINGAPORE))

    expect(degrees(center, NEW_YORK)).toBeLessThanOrEqual(55)
    expect(degrees(center, { lat_decimal: 90, lon_decimal: 0 })).toBeLessThanOrEqual(55)
  })

  it('manages a route that goes nowhere', () => {
    expect(flightView([LONDON, LONDON]).center).toEqual(LONDON)
  })
})
