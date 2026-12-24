import { describe, expect, it } from 'vitest'
import { flightViews, viewDuring } from './flight-view'
import { angleBetween, greatCirclePath, pointAlongGreatCircle } from '../../utils/great-circle'
import type { GeoPoint } from '../../models/geo-types'

const LONDON: GeoPoint = { lat_decimal: 51.471, lon_decimal: -0.46 }
const PARIS: GeoPoint = { lat_decimal: 49.013, lon_decimal: 2.55 }
const TOKYO: GeoPoint = { lat_decimal: 35.55, lon_decimal: 139.787 }
const NEW_YORK: GeoPoint = { lat_decimal: 40.64, lon_decimal: -73.779 }
const SINGAPORE: GeoPoint = { lat_decimal: 1.35, lon_decimal: 103.994 }
const AUCKLAND: GeoPoint = { lat_decimal: -37.008, lon_decimal: 174.792 }
const LOS_ANGELES: GeoPoint = { lat_decimal: 33.942, lon_decimal: -118.408 }
const VANCOUVER: GeoPoint = { lat_decimal: 49.194, lon_decimal: -123.184 }
const MOSCOW: GeoPoint = { lat_decimal: 55.977, lon_decimal: 37.387 }
const INVERCARGILL: GeoPoint = { lat_decimal: -46.412, lon_decimal: 168.313 }
const USHUAIA: GeoPoint = { lat_decimal: -54.843, lon_decimal: -68.296 }

const degrees = (a: GeoPoint, b: GeoPoint) => angleBetween(a, b) * (180 / Math.PI)
const hundredths = Array.from({ length: 101 }, (_, i) => i / 100)

describe('flightViews', () => {
  it('centres a short route, fits it all in, and stays still', () => {
    const { start, end } = flightViews(greatCirclePath(LONDON, PARIS))

    expect(degrees(start.center, LONDON)).toBeCloseTo(degrees(start.center, PARIS), 1)
    expect(start.radius).toBeGreaterThan(degrees(start.center, LONDON))
    expect(start.radius).toBeLessThan(3)
    expect(end).toEqual(start)
  })

  it('shows the whole globe for a long route, the usual way up', () => {
    const { start, end } = flightViews(greatCirclePath(LONDON, TOKYO))

    expect(start.radius).toBe(90)
    expect(start.center.lat_decimal).toBeLessThanOrEqual(45)
    expect(end.center.lat_decimal).toBeLessThanOrEqual(45)
  })

  it.each([
    ['London', 'Tokyo', LONDON, TOKYO],
    ['London', 'Auckland', LONDON, AUCKLAND],
    ['Auckland', 'Los Angeles', AUCKLAND, LOS_ANGELES],
    ['New York', 'Singapore', NEW_YORK, SINGAPORE],
    ['Vancouver', 'Moscow', VANCOUVER, MOSCOW],
    ['Invercargill', 'Ushuaia', INVERCARGILL, USHUAIA],
  ])('keeps the plane in view, without a jolt, from %s to %s', (_from, _to, from, to) => {
    const views = flightViews(greatCirclePath(from, to))
    const centers = hundredths.map((fraction) => viewDuring(views, fraction).center)

    hundredths.forEach((fraction, i) => {
      expect(degrees(centers[i], pointAlongGreatCircle(from, to, fraction))).toBeLessThan(60)
    })
    centers.slice(1).forEach((center, i) => expect(degrees(centers[i], center)).toBeLessThan(2.5))
  })

  it.each([
    ['London', 'Tokyo', LONDON, TOKYO],
    ['Auckland', 'Los Angeles', AUCKLAND, LOS_ANGELES],
    ['New York', 'Singapore', NEW_YORK, SINGAPORE],
  ])('starts and ends as far off to either side, and turns less than the plane flies, from %s to %s', (_from, _to, from, to) => {
    const { start, end } = flightViews(greatCirclePath(from, to))

    expect(degrees(start.center, from)).toBeCloseTo(40)
    expect(degrees(end.center, to)).toBeCloseTo(40)
    expect(degrees(start.center, end.center)).toBeLessThan(degrees(from, to) * 0.75)
  })

  it('manages a route that goes nowhere', () => {
    expect(flightViews([LONDON, LONDON]).start.center).toEqual(LONDON)
  })
})
